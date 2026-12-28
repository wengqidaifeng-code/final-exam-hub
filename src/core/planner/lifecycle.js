/**
 * Daily plan runtime lifecycle: retrieval, progress tracking, deferral,
 * minimal-energy day mode, tomorrow preview, and 5-minute quick start.
 */
import { SUBJECTS, getSubjectMeta } from '../../subjects/registry.js';
import { loadUserProfile, getPlanScopeId } from '../userProfile.js';
import { getLocalDateKey, shiftLocalDateKey, daysUntil } from '../dateUtils.js';
import { loadSubjectDB, getExamDate } from '../storage.js';
import { isSubjective } from '../judge.js';
import { isWeakStat, isMasteredStat } from '../mastery.js';
import {
  loadPlannerConfig,
  listSavedDailyPlanScopes,
  isPlanAllCompleted,
  loadSavedDailyPlan,
  saveDailyPlan,
  recomputePlanTotals
} from './configAndStore.js';
import { generateDailyPlan, reconcilePlanForExamDateChanges } from './generator.js';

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
