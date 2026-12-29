/**
 * Self-Discipline Challenge Mode Engine (自律挑战模式 · v5.0 Scope-Isolated).
 *
 * Scope & Backward-Compatibility Guarantees:
 * - Personal discipline preferences (`config`) are shared globally.
 * - Plan execution snapshots (`dailyPlansLog`), minimal days (`minimalDays`),
 *   deferral counts/reasons (`deferralLog`), and weekly reflections (`weeklyReviews`)
 *   are strictly isolated per `scopeId` (college/grade/major via `getPlanScopeId`).
 * - Pre-v5 unscoped legacy records are preserved untouched under `legacyUnscoped`
 *   (visible as identifiable historical records, NEVER copied into every college and
 *   NEVER erased from localStorage).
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

function emptyScopeBucket() {
  return {
    minimalDays: {},
    dailyPlansLog: {},
    weeklyReviews: {}
  };
}

export function defaultDisciplineState() {
  return {
    version: 2,
    config: {
      enabled: false,
      minDailyMinutes: 20,
      minDailyAnswered: 10,
      maxDeferralsPerDay: 1,
      minimalDayMinutes: 10,
      minimalDayItems: 5
    },
    deferralLog: [], // [{ id, dateKey, scopeId, reasonId, note, deferredItemCount, deferredTaskCount, ts }]
    // Scoped per college/major scopeId:
    scoped: {}, // { [scopeId]: { minimalDays, dailyPlansLog, weeklyReviews } }
    // Legacy v1 unscoped records preserved intact (never copied into every college):
    minimalDays: {},
    dailyPlansLog: {},
    weeklyReviews: {},
    updatedAt: 0
  };
}

function normalizeScopeBucket(raw) {
  if (!raw || typeof raw !== 'object') return emptyScopeBucket();
  return {
    minimalDays: raw.minimalDays && typeof raw.minimalDays === 'object' ? { ...raw.minimalDays } : {},
    dailyPlansLog: raw.dailyPlansLog && typeof raw.dailyPlansLog === 'object' ? { ...raw.dailyPlansLog } : {},
    weeklyReviews: raw.weeklyReviews && typeof raw.weeklyReviews === 'object' ? { ...raw.weeklyReviews } : {}
  };
}

export function normalizeDisciplineState(raw) {
  const def = defaultDisciplineState();
  if (!raw || typeof raw !== 'object') return def;
  const rc = raw.config && typeof raw.config === 'object' ? raw.config : {};
  const scoped = {};
  if (raw.scoped && typeof raw.scoped === 'object' && !Array.isArray(raw.scoped)) {
    for (const [sid, bucket] of Object.entries(raw.scoped)) {
      if (sid && bucket && typeof bucket === 'object') {
        scoped[sid] = normalizeScopeBucket(bucket);
      }
    }
  }
  return {
    version: 2,
    config: {
      enabled: Boolean(rc.enabled),
      minDailyMinutes: Math.max(5, Math.min(180, Number(rc.minDailyMinutes) || def.config.minDailyMinutes)),
      minDailyAnswered: Math.max(1, Math.min(100, Number(rc.minDailyAnswered) || def.config.minDailyAnswered)),
      maxDeferralsPerDay: Math.max(
        0,
        Math.min(5, rc.maxDeferralsPerDay != null ? Number(rc.maxDeferralsPerDay) : def.config.maxDeferralsPerDay)
      ),
      minimalDayMinutes: Math.max(5, Math.min(30, Number(rc.minimalDayMinutes) || def.config.minimalDayMinutes)),
      minimalDayItems: Math.max(2, Math.min(15, Number(rc.minimalDayItems) || def.config.minimalDayItems))
    },
    deferralLog: Array.isArray(raw.deferralLog)
      ? raw.deferralLog.filter((x) => x && typeof x === 'object' && x.dateKey).slice(-250)
      : [],
    scoped,
    // Keep legacy top-level maps untouched for backward compatibility & historical auditability
    minimalDays: raw.minimalDays && typeof raw.minimalDays === 'object' ? { ...raw.minimalDays } : {},
    dailyPlansLog: raw.dailyPlansLog && typeof raw.dailyPlansLog === 'object' ? { ...raw.dailyPlansLog } : {},
    weeklyReviews: raw.weeklyReviews && typeof raw.weeklyReviews === 'object' ? { ...raw.weeklyReviews } : {},
    updatedAt: Math.max(0, Number(raw.updatedAt) || 0)
  };
}

function getBucketForRead(state, scopeId = null) {
  if (scopeId) {
    return state.scoped?.[scopeId] || emptyScopeBucket();
  }
  // Global/unscoped read (no college scope specified): merge legacy top-level + all scoped buckets
  const minimalDays = { ...(state.minimalDays || {}) };
  const dailyPlansLog = { ...(state.dailyPlansLog || {}) };
  const weeklyReviews = { ...(state.weeklyReviews || {}) };
  for (const bucket of Object.values(state.scoped || {})) {
    if (!bucket || typeof bucket !== 'object') continue;
    for (const [dk, info] of Object.entries(bucket.minimalDays || {})) {
      if (!minimalDays[dk] || (info.activatedAt || 0) > (minimalDays[dk].activatedAt || 0)) {
        minimalDays[dk] = info;
      }
    }
    for (const [dk, info] of Object.entries(bucket.dailyPlansLog || {})) {
      const prev = dailyPlansLog[dk];
      if (!prev) {
        dailyPlansLog[dk] = { ...info };
      } else {
        dailyPlansLog[dk] = {
          targetCount: (prev.targetCount || 0) + (info.targetCount || 0),
          doneCount: (prev.doneCount || 0) + (info.doneCount || 0),
          deferredCount: (prev.deferredCount || 0) + (info.deferredCount || 0),
          extraCount: (prev.extraCount || 0) + (info.extraCount || 0),
          minimalDay: Boolean(prev.minimalDay || info.minimalDay),
          updatedAt: Math.max(prev.updatedAt || 0, info.updatedAt || 0)
        };
      }
    }
    for (const [wk, rev] of Object.entries(bucket.weeklyReviews || {})) {
      if (!weeklyReviews[wk] || (rev.updatedAt || 0) > (weeklyReviews[wk].updatedAt || 0)) {
        weeklyReviews[wk] = rev;
      }
    }
  }
  return { minimalDays, dailyPlansLog, weeklyReviews };
}

function ensureBucketForWrite(state, scopeId = null) {
  if (!scopeId) return state;
  state.scoped = state.scoped || {};
  if (!state.scoped[scopeId]) state.scoped[scopeId] = emptyScopeBucket();
  return state.scoped[scopeId];
}

function filterDeferralsForScope(deferralLog, scopeId = null) {
  const list = Array.isArray(deferralLog) ? deferralLog : [];
  if (!scopeId) return list;
  return list.filter((d) => d.scopeId === scopeId);
}

/**
 * Inspect identifiable legacy unscoped discipline records (if any exist from pre-v5 usage).
 */
export function getLegacyUnscopedDisciplineSummary(state = loadDisciplineState()) {
  const legacyPlanDays = Object.keys(state.dailyPlansLog || {}).length;
  const legacyMinimalDays = Object.keys(state.minimalDays || {}).length;
  const legacyDeferrals = (state.deferralLog || []).filter((d) => !d.scopeId).length;
  const legacyReviews = Object.keys(state.weeklyReviews || {}).length;
  return {
    hasLegacy: legacyPlanDays > 0 || legacyMinimalDays > 0 || legacyDeferrals > 0 || legacyReviews > 0,
    legacyPlanDays,
    legacyMinimalDays,
    legacyDeferrals,
    legacyReviews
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
export function canDeferToday(state = loadDisciplineState(), dateKey = getLocalDateKey(), scopeId = null) {
  const cfg = state.config;
  const scopedDefs = filterDeferralsForScope(state.deferralLog, scopeId);
  const usedToday = scopedDefs.filter((x) => x.dateKey === dateKey).length;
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
    scopeId: scopeId || null,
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

export function markMinimalDayActivated(
  dateKey = getLocalDateKey(),
  { scopeId = null, shrunkFrom = 0, keptCount = 0, now = Date.now() } = {}
) {
  const state = loadDisciplineState();
  const bucket = ensureBucketForWrite(state, scopeId);
  bucket.minimalDays[dateKey] = {
    activatedAt: now,
    scopeId: scopeId || null,
    shrunkFrom: Math.max(0, Number(shrunkFrom) || 0),
    keptCount: Math.max(0, Number(keptCount) || 0)
  };
  saveDisciplineState(state);
  return bucket.minimalDays[dateKey];
}

/**
 * Snapshot today's plan progress into the plan's exact `scopeId` so different colleges/majors
 * never leak execution rates into one another.
 */
export function recordDailyPlanSnapshot(plan, dateKey = plan?.dateKey || getLocalDateKey(), explicitScopeId = undefined) {
  if (!plan || !Array.isArray(plan.tasks) || !dateKey) return null;
  const scopeId = explicitScopeId !== undefined ? explicitScopeId : plan.scopeId ?? null;
  const state = loadDisciplineState();
  const bucket = ensureBucketForWrite(state, scopeId);

  const targetCount = plan.tasks.reduce((s, t) => s + (t.targetCount || 0), 0);
  const doneCount = plan.tasks.reduce((s, t) => s + Math.min(t.targetCount || 0, t.doneCount || 0), 0);
  const deferredCount = plan.tasks
    .filter((t) => t.status === 'deferred')
    .reduce((s, t) => s + Math.max(0, (t.targetCount || 0) - Math.min(t.targetCount || 0, t.doneCount || 0)), 0);

  const prev = bucket.dailyPlansLog[dateKey] || {};
  const isMinimal = Boolean(plan.minimalDay || bucket.minimalDays[dateKey]);
  const next = {
    targetCount: isMinimal ? targetCount : Math.max(targetCount, prev.minimalDay ? targetCount : prev.targetCount || 0),
    doneCount: Math.max(doneCount, prev.doneCount || 0),
    deferredCount: Math.max(deferredCount, prev.deferredCount || 0),
    extraCount: Math.max(plan.extraDoneCount || 0, prev.extraCount || 0),
    minimalDay: isMinimal,
    updatedAt: Date.now()
  };
  bucket.dailyPlansLog[dateKey] = next;
  saveDisciplineState(state);
  return next;
}

/**
 * Evaluate today's minimum effective study floor (adapts automatically on minimal days).
 */
export function evaluateTodayMinimumStatus(
  state = loadDisciplineState(),
  todaySum = {},
  dateKey = getLocalDateKey(),
  scopeId = null
) {
  const cfg = state.config;
  const bucket = getBucketForRead(state, scopeId);
  const isMinimal = Boolean(bucket.minimalDays?.[dateKey]);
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
 * Compute 7-day procrastination trend & plan execution rate strictly scoped to `scopeId`.
 */
export function build7DayProcrastinationTrend(
  state = loadDisciplineState(),
  summaries = {},
  todayKey = getLocalDateKey(),
  scopeId = null
) {
  const bucket = getBucketForRead(state, scopeId);
  const scopedDeferrals = filterDeferralsForScope(state.deferralLog, scopeId);
  const keys = getDayRangeKeys(todayKey, 7);

  let sumTarget = 0;
  let sumDone = 0;
  let totalDeferrals = 0;
  let deferredDays = 0;
  let minimalDayCount = 0;
  let minGoalMetDays = 0;
  let plannedDays = 0;

  const days = keys.map((dk) => {
    const planLog = bucket.dailyPlansLog?.[dk] || null;
    const sum = summaries?.[dk] || {};
    const defs = scopedDeferrals.filter((d) => d.dateKey === dk);
    const isMinimal = Boolean(bucket.minimalDays?.[dk] || planLog?.minimalDay);
    const target = planLog?.targetCount || 0;
    const done = planLog?.doneCount || 0;
    const execRate = target > 0 ? Math.min(100, Math.round((done / target) * 100)) : null;

    const minEval = evaluateTodayMinimumStatus(state, sum, dk, scopeId);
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

  // Detect consecutive unfinished planned days for voluntary budget adjustment suggestion
  const unfinishedPlannedDays = days.filter((d) => d.target > 0 && d.done < d.target && !d.isToday).length;

  return {
    todayKey,
    scopeId,
    days,
    plannedDays,
    executionRate,
    totalDeferrals,
    deferredDays,
    minimalDayCount,
    minGoalMetDays,
    unfinishedPlannedDays,
    trendLabel,
    trendTone
  };
}

/**
 * Build Weekly Unfinished-Reason Review for the current week (Mon..Sun), scoped to `scopeId`.
 */
export function buildWeeklyDisciplineReview(
  state = loadDisciplineState(),
  summaries = {},
  now = new Date(),
  scopeId = null
) {
  const bucket = getBucketForRead(state, scopeId);
  const scopedDeferrals = filterDeferralsForScope(state.deferralLog, scopeId);
  const weekKeys = getWeekRangeKeys(now);
  const weekKey = `${weekKeys[0]}~${weekKeys[weekKeys.length - 1]}`;
  const weekSet = new Set(weekKeys);
  const weekDeferrals = scopedDeferrals.filter((d) => weekSet.has(d.dateKey));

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
    return !evaluateTodayMinimumStatus(state, sum, dk, scopeId).met;
  });

  const savedReview = bucket.weeklyReviews?.[weekKey] || null;
  const needsReviewPrompt = weekDeferrals.length > 0 || missedMinDays.length >= 2;

  return {
    weekKey,
    scopeId,
    weekDeferralsCount: weekDeferrals.length,
    topReasons,
    missedMinDaysCount: missedMinDays.length,
    savedReview,
    needsReviewPrompt
  };
}

export function saveWeeklyReviewReflection(weekKey, { reflection = '', nextAction = '' } = {}, scopeId = null) {
  if (!weekKey) return null;
  const state = loadDisciplineState();
  const bucket = ensureBucketForWrite(state, scopeId);
  bucket.weeklyReviews[weekKey] = {
    weekKey,
    reflection: String(reflection || '').trim().slice(0, 300),
    nextAction: String(nextAction || '').trim().slice(0, 160),
    updatedAt: Date.now()
  };
  saveDisciplineState(state);
  return bucket.weeklyReviews[weekKey];
}

function mergeScopeBuckets(localBucket, remoteBucket) {
  const lb = normalizeScopeBucket(localBucket);
  const rb = normalizeScopeBucket(remoteBucket);

  const minimalDays = { ...lb.minimalDays };
  for (const [dk, info] of Object.entries(rb.minimalDays)) {
    if (!minimalDays[dk] || (info.activatedAt || 0) > (minimalDays[dk].activatedAt || 0)) {
      minimalDays[dk] = info;
    }
  }

  const dailyPlansLog = { ...lb.dailyPlansLog };
  for (const [dk, info] of Object.entries(rb.dailyPlansLog)) {
    const prev = dailyPlansLog[dk];
    if (!prev) {
      dailyPlansLog[dk] = info;
    } else {
      const isMinimal = Boolean(prev.minimalDay || info.minimalDay);
      dailyPlansLog[dk] = {
        targetCount: isMinimal
          ? Math.min(prev.targetCount || info.targetCount || 0, info.targetCount || prev.targetCount || 0)
          : Math.max(prev.targetCount || 0, info.targetCount || 0),
        doneCount: Math.max(prev.doneCount || 0, info.doneCount || 0),
        deferredCount: Math.max(prev.deferredCount || 0, info.deferredCount || 0),
        extraCount: Math.max(prev.extraCount || 0, info.extraCount || 0),
        minimalDay: isMinimal,
        updatedAt: Math.max(prev.updatedAt || 0, info.updatedAt || 0)
      };
    }
  }

  const weeklyReviews = { ...lb.weeklyReviews };
  for (const [wk, rev] of Object.entries(rb.weeklyReviews)) {
    if (!weeklyReviews[wk] || (rev.updatedAt || 0) > (weeklyReviews[wk].updatedAt || 0)) {
      weeklyReviews[wk] = rev;
    }
  }

  return { minimalDays, dailyPlansLog, weeklyReviews };
}

/**
 * Conflict-free cross-device merge for Self-Discipline Challenge state (preserves scoped & legacy buckets).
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
  const deferralLog = [...defMap.values()].sort((a, b) => (a.ts || 0) - (b.ts || 0)).slice(-250);

  const legacyMerged = mergeScopeBuckets(local, remote);
  const scoped = {};
  const allScopeKeys = new Set([...Object.keys(local.scoped || {}), ...Object.keys(remote.scoped || {})]);
  for (const sk of allScopeKeys) {
    scoped[sk] = mergeScopeBuckets(local.scoped?.[sk], remote.scoped?.[sk]);
  }

  return {
    version: 2,
    config: cfg,
    deferralLog,
    scoped,
    minimalDays: legacyMerged.minimalDays,
    dailyPlansLog: legacyMerged.dailyPlansLog,
    weeklyReviews: legacyMerged.weeklyReviews,
    updatedAt: Math.max(local.updatedAt || 0, remote.updatedAt || 0)
  };
}
