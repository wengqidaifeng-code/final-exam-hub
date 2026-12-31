/**
 * Daily Study Plan Lifecycle: Today Retrieval, Progress, Overrides, Deferral & Quick Start.
 */
import { SUBJECTS, getSubjectMeta } from '../../subjects/registry.js';
import { loadUserProfile, getPlanScopeId } from '../userProfile.js';
import { getLocalDateKey, shiftLocalDateKey, daysUntil } from '../dateUtils.js';
import { loadSubjectDB, getExamDate } from '../storage/subjectStore.js';
import { loadStudyEvents, getAverageItemDurationSec } from '../studyEvents.js';
import { isSubjective } from '../judge.js';
import { isMasteredStat, isWeakStat } from '../mastery.js';
import {
  estimateQuestionMinutes,
  loadPlannerConfig,
  listSavedDailyPlanScopes,
  isPlanAllCompleted,
  loadSavedDailyPlan,
  saveDailyPlan
} from './configAndStore.js';
import { pickByTimeBudget, estimateItemsMinutes } from './priorityAndTasks.js';
import {
  generateDailyPlan,
  recomputePlanTotals,
  reconcilePlanForExamDateChanges
} from './generator.js';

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
 * Preserves all completed work, active drafts, deferred tasks, locked tasks,
 * records the exact anchor effectiveSec for "从现在起还有" decrementing,
 * and stashes trimmed/removed candidates so increasing budget later can preview & recover them!
 */
export function applyTodayBudgetOverride({
  scopeId = null,
  minutes = 15,
  mode = 'remaining', // 'total' | 'remaining'
  usedEffectiveMin = 0,
  usedEffectiveSec = null,
  activeTaskId = null,
  subjectDataMap = {},
  now = new Date()
} = {}) {
  const plan = loadSavedDailyPlan(scopeId);
  const todayKey = getLocalDateKey(now);
  if (!plan || plan.dateKey !== todayKey || !Array.isArray(plan.tasks)) return null;

  const rawNum = Number(minutes);
  const cleanMin = Number.isFinite(rawNum) ? Math.max(0, Math.min(360, Math.round(rawNum))) : 15;
  const anchorSec =
    usedEffectiveSec != null && Number.isFinite(Number(usedEffectiveSec))
      ? Math.max(0, Math.round(Number(usedEffectiveSec)))
      : Math.max(0, Math.round(Number(usedEffectiveMin) || 0) * 60);
  const effectiveUsedMin = Math.round(anchorSec / 60);
  const remainingCap = mode === 'remaining' ? cleanMin : Math.max(0, cleanMin - effectiveUsedMin);
  const totalCap = mode === 'remaining' ? effectiveUsedMin + cleanMin : cleanMin;

  const avgSecCache = {};
  for (const s of SUBJECTS) {
    avgSecCache[s.id] = getAverageItemDurationSec(s.id, 'question');
  }

  const kept = [];
  const tradeoffs = [];
  const nextStash = [];
  const scheduledKeys = new Set();
  const prevStash = Array.isArray(plan.budgetStash) ? plan.budgetStash : [];

  const registerTaskKeys = (t) => {
    if (t.stage === 'retention' && Array.isArray(t.queueItems)) {
      t.queueItems.forEach((qi) => scheduledKeys.add(`${qi.subjectId}:${qi.itemId}`));
    } else if (t.subjectId && Array.isArray(t.queueIds)) {
      t.queueIds.forEach((id) => scheduledKeys.add(`${t.subjectId}:${id}`));
    }
  };

  // First pass: preserve done, deferred, locked, and active-draft tasks untouched
  const flexibleTasks = [];
  let fixedRemainingMin = 0;

  for (const t of plan.tasks) {
    const isProtected =
      t.status === 'done' ||
      t.status === 'deferred' ||
      t.locked === true ||
      (activeTaskId && t.id === activeTaskId);

    if (isProtected) {
      kept.push(t);
      registerTaskKeys(t);
      if (t.status !== 'done' && t.status !== 'deferred') {
        const doneCnt = Math.min(t.targetCount || 0, t.doneCount || 0);
        const remCnt = Math.max(0, (t.targetCount || 0) - doneCnt);
        const remEst =
          doneCnt > 0 && t.targetCount > 0
            ? Math.max(1, Math.round((t.estMinutes || 1) * (remCnt / t.targetCount)))
            : t.estMinutes || 0;
        fixedRemainingMin += remEst;
      }
      continue;
    }
    flexibleTasks.push(t);
  }

  // Merge flexible tasks with previously stashed tasks (so 45 -> 5 -> 20 can recover removed items!)
  const poolTasks = [];
  const mergedByKey = new Map();

  const addToPool = (t, fromStash = false) => {
    const key = t.stage === 'retention' ? 'retention' : `${t.subjectId}:${t.stage || 'new_study'}`;
    if (!mergedByKey.has(key)) {
      const clone = {
        ...t,
        queueIds: [...(t.queueIds || [])],
        queueItems: Array.isArray(t.queueItems) ? [...t.queueItems] : t.queueItems,
        _fromStash: fromStash
      };
      mergedByKey.set(key, clone);
      poolTasks.push(clone);
    } else {
      const existing = mergedByKey.get(key);
      if (t.stage === 'retention' && Array.isArray(t.queueItems)) {
        const seen = new Set((existing.queueItems || []).map((qi) => `${qi.subjectId}:${qi.itemId}`));
        for (const qi of t.queueItems) {
          const k = `${qi.subjectId}:${qi.itemId}`;
          if (!seen.has(k) && !scheduledKeys.has(k)) {
            seen.add(k);
            existing.queueItems.push(qi);
            existing.queueIds.push(qi.itemId);
          }
        }
      } else if (Array.isArray(t.queueIds)) {
        const seen = new Set(existing.queueIds || []);
        for (const id of t.queueIds) {
          if (!seen.has(id) && !scheduledKeys.has(`${t.subjectId}:${id}`)) {
            seen.add(id);
            existing.queueIds.push(id);
          }
        }
      }
      existing.targetCount = existing.queueIds.length;
    }
  };

  for (const t of flexibleTasks) addToPool(t, false);
  for (const st of prevStash) addToPool(st, true);

  let budgetLeft = Math.max(0, remainingCap - fixedRemainingMin);
  let recoveredCount = 0;

  for (const t of poolTasks) {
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
      const donePart = {
        ...t,
        targetCount: doneCnt,
        doneCount: doneCnt,
        queueIds: preservedIds,
        estMinutes: doneEst,
        status: 'done'
      };
      delete donePart._fromStash;
      kept.push(donePart);
      registerTaskKeys(donePart);
    }

    const remQueueItems =
      t.stage === 'retention' && Array.isArray(t.queueItems)
        ? t.queueItems.filter((qi) => !doneSet.has(`${qi.subjectId}:${qi.itemId}`) && !scheduledKeys.has(`${qi.subjectId}:${qi.itemId}`))
        : null;
    const remQueue = remQueueItems
      ? remQueueItems.map((qi) => qi.itemId)
      : (t.queueIds || []).filter((id) => !doneSet.has(`${t.subjectId}:${id}`) && !scheduledKeys.has(`${t.subjectId}:${id}`));
    if (!remQueue.length) continue;

    if (budgetLeft < 1) {
      nextStash.push({
        ...t,
        doneCount: 0,
        completedIds: [],
        targetCount: remQueue.length,
        queueIds: remQueue,
        queueItems: remQueueItems,
        estMinutes: sData
          ? estimateItemsMinutes(t.subjectId, remQueue, sData, avgSecCache).estMinutes
          : Math.max(1, Math.round(remQueue.length * 1.1)),
        status: 'stashed'
      });
      tradeoffs.push({
        subjectId: t.subjectId,
        subjectName: t.subjectName,
        action: 'deferred_out',
        freedMinutes: t.estMinutes || 0,
        title: t.title,
        reason: `按「${mode === 'remaining' ? `从现在起还有 ${cleanMin} 分钟` : `全天共 ${cleanMin} 分钟`}」暂移出 ${remQueue.length} 题（加回时间时可恢复）`
      });
      continue;
    }

    if (sData && t.stage !== 'retention') {
      const picked = pickByTimeBudget(t.subjectId, remQueue, qMap, budgetLeft, avgSecCache, 0, remQueue.length);
      if (picked.ids.length > 0) {
        const pickedSet = new Set(picked.ids);
        const leftoverIds = remQueue.filter((id) => !pickedSet.has(id));
        const nextTask = {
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
        };
        delete nextTask._fromStash;
        kept.push(nextTask);
        registerTaskKeys(nextTask);
        if (t._fromStash) recoveredCount += picked.ids.length;
        budgetLeft = Math.max(0, budgetLeft - picked.estMinutes);
        if (leftoverIds.length > 0) {
          nextStash.push({
            ...t,
            doneCount: 0,
            completedIds: [],
            targetCount: leftoverIds.length,
            queueIds: leftoverIds,
            estMinutes: estimateItemsMinutes(t.subjectId, leftoverIds, sData, avgSecCache).estMinutes,
            status: 'stashed'
          });
          tradeoffs.push({
            subjectId: t.subjectId,
            subjectName: t.subjectName,
            action: 'trimmed',
            freedMinutes: Math.max(1, (t.estMinutes || 0) - picked.estMinutes),
            title: t.title,
            reason: `缩减至 ${picked.ids.length} 题（约 ${picked.estMinutes} 分钟），其余 ${leftoverIds.length} 题暂存待恢复`
          });
        }
      } else {
        nextStash.push({
          ...t,
          doneCount: 0,
          completedIds: [],
          targetCount: remQueue.length,
          queueIds: remQueue,
          estMinutes: estimateItemsMinutes(t.subjectId, remQueue, sData, avgSecCache).estMinutes,
          status: 'stashed'
        });
        tradeoffs.push({
          subjectId: t.subjectId,
          subjectName: t.subjectName,
          action: 'too_tight',
          freedMinutes: t.estMinutes || 0,
          title: t.title,
          reason: `单题预计需 ${Math.ceil(picked.minItemMinutes || 3)} 分钟，大于剩余 ${budgetLeft} 分钟，已暂存待恢复`
        });
      }
    } else {
      const estPer = Math.max(0.8, (t.estMinutes || 5) / Math.max(1, t.targetCount || remQueue.length || 1));
      const fitCnt = Math.floor(budgetLeft / estPer);
      if (fitCnt >= 1) {
        const fitIds = remQueue.slice(0, fitCnt);
        const leftoverIds = remQueue.slice(fitCnt);
        const fitMin = Math.max(1, Math.round(fitIds.length * estPer));
        const nextTask = {
          ...t,
          id: doneCnt > 0 ? `${t.id}-rem` : t.id,
          targetCount: fitIds.length,
          doneCount: 0,
          completedIds: [],
          queueIds: fitIds,
          queueItems: remQueueItems ? remQueueItems.slice(0, fitCnt) : t.queueItems,
          estMinutes: fitMin,
          status: 'pending'
        };
        delete nextTask._fromStash;
        kept.push(nextTask);
        registerTaskKeys(nextTask);
        if (t._fromStash) recoveredCount += fitIds.length;
        budgetLeft = Math.max(0, budgetLeft - fitMin);
        if (leftoverIds.length > 0) {
          nextStash.push({
            ...t,
            doneCount: 0,
            completedIds: [],
            targetCount: leftoverIds.length,
            queueIds: leftoverIds,
            queueItems: remQueueItems ? remQueueItems.slice(fitCnt) : null,
            estMinutes: Math.max(1, Math.round(leftoverIds.length * estPer)),
            status: 'stashed'
          });
        }
      } else {
        nextStash.push({
          ...t,
          doneCount: 0,
          completedIds: [],
          targetCount: remQueue.length,
          queueIds: remQueue,
          queueItems: remQueueItems,
          estMinutes: Math.max(1, Math.round(remQueue.length * estPer)),
          status: 'stashed'
        });
        tradeoffs.push({
          subjectId: t.subjectId,
          subjectName: t.subjectName,
          action: 'too_tight',
          freedMinutes: t.estMinutes || 0,
          title: t.title,
          reason: `剩余 ${budgetLeft} 分钟不足以完成本项，已暂存待恢复`
        });
      }
    }
  }

  plan.tasks = kept;
  plan.budgetStash = nextStash;
  plan.budgetMinutes = totalCap;
  plan.todayBudgetMode = mode;
  plan.todayBudgetRemainingInput = mode === 'remaining' ? cleanMin : null;
  plan.todayBudgetAnchorEffectiveSec = mode === 'remaining' ? anchorSec : 0;
  plan.todayBudgetSetAt = now.getTime();
  plan.minimalDay = false;
  plan.budgetTradeoffs = tradeoffs;
  plan.replanReason = 'budget_adjust';
  recomputePlanTotals(plan);
  saveDailyPlan(plan, scopeId);
  return {
    plan,
    tradeoffs,
    remainingCap,
    totalCap,
    recoveredCount,
    stashedCount: nextStash.reduce((s, x) => s + (x.targetCount || 0), 0),
    stashedTasks: nextStash
  };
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
