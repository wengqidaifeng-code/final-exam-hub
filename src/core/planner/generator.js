/**
 * Daily Study Plan Generator, Totals Reconciliation & Exam-Date Reconciliation.
 */
import { SUBJECTS, getSubjectMeta } from '../../subjects/registry.js';
import { getLocalDateKey, daysUntil } from '../dateUtils.js';
import { loadSubjectDB, getExamDate } from '../storage/subjectStore.js';
import { buildRetentionQueue } from '../reviewScheduler.js';
import { loadStudyEvents, getAverageItemDurationSec } from '../studyEvents.js';
import { isMasteredStat } from '../mastery.js';
import {
  estimateQuestionMinutes,
  loadPlannerConfig,
  isPlanAllCompleted
} from './configAndStore.js';
import {
  evaluateSubjectPriority,
  pickByTimeBudget,
  estimateItemsMinutes,
  buildSubjectTasksForPlan
} from './priorityAndTasks.js';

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
    const dateLabel = retention.isYesterday ? '昨天' : retention.sourceDateKey;
    const bd = retention.breakdown || {};
    const parts = [];
    if (bd.wrong > 0) parts.push(`${bd.wrong} 道答错题`);
    if (bd.guessed > 0) parts.push(`${bd.guessed} 道蒙对题`);
    if (bd.assisted > 0) parts.push(`${bd.assisted} 道看答案/提示题`);
    if (bd.correct_check > 0) parts.push(`${bd.correct_check} 道答对抽测题`);
    if (bd.repeated_wrong > 0) parts.push(`${bd.repeated_wrong} 道历史反复错题`);
    const retReason = parts.length
      ? `来自 ${dateLabel}（${parts.join('、')}），闭卷检验真实记忆保留率`
      : `基于 ${dateLabel} 的待复习题目，闭卷检验真实记忆保留率`;
    tasks.push({
      id: `task-${todayKey}-retention`,
      stage: 'retention',
      stageLabel: '闭卷隔日复测',
      subjectId: retItems.length === 1 ? retItems[0].subjectId : 'multi',
      subjectName: retItems.length === 1 ? getSubjectMeta(retItems[0].subjectId)?.shortName || '复测' : '跨科复测',
      title: `闭卷隔日复测（${retItems.length} 题）`,
      reason: retReason,
      sourceDateKey: retention.sourceDateKey,
      priority: 120,
      estMinutes: estMin,
      targetCount: retItems.length,
      doneCount: initDoneCount,
      completedIds: initCompletedIds,
      extraCount: 0,
      queueItems: retItems.map((r) => ({
        subjectId: r.subjectId,
        itemId: r.itemId,
        itemType: r.itemType,
        reason: r.reason,
        sourceDateKey: r.sourceDateKey || retention.sourceDateKey,
        sourceKind: r.sourceKind || 'other_due'
      })),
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
export function reconcilePlanForExamDateChanges(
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
