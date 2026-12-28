/**
 * Daily study plan generation and exam-date reconciliation engine.
 */
import { SUBJECTS, getSubjectMeta } from '../../subjects/registry.js';
import { getLocalDateKey, daysUntil } from '../dateUtils.js';
import { loadSubjectDB, getExamDate } from '../storage.js';
import { buildRetentionQueue } from '../reviewScheduler.js';
import { loadStudyEvents, getAverageItemDurationSec } from '../studyEvents.js';
import { isMasteredStat } from '../mastery.js';
import {
  estimateQuestionMinutes,
  loadPlannerConfig,
  isPlanAllCompleted,
  recomputePlanTotals
} from './configAndStore.js';
import {
  evaluateSubjectPriority,
  pickByTimeBudget,
  buildSubjectTasksForPlan
} from './priorityAndTasks.js';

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

/**
 * Reconcile a pinned today plan when any subject's authoritative exam date has changed.
 * Only revises unfinished tasks of affected subjects; preserves all completed progress
 * and leaves unaffected subjects untouched.
 */
export function reconcilePlanForExamDateChanges(plan, { subjectDataMap = {}, config = loadPlannerConfig(), now = new Date() } = {}) {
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
