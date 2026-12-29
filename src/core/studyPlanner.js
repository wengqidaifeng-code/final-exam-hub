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
 * NEVER shrinks an individual item's real estimated duration to fake budget compliance.
 */
function pickByTimeBudget(
  subjectId,
  candidateIds,
  qMap,
  budgetMin,
  avgSecCache,
  minCount = 1,
  maxCount = 30
) {
  const picked = [];
  let usedMin = 0;
  const cap = Math.max(0, Number(budgetMin) || 0);
  const skippedTooHeavy = [];

  for (const id of candidateIds) {
    if (picked.length >= maxCount) break;
    const item = qMap.get(id);
    const est = estimateQuestionMinutes(subjectId, item, avgSecCache);
    if (usedMin + est <= cap + 0.25) {
      picked.push(id);
      usedMin += est;
    } else if (picked.length === 0) {
      // Look ahead for a lighter item that genuinely fits the remaining budget before giving up
      skippedTooHeavy.push({ id, est });
    } else if (picked.length >= minCount) {
      break;
    }
  }

  // Only allow exceeding cap if caller explicitly demands minCount >= 1 AND nothing fit AND cap >= 1
  if (picked.length === 0 && minCount >= 1 && skippedTooHeavy.length > 0 && cap >= 1) {
    skippedTooHeavy.sort((a, b) => a.est - b.est);
    picked.push(skippedTooHeavy[0].id);
    usedMin = skippedTooHeavy[0].est;
  }

  const estMinutes = picked.length > 0 ? Math.max(1, Math.round(usedMin)) : 0;
  const minItemMinutes = skippedTooHeavy.length
    ? Math.min(...skippedTooHeavy.map((x) => x.est))
    : picked.length
      ? usedMin
      : 0;
  return {
    ids: picked,
    estMinutes,
    estMinutesRaw: Number(usedMin.toFixed(2)),
    tooTight: picked.length === 0 && candidateIds.length > 0,
    minItemMinutes: Number(minItemMinutes.toFixed(2))
  };
}

export function estimateItemsMinutes(subjectId, itemIds = [], subjectData = null, avgSecCache = {}) {
  if (!Array.isArray(itemIds) || !itemIds.length) return { estMinutes: 0, estMinutesRaw: 0 };
  const qMap = new Map([
    ...((subjectData?.questions || []).map((q) => [q.id, q])),
    ...((subjectData?.cards || []).map((c) => [c.id, c]))
  ]);
  let raw = 0;
  for (const id of itemIds) {
    raw += estimateQuestionMinutes(subjectId, qMap.get(id), avgSecCache);
  }
  return { estMinutes: Math.max(1, Math.round(raw)), estMinutesRaw: Number(raw.toFixed(2)) };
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
      const picked = pickByTimeBudget(meta.id, cramPool, qMap, subBudgetLeft, avgSecCache, 0, 20);
      if (picked.ids.length > 0) {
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
          estMinutesRaw: picked.estMinutesRaw,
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
  } else {
    // Priority B: Due SRS review (ONLY genuinely due items, NEVER un-due freshly corrected wrongs!)
    const duePool = buckets.dueAllIds.filter((id) => !usedInSubject.has(id));
    if (duePool.length > 0 && subBudgetLeft >= 2) {
      const revBudget = Math.min(subBudgetLeft, Math.max(3, Math.round(subBudgetLeft * 0.5)));
      const picked = pickByTimeBudget(meta.id, duePool, qMap, revBudget, avgSecCache, 0, 18);
      if (picked.ids.length > 0) {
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
          estMinutesRaw: picked.estMinutesRaw,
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

    // Priority C: Weak chapter / new study (prioritize user-marked weakChapters or weakestCh)
    if (subBudgetLeft >= 2) {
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
        const studyBudget = Math.max(1, subBudgetLeft - cardReserve);
        const picked = pickByTimeBudget(meta.id, newPool, qMap, studyBudget, avgSecCache, 0, 18);
        if (picked.ids.length > 0) {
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
            estMinutesRaw: picked.estMinutesRaw,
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
  }

  // Priority D: Dedicated Flashcard Stage (P0 #5 Fix: flashcards have their own independent stage!)
  const cardPool = buckets.dueCardIds.filter((id) => !usedInSubject.has(id));
  const fallbackCards =
    !cardPool.length && cards.length > 0 && subBudgetLeft >= 2 && days !== null && days <= 7
      ? cards.filter((c) => !db.stats?.[c.id]?.tries && !usedInSubject.has(c.id)).map((c) => c.id).slice(0, 6)
      : [];
  const finalCardPool = cardPool.length ? cardPool : fallbackCards;

  if (finalCardPool.length > 0 && subBudgetLeft >= 2) {
    const cardBudget = Math.min(subBudgetLeft, 6);
    const picked = pickByTimeBudget(meta.id, finalCardPool, qMap, cardBudget, avgSecCache, 0, 10);
    if (picked.ids.length > 0) {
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
        estMinutesRaw: picked.estMinutesRaw,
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
  deferredTasks = [],
  scopedSubjectIds = null,
  failedSubjectIds = []
} = {}) {
  const todayKey = targetDateKey || getLocalDateKey(now);
  const events = loadStudyEvents();
  const avgSecCache = {};
  for (const s of SUBJECTS) {
    avgSecCache[s.id] = getAverageItemDurationSec(s.id, 'question');
  }

  const defaultDailyMinutes = Math.max(5, Number(config.dailyMinutes) || 45);
  const totalBudgetMin = defaultDailyMinutes;
  const tasks = [];
  const overflowTasks = [];
  let remainingBudget = totalBudgetMin;

  // Step 0: Strictly determine in-scope subjects so unrelated colleges/majors NEVER show "题库尚未加载"
  const loadedSubjectIds = new Set(Object.keys(subjectDataMap || {}));
  const failedSet = new Set(failedSubjectIds || []);
  const activeScopeIds = new Set(
    Array.isArray(scopedSubjectIds) && scopedSubjectIds.length
      ? scopedSubjectIds
      : loadedSubjectIds.size > 0
        ? [...loadedSubjectIds, ...failedSet]
        : SUBJECTS.map((s) => s.id)
  );
  const scopedSubjectMetas = SUBJECTS.filter((s) => activeScopeIds.has(s.id));

  const subjectDBs = {};
  const excludeSubjectIds = [];
  const examDatesSnapshot = {};
  for (const s of SUBJECTS) {
    subjectDBs[s.id] = loadSubjectDB(s.id);
    const examDate = getExamDate(s.id);
    if (activeScopeIds.has(s.id)) {
      examDatesSnapshot[s.id] = examDate;
    }
    const sc = config.subjects?.[s.id];
    const d = daysUntil(examDate, now);
    if (!activeScopeIds.has(s.id) || (sc && (!sc.enabled || sc.paused)) || (d !== null && d < 0)) {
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

  // Step 2: Evaluate ONLY in-scope subjects (never leak unrelated colleges/majors as "题库尚未加载")
  const evaluations = scopedSubjectMetas.map((meta) => {
    const data = subjectDataMap[meta.id] || null;
    if (!data && failedSet.has(meta.id)) {
      return {
        meta,
        data: null,
        eligible: false,
        excludedReason: '题库加载失败，可重试加载',
        loadFailed: true,
        days: daysUntil(getExamDate(meta.id), now)
      };
    }
    const ev = evaluateSubjectPriority(meta, data, config, { now, todayKey, events });
    return { meta, data, ...ev, loadFailed: false };
  });

  const eligible = evaluations.filter((e) => e.eligible).sort((a, b) => b.score - a.score);
  const excluded = evaluations.filter((e) => !e.eligible).map((e) => ({
    subjectId: e.meta.id,
    name: e.meta.shortName,
    reason: e.excludedReason,
    loadFailed: Boolean(e.loadFailed),
    days: e.days
  }));

  if (eligible.length > 0 && remainingBudget >= 2) {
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

  const plan = {
    dateKey: todayKey,
    generatedAt: now.getTime(),
    updatedAt: now.getTime(),
    defaultDailyMinutes,
    budgetMinutes: totalBudgetMin,
    todayBudgetMode: 'total',
    totalEstMinutes: 0,
    completedEstMinutes: 0,
    remainingEstMinutes: 0,
    totalTargetCount: 0,
    remainingTargetCount: 0,
    extraDoneCount: 0,
    tasks,
    overflowTasks,
    budgetTradeoffs: [],
    excluded,
    examDatesSnapshot,
    plannedSubjectIds: [...activeScopeIds].sort(),
    allCompleted: false,
    replanReason: 'initial_generate',
    noWorkReason:
      tasks.length === 0
        ? eligible.length === 0
          ? '当前没有需要自动安排的课程（全部已掌握、暂停或考试已结束），你仍可进入任意科目自由加练。'
          : '今日暂无待推进题目，可进入模拟考试或错题本自由加练。'
        : null
  };
  return recomputePlanTotals(plan);
}

export function recomputePlanTotals(plan) {
  const tasks = Array.isArray(plan.tasks) ? plan.tasks : [];
  let totalTargetCount = 0;
  let remainingTargetCount = 0;
  let totalEstMinutes = 0;
  let completedEstMinutes = 0;
  let remainingEstMinutes = 0;

  for (const t of tasks) {
    const target = Math.max(0, Number(t.targetCount) || 0);
    const done = Math.min(target, Math.max(0, Number(t.doneCount) || 0));
    const rem = Math.max(0, target - done);
    const est = Math.max(0, Number(t.estMinutes) || 0);

    totalTargetCount += target;
    if (t.status === 'deferred') {
      continue;
    }
    totalEstMinutes += est;
    if (t.status === 'done' || rem === 0) {
      completedEstMinutes += est;
    } else if (done > 0 && target > 0) {
      const doneEst = Math.min(est, Math.round((est * done) / target));
      const remEst = Math.max(1, est - doneEst);
      completedEstMinutes += doneEst;
      remainingEstMinutes += remEst;
      remainingTargetCount += rem;
    } else {
      remainingEstMinutes += est;
      remainingTargetCount += rem;
    }
  }

  plan.totalTargetCount = totalTargetCount;
  plan.remainingTargetCount = remainingTargetCount;
  plan.totalEstMinutes = totalEstMinutes;
  plan.completedEstMinutes = completedEstMinutes;
  plan.remainingEstMinutes = remainingEstMinutes;
  plan.allCompleted = isPlanAllCompleted(tasks);
  return plan;
}

/**
 * Reconcile a pinned today plan when any subject's authoritative exam date has changed.
 * Guarantees:
 * - Preserves all completed work, active drafts, deferred tasks, locked tasks & manual order.
 * - Reallocates ONLY across unstarted tasks within `plan.budgetMinutes` — NEVER silently
 *   pushes totalEstMinutes above budget!
 * - Records explicit `budgetTradeoffs` & `overflowTasks` when lower-priority unstarted tasks
 *   are swapped out or trimmed so the student sees what changed and can choose.
 */
function reconcilePlanForExamDateChanges(
  plan,
  { subjectDataMap = {}, config = loadPlannerConfig(), now = new Date(), scopedSubjectIds = null } = {}
) {
  if (!plan || !Array.isArray(plan.tasks)) return { plan, changed: false };
  const todayKey = plan.dateKey || getLocalDateKey(now);
  const snapshot = plan.examDatesSnapshot && typeof plan.examDatesSnapshot === 'object' ? { ...plan.examDatesSnapshot } : {};

  const activeScopeIds = new Set(
    Array.isArray(scopedSubjectIds) && scopedSubjectIds.length
      ? scopedSubjectIds
      : Object.keys(subjectDataMap || {}).length > 0
        ? Object.keys(subjectDataMap)
        : plan.plannedSubjectIds || []
  );

  const subjectIdsToCheck = new Set([
    ...activeScopeIds,
    ...plan.tasks.map((t) => t.subjectId).filter((sid) => sid && sid !== 'multi' && (!activeScopeIds.size || activeScopeIds.has(sid))),
    ...(plan.excluded || []).map((e) => e.subjectId).filter((sid) => sid && (!activeScopeIds.size || activeScopeIds.has(sid)))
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

  const affectedIds = new Set(affected.map((a) => a.sid));
  for (const { sid, curDate } of affected) {
    snapshot[sid] = curDate;
  }

  // Separate fixed/preserved tasks from re-allocatable unstarted tasks
  const preservedTasks = [];
  const previousUnstarted = [];

  for (const t of plan.tasks) {
    const isFixed =
      t.stage === 'retention' ||
      t.status === 'done' ||
      t.status === 'deferred' ||
      t.locked === true ||
      ((t.doneCount || 0) > 0 && !affectedIds.has(t.subjectId));

    if (isFixed) {
      preservedTasks.push(t);
      continue;
    }

    const doneCnt = Math.min(t.targetCount || 0, t.doneCount || 0);
    if (doneCnt > 0) {
      // Affected subject had partial progress: freeze completed portion with accurate scaled estimate
      const sid = t.subjectId;
      const doneTokens = new Set(t.completedIds || []);
      const doneIds = (t.queueIds || []).filter((id) => doneTokens.has(`${sid}:${id}`));
      const preservedIds = doneIds.length ? doneIds : (t.queueIds || []).slice(0, doneCnt);
      const scaledEst = subjectDataMap[sid]
        ? estimateItemsMinutes(sid, preservedIds, subjectDataMap[sid], avgSecCache).estMinutes
        : Math.max(1, Math.round((t.estMinutes || 1) * (doneCnt / Math.max(1, t.targetCount || 1))));
      preservedTasks.push({
        ...t,
        targetCount: doneCnt,
        doneCount: doneCnt,
        queueIds: preservedIds,
        estMinutes: scaledEst,
        status: 'done'
      });
    } else {
      previousUnstarted.push(t);
    }
  }

  const scheduledItemKeys = new Set();
  for (const t of preservedTasks) {
    if (t.stage === 'retention' && Array.isArray(t.queueItems)) {
      t.queueItems.forEach((qi) => scheduledItemKeys.add(`${qi.subjectId}:${qi.itemId}`));
    } else if (t.subjectId && Array.isArray(t.queueIds)) {
      t.queueIds.forEach((id) => scheduledItemKeys.add(`${t.subjectId}:${id}`));
    }
  }

  const budgetCap = Math.max(5, Number(plan.budgetMinutes) || Number(config.dailyMinutes) || 45);
  const fixedUsedMin = preservedTasks.reduce((s, t) => s + (t.status === 'deferred' ? 0 : t.estMinutes || 0), 0);
  let remainingBudget = Math.max(0, budgetCap - fixedUsedMin);

  // Re-evaluate all in-scope subjects under updated exam dates
  const candidateMetas = SUBJECTS.filter((m) => activeScopeIds.has(m.id));
  const evaluations = candidateMetas.map((meta) => {
    const data = subjectDataMap[meta.id] || null;
    const ev = evaluateSubjectPriority(meta, data, config, { now, todayKey, events });
    return { meta, data, ...ev };
  });

  const eligible = evaluations.filter((e) => e.eligible).sort((a, b) => b.score - a.score);
  const nextExcluded = evaluations
    .filter((e) => !e.eligible)
    .map((e) => ({
      subjectId: e.meta.id,
      name: e.meta.shortName,
      reason: e.excludedReason,
      days: e.days
    }));

  const newUnstartedTasks = [];
  const budgetTradeoffs = [];
  const nextOverflow = [];

  if (eligible.length > 0 && remainingBudget >= 2) {
    const maxSubjects =
      remainingBudget <= 15 ? 1 : remainingBudget <= 30 ? 2 : remainingBudget <= 60 ? 4 : remainingBudget <= 90 ? 5 : 6;
    const activeSubjects = eligible.slice(0, maxSubjects);
    const totalScore = activeSubjects.reduce((s, x) => s + Math.max(10, x.score), 0);

    let budgetLeft = remainingBudget;
    for (let idx = 0; idx < activeSubjects.length; idx++) {
      if (budgetLeft < 2) break;
      const item = activeSubjects[idx];
      const isLast = idx === activeSubjects.length - 1;
      const proportional = Math.max(3, Math.floor((Math.max(10, item.score) / totalScore) * remainingBudget));
      const shareMin = isLast ? budgetLeft : Math.min(proportional, budgetLeft);

      const { tasks: subTasks, usedMin } = buildSubjectTasksForPlan(item, shareMin, {
        todayKey,
        now,
        avgSecCache,
        scheduledItemKeys
      });
      for (const st of subTasks) newUnstartedTasks.push(st);
      budgetLeft = Math.max(0, budgetLeft - usedMin);
    }

    // Track eligible subjects that didn't fit in today's budget as explicit tradeoffs/candidates
    const scheduledSubIds = new Set([...preservedTasks, ...newUnstartedTasks].map((t) => t.subjectId));
    for (const prevTask of previousUnstarted) {
      const stillPresent = newUnstartedTasks.find(
        (nt) => nt.subjectId === prevTask.subjectId && nt.stage === prevTask.stage
      );
      if (!stillPresent && !scheduledSubIds.has(prevTask.subjectId)) {
        const isPast = nextExcluded.some((e) => e.subjectId === prevTask.subjectId);
        if (!isPast) {
          budgetTradeoffs.push({
            subjectId: prevTask.subjectId,
            subjectName: prevTask.subjectName,
            action: 'deferred_out',
            freedMinutes: prevTask.estMinutes || 0,
            title: prevTask.title,
            reason: `考期更新后为高优先级科目腾出预算，原「${prevTask.subjectName}」（约 ${prevTask.estMinutes} 分钟）暂移至备选`
          });
          nextOverflow.push({
            ...prevTask,
            id: `overflow-${todayKey}-${prevTask.subjectId}-${prevTask.stage || 'swap'}`,
            status: 'overflow',
            reason: `因考期调整超出今日 ${budgetCap} 分钟预算，可手动加练或顺延明日`
          });
        }
      } else if (stillPresent && (stillPresent.estMinutes || 0) < (prevTask.estMinutes || 0)) {
        const diff = (prevTask.estMinutes || 0) - (stillPresent.estMinutes || 0);
        budgetTradeoffs.push({
          subjectId: prevTask.subjectId,
          subjectName: prevTask.subjectName,
          action: 'trimmed',
          freedMinutes: diff,
          title: prevTask.title,
          reason: `从未开始的「${prevTask.subjectName}」调出 ${diff} 分钟给考期更近的科目，今日总时长不突破 ${budgetCap} 分钟`
        });
      }
    }
  } else if (previousUnstarted.length > 0 && remainingBudget < 2) {
    for (const prevTask of previousUnstarted) {
      budgetTradeoffs.push({
        subjectId: prevTask.subjectId,
        subjectName: prevTask.subjectName,
        action: 'deferred_out',
        freedMinutes: prevTask.estMinutes || 0,
        title: prevTask.title,
        reason: `今日预算 ${budgetCap} 分钟已占满，未开始任务移至待选队列`
      });
    }
  }

  const nextTasks = [...preservedTasks, ...newUnstartedTasks];
  // Keep user manual order for tasks that had explicit manualOrder, otherwise sort by priority desc
  nextTasks.sort((a, b) => {
    if (a.manualOrder != null && b.manualOrder != null) return a.manualOrder - b.manualOrder;
    return (b.priority || 0) - (a.priority || 0);
  });

  plan.tasks = nextTasks;
  plan.excluded = nextExcluded;
  plan.budgetTradeoffs = budgetTradeoffs;
  if (nextOverflow.length) {
    plan.overflowTasks = nextOverflow;
  }
  plan.examDatesSnapshot = snapshot;
  plan.replanReason = 'exam_date_change';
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
export function getOrCreateTodayPlan({
  subjectDataMap = {},
  forceRegenerate = false,
  now = new Date(),
  scopeId = null,
  scopedSubjectIds = null,
  failedSubjectIds = []
} = {}) {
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
        now,
        scopedSubjectIds
      });
      recomputePlanTotals(saved);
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
    deferredTasks: deferredForToday,
    scopedSubjectIds,
    failedSubjectIds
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

  recomputePlanTotals(plan);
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
  plan.tasks.forEach((t, i) => {
    t.manualOrder = i;
  });
  saveDailyPlan(plan, scopeId);
  return plan;
}

/**
 * Adjust TODAY's budget explicitly ("全天共 X 分钟" or "从现在起还有 X 分钟")
 * without mutating the user's default daily budget (`plannerConfig.dailyMinutes`).
 * Preserves all completed work, active drafts, deferred tasks, and trims unstarted tasks cleanly.
 */
export function applyTodayBudgetOverride({
  scopeId = null,
  minutes = 15,
  mode = 'remaining', // 'total' | 'remaining'
  usedEffectiveMin = 0,
  subjectDataMap = {},
  now = new Date()
} = {}) {
  const plan = loadSavedDailyPlan(scopeId);
  const todayKey = getLocalDateKey(now);
  if (!plan || plan.dateKey !== todayKey || !Array.isArray(plan.tasks)) return null;

  const cleanMin = Math.max(2, Math.min(360, Math.round(Number(minutes) || 15)));
  const remainingCap = mode === 'remaining' ? cleanMin : Math.max(0, cleanMin - Math.max(0, Math.round(usedEffectiveMin)));
  const totalCap = mode === 'remaining' ? Math.max(0, Math.round(usedEffectiveMin)) + cleanMin : cleanMin;

  const avgSecCache = {};
  for (const s of SUBJECTS) {
    avgSecCache[s.id] = getAverageItemDurationSec(s.id, 'question');
  }

  const kept = [];
  const tradeoffs = [];
  let budgetLeft = remainingCap;

  for (const t of plan.tasks) {
    if (t.status === 'done' || t.status === 'deferred') {
      kept.push(t);
      continue;
    }

    const doneCnt = Math.min(t.targetCount || 0, t.doneCount || 0);
    const doneSet = new Set(t.completedIds || []);
    const sData = t.subjectId && t.subjectId !== 'multi' ? subjectDataMap[t.subjectId] : null;
    const qMap = new Map([
      ...((sData?.questions || []).map((q) => [q.id, q])),
      ...((sData?.cards || []).map((c) => [c.id, c]))
    ]);

    if (doneCnt > 0) {
      const doneIds = (t.queueIds || []).filter((id) => doneSet.has(`${t.subjectId}:${id}`));
      const preservedIds = doneIds.length ? doneIds : (t.queueIds || []).slice(0, doneCnt);
      const doneEst = sData
        ? estimateItemsMinutes(t.subjectId, preservedIds, sData, avgSecCache).estMinutes
        : Math.max(1, Math.round((t.estMinutes || 1) * (doneCnt / Math.max(1, t.targetCount || 1))));
      kept.push({
        ...t,
        targetCount: doneCnt,
        doneCount: doneCnt,
        queueIds: preservedIds,
        estMinutes: doneEst,
        status: 'done'
      });
    }

    const remQueue = (t.queueIds || []).filter((id) => !doneSet.has(`${t.subjectId}:${id}`));
    if (!remQueue.length) continue;

    if (budgetLeft < 1) {
      tradeoffs.push({
        subjectId: t.subjectId,
        subjectName: t.subjectName,
        action: 'deferred_out',
        freedMinutes: t.estMinutes || 0,
        title: t.title,
        reason: `按「${mode === 'remaining' ? `从现在起还有 ${cleanMin} 分钟` : `全天共 ${cleanMin} 分钟`}」缩减，本项留待后续`
      });
      continue;
    }

    if (sData && t.stage !== 'retention') {
      const picked = pickByTimeBudget(t.subjectId, remQueue, qMap, budgetLeft, avgSecCache, 0, remQueue.length);
      if (picked.ids.length > 0) {
        kept.push({
          ...t,
          id: doneCnt > 0 ? `${t.id}-rem` : t.id,
          title: `${t.subjectName} · ${t.stageLabel || '今日任务'}（${picked.ids.length} 题）`,
          targetCount: picked.ids.length,
          doneCount: 0,
          completedIds: [],
          queueIds: picked.ids,
          estMinutes: picked.estMinutes,
          estMinutesRaw: picked.estMinutesRaw,
          status: 'pending'
        });
        budgetLeft = Math.max(0, budgetLeft - picked.estMinutes);
        if (picked.ids.length < remQueue.length) {
          tradeoffs.push({
            subjectId: t.subjectId,
            subjectName: t.subjectName,
            action: 'trimmed',
            freedMinutes: Math.max(1, (t.estMinutes || 0) - picked.estMinutes),
            title: t.title,
            reason: `缩减至 ${picked.ids.length} 题（约 ${picked.estMinutes} 分钟）以适配剩余可用时间`
          });
        }
      } else {
        tradeoffs.push({
          subjectId: t.subjectId,
          subjectName: t.subjectName,
          action: 'too_tight',
          freedMinutes: t.estMinutes || 0,
          title: t.title,
          reason: `单题预计需 ${Math.ceil(picked.minItemMinutes || 3)} 分钟，大于剩余 ${budgetLeft} 分钟，已暂不排入`
        });
      }
    } else {
      const estPer = Math.max(0.8, (t.estMinutes || 5) / Math.max(1, t.targetCount || 1));
      const fitCnt = Math.floor(budgetLeft / estPer);
      if (fitCnt >= 1) {
        const fitIds = remQueue.slice(0, fitCnt);
        const fitMin = Math.max(1, Math.round(fitIds.length * estPer));
        kept.push({
          ...t,
          id: doneCnt > 0 ? `${t.id}-rem` : t.id,
          targetCount: fitIds.length,
          doneCount: 0,
          completedIds: [],
          queueIds: fitIds,
          queueItems: Array.isArray(t.queueItems) ? t.queueItems.filter((qi) => fitIds.includes(qi.itemId)) : t.queueItems,
          estMinutes: fitMin,
          status: 'pending'
        });
        budgetLeft = Math.max(0, budgetLeft - fitMin);
      } else {
        tradeoffs.push({
          subjectId: t.subjectId,
          subjectName: t.subjectName,
          action: 'too_tight',
          freedMinutes: t.estMinutes || 0,
          title: t.title,
          reason: `剩余 ${budgetLeft} 分钟不足以完成本项，已留待后续`
        });
      }
    }
  }

  plan.tasks = kept;
  plan.budgetMinutes = totalCap;
  plan.todayBudgetMode = mode;
  plan.todayBudgetRemainingInput = mode === 'remaining' ? cleanMin : null;
  plan.budgetTradeoffs = tradeoffs;
  plan.replanReason = 'budget_adjust';
  recomputePlanTotals(plan);
  saveDailyPlan(plan, scopeId);
  return { plan, tradeoffs, remainingCap, totalCap };
}

/**
 * Reallocate `minutesNeeded` from unstarted pending tasks in today's plan to insert a short remediation
 * without increasing today's total time budget.
 * Returns `{ adjusted, sourceTaskName, freedMinutes, trimmedCount, message }`.
 */
export function reallocateBudgetForRemediation({
  scopeId = null,
  minutesNeeded = 3,
  subjectDataMap = {},
  now = new Date()
} = {}) {
  const plan = loadSavedDailyPlan(scopeId);
  const todayKey = getLocalDateKey(now);
  if (!plan || plan.dateKey !== todayKey || !Array.isArray(plan.tasks)) {
    return { adjusted: false, sourceTaskName: null, freedMinutes: 0, trimmedCount: 0, message: null };
  }

  // Pick the lowest-priority unstarted new_study or pending non-retention task to carve time from
  const donors = plan.tasks
    .filter((t) => t.status === 'pending' && (t.doneCount || 0) === 0 && t.stage !== 'retention' && !t.locked)
    .sort((a, b) => (a.stage === 'new_study' ? -1 : 1) - (b.stage === 'new_study' ? -1 : 1) || (a.priority || 0) - (b.priority || 0));

  const donor = donors[0];
  if (!donor || !Array.isArray(donor.queueIds) || donor.queueIds.length <= 1) {
    return { adjusted: false, sourceTaskName: null, freedMinutes: 0, trimmedCount: 0, message: null };
  }

  const sData = donor.subjectId && donor.subjectId !== 'multi' ? subjectDataMap[donor.subjectId] : null;
  const qMap = new Map([
    ...((sData?.questions || []).map((q) => [q.id, q])),
    ...((sData?.cards || []).map((c) => [c.id, c]))
  ]);

  let freed = 0;
  let removedIds = [];
  const remainingIds = [...donor.queueIds];
  while (remainingIds.length > 1 && freed < minutesNeeded) {
    const popped = remainingIds.pop();
    const itemMin = sData ? estimateQuestionMinutes(donor.subjectId, qMap.get(popped)) : Math.max(0.7, (donor.estMinutes || 5) / donor.queueIds.length);
    freed += itemMin;
    removedIds.push(popped);
  }

  if (!removedIds.length) {
    return { adjusted: false, sourceTaskName: null, freedMinutes: 0, trimmedCount: 0, message: null };
  }

  const freedRounded = Math.max(1, Math.round(freed));
  const newEst = sData
    ? estimateItemsMinutes(donor.subjectId, remainingIds, sData).estMinutes
    : Math.max(1, (donor.estMinutes || 3) - freedRounded);
  const oldStageLabel = donor.stage === 'new_study' ? `${donor.subjectName}新题` : donor.subjectName;

  donor.queueIds = remainingIds;
  donor.targetCount = remainingIds.length;
  donor.estMinutes = newEst;
  donor.title = `${donor.subjectName} · ${donor.stageLabel || '学习'}（${remainingIds.length} 题）`;

  const message = `这 ${minutesNeeded} 分钟从未开始的${oldStageLabel}中调出（减少 ${removedIds.length} 题），今天总时长不增加`;
  plan.budgetTradeoffs = [
    ...(Array.isArray(plan.budgetTradeoffs) ? plan.budgetTradeoffs : []),
    {
      subjectId: donor.subjectId,
      subjectName: donor.subjectName,
      action: 'remediation_reallocate',
      freedMinutes: freedRounded,
      trimmedCount: removedIds.length,
      title: donor.title,
      reason: message
    }
  ];
  plan.replanReason = 'remediation_reallocate';
  recomputePlanTotals(plan);
  saveDailyPlan(plan, scopeId);
  return {
    adjusted: true,
    sourceTaskName: oldStageLabel,
    freedMinutes: freedRounded,
    trimmedCount: removedIds.length,
    message
  };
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
 * (<= maxItems & <= maxMinutes) while accurately scaling completed items' estMinutes,
 * NEVER shrinking a single item's estimate to fake fit, and NOT creating a tomorrow backlog.
 */
export function activateLowEnergyMinimalDay({
  now = new Date(),
  scopeId = null,
  maxMinutes = 10,
  maxItems = 5,
  subjectDataMap = {}
} = {}) {
  const plan = loadSavedDailyPlan(scopeId);
  const todayKey = getLocalDateKey(now);
  if (!plan || plan.dateKey !== todayKey || !Array.isArray(plan.tasks)) return null;

  const avgSecCache = {};
  for (const s of SUBJECTS) {
    avgSecCache[s.id] = getAverageItemDurationSec(s.id, 'question');
  }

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
        const preservedIds = doneIds.length ? doneIds : (t.queueIds || []).slice(0, doneCnt);
        const sData = t.subjectId && t.subjectId !== 'multi' ? subjectDataMap[t.subjectId] : null;
        const doneEst = sData
          ? estimateItemsMinutes(t.subjectId, preservedIds, sData, avgSecCache).estMinutes
          : Math.max(1, Math.round((t.estMinutes || 1) * (doneCnt / Math.max(1, t.targetCount || 1))));
        doneTasks.push({
          ...t,
          targetCount: doneCnt,
          doneCount: doneCnt,
          queueIds: preservedIds,
          estMinutes: doneEst,
          status: 'done'
        });
      }
      pendingTasks.push(t);
    }
  }

  // Pick the highest-priority pending task and trim it to <= maxItems & <= maxMinutes using real item estimates
  const top = pendingTasks.sort((a, b) => (b.priority || 0) - (a.priority || 0))[0] || null;
  const nextTasks = [...doneTasks];
  let keptCount = 0;
  let suggestStop = false;
  let stopReason = null;

  if (top) {
    const doneSet = new Set(top.completedIds || []);
    const remQueueItems = Array.isArray(top.queueItems)
      ? top.queueItems.filter((qi) => !doneSet.has(`${qi.subjectId}:${qi.itemId}`))
      : null;
    const remQueueAll = remQueueItems
      ? remQueueItems.map((qi) => qi.itemId)
      : Array.isArray(top.queueIds)
        ? top.queueIds.filter((id) => !doneSet.has(`${top.subjectId}:${id}`))
        : [];

    const sid = top.subjectId && top.subjectId !== 'multi' ? top.subjectId : remQueueItems?.[0]?.subjectId || null;
    const sData = sid ? subjectDataMap[sid] : null;

    if (remQueueAll.length > 0 && sData && top.stage !== 'retention') {
      const qMap = new Map([
        ...((sData.questions || []).map((q) => [q.id, q])),
        ...((sData.cards || []).map((c) => [c.id, c]))
      ]);
      const picked = pickByTimeBudget(sid, remQueueAll, qMap, maxMinutes, avgSecCache, 0, maxItems);
      if (picked.ids.length > 0) {
        keptCount = picked.ids.length;
        nextTasks.push({
          ...top,
          id: `task-${todayKey}-minimal-${top.subjectId}`,
          stageLabel: '最小任务日',
          title: `${top.subjectName} · 低状态最小任务（${keptCount} 题）`,
          reason: `已切换低状态最小任务日（原剩余 ${originalRemaining} 题温和收口，不积压至明日）`,
          estMinutes: picked.estMinutes,
          estMinutesRaw: picked.estMinutesRaw,
          targetCount: keptCount,
          doneCount: 0,
          completedIds: [],
          queueIds: picked.ids,
          queueItems: null,
          status: 'pending'
        });
      } else {
        // Remaining time is smaller than a single question -> switch to achievable flashcard recall or suggest stop
        const fallbackCards = (sData.cards || []).slice(0, Math.min(maxItems, Math.max(1, Math.floor(maxMinutes / 0.5))));
        if (fallbackCards.length > 0 && maxMinutes >= 1) {
          const cardIds = fallbackCards.map((c) => c.id);
          const cardEst = estimateItemsMinutes(sid, cardIds, sData, avgSecCache).estMinutes;
          keptCount = cardIds.length;
          nextTasks.push({
            id: `task-${todayKey}-minimal-cards-${sid}`,
            stage: 'card_review',
            stageLabel: '最小回忆动作',
            subjectId: sid,
            subjectName: top.subjectName,
            title: `${top.subjectName} · 轻量概念回忆（${keptCount} 张闪卡）`,
            reason: `剩余 ${maxMinutes} 分钟不足以完成一道大题（单题约 ${Math.ceil(picked.minItemMinutes)} 分钟），改为可完成的轻量回忆`,
            priority: top.priority || 80,
            estMinutes: Math.min(maxMinutes, cardEst),
            targetCount: keptCount,
            doneCount: 0,
            completedIds: [],
            extraCount: 0,
            isCardTask: true,
            queueIds: cardIds,
            status: 'pending'
          });
        } else {
          suggestStop = true;
          stopReason = `剩余可用时间仅 ${maxMinutes} 分钟，不足以完成当前题目（约 ${Math.ceil(picked.minItemMinutes)} 分钟），建议今天安心停在这里。`;
        }
      }
    } else if (remQueueAll.length > 0) {
      const estPer = Math.max(0.8, (top.estMinutes || 5) / Math.max(1, top.targetCount || 1));
      const maxFit = Math.min(maxItems, Math.floor(maxMinutes / estPer));
      const remQueue = remQueueAll.slice(0, maxFit > 0 ? maxFit : 0);
      keptCount = remQueue.length;
      if (keptCount > 0) {
        const estMin = Math.max(1, Math.min(maxMinutes, Math.round(keptCount * estPer)));
        nextTasks.push({
          ...top,
          id: `task-${todayKey}-minimal-${top.subjectId}`,
          stageLabel: '最小任务日',
          title: `${top.subjectName} · 低状态最小任务（${keptCount} 题）`,
          reason: `已切换低状态最小任务日（原剩余 ${originalRemaining} 题温和收口，不积压至明日）`,
          estMinutes: estMin,
          targetCount: keptCount,
          doneCount: 0,
          completedIds: [],
          queueIds: remQueue,
          queueItems: remQueueItems ? remQueueItems.slice(0, keptCount) : null,
          status: 'pending'
        });
      } else {
        suggestStop = true;
        stopReason = `剩余 ${maxMinutes} 分钟不足以完成当前题目，建议今天安心停在这里。`;
      }
    }
  }

  const doneMinutes = doneTasks.reduce((s, t) => s + (t.estMinutes || 0), 0);
  plan.defaultDailyMinutes = plan.defaultDailyMinutes || plan.budgetMinutes || loadPlannerConfig().dailyMinutes;
  plan.tasks = nextTasks;
  plan.overflowTasks = [];
  plan.minimalDay = true;
  plan.minimalDayMaxMinutes = maxMinutes;
  plan.minimalDayMaxItems = maxItems;
  plan.minimalDayOriginalRemaining = originalRemaining;
  plan.budgetMinutes = doneMinutes + maxMinutes;
  plan.replanReason = 'low_energy';
  recomputePlanTotals(plan);
  saveDailyPlan(plan, scopeId);
  return { plan, shrunkFrom: originalRemaining, keptCount, suggestStop, stopReason };
}

/**
 * 5-Minute Anti-Procrastination Quick Start ("今天不想学？先学 5 分钟").
 * Guarantees:
 * - Respects college/major scope, paused/ended subjects, and exam-day new-question lock.
 * - Deduplicates against recent round / today's already-mastered cards & answered-correct items.
 * - Never alters the full-day budget.
 * - Clearly distinguishes insufficient fresh candidates vs explicit wrong-item retry.
 */
export function buildQuickStartTask({
  subjectDataMap = {},
  now = new Date(),
  excludeIds = [],
  allowWrongRetry = false,
  scopeSubjectIds = null
} = {}) {
  const config = loadPlannerConfig();
  const todayKey = getLocalDateKey(now);
  const events = loadStudyEvents();

  // Build recently-completed exclusion set from explicit excludeIds + today's answered-right / mastered items
  const explicitExclude = new Set(excludeIds || []);
  const recentDoneKeys = new Set();
  const sixHoursAgo = now.getTime() - 6 * 3600 * 1000;
  for (const ev of events) {
    if (!ev || ev.type !== 'attempt' || !ev.subjectId || !ev.itemId) continue;
    if (ev.dateKey !== todayKey && (ev.ts || 0) < sixHoursAgo) continue;
    // Exclude items answered right (independent/subjective/paper) recently so "再学 5 分钟" doesn't repeat them
    if (ev.ok === true) {
      recentDoneKeys.add(`${ev.subjectId}:${ev.itemId}`);
    }
  }

  const isExcluded = (sid, id) => explicitExclude.has(id) || explicitExclude.has(`${sid}:${id}`) || recentDoneKeys.has(`${sid}:${id}`);

  const loadedSet = new Set(Object.keys(subjectDataMap || {}));
  const scopeSet = Array.isArray(scopeSubjectIds) && scopeSubjectIds.length ? new Set(scopeSubjectIds) : loadedSet;

  // Rank active in-scope subjects by exam urgency
  const activeSubjects = SUBJECTS.filter((s) => {
    if (scopeSet.size > 0 && !scopeSet.has(s.id)) return false;
    if (!subjectDataMap[s.id]) return false;
    const c = config.subjects?.[s.id];
    const d = daysUntil(getExamDate(s.id), now);
    return (!c || (c.enabled && !c.paused)) && (d === null || d >= 0);
  }).sort((a, b) => {
    const da = daysUntil(getExamDate(a.id), now) ?? 999;
    const db = daysUntil(getExamDate(b.id), now) ?? 999;
    return da - db;
  });

  const poolSubjects = activeSubjects.length ? activeSubjects : SUBJECTS.filter((s) => Boolean(subjectDataMap[s.id]));
  let bestSubjectId = null;
  let bestItems = [];
  let totalWrongPool = 0;

  for (const s of poolSubjects) {
    const data = subjectDataMap[s.id];
    if (!data) continue;
    const db = loadSubjectDB(s.id);
    const qs = data.questions || [];
    const cards = data.cards || [];
    const examDays = daysUntil(getExamDate(s.id), now);
    const isExamDay = examDays === 0;
    const subPicked = [];
    const seenLocal = new Set();

    const pushItem = (item) => {
      if (subPicked.length >= 5 || seenLocal.has(item.itemId)) return;
      seenLocal.add(item.itemId);
      subPicked.push(item);
    };

    const allLightWrong = qs.filter((q) => !isSubjective(q) && isWeakStat(db.stats?.[q.id]));
    totalWrongPool += allLightWrong.length;

    // 1. Up to 2 lightweight objective wrong questions (respect recentDone unless allowWrongRetry)
    const freshWrong = allLightWrong.filter((q) => allowWrongRetry || !isExcluded(s.id, q.id));
    for (const q of freshWrong.slice(0, 2)) {
      pushItem({ subjectId: s.id, itemId: q.id, itemType: 'question', tag: '轻量错题热身' });
    }

    // 2. Up to 3 due or fresh flashcards (skip cards just mastered in this session!)
    const freshDueCards = cards.filter(
      (c) => db.stats?.[c.id]?.due > 0 && db.stats[c.id].due <= now.getTime() && !isExcluded(s.id, c.id)
    );
    const freshUnseenCards = cards.filter(
      (c) => !isExcluded(s.id, c.id) && !isMasteredStat(db.stats?.[c.id]) && !freshDueCards.includes(c)
    );
    for (const c of [...freshDueCards, ...freshUnseenCards].slice(0, 3)) {
      pushItem({ subjectId: s.id, itemId: c.id, itemType: 'card', tag: '速记闪卡热身' });
    }

    // 3. Lightweight objective questions — on exam day (days === 0), STRICTLY block ordinary unseen new questions!
    let objPool;
    if (isExamDay) {
      objPool = qs.filter(
        (q) =>
          !isSubjective(q) &&
          !isExcluded(s.id, q.id) &&
          (isWeakStat(db.stats?.[q.id]) || Boolean(db.starred?.[q.id]) || Boolean(q.ex))
      );
    } else {
      objPool = qs.filter(
        (q) => !isSubjective(q) && !isExcluded(s.id, q.id) && !isMasteredStat(db.stats?.[q.id])
      );
    }
    for (const q of objPool) {
      if (subPicked.length >= 5) break;
      pushItem({ subjectId: s.id, itemId: q.id, itemType: 'question', tag: isExamDay ? '考前重点速览' : '轻松选择题起步' });
    }

    if (subPicked.length > bestItems.length) {
      bestSubjectId = s.id;
      bestItems = subPicked;
    }
    if (bestItems.length >= 5) break;
  }

  const primarySid = bestSubjectId || poolSubjects[0]?.id || SUBJECTS[0].id;
  const primaryItems = bestItems.slice(0, 5);
  const insufficientReason =
    primaryItems.length === 0
      ? '本轮新增轻量候选已全部练完（为避免机械重复已暂停自动重复推题）。你可以主动选择复练错题或切换科目。'
      : primaryItems.length < 5
        ? `当前剩余未重复的轻量热身项共 ${primaryItems.length} 项（已自动避开刚完成的题目与闪卡）。`
        : null;

  return {
    id: `quick5-${now.getTime()}`,
    subjectId: primarySid,
    subjectName: getSubjectMeta(primarySid)?.shortName || '快速启动',
    estMinutes: primaryItems.length > 0 ? Math.max(1, Math.min(5, Math.round(primaryItems.length * 0.9))) : 0,
    items: primaryItems,
    queueIds: primaryItems.map((x) => x.itemId),
    insufficientReason,
    canRetryWrong: totalWrongPool > 0,
    wrongCandidateCount: totalWrongPool,
    doesNotAlterDailyBudget: true,
    summary: primaryItems.length
      ? `${getSubjectMeta(primarySid)?.shortName} · ${primaryItems.filter((x) => x.itemType === 'question').length} 道轻量题 + ${primaryItems.filter((x) => x.itemType === 'card').length} 张闪卡（约 ${Math.max(1, Math.min(5, Math.round(primaryItems.length * 0.9)))} 分钟）`
      : insufficientReason || '暂无可用轻量热身题'
  };
}
