/**
 * Subject Priority Scoring, Time-Budgeted Item Selection & Task Assembly.
 */
import { daysUntil, diffDateKeys } from '../dateUtils.js';
import { loadSubjectDB, getExamDate } from '../storage/subjectStore.js';
import { getSubjectProgressSummary } from '../storage/progressSummary.js';
import { partitionSubjectReviewBuckets } from '../reviewScheduler.js';
import { isWeakStat } from '../mastery.js';
import { estimateQuestionMinutes } from './configAndStore.js';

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
export function pickByTimeBudget(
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

export function buildSubjectTasksForPlan(item, budgetMin, { todayKey, now, avgSecCache, scheduledItemKeys }) {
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
