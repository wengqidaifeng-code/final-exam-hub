/**
 * Intelligent Cross-Subject Daily Study Planner (P0 #3 Fix + P1 Core).
 *
 * Key guarantees:
 * 1. Pinned daily plan per local calendar date (`dateKey`): once generated for today,
 *    targets do NOT infinitely regenerate when a user finishes a batch or refreshes.
 * 2. Clearly tracks: today's target, completed count, remaining count, and extra practice (额外加练).
 * 3. Uses realistic per-question-type time cost (blended with user's actual historical duration),
 *    NEVER equal question counts across subjects (e.g. Analog circuit analysis != English MCQ).
 * 4. Explainable priority scoring with human-readable Chinese reasons per task.
 * 5. Handles exam day (days === 0: review-only, no new questions) & ended exams (days < 0: auto-excluded).
 * 6. Supports task reordering, pausing a subject, deferring tasks, tomorrow preview, and 5-min Quick Start.
 */
import { SUBJECTS, getSubjectMeta } from '../subjects/registry.js';
import { loadUserProfile, getPlanScopeId } from './userProfile.js';
import { getLocalDateKey, shiftLocalDateKey, daysUntil, diffDateKeys } from './dateUtils.js';
import { safeGetItem, safeSetItem, safeParseJson } from './dataMigration.js';
import { loadSubjectDB, getExamDate, getSubjectProgressSummary } from './storage.js';
import { partitionSubjectReviewBuckets, buildRetentionQueue, isCardId } from './reviewScheduler.js';
import { loadStudyEvents, getAverageItemDurationSec } from './studyEvents.js';
import { isSubjective, getMode } from './judge.js';
import { isMasteredStat, isWeakStat } from './mastery.js';

export const PLANNER_CONFIG_KEY = 'feh-planner-config-v3';
export const DAILY_PLAN_KEY = 'feh-daily-plan-v3';

export const TIME_BUDGET_PRESETS = [
  { minutes: 5, label: '5 分钟', desc: '快速启动' },
  { minutes: 15, label: '15 分钟', desc: '碎片学习' },
  { minutes: 25, label: '25 分钟', desc: '专注学习' },
  { minutes: 45, label: '45 分钟', desc: '强化学习' },
  { minutes: 60, label: '60 分钟', desc: '标准学习' },
  { minutes: 90, label: '90 分钟', desc: '综合复习' },
  { minutes: 120, label: '120 分钟', desc: '深度复习' }
];

/**
 * Baseline estimated minutes per item by subject & question type.
 * Reflects real cognitive & calculation effort across disciplines.
 */
export function estimateQuestionMinutes(subjectId, q, avgSecCache = {}) {
  if (!q) return 1.0;
  if (isCardId(q.id) || q.ask) return 0.45;

  const mode = getMode(q);
  let baseMin = 1.0;
  if (subjectId === 'analog-electronics' || subjectId === 'analog-electronics-opto') {
    if (mode === 'subjective' || q.t === '电路分析题') baseMin = 5.5;
    else if (mode === 'fill') baseMin = 2.0;
    else baseMin = 1.2;
  } else if (subjectId === 'probability' || subjectId === 'probability-statistics') {
    if (mode === 'subjective' || q.t === '计算与解答题') baseMin = 5.0;
    else if (mode === 'fill') baseMin = 2.2;
    else baseMin = 1.3;
  } else if (subjectId === 'signals-and-systems') {
    if (mode === 'subjective' || q.t === '计算与分析题') baseMin = 5.5;
    else if (mode === 'fill') baseMin = 2.2;
    else baseMin = 1.3;
  } else if (subjectId === 'maogai') {
    if (mode === 'subjective') baseMin = 3.5;
    else if (mode === 'multi') baseMin = 0.9;
    else baseMin = 0.65;
  } else if (subjectId === 'english-translation' || subjectId === 'english-iv') {
    if (mode === 'subjective') baseMin = 4.0;
    else baseMin = 0.75;
  } else if (subjectId === 'csapp') {
    if (mode === 'subjective') baseMin = 5.5;
    else if (mode === 'fill') baseMin = 4.0;
    else baseMin = 1.2;
  } else if (subjectId === 'oop-java') {
    if (q.t === '程序设计题') baseMin = 6.0;
    else if (q.t === '阅读程序题') baseMin = 3.5;
    else if (mode === 'fill') baseMin = 3.0;
    else baseMin = 1.1;
  } else if (subjectId === 'computer-networks') {
    if (q.t === '综合应用题') baseMin = 5.0;
    else if (mode === 'subjective') baseMin = 3.0;
    else baseMin = 0.75;
  } else if (subjectId === 'linux-os') {
    if (q.t === '综合应用题' || q.t === '代码题') baseMin = 4.5;
    else if (mode === 'subjective') baseMin = 3.0;
    else baseMin = 0.8;
  } else if (subjectId === 'database-principles') {
    if (mode === 'subjective') baseMin = 4.0;
    else baseMin = 0.85;
  } else {
    baseMin = mode === 'subjective' ? 3.5 : mode === 'fill' ? 1.5 : 0.8;
  }

  // Blend gently with user's actual historical median duration when available
  const histSec = avgSecCache[subjectId];
  if (histSec && histSec >= 10) {
    const histMin = histSec / 60;
    // Scale gently within [0.6x, 1.8x] of baseline
    const ratio = Math.max(0.6, Math.min(1.8, histMin / 1.5));
    return Number((baseMin * (0.75 + 0.25 * ratio)).toFixed(2));
  }
  return baseMin;
}

export function defaultPlannerConfig() {
  const subjects = {};
  for (const s of SUBJECTS) {
    subjects[s.id] = {
      enabled: true,
      paused: false,
      importance: 3, // 1..5
      targetScore: 85, // 60..100
      weakChapters: []
    };
  }
  return {
    dailyMinutes: 45,
    subjects,
    updatedAt: 0
  };
}

export function loadPlannerConfig() {
  const def = defaultPlannerConfig();
  const raw = safeParseJson(safeGetItem(PLANNER_CONFIG_KEY), null);
  if (!raw || typeof raw !== 'object') return def;
  const subjects = { ...def.subjects };
  for (const s of SUBJECTS) {
    if (raw.subjects && raw.subjects[s.id]) {
      subjects[s.id] = {
        ...def.subjects[s.id],
        ...raw.subjects[s.id],
        importance: Math.max(1, Math.min(5, Number(raw.subjects[s.id].importance) || 3)),
        targetScore: Math.max(60, Math.min(100, Number(raw.subjects[s.id].targetScore) || 85)),
        weakChapters: Array.isArray(raw.subjects[s.id].weakChapters) ? raw.subjects[s.id].weakChapters : []
      };
    }
  }
  return {
    dailyMinutes: Math.max(5, Math.min(360, Number(raw.dailyMinutes) || 45)),
    subjects,
    updatedAt: Number(raw.updatedAt) || 0
  };
}

export function savePlannerConfig(cfg) {
  const next = { ...cfg, updatedAt: Date.now() };
  safeSetItem(PLANNER_CONFIG_KEY, next);
  return next;
}

function planStorageKey(scopeId = null) {
  return scopeId ? `${DAILY_PLAN_KEY}:${scopeId}` : DAILY_PLAN_KEY;
}

export function listSavedDailyPlanScopes() {
  const scopes = [];
  if (typeof localStorage === 'undefined') return scopes;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k === DAILY_PLAN_KEY) {
        scopes.push(null);
      } else if (k && k.startsWith(`${DAILY_PLAN_KEY}:`)) {
        scopes.push(k.slice(DAILY_PLAN_KEY.length + 1));
      }
    }
  } catch {
    // ignore storage iteration failure
  }
  return scopes;
}

export function isPlanAllCompleted(tasks) {
  return Array.isArray(tasks) && tasks.length > 0 && tasks.every((t) => t.status === 'done');
}

export function loadSavedDailyPlan(scopeId = null) {
  return safeParseJson(safeGetItem(planStorageKey(scopeId)), null);
}

export function saveDailyPlan(plan, scopeId = null) {
  if (!plan) return false;
  const resolvedScope = scopeId ?? plan.scopeId ?? null;
  plan.scopeId = resolvedScope;
  plan.updatedAt = Date.now();
  return safeSetItem(planStorageKey(resolvedScope), plan).ok;
}

function getLastStudiedDaysAgo(subjectId, events, todayKey) {
  let latest = null;
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i];
    if (e.subjectId === subjectId && e.type === 'attempt') {
      latest = e.dateKey;
      break;
    }
  }
  if (!latest) return null; // Never studied -> brand-new subject
  const d = diffDateKeys(latest, todayKey);
  return d == null ? 3 : Math.max(0, d);
}

function findWeakestChapter(subjectData, db) {
  if (!subjectData?.chapters?.length) return null;
  const qs = subjectData.questions || [];
  let worst = null;
  for (const ch of subjectData.chapters) {
    const chQs = qs.filter((q) => q.ch === ch.ch);
    if (!chQs.length) continue;
    let tries = 0;
    let errs = 0;
    let weakCnt = 0;
    for (const q of chQs) {
      const st = db.stats?.[q.id];
      if (!st) continue;
      tries += st.tries || 0;
      errs += st.errors || 0;
      if (isWeakStat(st)) weakCnt++;
    }
    if (tries === 0 && weakCnt === 0) continue;
    const acc = tries > 0 ? Math.round(((tries - errs) / tries) * 100) : 0;
    const severity = weakCnt * 12 + Math.max(0, 80 - acc);
    if (!worst || severity > worst.severity) {
      worst = { ch: ch.ch, code: ch.code, title: ch.title, acc, weakCnt, severity };
    }
  }
  return worst;
}

/**
 * Compute explainable priority score and human-readable reason for a subject.
 */
export function evaluateSubjectPriority(subjectMeta, subjectData, config, context) {
  const { now, todayKey, events } = context;
  const subCfg = config.subjects?.[subjectMeta.id] || { enabled: true, paused: false, importance: 3, targetScore: 85, weakChapters: [] };
  const examDate = getExamDate(subjectMeta.id);
  const days = daysUntil(examDate, now);
  const db = loadSubjectDB(subjectMeta.id);
  const totalQ = subjectData?.questions?.length || subjectMeta.statsHint.questions;
  const prog = getSubjectProgressSummary(subjectMeta.id, totalQ, now.getTime());

  // Excluded if disabled, paused, or exam already passed (days < 0)
  if (!subCfg.enabled || subCfg.paused) {
    return { eligible: false, excludedReason: subCfg.paused ? '已暂停自动安排' : '未加入学习计划', days, prog, db, subCfg };
  }
  if (days !== null && days < 0) {
    return { eligible: false, excludedReason: '考试已结束（已退出自动冲刺，可手动学习）', days, prog, db, subCfg };
  }
  if (!subjectData || !Array.isArray(subjectData.questions) || !subjectData.questions.length) {
    return { eligible: false, excludedReason: '题库尚未加载', days, prog, db, subCfg };
  }

  const remaining = Math.max(0, prog.total - prog.done);
  const allMastered = remaining === 0 && prog.due === 0 && prog.wrong === 0 && prog.dueCards === 0;
  if (allMastered) {
    return { eligible: false, excludedReason: '本题库全部题目已稳定掌握', days, prog, db, subCfg };
  }

  // Weighted priority scoring (0..100+ scale)
  let score = 0;
  const reasons = [];

  // 1. Exam urgency (0..45 pts)
  if (days === 0) {
    score += 48;
    reasons.push('今日考试，停止新题，优先急救错题与收藏');
  } else if (days !== null && days <= 3) {
    score += 42 - (days - 1) * 3;
    reasons.push(`距离考试仅剩 ${days} 天`);
  } else if (days !== null && days <= 7) {
    score += 30 - (days - 4) * 2;
    reasons.push(`距考试 ${days} 天进入冲刺期`);
  } else if (days !== null && days <= 14) {
    score += 18;
    reasons.push(`距考试 ${days} 天`);
  } else {
    score += 10;
  }

  // 2. Importance & Target Score Gap (0..22 pts)
  score += (subCfg.importance || 3) * 2.5;
  const gap = Math.max(0, (subCfg.targetScore || 85) - prog.masteryPct);
  score += Math.min(12, gap * 0.14);

  // 3. Due reviews & weak items (0..25 pts)
  if (prog.due > 0) {
    score += Math.min(16, 6 + prog.due * 1.2);
    reasons.push(`有 ${prog.due} 道已到期复习题`);
  }
  if (prog.wrong > 0 && prog.due === 0 && days === 0) {
    score += 12;
  }

  // 4. Recent accuracy & weakest chapter (0..18 pts)
  const weakestCh = findWeakestChapter(subjectData, db);
  if (weakestCh && (weakestCh.acc < 70 || weakestCh.weakCnt >= 2)) {
    score += 14;
    reasons.push(`${weakestCh.code}正确率偏低（${weakestCh.acc}%）`);
  } else if (prog.accuracy !== null && prog.accuracy < 75) {
    score += 12;
    reasons.push(`近期独立正确率 ${prog.accuracy}% 需提升`);
  } else if (subCfg.weakChapters?.length) {
    score += 8;
    reasons.push('含你标记的薄弱章节');
  }

  // 5. Recency decay (avoid neglecting a subject for days; brand-new subjects get starter recommendation)
  const idleDays = getLastStudiedDaysAgo(subjectMeta.id, events, todayKey);
  if (idleDays === null) {
    score += 6;
    if (!reasons.length) reasons.push('首次学习推荐');
  } else if (idleDays >= 2) {
    score += Math.min(10, idleDays * 2.5);
    if (!reasons.length) reasons.push(`已 ${idleDays} 天未复习该科`);
  }

  // 6. Unseen progress pressure
  if (remaining > 0 && days !== 0) {
    score += Math.min(10, (remaining / Math.max(1, prog.total)) * 10);
    if (!reasons.length) reasons.push(`尚有 ${remaining} 道新题未学`);
  }

  return {
    eligible: true,
    score: Math.round(score),
    reason: reasons.slice(0, 2).join('，') || '按目标进度安排今日巩固',
    days,
    prog,
    db,
    subCfg,
    weakestCh
  };
}

/**
 * Pick a time-bounded subset of items from `candidateIds` that fits `budgetMinutes`.
 */
function pickByTimeBudget(subjectId, candidateIds, qMap, budgetMin, avgSecCache, minCount = 1, maxCount = 30) {
  const picked = [];
  let usedMin = 0;
  const cap = Math.max(1, Number(budgetMin) || 1);
  for (const id of candidateIds) {
    if (picked.length >= maxCount) break;
    const item = qMap.get(id);
    const est = estimateQuestionMinutes(subjectId, item, avgSecCache);
    if (picked.length >= minCount && usedMin + est > cap) break;
    picked.push(id);
    usedMin += est;
  }
  const rounded = Math.max(1, Math.round(usedMin));
  const estMinutes = picked.length <= minCount ? Math.min(Math.max(1, Math.ceil(cap)), rounded) : Math.min(Math.floor(cap), rounded);
  return { ids: picked, estMinutes: Math.max(1, estMinutes) };
}

function buildSubjectTasksForPlan(item, budgetMin, { todayKey, now, avgSecCache, scheduledItemKeys }) {
  const { meta, data, db, days, reason, subCfg, weakestCh } = item;
  const generated = [];
  let subBudgetLeft = Math.max(0, Math.floor(budgetMin));
  if (subBudgetLeft < 1 || !data) return { tasks: generated, usedMin: 0 };

  const questions = data.questions || [];
  const cards = data.cards || [];
  const qMap = new Map([...questions.map((q) => [q.id, q]), ...cards.map((c) => [c.id, c])]);

  const excludeIds = [];
  for (const key of scheduledItemKeys) {
    if (key.startsWith(`${meta.id}:`)) excludeIds.push(key.slice(meta.id.length + 1));
  }

  const buckets = partitionSubjectReviewBuckets(
    db,
    questions.map((q) => q.id),
    cards.map((c) => c.id),
    { now: now.getTime(), excludeIds }
  );

  const usedInSubject = new Set(excludeIds);
  let totalUsed = 0;

  // Priority A: Exam day (days === 0) => NO new questions, focus on due + wrong + starred (fallback to highlight/cards if empty)
  if (days === 0) {
    let cramPool = [
      ...buckets.dueWrongIds,
      ...buckets.dueRegularIds,
      ...buckets.manualWrongNotDueIds,
      ...buckets.starredIds
    ].filter((id, idx, arr) => !usedInSubject.has(id) && arr.indexOf(id) === idx);

    let cramNote = '今日考试已自动暂停新题，集中过一遍到期题、错题与星标收藏';
    if (!cramPool.length) {
      cramPool = questions.filter((q) => Boolean(q.ex) && !usedInSubject.has(q.id)).map((q) => q.id).slice(0, 8);
      if (cramPool.length) {
        cramNote = '今日考试暂停普通新题；当前暂无错题与收藏，为你精选高频重点题速览';
      }
    }

    if (cramPool.length && subBudgetLeft >= 1) {
      const picked = pickByTimeBudget(meta.id, cramPool, qMap, subBudgetLeft, avgSecCache, 1, 20);
      picked.ids.forEach((id) => {
        usedInSubject.add(id);
        scheduledItemKeys.add(`${meta.id}:${id}`);
      });
      generated.push({
        id: `task-${todayKey}-${meta.id}-examday`,
        stage: 'exam_cram',
        stageLabel: '考前急救',
        subjectId: meta.id,
        subjectName: meta.shortName,
        title: `${meta.shortName} · 今日考试急救复习（${picked.ids.length} 题）`,
        reason: cramNote,
        priority: item.score + 20,
        estMinutes: picked.estMinutes,
        targetCount: picked.ids.length,
        doneCount: 0,
        completedIds: [],
        extraCount: 0,
        queueIds: picked.ids,
        status: 'pending'
      });
      subBudgetLeft = Math.max(0, subBudgetLeft - picked.estMinutes);
      totalUsed += picked.estMinutes;
    }
  } else {
    // Priority B: Due SRS review (ONLY genuinely due items, NEVER un-due freshly corrected wrongs!)
    const duePool = buckets.dueAllIds.filter((id) => !usedInSubject.has(id));
    if (duePool.length > 0 && subBudgetLeft >= 3) {
      const revBudget = Math.min(subBudgetLeft, Math.max(3, Math.round(subBudgetLeft * 0.5)));
      const picked = pickByTimeBudget(meta.id, duePool, qMap, revBudget, avgSecCache, 1, 18);
      picked.ids.forEach((id) => {
        usedInSubject.add(id);
        scheduledItemKeys.add(`${meta.id}:${id}`);
      });
      generated.push({
        id: `task-${todayKey}-${meta.id}-due`,
        stage: 'due_review',
        stageLabel: '到期复习',
        subjectId: meta.id,
        subjectName: meta.shortName,
        title: `${meta.shortName} · 到期间隔复习（${picked.ids.length} 题）`,
        reason: `${reason}；按遗忘曲线优先巩固已到期题目（未到期错题暂不打扰）`,
        priority: item.score + 10,
        estMinutes: picked.estMinutes,
        targetCount: picked.ids.length,
        doneCount: 0,
        completedIds: [],
        extraCount: 0,
        queueIds: picked.ids,
        status: 'pending'
      });
      subBudgetLeft = Math.max(0, subBudgetLeft - picked.estMinutes);
      totalUsed += picked.estMinutes;
    }

    // Priority C: Weak chapter / new study (prioritize user-marked weakChapters or weakestCh)
    if (subBudgetLeft >= 3) {
      const weakSet = new Set(subCfg.weakChapters || []);
      if (weakestCh) weakSet.add(weakestCh.ch);

      const preferredUnseen = [];
      const otherUnseen = [];
      for (const id of buckets.unseenIds) {
        if (usedInSubject.has(id)) continue;
        const q = qMap.get(id);
        if (q && weakSet.has(q.ch)) preferredUnseen.push(id);
        else otherUnseen.push(id);
      }

      const newPool = [...preferredUnseen, ...otherUnseen];
      if (newPool.length > 0) {
        const cardReserve = buckets.dueCardIds.length > 0 && subBudgetLeft >= 7 ? 3 : 0;
        const studyBudget = Math.max(2, subBudgetLeft - cardReserve);
        const picked = pickByTimeBudget(meta.id, newPool, qMap, studyBudget, avgSecCache, 1, 18);
        picked.ids.forEach((id) => {
          usedInSubject.add(id);
          scheduledItemKeys.add(`${meta.id}:${id}`);
        });
        const focusLabel = weakestCh && preferredUnseen.length > 0 ? `（优先 ${weakestCh.code}）` : '';
        generated.push({
          id: `task-${todayKey}-${meta.id}-new`,
          stage: 'new_study',
          stageLabel: '新题推进',
          subjectId: meta.id,
          subjectName: meta.shortName,
          title: `${meta.shortName} · 新题学习${focusLabel}（${picked.ids.length} 题）`,
          reason: `${reason}；按本科题型实际耗时估算约 ${picked.estMinutes} 分钟`,
          priority: item.score,
          estMinutes: picked.estMinutes,
          targetCount: picked.ids.length,
          doneCount: 0,
          completedIds: [],
          extraCount: 0,
          queueIds: picked.ids,
          status: 'pending'
        });
        subBudgetLeft = Math.max(0, subBudgetLeft - picked.estMinutes);
        totalUsed += picked.estMinutes;
      }
    }
  }

  // Priority D: Dedicated Flashcard Stage (P0 #5 Fix: flashcards have their own independent stage!)
  const cardPool = buckets.dueCardIds.filter((id) => !usedInSubject.has(id));
  const fallbackCards =
    !cardPool.length && cards.length > 0 && subBudgetLeft >= 3 && days !== null && days <= 7
      ? cards.filter((c) => !db.stats?.[c.id]?.tries && !usedInSubject.has(c.id)).map((c) => c.id).slice(0, 6)
      : [];
  const finalCardPool = cardPool.length ? cardPool : fallbackCards;

  if (finalCardPool.length > 0 && subBudgetLeft >= 2) {
    const cardBudget = Math.min(subBudgetLeft, 6);
    const picked = pickByTimeBudget(meta.id, finalCardPool, qMap, cardBudget, avgSecCache, 1, 10);
    picked.ids.forEach((id) => {
      usedInSubject.add(id);
      scheduledItemKeys.add(`${meta.id}:${id}`);
    });
    generated.push({
      id: `task-${todayKey}-${meta.id}-cards`,
      stage: 'card_review',
      stageLabel: '闪卡记忆',
      subjectId: meta.id,
      subjectName: meta.shortName,
      title: `${meta.shortName} · ${cardPool.length ? '到期速记闪卡' : '高频公式闪卡'}（${picked.ids.length} 张）`,
      reason: '闪卡独立排程，避免被大题挤压导致公式与概念长期得不到复习',
      priority: item.score - 2,
      estMinutes: picked.estMinutes,
      targetCount: picked.ids.length,
      doneCount: 0,
      completedIds: [],
      extraCount: 0,
      isCardTask: true,
      queueIds: picked.ids,
      status: 'pending'
    });
    totalUsed += picked.estMinutes;
  }

  return { tasks: generated, usedMin: totalUsed };
}

/**
 * Generate a complete, explainable daily study plan for `targetDateKey` (today or tomorrow preview).
 */
export function generateDailyPlan({
  subjectDataMap = {},
  config = loadPlannerConfig(),
  now = new Date(),
  targetDateKey = null,
  deferredTasks = []
} = {}) {
  const todayKey = targetDateKey || getLocalDateKey(now);
  const events = loadStudyEvents();
  const avgSecCache = {};
  for (const s of SUBJECTS) {
    avgSecCache[s.id] = getAverageItemDurationSec(s.id, 'question');
  }

  const totalBudgetMin = Math.max(5, Number(config.dailyMinutes) || 45);
  const tasks = [];
  const overflowTasks = [];
  let remainingBudget = totalBudgetMin;

  // Step 0: Collect all subject DBs & detect ended/paused/out-of-scope subjects so retention excludes them
  const loadedSubjectIds = new Set(Object.keys(subjectDataMap || {}));
  const subjectDBs = {};
  const excludeSubjectIds = [];
  const examDatesSnapshot = {};
  for (const s of SUBJECTS) {
    subjectDBs[s.id] = loadSubjectDB(s.id);
    const examDate = getExamDate(s.id);
    if (loadedSubjectIds.size === 0 || loadedSubjectIds.has(s.id)) {
      examDatesSnapshot[s.id] = examDate;
    }
    const sc = config.subjects?.[s.id];
    const d = daysUntil(examDate, now);
    if ((sc && (!sc.enabled || sc.paused)) || (d !== null && d < 0) || (loadedSubjectIds.size > 0 && !loadedSubjectIds.has(s.id))) {
      excludeSubjectIds.push(s.id);
    }
  }
  const excludeSubjectSet = new Set(excludeSubjectIds);

  // Step 1: Closed-book Next-Day Retention Review (5~10 min priority if prior study exists)
  const retention = buildRetentionQueue({
    events,
    subjectDBs,
    todayKey,
    excludeSubjectIds,
    maxItems: totalBudgetMin <= 15 ? 4 : 8
  });

  const scheduledItemKeys = new Set();
  if (retention.allCandidates.length > 0) {
    const retBudget = Math.min(Math.max(4, Math.round(totalBudgetMin * 0.22)), 10, remainingBudget);
    const retItems = retention.allCandidates.slice(0, totalBudgetMin <= 15 ? 4 : 8);
    for (const r of retItems) scheduledItemKeys.add(r.key);
    const estMin = Math.max(2, Math.min(retBudget, Math.round(retItems.length * 1.1)));
    const initCompletedIds = retItems.filter((r) => r.completedToday).map((r) => r.key);
    const initDoneCount = initCompletedIds.length;
    tasks.push({
      id: `task-${todayKey}-retention`,
      stage: 'retention',
      stageLabel: '闭卷隔日复测',
      subjectId: retItems.length === 1 ? retItems[0].subjectId : 'multi',
      subjectName: retItems.length === 1 ? getSubjectMeta(retItems[0].subjectId)?.shortName || '复测' : '跨科复测',
      title: `闭卷隔日复测（${retItems.length} 题）`,
      reason: `基于 ${retention.sourceDateKey} 的错题、蒙对题与新学知识点，闭卷检验真实记忆保留率`,
      priority: 120,
      estMinutes: estMin,
      targetCount: retItems.length,
      doneCount: initDoneCount,
      completedIds: initCompletedIds,
      extraCount: 0,
      queueItems: retItems.map((r) => ({ subjectId: r.subjectId, itemId: r.itemId, itemType: r.itemType, reason: r.reason })),
      queueIds: retItems.map((r) => r.itemId),
      status: initDoneCount >= retItems.length ? 'done' : initDoneCount > 0 ? 'in_progress' : 'pending'
    });
    remainingBudget = Math.max(0, remainingBudget - estMin);
  }

  // Step 1.5: Deduplicate & schedule deferred tasks FIRST (reserving budget before selecting any new items!)
  if (Array.isArray(deferredTasks) && deferredTasks.length > 0) {
    for (const dt of deferredTasks) {
      if (!dt) continue;
      const isRetentionDeferred = dt.stage === 'retention' && Array.isArray(dt.queueItems);
      if (isRetentionDeferred) {
        const uniqueItems = [];
        for (const qi of dt.queueItems) {
          if (!qi?.subjectId || !qi?.itemId) continue;
          if (excludeSubjectSet.has(qi.subjectId)) continue;
          const key = `${qi.subjectId}:${qi.itemId}`;
          if (scheduledItemKeys.has(key)) continue;
          scheduledItemKeys.add(key);
          uniqueItems.push(qi);
        }
        if (!uniqueItems.length) continue;
        const estPerItem = 1.1;
        const maxFit = remainingBudget >= 1 ? Math.max(1, Math.floor(remainingBudget / estPerItem)) : 0;
        const fitItems = maxFit > 0 ? uniqueItems.slice(0, maxFit) : [];
        const overItems = uniqueItems.slice(fitItems.length);
        if (fitItems.length) {
          const estMin = Math.max(1, Math.min(remainingBudget, Math.round(fitItems.length * estPerItem)));
          tasks.push({
            ...dt,
            id: `task-${todayKey}-def-retention`,
            title: `闭卷隔日复测 · 改期（${fitItems.length} 题）`,
            reason: dt.reason || `由 ${dt.deferredFrom || '昨日'} 改期，优先安排`,
            estMinutes: estMin,
            targetCount: fitItems.length,
            doneCount: 0,
            completedIds: [],
            extraCount: 0,
            queueItems: fitItems,
            queueIds: fitItems.map((x) => x.itemId),
            status: 'pending',
            deferredFrom: dt.deferredFrom || null
          });
          remainingBudget = Math.max(0, remainingBudget - estMin);
        }
        if (overItems.length) {
          overflowTasks.push({
            ...dt,
            id: `overflow-${todayKey}-retention`,
            title: `闭卷隔日复测 · 超预算待排（${overItems.length} 题）`,
            reason: `超出今日 ${totalBudgetMin} 分钟预算，完成今日任务后可继续或顺延`,
            estMinutes: Math.max(1, Math.round(overItems.length * estPerItem)),
            targetCount: overItems.length,
            doneCount: 0,
            completedIds: [],
            queueItems: overItems,
            queueIds: overItems.map((x) => x.itemId),
            status: 'overflow',
            deferredFrom: dt.deferredFrom || null
          });
        }
        continue;
      }

      const sid = dt.subjectId;
      if (!sid || sid === 'multi' || excludeSubjectSet.has(sid)) continue;
      const days = daysUntil(getExamDate(sid), now);
      // On exam day (days === 0), drop deferred new_study tasks so exam day never recommends new questions
      if (days === 0 && (dt.originalStage === 'new_study' || dt.stage === 'new_study')) continue;

      const sData = subjectDataMap[sid];
      const qMap = new Map([
        ...((sData?.questions || []).map((q) => [q.id, q])),
        ...((sData?.cards || []).map((c) => [c.id, c]))
      ]);
      const db = subjectDBs[sid] || loadSubjectDB(sid);

      const dedupIds = [];
      for (const id of dt.queueIds || []) {
        if (!id) continue;
        const key = `${sid}:${id}`;
        if (scheduledItemKeys.has(key)) continue;
        if (sData && !qMap.has(id)) continue;
        // Skip items already strictly mastered in the meantime
        if (isMasteredStat(db.stats?.[id])) continue;
        dedupIds.push(id);
      }
      if (!dedupIds.length) continue;

      let fitIds = [];
      let fitMinutes = 0;
      let overflowIds = dedupIds;

      if (remainingBudget >= 1) {
        const picked = pickByTimeBudget(sid, dedupIds, qMap, remainingBudget, avgSecCache, 1, dedupIds.length);
        fitIds = picked.ids;
        fitMinutes = Math.min(remainingBudget, picked.estMinutes);
        overflowIds = dedupIds.slice(fitIds.length);
      }

      if (fitIds.length > 0) {
        fitIds.forEach((id) => scheduledItemKeys.add(`${sid}:${id}`));
        const baseStage = dt.originalStage || dt.stage || 'deferred';
        tasks.push({
          ...dt,
          id: `task-${todayKey}-def-${sid}-${baseStage}`,
          stage: baseStage,
          originalStage: baseStage,
          stageLabel: dt.stageLabel || '改期任务',
          title: `${dt.subjectName || getSubjectMeta(sid)?.shortName || sid} · 改期任务（${fitIds.length} 题）`,
          reason: dt.reason || `由 ${dt.deferredFrom || '昨日'} 改期至今日继续完成`,
          priority: Math.max(Number(dt.priority) || 50, 60),
          estMinutes: fitMinutes,
          targetCount: fitIds.length,
          doneCount: 0,
          completedIds: [],
          extraCount: 0,
          queueIds: fitIds,
          status: 'pending',
          deferredFrom: dt.deferredFrom || null
        });
        remainingBudget = Math.max(0, remainingBudget - fitMinutes);
      }

      if (overflowIds.length > 0) {
        overflowIds.forEach((id) => scheduledItemKeys.add(`${sid}:${id}`));
        const overMin = Math.max(
          1,
          Math.round(overflowIds.reduce((acc, id) => acc + estimateQuestionMinutes(sid, qMap.get(id), avgSecCache), 0))
        );
        overflowTasks.push({
          ...dt,
          id: `overflow-${todayKey}-${sid}-${dt.originalStage || dt.stage || 'def'}`,
          title: `${dt.subjectName || getSubjectMeta(sid)?.shortName || sid} · 超预算待排（${overflowIds.length} 题）`,
          reason: `超出今日 ${totalBudgetMin} 分钟预算，已暂存待排队列避免任务过载`,
          estMinutes: overMin,
          targetCount: overflowIds.length,
          doneCount: 0,
          completedIds: [],
          queueIds: overflowIds,
          status: 'overflow',
          deferredFrom: dt.deferredFrom || null
        });
      }
    }
  }

  // Step 2: Evaluate all eligible subjects
  const evaluations = SUBJECTS.map((meta) => {
    const data = subjectDataMap[meta.id] || null;
    const ev = evaluateSubjectPriority(meta, data, config, { now, todayKey, events });
    return { meta, data, ...ev };
  });

  const eligible = evaluations.filter((e) => e.eligible).sort((a, b) => b.score - a.score);
  const excluded = evaluations.filter((e) => !e.eligible).map((e) => ({
    subjectId: e.meta.id,
    name: e.meta.shortName,
    reason: e.excludedReason,
    days: e.days
  }));

  if (eligible.length > 0 && remainingBudget >= 3) {
    // Allocate remaining budget proportionally by priority score without exceeding totalBudgetMin
    const maxSubjects =
      remainingBudget <= 15 ? 1 : remainingBudget <= 30 ? 2 : remainingBudget <= 60 ? 4 : remainingBudget <= 90 ? 5 : 6;
    const activeSubjects = eligible.slice(0, maxSubjects);
    const totalScore = activeSubjects.reduce((s, x) => s + Math.max(10, x.score), 0);

    let globalBudgetLeft = remainingBudget;
    for (let idx = 0; idx < activeSubjects.length; idx++) {
      if (globalBudgetLeft < 2) break;
      const item = activeSubjects[idx];
      const isLast = idx === activeSubjects.length - 1;
      const proportional = Math.max(3, Math.floor((Math.max(10, item.score) / totalScore) * remainingBudget));
      const shareMin = isLast ? globalBudgetLeft : Math.min(proportional, globalBudgetLeft);

      const { tasks: subTasks, usedMin } = buildSubjectTasksForPlan(item, shareMin, {
        todayKey,
        now,
        avgSecCache,
        scheduledItemKeys
      });
      for (const st of subTasks) tasks.push(st);
      globalBudgetLeft = Math.max(0, globalBudgetLeft - usedMin);
    }
  }

  // Sort by priority desc (retention always first)
  tasks.sort((a, b) => b.priority - a.priority);

  const totalTargetCount = tasks.reduce((s, t) => s + t.targetCount, 0);
  const totalEstMinutes = tasks.reduce((s, t) => s + t.estMinutes, 0);

  return {
    dateKey: todayKey,
    generatedAt: now.getTime(),
    updatedAt: now.getTime(),
    budgetMinutes: totalBudgetMin,
    totalEstMinutes,
    totalTargetCount,
    extraDoneCount: 0,
    tasks,
    overflowTasks,
    excluded,
    examDatesSnapshot,
    plannedSubjectIds: [...loadedSubjectIds].sort(),
    allCompleted: isPlanAllCompleted(tasks),
    noWorkReason:
      tasks.length === 0
        ? eligible.length === 0
          ? '当前没有需要自动安排的课程（全部已掌握、暂停或考试已结束），你仍可进入任意科目自由加练。'
          : '今日暂无待推进题目，可进入模拟考试或错题本自由加练。'
        : null
  };
}

function recomputePlanTotals(plan) {
  const tasks = Array.isArray(plan.tasks) ? plan.tasks : [];
  plan.totalTargetCount = tasks.reduce((s, t) => s + (t.targetCount || 0), 0);
  plan.totalEstMinutes = tasks.reduce((s, t) => s + (t.estMinutes || 0), 0);
  plan.allCompleted = isPlanAllCompleted(tasks);
  return plan;
}

/**
 * Reconcile a pinned today plan when any subject's authoritative exam date has changed.
 * Only revises unfinished tasks of affected subjects; preserves all completed progress
 * and leaves unaffected subjects untouched.
 */
function reconcilePlanForExamDateChanges(plan, { subjectDataMap = {}, config = loadPlannerConfig(), now = new Date() } = {}) {
  if (!plan || !Array.isArray(plan.tasks)) return { plan, changed: false };
  const todayKey = plan.dateKey || getLocalDateKey(now);
  const snapshot = plan.examDatesSnapshot && typeof plan.examDatesSnapshot === 'object' ? { ...plan.examDatesSnapshot } : {};

  const subjectIdsToCheck = new Set([
    ...Object.keys(subjectDataMap || {}),
    ...plan.tasks.map((t) => t.subjectId).filter((sid) => sid && sid !== 'multi'),
    ...(plan.excluded || []).map((e) => e.subjectId).filter(Boolean)
  ]);

  const affected = [];
  for (const sid of subjectIdsToCheck) {
    const curDate = getExamDate(sid);
    const curDays = daysUntil(curDate, now);
    const prevDate = Object.prototype.hasOwnProperty.call(snapshot, sid) ? snapshot[sid] : undefined;
    const hasUnfinishedNew = plan.tasks.some(
      (t) => t.subjectId === sid && t.stage === 'new_study' && t.status !== 'done' && t.status !== 'deferred'
    );
    const hasUnfinishedAny = plan.tasks.some(
      (t) => t.subjectId === sid && t.stage !== 'retention' && t.status !== 'done' && t.status !== 'deferred'
    );
    const dateChanged = prevDate !== curDate;
    const examDayViolation = curDays === 0 && hasUnfinishedNew;
    const pastExamViolation = curDays !== null && curDays < 0 && hasUnfinishedAny;

    if (dateChanged || examDayViolation || pastExamViolation) {
      affected.push({ sid, curDate, curDays });
    }
  }

  if (!affected.length) return { plan, changed: false };

  const events = loadStudyEvents();
  const avgSecCache = {};
  for (const s of SUBJECTS) {
    avgSecCache[s.id] = getAverageItemDurationSec(s.id, 'question');
  }

  let nextTasks = [...plan.tasks];
  let nextExcluded = Array.isArray(plan.excluded) ? [...plan.excluded] : [];

  for (const { sid, curDate, curDays } of affected) {
    snapshot[sid] = curDate;
    let freedMin = 0;

    // Preserve completed work; freeze partial progress; remove unfinished zero-progress tasks for `sid`
    const keptTasks = [];
    for (const t of nextTasks) {
      if (t.subjectId !== sid || t.stage === 'retention' || t.status === 'done' || t.status === 'deferred') {
        keptTasks.push(t);
        continue;
      }
      const doneCnt = Math.min(t.targetCount || 0, t.doneCount || 0);
      if (doneCnt > 0) {
        const doneTokens = new Set(t.completedIds || []);
        const doneIds = (t.queueIds || []).filter((id) => doneTokens.has(`${sid}:${id}`));
        const preservedIds = doneIds.length ? doneIds : (t.queueIds || []).slice(0, doneCnt);
        const remRatio = t.targetCount > 0 ? Math.max(0, (t.targetCount - doneCnt) / t.targetCount) : 0;
        freedMin += Math.round((t.estMinutes || 0) * remRatio);
        keptTasks.push({
          ...t,
          targetCount: doneCnt,
          doneCount: doneCnt,
          queueIds: preservedIds,
          estMinutes: Math.max(1, Math.round((t.estMinutes || 1) * (1 - remRatio))),
          status: 'done'
        });
      } else {
        freedMin += t.estMinutes || 0;
      }
    }
    nextTasks = keptTasks;
    nextExcluded = nextExcluded.filter((e) => e.subjectId !== sid);

    const meta = getSubjectMeta(sid);
    const data = subjectDataMap[sid] || null;
    if (!meta) continue;

    if (curDays !== null && curDays < 0) {
      nextExcluded.push({
        subjectId: sid,
        name: meta.shortName,
        reason: '考试已结束（已退出自动冲刺，可手动学习）',
        days: curDays
      });
      continue;
    }

    if (data) {
      const ev = evaluateSubjectPriority(meta, data, config, { now, todayKey, events });
      if (!ev.eligible) {
        nextExcluded.push({
          subjectId: sid,
          name: meta.shortName,
          reason: ev.excludedReason,
          days: ev.days
        });
      } else {
        const usedNow = nextTasks.reduce((s, t) => s + (t.estMinutes || 0), 0);
        const budgetForSub = Math.max(
          freedMin,
          Math.min(Math.max(5, (plan.budgetMinutes || 45) - usedNow), Math.max(8, Math.round((plan.budgetMinutes || 45) / 3)))
        );
        if (budgetForSub >= 2) {
          const scheduledItemKeys = new Set();
          for (const t of nextTasks) {
            if (t.stage === 'retention' && Array.isArray(t.queueItems)) {
              t.queueItems.forEach((qi) => scheduledItemKeys.add(`${qi.subjectId}:${qi.itemId}`));
            } else if (t.subjectId && Array.isArray(t.queueIds)) {
              t.queueIds.forEach((id) => scheduledItemKeys.add(`${t.subjectId}:${id}`));
            }
          }
          const { tasks: replacementTasks } = buildSubjectTasksForPlan({ meta, data, ...ev }, budgetForSub, {
            todayKey,
            now,
            avgSecCache,
            scheduledItemKeys
          });
          nextTasks.push(...replacementTasks);
        }
      }
    }
  }

  nextTasks.sort((a, b) => (b.priority || 0) - (a.priority || 0));
  plan.tasks = nextTasks;
  plan.excluded = nextExcluded;
  plan.examDatesSnapshot = snapshot;
  recomputePlanTotals(plan);
  return { plan, changed: true };
}

/**
 * Immediately prune/mark stale unfinished tasks across all saved today plans
 * when a subject's exam date is changed from Lobby / Settings / Sprint Planner.
 */
export function reconcileExamDateAcrossSavedPlans(subjectId, now = new Date()) {
  if (!subjectId) return;
  const todayKey = getLocalDateKey(now);
  const curDate = getExamDate(subjectId);
  const curDays = daysUntil(curDate, now);
  const scopes = listSavedDailyPlanScopes();

  for (const sc of scopes) {
    const plan = loadSavedDailyPlan(sc);
    if (!plan || plan.dateKey !== todayKey || !Array.isArray(plan.tasks)) continue;

    // Clear snapshot entry so next getOrCreateTodayPlan with full subjectDataMap reconciles completely
    plan.examDatesSnapshot = plan.examDatesSnapshot && typeof plan.examDatesSnapshot === 'object' ? { ...plan.examDatesSnapshot } : {};
    delete plan.examDatesSnapshot[subjectId];

    // Immediately prune obvious violations (exam day new_study, past exam unfinished tasks) while keeping completed work
    const nextTasks = [];
    for (const t of plan.tasks) {
      if (t.subjectId !== subjectId || t.stage === 'retention' || t.status === 'done' || t.status === 'deferred') {
        nextTasks.push(t);
        continue;
      }
      const violateExamDay = curDays === 0 && t.stage === 'new_study';
      const violatePastExam = curDays !== null && curDays < 0;
      if (!violateExamDay && !violatePastExam) {
        nextTasks.push(t);
        continue;
      }
      const doneCnt = Math.min(t.targetCount || 0, t.doneCount || 0);
      if (doneCnt > 0) {
        const doneTokens = new Set(t.completedIds || []);
        const doneIds = (t.queueIds || []).filter((id) => doneTokens.has(`${subjectId}:${id}`));
        nextTasks.push({
          ...t,
          targetCount: doneCnt,
          doneCount: doneCnt,
          queueIds: doneIds.length ? doneIds : (t.queueIds || []).slice(0, doneCnt),
          status: 'done'
        });
      }
    }
    plan.tasks = nextTasks;
    recomputePlanTotals(plan);
    saveDailyPlan(plan, sc);
  }
}

/**
 * Get today's pinned daily plan (loads saved plan for today, or generates & pins it once).
 * Never auto-regenerates when tasks are completed; only regenerates on new calendar day
 * or explicit `forceRegenerate: true`, and reconciles affected subjects if exam dates changed.
 */
export function getOrCreateTodayPlan({ subjectDataMap = {}, forceRegenerate = false, now = new Date(), scopeId = null } = {}) {
  const todayKey = getLocalDateKey(now);
  const saved = loadSavedDailyPlan(scopeId);
  const loadedKeys = Object.keys(subjectDataMap || {}).sort();

  if (!forceRegenerate && saved && saved.dateKey === todayKey && Array.isArray(saved.tasks)) {
    // Guard against legacy partial single-subject plans poisoning a multi-subject college scope
    const wasPartialScope =
      loadedKeys.length > 1 &&
      Array.isArray(saved.plannedSubjectIds) &&
      saved.plannedSubjectIds.length === 1 &&
      loadedKeys.some((k) => !saved.plannedSubjectIds.includes(k)) &&
      saved.tasks.every((t) => (t.doneCount || 0) === 0 && t.status !== 'deferred');

    if (!wasPartialScope) {
      const { changed } = reconcilePlanForExamDateChanges(saved, {
        subjectDataMap,
        config: loadPlannerConfig(),
        now
      });
      saved.allCompleted = isPlanAllCompleted(saved.tasks);
      if (changed) saveDailyPlan(saved, scopeId);
      return saved;
    }
  }

  // Check if yesterday deferred any tasks into today
  const deferredForToday =
    saved && saved.deferredForDate === todayKey && Array.isArray(saved.deferredTasks) ? saved.deferredTasks : [];

  const fresh = generateDailyPlan({
    subjectDataMap,
    config: loadPlannerConfig(),
    now,
    targetDateKey: todayKey,
    deferredTasks: deferredForToday
  });
  fresh.scopeId = scopeId;
  saveDailyPlan(fresh, scopeId);
  return fresh;
}

function taskOwnsItem(t, subjectId, itemId) {
  if (!t) return false;
  if (!itemId) return t.subjectId === subjectId;
  if (t.stage === 'retention' && Array.isArray(t.queueItems)) {
    return t.queueItems.some((qi) => qi.subjectId === subjectId && qi.itemId === itemId);
  }
  return t.subjectId === subjectId && Array.isArray(t.queueIds) && t.queueIds.includes(itemId);
}

function applyTaskProgressToPlan(plan, { taskId, subjectId, itemId, todayKey }) {
  if (!plan || plan.dateKey !== todayKey) return null;

  let matchedTask = null;
  if (taskId) {
    const candidate = plan.tasks.find((t) => t.id === taskId);
    // Strict queue membership validation: never advance a task with a question not in its queue
    if (candidate && taskOwnsItem(candidate, subjectId, itemId)) {
      matchedTask = candidate;
    }
  }
  if (!matchedTask && subjectId && itemId) {
    matchedTask = plan.tasks.find(
      (t) =>
        t.status !== 'done' &&
        t.status !== 'deferred' &&
        taskOwnsItem(t, subjectId, itemId)
    );
  }

  if (matchedTask) {
    matchedTask.completedIds = Array.isArray(matchedTask.completedIds) ? matchedTask.completedIds : [];
    const token = itemId ? `${subjectId || ''}:${itemId}` : `anon-${Date.now()}-${Math.random()}`;
    if (!matchedTask.completedIds.includes(token)) {
      matchedTask.completedIds.push(token);
      if (matchedTask.doneCount < matchedTask.targetCount) {
        matchedTask.doneCount++;
      } else {
        matchedTask.extraCount = (matchedTask.extraCount || 0) + 1;
        plan.extraDoneCount = (plan.extraDoneCount || 0) + 1;
      }
      matchedTask.status = matchedTask.doneCount >= matchedTask.targetCount ? 'done' : 'in_progress';
    }
  } else {
    // Extra practice beyond today's pinned tasks
    plan.extraDoneCount = (plan.extraDoneCount || 0) + 1;
  }

  plan.allCompleted = isPlanAllCompleted(plan.tasks);
  return plan;
}

/**
 * Record progress on a daily plan task (or extra practice once today's goal is done).
 * Never inflates targetCount! Only counts authentic answered items (not skipped).
 */
export function markPlanTaskProgress({ taskId = null, subjectId = null, itemId = null, isCard = false, now = new Date(), scopeId = null } = {}) {
  const todayKey = getLocalDateKey(now);
  const collegeId = subjectId ? getSubjectMeta(subjectId)?.collegeId || null : null;
  const profileScope = collegeId ? getPlanScopeId(collegeId, loadUserProfile()) : null;
  const inferredScope = scopeId || profileScope || collegeId;
  const scopes = [...new Set([null, collegeId, profileScope, inferredScope])];
  let primaryResult = null;
  for (const sc of scopes) {
    const plan = loadSavedDailyPlan(sc);
    const updated = applyTaskProgressToPlan(plan, { taskId, subjectId, itemId, isCard, todayKey });
    if (updated) {
      saveDailyPlan(updated, sc);
      if (sc === inferredScope || !primaryResult) primaryResult = updated;
    }
  }
  return primaryResult;
}

export function reorderPlanTask(taskId, direction = -1, scopeId = null) {
  const plan = loadSavedDailyPlan(scopeId);
  if (!plan || !Array.isArray(plan.tasks)) return null;
  const idx = plan.tasks.findIndex((t) => t.id === taskId);
  const nextIdx = idx + direction;
  if (idx < 0 || nextIdx < 0 || nextIdx >= plan.tasks.length) return plan;
  [plan.tasks[idx], plan.tasks[nextIdx]] = [plan.tasks[nextIdx], plan.tasks[idx]];
  saveDailyPlan(plan, scopeId);
  return plan;
}

export function deferRemainingTasksToTomorrow(now = new Date(), scopeId = null) {
  const plan = loadSavedDailyPlan(scopeId);
  if (!plan || !Array.isArray(plan.tasks)) return null;
  const todayKey = getLocalDateKey(now);
  if (plan.dateKey !== todayKey) return null;
  const tomorrowKey = shiftLocalDateKey(todayKey, 1);

  const seenItemKeys = new Set();
  const remaining = [];

  // Preserve any already-deferred tasks for tomorrow if user defers incrementally
  if (plan.deferredForDate === tomorrowKey && Array.isArray(plan.deferredTasks)) {
    for (const prev of plan.deferredTasks) {
      if (!prev) continue;
      if (prev.stage === 'retention' && Array.isArray(prev.queueItems)) {
        prev.queueItems.forEach((qi) => seenItemKeys.add(`${qi.subjectId}:${qi.itemId}`));
      } else if (prev.subjectId && Array.isArray(prev.queueIds)) {
        prev.queueIds.forEach((id) => seenItemKeys.add(`${prev.subjectId}:${id}`));
      }
      remaining.push(prev);
    }
  }

  for (const t of plan.tasks) {
    if (t.status === 'pending' || t.status === 'in_progress') {
      const doneSet = new Set(t.completedIds || []);
      const remQueueItems = Array.isArray(t.queueItems)
        ? t.queueItems.filter((qi) => {
            const k = `${qi.subjectId}:${qi.itemId}`;
            if (doneSet.has(k) || seenItemKeys.has(k)) return false;
            seenItemKeys.add(k);
            return true;
          })
        : null;
      const remQueue = remQueueItems
        ? remQueueItems.map((qi) => qi.itemId)
        : Array.isArray(t.queueIds)
          ? t.queueIds.filter((id) => {
              const k = `${t.subjectId}:${id}`;
              if (doneSet.has(k) || seenItemKeys.has(k)) return false;
              seenItemKeys.add(k);
              return true;
            })
          : [];
      const remCount = remQueue.length;
      if (remCount > 0) {
        const origStage = t.originalStage || t.stage || 'new_study';
        remaining.push({
          ...t,
          id: `def-${tomorrowKey}-${t.subjectId}-${origStage}`,
          stage: origStage,
          originalStage: origStage,
          title: `${t.subjectName} · 改期任务（${remCount} 题）`,
          reason: `由 ${t.deferredFrom || todayKey} 改期至明日继续完成`,
          targetCount: remCount,
          doneCount: 0,
          completedIds: [],
          queueIds: remQueue,
          queueItems: remQueueItems,
          deferredFrom: t.deferredFrom || todayKey
        });
      }
      t.status = 'deferred';
    }
  }

  // Carry forward any today overflow tasks cleanly without duplicating item keys
  for (const ov of plan.overflowTasks || []) {
    if (!ov || !Array.isArray(ov.queueIds)) continue;
    const remQueue = ov.queueIds.filter((id) => {
      const k = `${ov.subjectId}:${id}`;
      if (seenItemKeys.has(k)) return false;
      seenItemKeys.add(k);
      return true;
    });
    if (remQueue.length > 0) {
      const origStage = ov.originalStage || ov.stage || 'new_study';
      remaining.push({
        ...ov,
        id: `def-${tomorrowKey}-${ov.subjectId}-${origStage}-ov`,
        stage: origStage,
        originalStage: origStage,
        title: `${ov.subjectName} · 改期任务（${remQueue.length} 题）`,
        reason: `由 ${ov.deferredFrom || todayKey} 超预算待排顺延至明日`,
        targetCount: remQueue.length,
        doneCount: 0,
        completedIds: [],
        queueIds: remQueue,
        deferredFrom: ov.deferredFrom || todayKey
      });
    }
  }

  plan.deferredForDate = tomorrowKey;
  plan.deferredTasks = remaining;
  // Deferred tasks are NOT completed; allCompleted is true ONLY when every task is genuinely done
  plan.allCompleted = isPlanAllCompleted(plan.tasks);
  saveDailyPlan(plan, scopeId);
  return { plan, deferredCount: remaining.length, tomorrowKey };
}

export function previewTomorrowPlan({ subjectDataMap = {}, now = new Date(), scopeId = null } = {}) {
  const tomorrowDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0, 0);
  const tomorrowKey = getLocalDateKey(tomorrowDate);
  const saved = loadSavedDailyPlan(scopeId);
  const deferred = saved && saved.deferredForDate === tomorrowKey ? saved.deferredTasks : [];
  return generateDailyPlan({
    subjectDataMap,
    config: loadPlannerConfig(),
    now: tomorrowDate,
    targetDateKey: tomorrowKey,
    deferredTasks: deferred
  });
}

/**
 * Low-Energy Minimal Task Day Switch (低状态最小任务日).
 * Shrinks today's remaining unfinished tasks into one achievable micro-task
 * (e.g. 5 items / <= 10 min) while preserving already-completed work and NOT
 * creating a punitive tomorrow backlog snowball.
 */
export function activateLowEnergyMinimalDay({ now = new Date(), scopeId = null, maxMinutes = 10, maxItems = 5 } = {}) {
  const plan = loadSavedDailyPlan(scopeId);
  const todayKey = getLocalDateKey(now);
  if (!plan || plan.dateKey !== todayKey || !Array.isArray(plan.tasks)) return null;

  const doneTasks = [];
  const pendingTasks = [];
  let originalRemaining = 0;

  for (const t of plan.tasks) {
    if (t.status === 'done') {
      doneTasks.push(t);
    } else if (t.status !== 'deferred') {
      const doneCnt = Math.min(t.targetCount || 0, t.doneCount || 0);
      const remCnt = Math.max(0, (t.targetCount || 0) - doneCnt);
      originalRemaining += remCnt;
      if (doneCnt > 0) {
        const doneTokens = new Set(t.completedIds || []);
        const doneIds = (t.queueIds || []).filter((id) => doneTokens.has(`${t.subjectId}:${id}`));
        doneTasks.push({
          ...t,
          targetCount: doneCnt,
          doneCount: doneCnt,
          queueIds: doneIds.length ? doneIds : (t.queueIds || []).slice(0, doneCnt),
          status: 'done'
        });
      }
      pendingTasks.push(t);
    }
  }

  // Pick the highest-priority pending task and trim it to <= maxItems & <= maxMinutes
  const top = pendingTasks.sort((a, b) => (b.priority || 0) - (a.priority || 0))[0] || null;
  const nextTasks = [...doneTasks];
  let keptCount = 0;

  if (top) {
    const doneSet = new Set(top.completedIds || []);
    const remQueueItems = Array.isArray(top.queueItems)
      ? top.queueItems.filter((qi) => !doneSet.has(`${qi.subjectId}:${qi.itemId}`)).slice(0, maxItems)
      : null;
    const remQueue = remQueueItems
      ? remQueueItems.map((qi) => qi.itemId)
      : Array.isArray(top.queueIds)
        ? top.queueIds.filter((id) => !doneSet.has(`${top.subjectId}:${id}`)).slice(0, maxItems)
        : [];
    keptCount = remQueue.length;
    if (keptCount > 0) {
      const estMin = Math.max(3, Math.min(maxMinutes, Math.round(keptCount * 1.4)));
      nextTasks.push({
        ...top,
        id: `task-${todayKey}-minimal-${top.subjectId}`,
        stageLabel: '最小任务日',
        title: `${top.subjectName} · 低状态最小任务（${keptCount} 题）`,
        reason: `已切换低状态最小任务日（原剩余 ${originalRemaining} 题已温和收口，不积压至明日，保住学习节奏）`,
        estMinutes: estMin,
        targetCount: keptCount,
        doneCount: 0,
        completedIds: [],
        queueIds: remQueue,
        queueItems: remQueueItems,
        status: 'pending'
      });
    }
  }

  plan.tasks = nextTasks;
  plan.overflowTasks = [];
  plan.minimalDay = true;
  plan.minimalDayOriginalRemaining = originalRemaining;
  plan.budgetMinutes = Math.min(plan.budgetMinutes || 45, maxMinutes);
  recomputePlanTotals(plan);
  saveDailyPlan(plan, scopeId);
  return { plan, shrunkFrom: originalRemaining, keptCount };
}

/**
 * 5-Minute Anti-Procrastination Quick Start ("今天不想学？先学 5 分钟").
 * Picks a low-friction mix: 1-2 short/recent wrong items + 2-3 flashcards or 1 familiar MCQ.
 */
export function buildQuickStartTask({ subjectDataMap = {}, now = new Date() } = {}) {
  const config = loadPlannerConfig();
  const candidates = [];

  // Rank active subjects by exam urgency
  const activeSubjects = SUBJECTS.filter((s) => {
    const c = config.subjects?.[s.id];
    const d = daysUntil(getExamDate(s.id), now);
    return (!c || (c.enabled && !c.paused)) && (d === null || d >= 0);
  }).sort((a, b) => {
    const da = daysUntil(getExamDate(a.id), now) ?? 999;
    const db = daysUntil(getExamDate(b.id), now) ?? 999;
    return da - db;
  });

  const poolSubjects = activeSubjects.length ? activeSubjects : SUBJECTS;

  for (const s of poolSubjects) {
    const data = subjectDataMap[s.id];
    if (!data) continue;
    const db = loadSubjectDB(s.id);
    const qs = data.questions || [];
    const cards = data.cards || [];

    // 1. Up to 2 lightweight objective wrong questions (fast win!)
    const lightWrong = qs.filter((q) => !isSubjective(q) && isWeakStat(db.stats?.[q.id])).slice(0, 2);
    for (const q of lightWrong) {
      candidates.push({ subjectId: s.id, itemId: q.id, itemType: 'question', tag: '轻量错题热身' });
    }

    // 2. Up to 3 due or unseen flashcards
    const dueC = cards.filter((c) => db.stats?.[c.id]?.due > 0 && db.stats[c.id].due <= now.getTime()).slice(0, 3);
    const pickCards = dueC.length ? dueC : cards.slice(0, 3);
    for (const c of pickCards) {
      candidates.push({ subjectId: s.id, itemId: c.id, itemType: 'card', tag: '速记闪卡热身' });
    }

    // 3. Up to 2 familiar or quick objective MCQs
    const easyObjs = qs
      .filter((q) => !isSubjective(q) && !lightWrong.includes(q) && !isMasteredStat(db.stats?.[q.id]))
      .slice(0, 2);
    for (const easyObj of easyObjs) {
      candidates.push({ subjectId: s.id, itemId: easyObj.id, itemType: 'question', tag: '轻松选择题起步' });
    }

    if (candidates.length >= 5) break;
  }

  // Pick a balanced 5-item micro-batch (single primary subject for smooth in-subject runner if possible)
  const primarySid = candidates[0]?.subjectId || poolSubjects[0].id;
  const primaryItems = candidates.filter((c) => c.subjectId === primarySid).slice(0, 5);

  return {
    id: `quick5-${Date.now()}`,
    subjectId: primarySid,
    subjectName: getSubjectMeta(primarySid)?.shortName || '快速启动',
    estMinutes: 5,
    items: primaryItems,
    queueIds: primaryItems.map((x) => x.itemId),
    summary: primaryItems.length
      ? `${getSubjectMeta(primarySid)?.shortName} · ${primaryItems.filter((x) => x.itemType === 'question').length} 道轻量题 + ${primaryItems.filter((x) => x.itemType === 'card').length} 张闪卡（约 5 分钟）`
      : '请先加载任意一门课程题库'
  };
}
