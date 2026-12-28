/**
 * Self-Discipline Challenge Mode Engine (自律挑战模式).
 *
 * Voluntary opt-in strict study rules designed to build sustainable exam habits
 * without punitive backlog spirals:
 * - Minimum daily effective study floor (minutes OR answered items; adapts on minimal days)
 * - Mandatory deferral reason logging & daily deferral count cap
 * - Plan execution rate (7-day & today) grounded strictly in real completions
 * - 7-day procrastination trend detection (deferrals, unexecuted targets, minimal days)
 * - Weekly unfinished-reason review & reflection persistence
 * - Low-energy Minimal Task Day switch (keeps streak alive without tomorrow backlog explosion)
 */
import { getLocalDateKey, getDayRangeKeys, getWeekRangeKeys } from './dateUtils.js';
import { safeGetItem, safeSetItem, safeParseJson } from './dataMigration.js';

export const DISCIPLINE_KEY = 'feh-discipline-v1';

export const DEFER_REASONS = [
  { id: 'low_energy', label: '精力不足 / 太累', suggestion: '低状态日建议优先使用「最小任务日」，保留 5–10 分钟微习惯避免积压。' },
  { id: 'schedule_conflict', label: '其他课程 / 作业冲突', suggestion: '冲突日可提前调低当日学习预算，避免任务完不成带来挫败感。' },
  { id: 'too_hard', label: '题目偏难 / 卡壳耗时', suggestion: '遇到难题卡壳时先切回章节精读或换数变式，拆小单轮题量。' },
  { id: 'over_budget', label: '计划预算定高了', suggestion: '建议将每日预算下调 10–15 分钟，先追求连续 7 天高执行率。' },
  { id: 'unexpected', label: '临时突发安排', suggestion: '偶发改期无需自责，明日优先消化最急迫考期科目即可。' },
  { id: 'other', label: '其他原因', suggestion: '记录具体原因有助于每周复盘识别隐性干扰源。' }
];

export function defaultDisciplineState() {
  return {
    version: 1,
    config: {
      enabled: false,
      minDailyMinutes: 20,
      minDailyAnswered: 10,
      maxDeferralsPerDay: 1,
      minimalDayMinutes: 10,
      minimalDayItems: 5
    },
    deferralLog: [], // [{ id, dateKey, scopeId, reasonId, note, deferredItemCount, deferredTaskCount, ts }]
    minimalDays: {}, // { [dateKey]: { activatedAt, scopeId, shrunkFrom, keptCount } }
    dailyPlansLog: {}, // { [dateKey]: { targetCount, doneCount, deferredCount, extraCount, minimalDay, updatedAt } }
    weeklyReviews: {}, // { [weekKey]: { weekKey, reflection, nextAction, updatedAt } }
    updatedAt: 0
  };
}

export function normalizeDisciplineState(raw) {
  const def = defaultDisciplineState();
  if (!raw || typeof raw !== 'object') return def;
  const rc = raw.config && typeof raw.config === 'object' ? raw.config : {};
  return {
    version: 1,
    config: {
      enabled: Boolean(rc.enabled),
      minDailyMinutes: Math.max(5, Math.min(180, Number(rc.minDailyMinutes) || def.config.minDailyMinutes)),
      minDailyAnswered: Math.max(1, Math.min(100, Number(rc.minDailyAnswered) || def.config.minDailyAnswered)),
      maxDeferralsPerDay: Math.max(0, Math.min(5, rc.maxDeferralsPerDay != null ? Number(rc.maxDeferralsPerDay) : def.config.maxDeferralsPerDay)),
      minimalDayMinutes: Math.max(5, Math.min(30, Number(rc.minimalDayMinutes) || def.config.minimalDayMinutes)),
      minimalDayItems: Math.max(2, Math.min(15, Number(rc.minimalDayItems) || def.config.minimalDayItems))
    },
    deferralLog: Array.isArray(raw.deferralLog)
      ? raw.deferralLog.filter((x) => x && typeof x === 'object' && x.dateKey).slice(-200)
      : [],
    minimalDays: raw.minimalDays && typeof raw.minimalDays === 'object' ? { ...raw.minimalDays } : {},
    dailyPlansLog: raw.dailyPlansLog && typeof raw.dailyPlansLog === 'object' ? { ...raw.dailyPlansLog } : {},
    weeklyReviews: raw.weeklyReviews && typeof raw.weeklyReviews === 'object' ? { ...raw.weeklyReviews } : {},
    updatedAt: Math.max(0, Number(raw.updatedAt) || 0)
  };
}

export function loadDisciplineState() {
  return normalizeDisciplineState(safeParseJson(safeGetItem(DISCIPLINE_KEY), null));
}

export function saveDisciplineState(state) {
  const norm = normalizeDisciplineState(state);
  norm.updatedAt = Date.now();
  safeSetItem(DISCIPLINE_KEY, norm);
  return norm;
}

export function updateDisciplineConfig(partial) {
  const state = loadDisciplineState();
  state.config = { ...state.config, ...(partial || {}) };
  return saveDisciplineState(state);
}

export function getDeferReasonLabel(reasonId) {
  return DEFER_REASONS.find((r) => r.id === reasonId)?.label || '未注明原因';
}

/**
 * Check whether the student is still allowed to defer tasks today under Challenge Mode rules.
 */
export function canDeferToday(state = loadDisciplineState(), dateKey = getLocalDateKey()) {
  const cfg = state.config;
  const usedToday = (state.deferralLog || []).filter((x) => x.dateKey === dateKey).length;
  if (!cfg.enabled) {
    return { allowed: true, enforced: false, usedToday, maxPerDay: cfg.maxDeferralsPerDay, remaining: Infinity };
  }
  const remaining = Math.max(0, cfg.maxDeferralsPerDay - usedToday);
  return {
    allowed: usedToday < cfg.maxDeferralsPerDay,
    enforced: true,
    usedToday,
    maxPerDay: cfg.maxDeferralsPerDay,
    remaining
  };
}

export function recordDeferralLog({
  dateKey = getLocalDateKey(),
  scopeId = null,
  reasonId = 'other',
  note = '',
  deferredItemCount = 0,
  deferredTaskCount = 0,
  ts = Date.now()
} = {}) {
  const state = loadDisciplineState();
  const entry = {
    id: `deflog-${ts.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    dateKey,
    scopeId,
    reasonId: DEFER_REASONS.some((r) => r.id === reasonId) ? reasonId : 'other',
    note: String(note || '').trim().slice(0, 140),
    deferredItemCount: Math.max(0, Number(deferredItemCount) || 0),
    deferredTaskCount: Math.max(0, Number(deferredTaskCount) || 0),
    ts
  };
  state.deferralLog.push(entry);
  saveDisciplineState(state);
  return entry;
}

export function markMinimalDayActivated(dateKey = getLocalDateKey(), { scopeId = null, shrunkFrom = 0, keptCount = 0, now = Date.now() } = {}) {
  const state = loadDisciplineState();
  state.minimalDays[dateKey] = {
    activatedAt: now,
    scopeId,
    shrunkFrom: Math.max(0, Number(shrunkFrom) || 0),
    keptCount: Math.max(0, Number(keptCount) || 0)
  };
  saveDisciplineState(state);
  return state.minimalDays[dateKey];
}

/**
 * Snapshot today's plan progress so historical Plan Execution Rate is 100% authentic.
 */
export function recordDailyPlanSnapshot(plan, dateKey = plan?.dateKey || getLocalDateKey()) {
  if (!plan || !Array.isArray(plan.tasks) || !dateKey) return null;
  const state = loadDisciplineState();
  const targetCount = plan.tasks.reduce((s, t) => s + (t.targetCount || 0), 0);
  const doneCount = plan.tasks.reduce((s, t) => s + Math.min(t.targetCount || 0, t.doneCount || 0), 0);
  const deferredCount = plan.tasks
    .filter((t) => t.status === 'deferred')
    .reduce((s, t) => s + Math.max(0, (t.targetCount || 0) - Math.min(t.targetCount || 0, t.doneCount || 0)), 0);

  const prev = state.dailyPlansLog[dateKey] || {};
  const next = {
    targetCount: Math.max(targetCount, prev.minimalDay ? targetCount : prev.targetCount || 0),
    doneCount: Math.max(doneCount, prev.doneCount || 0),
    deferredCount: Math.max(deferredCount, prev.deferredCount || 0),
    extraCount: Math.max(plan.extraDoneCount || 0, prev.extraCount || 0),
    minimalDay: Boolean(plan.minimalDay || state.minimalDays[dateKey]),
    updatedAt: Date.now()
  };
  if (plan.minimalDay) {
    next.targetCount = targetCount;
  }
  state.dailyPlansLog[dateKey] = next;
  saveDisciplineState(state);
  return next;
}

/**
 * Evaluate today's minimum effective study floor (adapts automatically on minimal days).
 */
export function evaluateTodayMinimumStatus(state = loadDisciplineState(), todaySum = {}, dateKey = getLocalDateKey()) {
  const cfg = state.config;
  const isMinimal = Boolean(state.minimalDays?.[dateKey]);
  const targetMin = isMinimal ? cfg.minimalDayMinutes : cfg.minDailyMinutes;
  const targetAns = isMinimal ? cfg.minimalDayItems : cfg.minDailyAnswered;

  const effMin = Math.round((todaySum.effectiveSec || 0) / 60);
  const answered = todaySum.answered || 0;
  const metByTime = effMin >= targetMin;
  const metByCount = answered >= targetAns;
  const met = metByTime || metByCount;
  const pct = Math.min(
    100,
    Math.max(
      targetMin > 0 ? Math.round((effMin / targetMin) * 100) : 0,
      targetAns > 0 ? Math.round((answered / targetAns) * 100) : 0
    )
  );

  return {
    enabled: cfg.enabled,
    isMinimal,
    targetMin,
    targetAns,
    effMin,
    answered,
    met,
    pct
  };
}

/**
 * Compute 7-day procrastination trend & plan execution rate from real daily logs.
 */
export function build7DayProcrastinationTrend(state = loadDisciplineState(), summaries = {}, todayKey = getLocalDateKey()) {
  const keys = getDayRangeKeys(todayKey, 7);
  let sumTarget = 0;
  let sumDone = 0;
  let totalDeferrals = 0;
  let deferredDays = 0;
  let minimalDayCount = 0;
  let minGoalMetDays = 0;
  let plannedDays = 0;

  const days = keys.map((dk) => {
    const planLog = state.dailyPlansLog?.[dk] || null;
    const sum = summaries?.[dk] || {};
    const defs = (state.deferralLog || []).filter((d) => d.dateKey === dk);
    const isMinimal = Boolean(state.minimalDays?.[dk] || planLog?.minimalDay);
    const target = planLog?.targetCount || 0;
    const done = planLog?.doneCount || 0;
    const execRate = target > 0 ? Math.min(100, Math.round((done / target) * 100)) : null;

    const minEval = evaluateTodayMinimumStatus(state, sum, dk);
    if (minEval.met) minGoalMetDays++;
    if (target > 0) {
      plannedDays++;
      sumTarget += target;
      sumDone += Math.min(target, done);
    }
    if (defs.length > 0) {
      totalDeferrals += defs.length;
      deferredDays++;
    }
    if (isMinimal) minimalDayCount++;

    return {
      dateKey: dk,
      shortDate: dk.slice(5),
      target,
      done,
      execRate,
      deferrals: defs.length,
      deferReasons: defs.map((d) => d.reasonId),
      isMinimal,
      metMinimum: minEval.met,
      answered: sum.answered || 0,
      effectiveMin: Math.round((sum.effectiveSec || 0) / 60),
      isToday: dk === todayKey
    };
  });

  const executionRate = sumTarget > 0 ? Math.min(100, Math.round((sumDone / sumTarget) * 100)) : null;

  // Compare first half vs second half of the 7-day window to describe real trend direction
  const firstHalfDefs = days.slice(0, 3).reduce((s, d) => s + d.deferrals, 0);
  const secondHalfDefs = days.slice(3).reduce((s, d) => s + d.deferrals, 0);
  let trendLabel = '数据积累中';
  let trendTone = 'blue';
  if (totalDeferrals === 0 && minGoalMetDays >= 3) {
    trendLabel = '执行稳定 · 零改期';
    trendTone = 'ok';
  } else if (deferredDays >= 3 || secondHalfDefs >= 2) {
    trendLabel = '近期拖延上升 · 建议下调预算或启用最小任务日';
    trendTone = 'warn';
  } else if (firstHalfDefs > secondHalfDefs && totalDeferrals > 0) {
    trendLabel = '拖延趋势正在回落';
    trendTone = 'ok';
  } else if (totalDeferrals > 0) {
    trendLabel = `近 7 天改期 ${totalDeferrals} 次`;
    trendTone = 'gold';
  }

  return {
    todayKey,
    days,
    plannedDays,
    executionRate,
    totalDeferrals,
    deferredDays,
    minimalDayCount,
    minGoalMetDays,
    trendLabel,
    trendTone
  };
}

/**
 * Build Weekly Unfinished-Reason Review for the current week (Mon..Sun).
 */
export function buildWeeklyDisciplineReview(state = loadDisciplineState(), summaries = {}, now = new Date()) {
  const weekKeys = getWeekRangeKeys(now);
  const weekKey = `${weekKeys[0]}~${weekKeys[weekKeys.length - 1]}`;
  const weekSet = new Set(weekKeys);
  const weekDeferrals = (state.deferralLog || []).filter((d) => weekSet.has(d.dateKey));

  const reasonCounts = {};
  for (const d of weekDeferrals) {
    reasonCounts[d.reasonId] = (reasonCounts[d.reasonId] || 0) + 1;
  }
  const topReasons = Object.entries(reasonCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([reasonId, count]) => ({
      reasonId,
      label: getDeferReasonLabel(reasonId),
      suggestion: DEFER_REASONS.find((r) => r.id === reasonId)?.suggestion || '',
      count
    }));

  const todayKey = getLocalDateKey(now);
  const elapsedWeekKeys = weekKeys.filter((k) => k <= todayKey);
  const missedMinDays = elapsedWeekKeys.filter((dk) => {
    const sum = summaries?.[dk] || {};
    return !evaluateTodayMinimumStatus(state, sum, dk).met;
  });

  const savedReview = state.weeklyReviews?.[weekKey] || null;
  const needsReviewPrompt = weekDeferrals.length > 0 || missedMinDays.length >= 2;

  return {
    weekKey,
    weekDeferralsCount: weekDeferrals.length,
    topReasons,
    missedMinDaysCount: missedMinDays.length,
    savedReview,
    needsReviewPrompt
  };
}

export function saveWeeklyReviewReflection(weekKey, { reflection = '', nextAction = '' } = {}) {
  if (!weekKey) return null;
  const state = loadDisciplineState();
  state.weeklyReviews[weekKey] = {
    weekKey,
    reflection: String(reflection || '').trim().slice(0, 300),
    nextAction: String(nextAction || '').trim().slice(0, 160),
    updatedAt: Date.now()
  };
  saveDisciplineState(state);
  return state.weeklyReviews[weekKey];
}

/**
 * Conflict-free cross-device merge for Self-Discipline Challenge state.
 */
export function mergeDisciplineState(localRaw, remoteRaw) {
  const local = normalizeDisciplineState(localRaw);
  if (!remoteRaw || typeof remoteRaw !== 'object') return local;
  const remote = normalizeDisciplineState(remoteRaw);

  const cfg = (remote.updatedAt || 0) > (local.updatedAt || 0) ? remote.config : local.config;

  const defMap = new Map();
  for (const entry of [...local.deferralLog, ...remote.deferralLog]) {
    if (entry?.id) defMap.set(entry.id, entry);
  }
  const deferralLog = [...defMap.values()].sort((a, b) => (a.ts || 0) - (b.ts || 0)).slice(-200);

  const minimalDays = { ...local.minimalDays };
  for (const [dk, info] of Object.entries(remote.minimalDays)) {
    if (!minimalDays[dk] || (info.activatedAt || 0) > (minimalDays[dk].activatedAt || 0)) {
      minimalDays[dk] = info;
    }
  }

  const dailyPlansLog = { ...local.dailyPlansLog };
  for (const [dk, info] of Object.entries(remote.dailyPlansLog)) {
    const prev = dailyPlansLog[dk];
    if (!prev) {
      dailyPlansLog[dk] = info;
    } else {
      dailyPlansLog[dk] = {
        targetCount: Math.max(prev.targetCount || 0, info.targetCount || 0),
        doneCount: Math.max(prev.doneCount || 0, info.doneCount || 0),
        deferredCount: Math.max(prev.deferredCount || 0, info.deferredCount || 0),
        extraCount: Math.max(prev.extraCount || 0, info.extraCount || 0),
        minimalDay: Boolean(prev.minimalDay || info.minimalDay),
        updatedAt: Math.max(prev.updatedAt || 0, info.updatedAt || 0)
      };
    }
  }

  const weeklyReviews = { ...local.weeklyReviews };
  for (const [wk, rev] of Object.entries(remote.weeklyReviews)) {
    if (!weeklyReviews[wk] || (rev.updatedAt || 0) > (weeklyReviews[wk].updatedAt || 0)) {
      weeklyReviews[wk] = rev;
    }
  }

  return {
    version: 1,
    config: cfg,
    deferralLog,
    minimalDays,
    dailyPlansLog,
    weeklyReviews,
    updatedAt: Math.max(local.updatedAt || 0, remote.updatedAt || 0)
  };
}
