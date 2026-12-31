/**
 * Personal Final-Exam Learning Coach Engine (v5.0).
 *
 * Design principles:
 * 1. Pure, deterministic, independently testable decision function (`decideNextCoachAction`):
 *    same inputs + same local clock => identical recommendation, reason, and alternatives.
 *    Browsing, expanding "why", or previewing tomorrow NEVER logs a learning event.
 * 2. 100% grounded in real subject banks, real attempt events, real exam dates, and pinned plans.
 *    Zero external APIs, zero fabricated mistake reasons/scores/probabilities.
 * 3. Centralized, documented, tunable thresholds (`COACH_THRESHOLDS`).
 * 4. Seamless Day 1 (low-accuracy short remediation with budget reallocation & dismissal) ->
 *    Day 2 (closed-book independent retention verification with frozen cohort denominator).
 */
import { SUBJECTS, getSubjectMeta } from '../subjects/registry.js';
import { getLocalDateKey, shiftLocalDateKey, daysUntil } from './dateUtils.js';
import { safeGetItem, safeSetItem, safeParseJson } from './dataMigration.js';
import { loadSubjectDB, getExamDate } from './storage.js';
import { OUTCOMES, isWrongOutcome, isIndependentOutcome } from './mastery.js';
import { loadStudyEvents } from './studyEvents.js';
import {
  buildRetentionQueue,
  computeRetentionCohortMetrics,
  isCardId
} from './reviewScheduler.js';
import {
  loadPlannerConfig,
  savePlannerConfig,
  estimateQuestionMinutes
} from './studyPlanner.js';
import { getMistakeReasonMeta, MISTAKE_REASONS } from './mistakeAnalysis.js';
import { hasVariantGenerator } from './variantEngine.js';
import { analyzeProbabilityMotifs } from './probabilityMotifs.js';
import { getMode, isSubjective } from './judge.js';

export const COACH_STATE_KEY = 'feh-coach-state-v5';

/**
 * Centralized tunable coach strategy constants.
 * All default intervention thresholds live here for transparent adjustment and unit testing.
 */
export const COACH_THRESHOLDS = Object.freeze({
  minRoundAttemptsForLowAcc: 5,
  lowAccThresholdPct: 40,
  consecutiveWrongTrigger: 2,
  remediationPickCount: 2,
  maxInterventionsPerRound: 1,
  lowEnergyMaxMinutes: 10,
  lowEnergyMaxItems: 5,
  consecutiveUnfinishedDaysForBudgetHint: 3,
  fullPaperMinCoveragePct: 80,
  examUrgentDays: 3
});

export function defaultCoachState() {
  return {
    version: 1,
    dismissedOffers: {}, // { [fingerprint]: { dismissedAt, dateKey, scopeId } }
    remediatedOffers: {}, // { [fingerprint]: { completedAt, dateKey, scopeId, count, itemIds } }
    voluntaryStops: {}, // { [scopeKey]: { dateKey, stoppedAt, reason } }
    skippedTasks: {}, // { [scopeKey]: { dateKey, taskIds: [], subjectIds: [] } }
    retentionSnapshots: {}, // { [scopeKey]: { [dateKey]: { dateKey, sourceDateKey, expectedItems, createdAt } } }
    budgetAdjustmentUndo: null, // { prevDailyMinutes, nextDailyMinutes, appliedAt, reason }
    updatedAt: 0
  };
}

export function normalizeCoachState(raw) {
  const def = defaultCoachState();
  if (!raw || typeof raw !== 'object') return def;
  return {
    version: 1,
    dismissedOffers: raw.dismissedOffers && typeof raw.dismissedOffers === 'object' ? { ...raw.dismissedOffers } : {},
    remediatedOffers: raw.remediatedOffers && typeof raw.remediatedOffers === 'object' ? { ...raw.remediatedOffers } : {},
    voluntaryStops: raw.voluntaryStops && typeof raw.voluntaryStops === 'object' ? { ...raw.voluntaryStops } : {},
    skippedTasks: raw.skippedTasks && typeof raw.skippedTasks === 'object' ? { ...raw.skippedTasks } : {},
    retentionSnapshots: raw.retentionSnapshots && typeof raw.retentionSnapshots === 'object' ? { ...raw.retentionSnapshots } : {},
    budgetAdjustmentUndo: raw.budgetAdjustmentUndo && typeof raw.budgetAdjustmentUndo === 'object' ? { ...raw.budgetAdjustmentUndo } : null,
    updatedAt: Number(raw.updatedAt) || 0
  };
}

export function loadCoachState() {
  return normalizeCoachState(safeParseJson(safeGetItem(COACH_STATE_KEY), null));
}

export function saveCoachState(state) {
  const norm = normalizeCoachState(state);
  norm.updatedAt = Date.now();
  safeSetItem(COACH_STATE_KEY, norm);
  return norm;
}

export function dismissCoachOffer(fingerprint, { dateKey = getLocalDateKey(), scopeId = null } = {}) {
  if (!fingerprint) return loadCoachState();
  const state = loadCoachState();
  state.dismissedOffers[fingerprint] = { dismissedAt: Date.now(), dateKey, scopeId: scopeId || 'global' };
  return saveCoachState(state);
}

export function markRemediationCompleted(
  fingerprint,
  {
    dateKey = getLocalDateKey(),
    scopeId = null,
    count = 0,
    itemIds = [],
    shownIds = null,
    attemptedIds = null,
    fixedIds = null,
    assistedFixedIds = null,
    stillStuckIds = null,
    skippedIds = null,
    status = null
  } = {}
) {
  if (!fingerprint) return loadCoachState();
  const state = loadCoachState();
  const resolvedShown = Array.isArray(shownIds) ? [...shownIds] : [...itemIds];
  const resolvedFixed = Array.isArray(fixedIds) ? [...fixedIds] : (status ? [] : [...itemIds]);
  const resolvedAssisted = Array.isArray(assistedFixedIds) ? [...assistedFixedIds] : [];
  const resolvedStuck = Array.isArray(stillStuckIds) ? [...stillStuckIds] : [];
  const resolvedSkipped = Array.isArray(skippedIds) ? [...skippedIds] : [];
  const resolvedAttempted = Array.isArray(attemptedIds)
    ? [...attemptedIds]
    : [...new Set([...resolvedFixed, ...resolvedAssisted, ...resolvedStuck])];
  const derivedStatus =
    status ||
    (resolvedAttempted.length === 0 && resolvedSkipped.length > 0
      ? 'skipped'
      : resolvedFixed.length + resolvedAssisted.length > 0 && resolvedStuck.length === 0
        ? 'fixed'
        : resolvedFixed.length + resolvedAssisted.length > 0
          ? 'partial'
          : resolvedStuck.length > 0
            ? 'stuck'
            : count > 0
              ? 'fixed'
              : 'abandoned');

  state.remediatedOffers[fingerprint] = {
    completedAt: Date.now(),
    dateKey,
    scopeId: scopeId || 'global',
    count: resolvedFixed.length,
    attemptedCount: resolvedAttempted.length,
    fixedCount: resolvedFixed.length,
    assistedFixedCount: resolvedAssisted.length,
    stillStuckCount: resolvedStuck.length,
    skippedCount: resolvedSkipped.length,
    itemIds: resolvedFixed,
    shownIds: resolvedShown,
    attemptedIds: resolvedAttempted,
    fixedIds: resolvedFixed,
    assistedFixedIds: resolvedAssisted,
    stillStuckIds: resolvedStuck,
    skippedIds: resolvedSkipped,
    status: derivedStatus,
    roundHandled: true
  };
  return saveCoachState(state);
}

export function recordVoluntaryStop(scopeId = 'global', { dateKey = getLocalDateKey(), reason = '今天到这里' } = {}) {
  const state = loadCoachState();
  state.voluntaryStops[scopeId || 'global'] = { dateKey, stoppedAt: Date.now(), reason };
  return saveCoachState(state);
}

export function clearVoluntaryStop(scopeId = 'global') {
  const state = loadCoachState();
  delete state.voluntaryStops[scopeId || 'global'];
  return saveCoachState(state);
}

export function recordSkippedChoice(scopeId = 'global', { dateKey = getLocalDateKey(), taskId = null, subjectId = null } = {}) {
  const state = loadCoachState();
  const key = scopeId || 'global';
  const cur = state.skippedTasks[key];
  const next = cur && cur.dateKey === dateKey
    ? { dateKey, taskIds: [...(cur.taskIds || [])], subjectIds: [...(cur.subjectIds || [])] }
    : { dateKey, taskIds: [], subjectIds: [] };
  if (taskId && !next.taskIds.includes(taskId)) next.taskIds.push(taskId);
  if (subjectId && !next.subjectIds.includes(subjectId)) next.subjectIds.push(subjectId);
  state.skippedTasks[key] = next;
  return saveCoachState(state);
}

export function resetSkippedChoices(scopeId = 'global') {
  const state = loadCoachState();
  delete state.skippedTasks[scopeId || 'global'];
  return saveCoachState(state);
}

/**
 * Freeze and persist today's expected retention cohort denominator so failing, skipping,
 * peeking answers, or absence NEVER shrinks the denominator.
 */
export function ensureRetentionCohortSnapshot({
  scopeId = 'global',
  dateKey = getLocalDateKey(),
  retentionQueue = null,
  now = Date.now()
} = {}) {
  const state = loadCoachState();
  const sk = scopeId || 'global';
  state.retentionSnapshots[sk] = state.retentionSnapshots[sk] || {};
  const existing = state.retentionSnapshots[sk][dateKey];
  if (existing && Array.isArray(existing.expectedItems) && existing.expectedItems.length > 0) {
    return existing;
  }
  const batchPool = Array.isArray(retentionQueue?.allCandidates) ? retentionQueue.allCandidates : [];
  const fullPool =
    Array.isArray(retentionQueue?.fullCandidatePool) && retentionQueue.fullCandidatePool.length >= batchPool.length
      ? retentionQueue.fullCandidatePool
      : batchPool;
  if (!fullPool.length) return existing || null;
  const mapItem = (c) => ({
    subjectId: c.subjectId,
    itemId: c.itemId,
    itemType: c.itemType || (isCardId(c.itemId) ? 'card' : 'question'),
    sourceDateKey: c.sourceDateKey || retentionQueue.sourceDateKey || null,
    sourceKind: c.sourceKind || 'other_due',
    reason: c.reason || ''
  });
  const fullExpectedItems = fullPool.map(mapItem);
  const batchExpectedItems = batchPool.map(mapItem);
  const snap = {
    dateKey,
    sourceDateKey: retentionQueue.sourceDateKey || null,
    expectedItems: fullExpectedItems,
    fullExpectedItems,
    batchExpectedItems,
    createdAt: now
  };
  state.retentionSnapshots[sk][dateKey] = snap;
  // Keep latest 30 days of snapshots per scope
  const dks = Object.keys(state.retentionSnapshots[sk]).sort();
  if (dks.length > 30) {
    for (const oldKey of dks.slice(0, dks.length - 30)) {
      delete state.retentionSnapshots[sk][oldKey];
    }
  }
  saveCoachState(state);
  return snap;
}

export function getRetentionCohortSnapshot(scopeId = 'global', dateKey = getLocalDateKey(), coachState = loadCoachState()) {
  return coachState?.retentionSnapshots?.[scopeId || 'global']?.[dateKey] || null;
}

/**
 * Apply a suggested daily budget change with undo support (used in Weekly Review).
 */
export function applySuggestedBudgetAdjustment(nextDailyMinutes, reason = '根据近期执行情况调整每日预算') {
  const cfg = loadPlannerConfig();
  const prevDailyMinutes = cfg.dailyMinutes;
  const safeNext = Math.max(5, Math.min(360, Math.round(Number(nextDailyMinutes) || prevDailyMinutes)));
  cfg.dailyMinutes = safeNext;
  savePlannerConfig(cfg);
  const state = loadCoachState();
  state.budgetAdjustmentUndo = {
    prevDailyMinutes,
    nextDailyMinutes: safeNext,
    appliedAt: Date.now(),
    reason
  };
  saveCoachState(state);
  return { prevDailyMinutes, nextDailyMinutes: safeNext };
}

export function undoLastBudgetAdjustment() {
  const state = loadCoachState();
  const undo = state.budgetAdjustmentUndo;
  if (!undo || !undo.prevDailyMinutes) return null;
  const cfg = loadPlannerConfig();
  cfg.dailyMinutes = undo.prevDailyMinutes;
  savePlannerConfig(cfg);
  state.budgetAdjustmentUndo = null;
  saveCoachState(state);
  return undo;
}

export function mergeCoachState(localRaw, remoteRaw) {
  const local = normalizeCoachState(localRaw);
  if (!remoteRaw || typeof remoteRaw !== 'object') return local;
  const remote = normalizeCoachState(remoteRaw);

  const mergeObjByTs = (a, b, tsKey) => {
    const out = { ...(a || {}) };
    for (const [k, v] of Object.entries(b || {})) {
      if (!out[k] || (v?.[tsKey] || 0) > (out[k]?.[tsKey] || 0)) out[k] = v;
    }
    return out;
  };

  const retentionSnapshots = { ...(local.retentionSnapshots || {}) };
  for (const [sk, byDate] of Object.entries(remote.retentionSnapshots || {})) {
    retentionSnapshots[sk] = { ...(retentionSnapshots[sk] || {}) };
    for (const [dk, snap] of Object.entries(byDate || {})) {
      const cur = retentionSnapshots[sk][dk];
      if (!cur || (snap.expectedItems?.length || 0) > (cur.expectedItems?.length || 0)) {
        retentionSnapshots[sk][dk] = snap;
      }
    }
  }

  return {
    version: 1,
    dismissedOffers: mergeObjByTs(local.dismissedOffers, remote.dismissedOffers, 'dismissedAt'),
    remediatedOffers: mergeObjByTs(local.remediatedOffers, remote.remediatedOffers, 'completedAt'),
    voluntaryStops: mergeObjByTs(local.voluntaryStops, remote.voluntaryStops, 'stoppedAt'),
    skippedTasks: (remote.updatedAt || 0) > (local.updatedAt || 0) ? remote.skippedTasks : local.skippedTasks,
    retentionSnapshots,
    budgetAdjustmentUndo: local.budgetAdjustmentUndo || remote.budgetAdjustmentUndo || null,
    updatedAt: Math.max(local.updatedAt || 0, remote.updatedAt || 0)
  };
}

/**
 * Inspect recent independent attempts in the current day/scope to see if short remediation should trigger.
 * Strictly grounded in real events & real question metadata — never invents reasons or triggers on 1 error.
 */
export function detectShortRemediationNeed({
  events = [],
  todayKey = getLocalDateKey(),
  scopedSubjectIds = [],
  subjectDataMap = {},
  coachState = defaultCoachState(),
  thresholds = COACH_THRESHOLDS
} = {}) {
  const scopedSet = new Set(scopedSubjectIds || []);
  const todayAttempts = (events || [])
    .filter(
      (e) =>
        e &&
        e.type === 'attempt' &&
        e.dateKey === todayKey &&
        !e.isRemediation &&
        !e.isVariant &&
        e.mode !== 'quick5' &&
        e.mode !== 'exam' &&
        e.outcome !== OUTCOMES.SKIPPED &&
        e.outcome !== OUTCOMES.REVEALED_ONLY &&
        isIndependentOutcome(e.outcome) &&
        (!scopedSet.size || scopedSet.has(e.subjectId))
    )
    .sort((a, b) => (a.ts || 0) - (b.ts || 0));

  if (todayAttempts.length < thresholds.consecutiveWrongTrigger) return null;

  // Group contiguous trailing round by subjectId (or taskId when available)
  const latest = todayAttempts[todayAttempts.length - 1];
  const targetSid = latest.subjectId;
  const targetTaskId = latest.taskId || null;

  const roundEvents = [];
  for (let i = todayAttempts.length - 1; i >= 0; i--) {
    const e = todayAttempts[i];
    if (e.subjectId !== targetSid) break;
    if (targetTaskId && e.taskId && e.taskId !== targetTaskId) break;
    roundEvents.unshift(e);
  }

  // Deduplicate by itemId keeping first independent attempt in this round
  const seenItem = new Map();
  for (const e of roundEvents) {
    if (e.itemId && !seenItem.has(e.itemId)) seenItem.set(e.itemId, e);
  }
  const uniqueAttempts = [...seenItem.values()];
  const totalInd = uniqueAttempts.length;
  const wrongEvents = uniqueAttempts.filter((e) => e.outcome === OUTCOMES.INDEPENDENT_WRONG);
  const correctCount = uniqueAttempts.filter((e) => e.outcome === OUTCOMES.INDEPENDENT_CORRECT).length;
  const accPct = totalInd > 0 ? Math.round((correctCount / totalInd) * 100) : 100;

  // Check Trigger 1: >= 5 independent first attempts in same round & accuracy < 40%
  const lowAccTriggered = totalInd >= thresholds.minRoundAttemptsForLowAcc && accPct < thresholds.lowAccThresholdPct;

  // Check Trigger 2: >= 2 consecutive independent wrongs in the same chapter/topic at the tail
  let tailConsecutiveWrong = [];
  for (let i = uniqueAttempts.length - 1; i >= 0; i--) {
    const e = uniqueAttempts[i];
    if (e.outcome !== OUTCOMES.INDEPENDENT_WRONG) break;
    if (
      tailConsecutiveWrong.length === 0 ||
      (e.chapter != null && e.chapter === tailConsecutiveWrong[0].chapter)
    ) {
      tailConsecutiveWrong.unshift(e);
    } else {
      break;
    }
  }
  const consecutiveTriggered = tailConsecutiveWrong.length >= thresholds.consecutiveWrongTrigger;

  if (!lowAccTriggered && !consecutiveTriggered) return null;

  const sData = subjectDataMap[targetSid] || null;
  const subMeta = getSubjectMeta(targetSid);
  const qMap = new Map((sData?.questions || []).map((q) => [q.id, q]));

  // Find dominant real chapter among wrong items (never invent tags)
  const chCounts = new Map();
  for (const we of wrongEvents) {
    const q = qMap.get(we.itemId);
    const chVal = q?.ch ?? we.chapter;
    if (chVal != null) chCounts.set(chVal, (chCounts.get(chVal) || 0) + 1);
  }
  const topChEntry = [...chCounts.entries()].sort((a, b) => b[1] - a[1])[0] || null;
  const topChNum = topChEntry ? topChEntry[0] : null;
  const chObj = topChNum != null ? (sData?.chapters || []).find((c) => c.ch === topChNum) : null;
  const chapterLabel = chObj ? `${chObj.code}${chObj.title ? ` · ${chObj.title}` : ''}` : '';
  const shortChapterName = chObj ? (chObj.title || chObj.code) : '';

  // Check real shared topic/motif or recorded mistake reason
  const recordedReasons = wrongEvents.map((e) => e.mistakeReason).filter(Boolean);
  const db = loadSubjectDB(targetSid);
  for (const we of wrongEvents) {
    const mk = db.mistakes?.[we.itemId]?.reason;
    if (mk && !recordedReasons.includes(mk)) recordedReasons.push(mk);
  }
  const topReasonId = recordedReasons[0] || null;
  const topReasonMeta = topReasonId ? getMistakeReasonMeta(topReasonId) : null;

  // Deterministic fingerprint for this exact round so dismissing/completing suppresses repeat nagging
  const wrongIds = wrongEvents.map((e) => e.itemId);
  const fingerprint = `rem:${todayKey}:${targetSid}:${targetTaskId || 'ch' + (topChNum ?? 'x')}:${wrongIds.slice(0, 6).join(',')}`;
  if (coachState?.dismissedOffers?.[fingerprint] || coachState?.remediatedOffers?.[fingerprint]) {
    return null;
  }

  // Pick up to `remediationPickCount` (default 2) representative wrong items, preferring same dominant chapter
  const sameChWrong = topChNum != null
    ? wrongEvents.filter((e) => (qMap.get(e.itemId)?.ch ?? e.chapter) === topChNum)
    : wrongEvents;
  const pickPool = sameChWrong.length ? sameChWrong : wrongEvents;
  const pickedEvents = pickPool.slice(0, thresholds.remediationPickCount);
  const pickedIds = pickedEvents.map((e) => e.itemId);

  let estRaw = 0;
  for (const id of pickedIds) {
    estRaw += estimateQuestionMinutes(targetSid, qMap.get(id));
  }
  // Include ~1.5 min for guided key-point review + 2 short retries
  const estMinutes = Math.max(2, Math.round(estRaw + 1.5));

  // Build truthful, concise factual copy (one action line + one evidence sentence)
  const groupName = shortChapterName || subMeta?.shortName || targetSid;
  const headline = lowAccTriggered
    ? `刚才练了 ${totalInd} 题，独立答对 ${correctCount} 题，先订正 ${pickedIds.length} 题`
    : `${groupName}连错 ${tailConsecutiveWrong.length} 题，先订正 ${pickedIds.length} 题`;

  const commonPointText = buildTruthfulCommonPoint({
    subjectId: targetSid,
    chapterObj: chObj,
    questions: pickedIds.map((id) => qMap.get(id)).filter(Boolean),
    recordedReasonMeta: topReasonMeta
  });

  return {
    fingerprint,
    triggerKind: lowAccTriggered ? 'low_round_accuracy' : 'consecutive_wrong',
    subjectId: targetSid,
    subjectName: subMeta?.shortName || targetSid,
    chapterIndex: topChNum,
    chapterLabel: chapterLabel || subMeta?.shortName || targetSid,
    shortChapterName: shortChapterName || subMeta?.shortName || targetSid,
    totalAttempted: totalInd,
    independentCorrect: correctCount,
    wrongCount: wrongEvents.length,
    accuracyPct: accPct,
    pickedIds,
    allWrongIds: wrongIds,
    estMinutes,
    recordedReasonId: topReasonId,
    recordedReasonMeta: topReasonMeta,
    headline,
    commonPointText
  };
}

/**
 * Derive a truthful common-point explanation strictly from real subject data across the
 * actual wrong questions (shared meeting/year evidence, probability motifs, circuit state,
 * or student-recorded mistake reason). When only chapter-level evidence exists, degrades
 * cleanly to chapter-level without fabricating `difficult[0]` as the student's confirmed cause.
 */
function buildTruthfulCommonPoint({ subjectId, chapterObj, questions = [], recordedReasonMeta = null }) {
  if (recordedReasonMeta) {
    return `你此前标注的错因是「${recordedReasonMeta.label}」：${recordedReasonMeta.tip}`;
  }
  if (subjectId === 'probability' && questions.length) {
    const analysis = analyzeProbabilityMotifs(questions);
    const hitMotif = analysis.motifs.find((m) => m.items.length >= Math.min(2, questions.length));
    if (hitMotif) {
      return `这几题都涉及「${hitMotif.topicTag}」：${hitMotif.confuseNote}`;
    }
  }
  if (questions.length >= 2) {
    const hasTagOrMatch = (q, tag, re) =>
      Array.isArray(q.coachTags) ? q.coachTags.includes(tag) : re.test(`${q.q || ''} ${q.ans || ''} ${q.key || ''}`);
    const hasYear = questions.some((q) =>
      hasTagOrMatch(q, 'year', /(?:哪一年|何时|年份|\b19\d{2}\b|\b20\d{2}\b|一九[二三四五六七八九]|二〇)/)
    );
    const hasMeeting = questions.some((q) =>
      hasTagOrMatch(
        q,
        'meeting',
        /(?:会议|全会|一大|二大|三大|四大|五大|六大|七大|八大|九大|十大|十一大|十二大|十三大|十四大|十五大|十六大|十七大|十八大|十九大|二十大|遵义|瓦窑堡|洛川|六届六中)/
      )
    );
    if (subjectId === 'maogai' && hasYear && hasMeeting) {
      return '这两道错题分别涉及相关事件的会议与年份，建议先回忆是哪次会议，再判断年份。';
    }
    if (
      (subjectId === 'analog-electronics' || subjectId === 'analog-electronics-opto') &&
      questions.every((q) => hasTagOrMatch(q, 'device', /(?:三极管|放大|饱和|截止|运放|二极管|静态工作点|MOS|BJT)/))
    ) {
      return '这两道错题都涉及器件工作状态与通路判断，建议先判器件状态（放大/饱和/截止），再列式计算。';
    }
    if (
      (subjectId === 'probability' || subjectId === 'probability-statistics') &&
      questions.every((q) => hasTagOrMatch(q, 'probDist', /(?:分布|期望|方差|密度|概率|独立|条件)/))
    ) {
      return '这两道错题都涉及分布与条件判断，建议先判题干条件与事件关系，再选对应公式。';
    }
    if (
      (subjectId === 'english-iv' || subjectId === 'english-translation') &&
      questions.every((q) =>
        Array.isArray(q.coachTags) ? q.coachTags.includes('hasText') : Boolean(`${q.q || ''} ${q.ans || ''} ${q.key || ''}`.trim())
      )
    ) {
      return '这两道错题都在同一单元语篇中，建议先回到原文材料定位依据句，再比对选项或译文结构。';
    }
    const sameCh = questions.every((q) => q.ch != null && q.ch === questions[0].ch);
    if (sameCh && chapterObj) {
      return `这两道错题都来自「${chapterObj.code} ${chapterObj.title}」（具体错因尚未确认），先不看完整解析，回忆本章核心区分点后再试。`;
    }
  }
  if (chapterObj) {
    return `这组错题集中在「${chapterObj.code} ${chapterObj.title}」（具体错因尚未确认），先回忆核心条件与区分点再试。`;
  }
  return '先不看完整解析，尝试用自己的话回忆核心条件与区分点后再试。';
}

/**
 * Check whether a candidate hint string would leak any option or answer token of `question`.
 * Used strictly as a safety gate (never string-replace masking); if unsafe, hint is withheld.
 */
function wouldLeakAnswer(candidateText, question) {
  if (!candidateText || !question) return false;
  const hay = String(candidateText).toLowerCase().replace(/\s+/g, '');
  if (!hay) return false;
  const sensitive = [];
  if (Array.isArray(question.a)) {
    for (const ans of question.a) {
      const s = String(ans || '').trim();
      if (!s) continue;
      const optIdx = 'ABCDEFGH'.indexOf(s.toUpperCase());
      if (optIdx >= 0 && Array.isArray(question.o) && question.o[optIdx]) {
        sensitive.push(String(question.o[optIdx]));
      } else if (s.length >= 2) {
        sensitive.push(s);
      }
    }
  }
  for (const tok of sensitive) {
    const clean = tok.toLowerCase().replace(/[《》“”"'（）()[\]\s，。、；：]/g, '');
    if (clean.length >= 2 && hay.includes(clean)) return true;
    // Also check 4-digit years or Chinese years present in the correct option
    const years = tok.match(/(?:19\d{2}|20\d{2}|一[八九][〇零一二三四五六七八九]{2}|二[〇零][〇零一二三四五六七八九]{2})/g) || [];
    for (const yr of years) {
      if (hay.includes(yr.toLowerCase())) return true;
    }
  }
  return false;
}

/**
 * Build a concrete, subject-aware guided remediation payload for a specific mistake reason & question.
 * Works across all 13 registered subjects with clean generic fallback when specialized data isn't present.
 *
 * Anti-leak guarantee (R2-B):
 * - First-layer `minimalHint` ONLY gives a thinking path / method cue.
 * - `question.key`, mnemonics/口诀, and `matchCard.back` are strictly placed in `revealLayer`
 *   (only displayed after answer reveal, never in pre-submit `minimalHint`).
 */
export function buildGuidedRemediationStep({ subjectId, question, subjectData = null, reasonId = null, attemptRound = 1 } = {}) {
  const reasonMeta = reasonId ? getMistakeReasonMeta(reasonId) : null;
  const chapters = subjectData?.chapters || [];
  const cards = subjectData?.cards || [];
  const questions = subjectData?.questions || [];
  const chObj = question ? chapters.find((c) => c.ch === question.ch) : null;
  const hasVar = question && hasVariantGenerator(subjectId, question.id);
  const mode = question ? getMode(question) : 'single';
  const hasExplanation = Boolean(question?.ans && String(question.ans).trim().length > 12);

  const sibling = questions.find((q) => q.ch === question?.ch && q.id !== question?.id && getMode(q) === mode)
    || questions.find((q) => q.ch === question?.ch && q.id !== question?.id)
    || null;
  const matchCard = cards.find((c) => c.ch === question?.ch) || cards[0] || null;

  // Transfer drill (same knowledge point, different question or verified variant)
  const transferDrill = hasVar
    ? { kind: 'variant', label: '同知识点迁移测试（改数变式）', isTransfer: true }
    : sibling
      ? { kind: 'sibling', itemId: sibling.id, label: '同知识点迁移测试（换一道同类题）', isTransfer: true }
      : null;

  // Reveal-only layer (safe to show AFTER submit/reveal; NEVER shown in pre-submit minimalHint)
  const revealLayer = {
    keyCue: question?.key || null,
    cardBack: matchCard?.back ? `${matchCard.ask} → ${matchCard.back}` : null
  };

  // Escalation guard: after 2nd failed attempt in remediation, stop endless retry & offer foundational step or exit
  if (attemptRound >= 3) {
    const fallbackDrill = hasVar
      ? { kind: 'variant', label: '换数变式基础重算' }
      : sibling
        ? { kind: 'sibling', itemId: sibling.id, label: '换一道本章基础同类题' }
        : { kind: 'chapter_guide', ch: question?.ch ?? 0, label: '查看本章基础精读' };
    return {
      strategy: 'exit_or_help',
      badge: '避免死磕',
      recallPrompt: '这道题已经连续卡住，继续硬刷容易消耗精力。可以先看本章基础要点或换一道同类基础题，也可以标记「待求助」、先换一科或结束今天。',
      minimalHint: null,
      hasMinimalHint: false,
      revealLayer,
      hasDetailedExplanation: hasExplanation,
      secondaryDrill: fallbackDrill,
      transferDrill,
      actionButtons: [
        { id: 'mark_help', label: '★ 标记待求助并跳过' },
        { id: 'switch_subject', label: '先换一科' },
        { id: 'take_break', label: '今天到这里' }
      ]
    };
  }

  // Discipline-specific thinking path cues (Section III.2):
  // 数学先判条件，模电先判状态，英语先找材料，记忆题先主动回忆
  let subjectCue = '';
  let safeThinkingHint = '';
  if (subjectId === 'maogai') {
    subjectCue = isSubjective(question)
      ? '先主动回忆 2–3 条核心提纲关键词，再对照参考答案自评（大题自评与客观首答分开记录）。'
      : '记忆题先主动回忆对应历史时期、会议背景或教材核心提法，再排除张冠李戴的干扰项。';
    safeThinkingHint = '思考路径：① 先确定题干问的是“哪一时期/哪次会议/哪一概念”；② 回忆该事件的前后因果关系；③ 再逐一排除时间或提法不符的选项。';
  } else if (subjectId === 'probability' || subjectId === 'probability-statistics' || subjectId === 'signals-and-systems') {
    subjectCue = '数学类题先判条件：先判断①题干给定了什么已知条件与分布/系统性质，②适用哪条定理或公式及积分限，再动笔计算。';
    safeThinkingHint = '思考路径：① 列出题干已知条件与未知量；② 判断事件关系/分布类型或变换性质；③ 检查公式适用前提与边界条件后再代入。';
  } else if (subjectId === 'analog-electronics' || subjectId === 'analog-electronics-opto') {
    subjectCue = '模电题先判状态：先判断器件工作状态（放大/饱和/截止）与直流通路/交流通路，再核对单位（mA/μA/kΩ）后计算。';
    safeThinkingHint = '思考路径：① 先画直流通路判断器件处于放大、饱和还是截止区；② 再看交流等效电路与反馈类型；③ 最后核对符号与数量级单位。';
  } else if (subjectId === 'english-iv' || subjectId === 'english-translation') {
    subjectCue = mode === 'subjective'
      ? '英语题先找材料结构：拆清原句主干与修饰关系，先独立写出译文，再对照参考表达与固定搭配。'
      : '英语题先找材料依据：先回到上方阅读材料定位原文对应句，再逐一比对选项限定词与同义替换。';
    safeThinkingHint = mode === 'subjective'
      ? '思考路径：① 先划出原句主谓宾主干；② 标出定语/状语从句与固定搭配；③ 按中文或英文语序重组后再检查时态与词性。'
      : '思考路径：① 提取题干关键词回原文定位依据句；② 比对原文与选项的否定词、程度词和主语；③ 排除无中生有与偷换概念项。';
  } else {
    subjectCue = '先理清题干条件与概念边界（输入 → 判别条件 → 输出），再逐步核对选项或步骤。';
    safeThinkingHint = '思考路径：① 标出题干核心限定词与已知条件；② 回忆对应定义、定理或执行流程；③ 用反例或边界情况检验你的判断。';
  }

  // Reason-specific concrete method (never leaking answer/card-back/question.key!)
  let strategy = 'recall_then_try';
  let badge = '先回忆一步';
  let recallPrompt = subjectCue;
  let minimalHint = safeThinkingHint;
  let secondaryDrill = hasVar
    ? { kind: 'variant', label: '打开改数变式重算' }
    : sibling
      ? { kind: 'sibling', itemId: sibling.id, label: '练一道本章同类题' }
      : { kind: 'chapter_guide', ch: question?.ch ?? 0, label: '查看本章基础精读' };

  if (reasonId === 'concept' || reasonId === 'confusion') {
    strategy = 'concept_contrast';
    badge = '概念辨析';
    recallPrompt = '先对比本题最容易混淆的两个概念各自成立的必要条件与适用范围，想清反例后再重新判断。';
    minimalHint = '辨析路径：① 写出两个易混概念的核心差异点；② 核对题干条件满足哪一边的必要前提；③ 排除把概念边界混为一谈的选项。';
  } else if (reasonId === 'forgot' || reasonId === 'formula') {
    strategy = 'formula_recall';
    badge = '主动回忆公式/要点';
    recallPrompt = matchCard && !wouldLeakAnswer(matchCard.ask, question)
      ? `先闭眼主动回忆与「${String(matchCard.ask).slice(0, 40)}」相关的定义/公式与适用条件，再尝试作答（卡片背面将在提交后揭晓）。`
      : '先在草稿纸或心里主动回忆公式、定义与适用条件，再尝试作答。';
    minimalHint = matchCard && !wouldLeakAnswer(matchCard.ask, question)
      ? `主动回忆提示：先试着回答「${String(matchCard.ask).slice(0, 48)}」，确认前提条件后再回到本题（答案要点在揭晓层查看）。`
      : '回忆路径：① 先写出相关基本定义或通用公式形式；② 确认各符号含义与适用条件；③ 再代入本题判断。';
  } else if (reasonId === 'method') {
    strategy = 'method_choice';
    badge = '先判解法再动笔';
    recallPrompt = '先回答两个问题：① 这道题该用哪种方法/模型？② 题干中哪句话是判断依据？想清后再动笔。';
    minimalHint = '选法路径：① 识别题干给出的关键结构或特征词；② 列出 2 种候选解法并排除不满足前提的一种；③ 按选定方法走第一步。';
  } else if (reasonId === 'calculation') {
    strategy = hasVar ? 'variant_recalc' : 'similar_recalc';
    badge = hasVar ? '换数变式重算' : '同类题复算';
    recallPrompt = hasVar
      ? '本题支持已验证的改数变式：先核对上一步符号、单位与边界条件，再换一组参数亲手算一遍（原题与变式成绩分开记录）。'
      : '先检查上一步代入的符号、单位或边界条件，再做一道本章同类计算题验证。';
    if (hasVar) {
      secondaryDrill = { kind: 'variant', label: '打开改数变式重算' };
    } else if (sibling) {
      secondaryDrill = { kind: 'sibling', itemId: sibling.id, label: '练一道本章同类题' };
    }
    minimalHint = '验算路径：① 独立检查正负号与单位换算；② 用量纲或极端值估算结果范围；③ 逐行核对中间代入步骤。';
  } else if (reasonId === 'misread' || reasonId === 'careless') {
    strategy = 'condition_check';
    badge = '圈出题干限定词';
    recallPrompt = '先重读题干，圈出容易漏看的限定条件（如「不正确 / 除外 / 独立 / 互斥 / 有效值 / 峰值 / 单位」），再重选。';
    minimalHint = '审题路径：① 确认题目问的是“正确”还是“错误/除外”；② 划出所有数值、时间或前提限定词；③ 逐项核对再提交。';
  } else if (reasonId === 'clueless' || attemptRound === 2) {
    strategy = 'foundational_step';
    badge = attemptRound === 2 ? '换一种更基础的练法' : '回退基础要点';
    recallPrompt = '先退回本章基础精读或换一道更基础的同类题理清核心定义，再回头独立试做。';
    secondaryDrill = { kind: 'chapter_guide', ch: question?.ch ?? 0, label: '查看本章基础精读' };
    minimalHint = safeThinkingHint;
  }

  // Final safety gate: if candidate hint somehow leaks answer text, fall back to null (never string-replace)
  if (wouldLeakAnswer(minimalHint, question)) {
    minimalHint = null;
  }

  return {
    strategy,
    badge,
    reasonLabel: reasonMeta?.label || null,
    recallPrompt,
    minimalHint,
    hasMinimalHint: Boolean(minimalHint),
    revealLayer,
    hasDetailedExplanation: hasExplanation,
    subjectCue,
    secondaryDrill,
    transferDrill
  };
}

function extractChapterContext(subjectId, itemIds = [], subjectDataMap = {}) {
  const sData = subjectId ? subjectDataMap[subjectId] : null;
  if (!sData || !Array.isArray(itemIds) || !itemIds.length) {
    return { chapterIndex: null, chapterIds: [], isMultiChapter: false };
  }
  const qMap = new Map((sData.questions || []).map((q) => [q.id, q]));
  const counts = new Map();
  const order = [];
  for (const id of itemIds) {
    const q = qMap.get(id);
    if (!q || q.ch == null) continue;
    if (!counts.has(q.ch)) order.push(q.ch);
    counts.set(q.ch, (counts.get(q.ch) || 0) + 1);
  }
  const chapterIds = [...order].sort((a, b) => (counts.get(b) || 0) - (counts.get(a) || 0));
  return {
    chapterIndex: chapterIds.length === 1 ? chapterIds[0] : null,
    chapterIds,
    isMultiChapter: chapterIds.length > 1
  };
}

function classifyRetentionSourceForItem({ subjectId, itemId, itemType = 'question', explicitSourceDateKey = null, explicitSourceKind = null, events = [], yesterdayKey }) {
  const resolvedType = itemType || (isCardId(itemId) ? 'card' : 'question');
  if (explicitSourceKind && explicitSourceKind !== 'other_due') {
    return {
      sourceDateKey: explicitSourceDateKey || null,
      sourceKind: explicitSourceKind,
      isYesterday: explicitSourceDateKey === yesterdayKey
    };
  }
  // Inspect latest non-remediation, non-variant attempt before today for this exact (subjectId, itemType, itemId)
  let latestEv = null;
  for (let i = (events || []).length - 1; i >= 0; i--) {
    const e = events[i];
    if (!e || e.type !== 'attempt' || e.isRemediation || e.isVariant || e.outcome === OUTCOMES.SKIPPED) continue;
    if (e.subjectId !== subjectId || e.itemId !== itemId) continue;
    const evType = e.itemType || (isCardId(e.itemId) ? 'card' : 'question');
    if (evType !== resolvedType) continue;
    if (explicitSourceDateKey && e.dateKey !== explicitSourceDateKey) continue;
    if (!latestEv || (e.ts || 0) > (latestEv.ts || 0)) latestEv = e;
  }
  if (!latestEv) {
    return {
      sourceDateKey: explicitSourceDateKey || null,
      sourceKind: explicitSourceKind || 'other_due',
      isYesterday: explicitSourceDateKey === yesterdayKey
    };
  }
  let kind = 'other_due';
  if (isWrongOutcome(latestEv.outcome)) kind = 'wrong';
  else if (latestEv.outcome === OUTCOMES.GUESSED_CORRECT) kind = 'guessed';
  else if (latestEv.outcome === OUTCOMES.REVEALED_ONLY || latestEv.outcome === OUTCOMES.HINT_CORRECT || latestEv.usedHint) kind = 'assisted';
  else if (
    latestEv.outcome === OUTCOMES.INDEPENDENT_CORRECT ||
    latestEv.outcome === OUTCOMES.SUBJECTIVE_CORRECT ||
    latestEv.outcome === OUTCOMES.PAPER_SELF_CORRECT
  ) {
    kind = 'correct_check';
  }
  return {
    sourceDateKey: latestEv.dateKey || explicitSourceDateKey || null,
    sourceKind: kind,
    isYesterday: (latestEv.dateKey || explicitSourceDateKey) === yesterdayKey
  };
}

/**
 * Pure, deterministic central Coach Decision Engine (Section III.3).
 * Computes the single primary recommendation, factual reason, expandable "why",
 * budget summary, and concrete alternative exits.
 */
export function decideNextCoachAction({
  now = new Date(),
  scopeId = null,
  college = null,
  profile = null,
  scopedSubjects = [],
  subjectDataMap = {},
  failedSubjectIds = [],
  plan = null,
  todaySummary = {},
  events = [],
  resumeState = { session: null, validation: null, invalidNotice: null },
  coachState = defaultCoachState(),
  disciplineState = null,
  thresholds = COACH_THRESHOLDS
} = {}) {
  const todayKey = getLocalDateKey(now);
  const yesterdayKey = shiftLocalDateKey(todayKey, -1);
  const cfg = loadPlannerConfig();
  const scopedSubjectIds = scopedSubjects.map((s) => s.id);
  const scopeKey = scopeId || college?.id || 'global';

  // Compute transparent budget summary
  const defaultDailyMinutes = plan?.defaultDailyMinutes || cfg.dailyMinutes || 45;
  const usedEffectiveSec = Math.max(0, Number(todaySummary?.effectiveSec) || 0);
  const usedEffectiveMin = Math.round(usedEffectiveSec / 60);
  const isMinimalDay = Boolean(plan?.minimalDay);
  const todayBudgetMode = plan?.todayBudgetMode || 'total';
  const todayBudgetMinutes = plan?.budgetMinutes ?? defaultDailyMinutes;

  const pendingTasks = (plan?.tasks || []).filter((t) => t.status !== 'done' && t.status !== 'deferred');
  const deferredTasks = (plan?.tasks || []).filter((t) => t.status === 'deferred');
  const remainingTodoCount =
    plan?.remainingTargetCount != null
      ? plan.remainingTargetCount
      : pendingTasks.reduce((s, t) => s + Math.max(0, (t.targetCount || 0) - Math.min(t.targetCount || 0, t.doneCount || 0)), 0);
  const remainingTodoMin =
    plan?.remainingEstMinutes != null
      ? plan.remainingEstMinutes
      : pendingTasks.reduce((s, t) => s + (t.estMinutes || 0), 0);

  // R2-F: "从现在起还有 X 分钟" strictly decrements by effective seconds elapsed AFTER the override anchor!
  const remainingAnchorSec = Math.max(0, Number(plan?.todayBudgetAnchorEffectiveSec) || 0);
  const elapsedSinceBudgetSetSec =
    todayBudgetMode === 'remaining' && plan?.todayBudgetRemainingInput != null
      ? Math.max(0, usedEffectiveSec - remainingAnchorSec)
      : 0;
  const elapsedSinceBudgetSetMin = Math.round(elapsedSinceBudgetSetSec / 60);

  const remainingAvailableMin = isMinimalDay
    ? Math.max(0, (plan?.minimalDayMaxMinutes || thresholds.lowEnergyMaxMinutes) - Math.max(0, usedEffectiveMin - (plan?.completedEstMinutes || 0)))
    : todayBudgetMode === 'remaining' && plan?.todayBudgetRemainingInput != null
      ? Math.max(0, Math.round(plan.todayBudgetRemainingInput) - elapsedSinceBudgetSetMin)
      : Math.max(0, todayBudgetMinutes - usedEffectiveMin);

  const budgetSummary = {
    defaultDailyMinutes,
    todayBudgetMinutes,
    todayBudgetMode,
    todayBudgetRemainingInput: plan?.todayBudgetRemainingInput ?? null,
    elapsedSinceBudgetSetMin,
    usedEffectiveSec,
    usedEffectiveMin,
    remainingAvailableMin,
    remainingTodoMin,
    remainingTodoCount,
    isMinimalDay,
    stashedCount: Array.isArray(plan?.budgetStash) ? plan.budgetStash.reduce((s, x) => s + (x.targetCount || 0), 0) : 0,
    tradeoffs: Array.isArray(plan?.budgetTradeoffs) ? plan.budgetTradeoffs : []
  };

  // Check if any in-scope subject has an active unsubmitted formal mock exam (Priority B guard!)
  let activeExamSubject = null;
  for (const s of scopedSubjects) {
    const db = loadSubjectDB(s.id);
    if (db?.exam && !db.exam.submitted) {
      activeExamSubject = { meta: s, exam: db.exam };
      break;
    }
  }

  // Base alternatives available to students
  const hasAnyExamDate = scopedSubjects.some((s) => Boolean(getExamDate(s.id)));
  const voluntaryStop = coachState?.voluntaryStops?.[scopeKey];
  const isStoppedToday = Boolean(voluntaryStop && voluntaryStop.dateKey === todayKey);

  // Filter pending tasks honoring user's "先换一科" / "换一个" deterministic skip list
  const skipState = coachState?.skippedTasks?.[scopeKey];
  const skippedTaskIds = new Set(skipState && skipState.dateKey === todayKey ? skipState.taskIds || [] : []);
  const skippedSubIds = new Set(skipState && skipState.dateKey === todayKey ? skipState.subjectIds || [] : []);

  const orderedPending = [...pendingTasks].sort((a, b) => {
    const aSkipped = skippedTaskIds.has(a.id) || skippedSubIds.has(a.subjectId) ? 1 : 0;
    const bSkipped = skippedTaskIds.has(b.id) || skippedSubIds.has(b.subjectId) ? 1 : 0;
    if (aSkipped !== bSkipped) return aSkipped - bSkipped;
    return 0; // preserve plan's priority / manualOrder
  });
  const nextPendingTask = orderedPending[0] || null;
  const altPendingTask = orderedPending.find((t) => t.id !== nextPendingTask?.id && t.subjectId !== nextPendingTask?.subjectId) || orderedPending[1] || null;

  // Priority A: All in-scope subjects failed to load
  if (scopedSubjects.length > 0 && Object.keys(subjectDataMap || {}).length === 0 && failedSubjectIds.length > 0) {
    return {
      kind: 'load_failed',
      fingerprint: `load_failed:${todayKey}:${scopeKey}`,
      subjectId: null,
      subjectName: college?.shortName || '今日学习',
      chapterLabel: '题库加载异常',
      headline: '本院题库暂未加载成功，已保留你的历史记录。',
      actionTitle: '重新加载题库',
      primaryCta: '重试加载题库',
      secondaryCta: '查看离线缓存',
      itemCount: 0,
      estMinutes: 0,
      reason: `有 ${failedSubjectIds.length} 门应加载科目未能读取，未混入无关学院课程。`,
      whyDetails: ['当前为真实加载失败，可直接重试或检查离线缓存设置。'],
      budgetSummary,
      remediation: null,
      activeExamSubject,
      invalidNotice: resumeState?.invalidNotice || null,
      hasAnyExamDate
    };
  }

  // Priority B1: Active formal mock exam in progress (isolate exam: no teaching popups, no answer clues!)
  if (activeExamSubject) {
    const answeredN = Object.keys(activeExamSubject.exam.a || {}).length;
    const totalN = activeExamSubject.exam.q?.length || 0;
    return {
      kind: 'active_exam',
      fingerprint: `exam:${activeExamSubject.meta.id}:${activeExamSubject.exam.time}`,
      subjectId: activeExamSubject.meta.id,
      subjectName: activeExamSubject.meta.shortName,
      chapterLabel: '仿真模考进行中',
      headline: `你有一场未交卷的「${activeExamSubject.exam.title}」（已答 ${answeredN}/${totalN} 题）。`,
      actionTitle: activeExamSubject.exam.title,
      primaryCta: '回到模考继续作答',
      secondaryCta: '稍后再继续',
      itemCount: Math.max(0, totalN - answeredN),
      estMinutes: Math.max(5, Math.round((activeExamSubject.exam.cardMin || 60) * 0.5)),
      reason: '正式模考期间暂停教学推荐与答案提示，优先保住你的完整试卷草稿。',
      whyDetails: ['正在进行的模考草稿已自动保存在本地，随时可回到原位置继续。'],
      budgetSummary,
      remediation: null,
      activeExamSubject,
      invalidNotice: null,
      hasAnyExamDate
    };
  }

  // Priority B2: Valid resumable practice session (same task / draft preserved!)
  if (resumeState?.session && !isStoppedToday) {
    const sess = resumeState.session;
    const subMeta = getSubjectMeta(sess.subjectId);
    const answered = sess.ledger?.answered || 0;
    const remCount = Math.max(1, (sess.queue?.length || 1) - answered);
    const sData = subjectDataMap[sess.subjectId];
    const qMap = new Map([...((sData?.questions || []).map((q) => [q.id, q])), ...((sData?.cards || []).map((c) => [c.id, c]))]);
    let remRaw = 0;
    for (let i = sess.idx || 0; i < (sess.queue?.length || 0); i++) {
      remRaw += estimateQuestionMinutes(sess.subjectId, qMap.get(sess.queue[i]));
    }
    const estMinutes = Math.max(1, Math.round(remRaw));

    // Check if an urgent exam-day task now conflicts with this non-exam-day draft
    const examTodayTask = orderedPending.find((t) => t.stage === 'exam_cram' && t.subjectId !== sess.subjectId);
    const conflictNote = examTodayTask
      ? `注意：${examTodayTask.subjectName}今日考试，你可先继续这份草稿，或切换去考前急救（原草稿会保留）。`
      : null;

    const resumeCh = extractChapterContext(sess.subjectId, (sess.queue || []).slice(sess.idx || 0), subjectDataMap);

    return {
      kind: 'resume',
      fingerprint: `resume:${sess.id}:${sess.idx}`,
      subjectId: sess.subjectId,
      subjectName: subMeta?.shortName || sess.subjectId,
      chapterIndex: resumeCh.chapterIndex,
      chapterIds: resumeCh.chapterIds,
      isMultiChapter: resumeCh.isMultiChapter,
      chapterLabel: sess.isRetention ? '闭卷复测暂存' : '中断续学',
      headline: `第 ${(sess.idx || 0) + 1} / ${sess.queue.length} 题已暂存${sess.draft?.length ? `（已选 ${sess.draft.join('')} 未提交）` : ''}，已答 ${answered} 题。`,
      actionTitle: sess.taskTitle || `${subMeta?.shortName || ''} 练习`,
      primaryCta: `继续第 ${(sess.idx || 0) + 1}/${sess.queue.length} 题 · 约 ${estMinutes} 分钟`,
      secondaryCta: examTodayTask ? `切到${examTodayTask.subjectName}考前急救` : '先换一科',
      secondaryTask: examTodayTask || altPendingTask || null,
      itemCount: remCount,
      estMinutes,
      reason: conflictNote || '从顶部主按钮、任务行或继续卡进入都将恢复同一轮草稿与答题记录。',
      whyDetails: [
        `暂存来源：${sess.taskTitle || '练习队列'}（同一轮会话 ID：${sess.id}）`,
        resumeState.validation?.reason || '当前暂存的学院、日期、考期与题库状态均有效。'
      ],
      budgetSummary,
      session: sess,
      taskId: sess.taskId || null,
      remediation: null,
      activeExamSubject: null,
      invalidNotice: null,
      hasAnyExamDate
    };
  }

  // Priority E0: Student explicitly chose "今天到这里"
  if (isStoppedToday) {
    return {
      kind: 'voluntary_stop',
      fingerprint: `stop:${todayKey}:${scopeKey}`,
      subjectId: null,
      subjectName: college?.shortName || '今日学习',
      chapterLabel: '今日已收口',
      headline: `今天已有效作答 ${todaySummary?.answered || 0} 题（${usedEffectiveMin} 分钟），已按你的选择安心停在这里。`,
      actionTitle: '今天到这里，明天见',
      primaryCta: '查看明日计划',
      secondaryCta: '恢复今日任务',
      itemCount: 0,
      estMinutes: 0,
      reason: '主动结束不会把未做完的题算成完成，也不会抹掉今天的真实记录；明天会按当天可用时间重新安排。',
      whyDetails: [
        `今日有效学习 ${usedEffectiveMin} 分钟，有效作答 ${todaySummary?.answered || 0} 题。`,
        remainingTodoCount > 0 ? `未开始的 ${remainingTodoCount} 题不会一次性堆压，明天按预算顺滑衔接。` : '今日待办已清零。'
      ],
      budgetSummary,
      remediation: null,
      activeExamSubject: null,
      invalidNotice: resumeState?.invalidNotice || null,
      hasAnyExamDate
    };
  }

  // Priority C: Short Remediation after recent low-accuracy / consecutive-wrong round (Day 1 Flagship!)
  const remNeed = detectShortRemediationNeed({
    events,
    todayKey,
    scopedSubjectIds,
    subjectDataMap,
    coachState,
    thresholds
  });
  if (remNeed) {
    const donor = pendingTasks.find(
      (t) => t.status === 'pending' && (t.doneCount || 0) === 0 && t.stage !== 'retention' && !t.locked
    );
    const nextPlanLabel = nextPendingTask ? `按计划学${nextPendingTask.subjectName}` : '先换一科';
    const tradeoffLine = donor
      ? `接受后，这 ${remNeed.estMinutes} 分钟将从未开始的${donor.subjectName}${donor.stage === 'new_study' ? '新题' : '任务'}中调出，今天总时长不增加。`
      : '这是一次 2 题短订正，不强制重复整轮；订正记录与隔日闭卷验证分开统计。';

    const remCh = extractChapterContext(remNeed.subjectId, remNeed.pickedIds, subjectDataMap);

    return {
      kind: 'short_remediation',
      fingerprint: remNeed.fingerprint,
      subjectId: remNeed.subjectId,
      subjectName: remNeed.subjectName,
      chapterIndex: remCh.chapterIndex ?? remNeed.chapterIndex,
      chapterIds: remCh.chapterIds.length ? remCh.chapterIds : remNeed.chapterIndex != null ? [remNeed.chapterIndex] : [],
      isMultiChapter: remCh.isMultiChapter,
      chapterLabel: remNeed.shortChapterName,
      headline: remNeed.headline,
      actionTitle: `${remNeed.subjectName} · ${remNeed.shortChapterName}`,
      primaryCta: `先订正 ${remNeed.pickedIds.length} 题 · 约 ${remNeed.estMinutes} 分钟`,
      secondaryCta: nextPlanLabel,
      secondaryTask: nextPendingTask,
      itemCount: remNeed.pickedIds.length,
      estMinutes: remNeed.estMinutes,
      reason: remNeed.commonPointText,
      whyDetails: [
        `依据：刚才完成的「${remNeed.subjectName} · ${remNeed.shortChapterName}」共 ${remNeed.totalAttempted} 题独立首答，答对 ${remNeed.independentCorrect} 题（${remNeed.accuracyPct}%）。`,
        tradeoffLine,
        '同日短订正只帮你当场纠正误解，不会消掉明天的隔日闭卷复测机会。'
      ],
      budgetSummary,
      queueIds: remNeed.pickedIds,
      remediation: remNeed,
      activeExamSubject: null,
      invalidNotice: resumeState?.invalidNotice || null,
      hasAnyExamDate
    };
  }

  // Priority D1: Next-Day Closed-Book Retention Review (Day 2 Flagship!)
  if (nextPendingTask && nextPendingTask.stage === 'retention') {
    const doneSet = new Set(nextPendingTask.completedIds || []);
    const allItems = Array.isArray(nextPendingTask.queueItems) ? nextPendingTask.queueItems : [];
    const remItems = allItems.filter((x) => !doneSet.has(`${x.subjectId}:${x.itemId}`));
    const firstSid = remItems[0]?.subjectId || nextPendingTask.subjectId;
    const firstSubMeta = getSubjectMeta(firstSid);
    const sameSubItems = remItems.filter((x) => x.subjectId === firstSid);
    const otherSubIds = [...new Set(remItems.filter((x) => x.subjectId !== firstSid).map((x) => x.subjectId))];

    // Deduplicate combined same-subject items across retention + siblingDue by (subjectId, itemType, itemId)
    const siblingDue = pendingTasks.find((t) => t.stage === 'due_review' && t.subjectId === firstSid);
    const siblingDoneSet = new Set(siblingDue?.completedIds || []);
    const siblingRemIds = siblingDue
      ? (siblingDue.queueIds || []).filter((id) => !siblingDoneSet.has(`${firstSid}:${id}`))
      : [];

    const dedupCombined = new Map();
    const fallbackSrcDate = nextPendingTask.sourceDateKey || null;
    for (const it of sameSubItems) {
      const iType = it.itemType || (isCardId(it.itemId) ? 'card' : 'question');
      const key = `${it.subjectId}::${iType}::${it.itemId}`;
      if (!dedupCombined.has(key)) {
        const info = classifyRetentionSourceForItem({
          subjectId: it.subjectId,
          itemId: it.itemId,
          itemType: iType,
          explicitSourceDateKey: it.sourceDateKey || fallbackSrcDate,
          explicitSourceKind: it.sourceKind || null,
          events,
          yesterdayKey
        });
        dedupCombined.set(key, { ...it, itemType: iType, bucket: 'retention', ...info });
      }
    }
    for (const id of siblingRemIds) {
      const iType = isCardId(id) ? 'card' : 'question';
      const key = `${firstSid}::${iType}::${id}`;
      if (!dedupCombined.has(key)) {
        const info = classifyRetentionSourceForItem({
          subjectId: firstSid,
          itemId: id,
          itemType: iType,
          explicitSourceDateKey: null,
          explicitSourceKind: null,
          events,
          yesterdayKey
        });
        dedupCombined.set(key, { subjectId: firstSid, itemId: id, itemType: iType, bucket: 'due_review', ...info });
      }
    }

    const counts = { wrong: 0, correct_check: 0, guessed: 0, assisted: 0, repeated_wrong: 0, other_due: 0 };
    const dateSet = new Set();
    for (const entry of dedupCombined.values()) {
      const k = entry.sourceKind in counts ? entry.sourceKind : 'other_due';
      counts[k]++;
      if (entry.sourceDateKey) dateSet.add(entry.sourceDateKey);
    }

    const uniqueDates = [...dateSet].sort();
    const primarySourceDate =
      uniqueDates.length === 1 ? uniqueDates[0] : fallbackSrcDate && dateSet.has(fallbackSrcDate) ? fallbackSrcDate : uniqueDates[uniqueDates.length - 1] || null;
    const dateLabel =
      uniqueDates.length > 1
        ? `${primarySourceDate === yesterdayKey ? '昨天' : primarySourceDate}及更早`
        : primarySourceDate === yesterdayKey
          ? '昨天'
          : primarySourceDate || '';

    const breakdownParts = [];
    if (counts.wrong > 0) breakdownParts.push(`${counts.wrong} 道答错题`);
    if (counts.correct_check > 0) breakdownParts.push(`${counts.correct_check} 道答对抽测`);
    if (counts.guessed > 0) breakdownParts.push(`${counts.guessed} 道蒙对题`);
    if (counts.assisted > 0) breakdownParts.push(`${counts.assisted} 道看答案/提示题`);
    if (counts.repeated_wrong > 0) breakdownParts.push(`${counts.repeated_wrong} 道历史反复错题`);
    if (counts.other_due > 0) breakdownParts.push(`${counts.other_due} 道到期复习题`);

    const subShort = firstSubMeta?.shortName || '';
    const dueRem = siblingRemIds.length;
    const totalCombined = dedupCombined.size;
    let headline = '';

    if (otherSubIds.length > 0) {
      const nextOtherName = getSubjectMeta(otherSubIds[0])?.shortName || otherSubIds[0];
      const datePrefix = dateLabel ? `${dateLabel}的` : '';
      headline = `跨科闭卷复测共 ${remItems.length} 题（${datePrefix}待复习）：先测${subShort} ${sameSubItems.length} 题，完成后继续${nextOtherName}。`;
    } else if (counts.wrong === totalCombined && totalCombined > 0) {
      headline = dueRem > 0
        ? `${dateLabel}${subShort}有 ${counts.wrong} 道答错题待验证，先闭卷试 ${sameSubItems.length} 道，另 ${dueRem} 道安排在到期复习。`
        : `${dateLabel}${subShort}有 ${counts.wrong} 道答错题待验证，今天先闭卷独立试 ${sameSubItems.length} 道。`;
    } else if (counts.correct_check === totalCombined && totalCombined > 0) {
      headline = dueRem > 0
        ? `${dateLabel}${subShort}答对的 ${counts.correct_check} 题今天进入记忆抽测，先闭卷试 ${sameSubItems.length} 道，另 ${dueRem} 道安排在到期复习。`
        : `${dateLabel}${subShort}答对的 ${counts.correct_check} 题今天抽测保留率，先闭卷试 ${sameSubItems.length} 道。`;
    } else if (breakdownParts.length > 0) {
      const desc = breakdownParts.join('、');
      headline = dueRem > 0
        ? `${dateLabel ? `${dateLabel}` : ''}${subShort}有 ${desc}（共 ${totalCombined} 题），先闭卷试 ${sameSubItems.length} 道，另 ${dueRem} 道在到期复习。`
        : `${dateLabel ? `${dateLabel}` : ''}${subShort}有 ${desc}，先闭卷独立试 ${sameSubItems.length} 道。`;
    } else {
      headline = `${subShort}有 ${sameSubItems.length} 道待复习题，先闭卷独立试一试检验真实保留率。`;
    }

    const retCh = extractChapterContext(firstSid, sameSubItems.map((x) => x.itemId), subjectDataMap);

    return {
      kind: 'retention',
      fingerprint: `ret:${nextPendingTask.id}:${firstSid}:${remItems.length}`,
      subjectId: firstSid,
      subjectName: firstSubMeta?.shortName || nextPendingTask.subjectName,
      chapterIndex: retCh.chapterIndex,
      chapterIds: retCh.chapterIds,
      isMultiChapter: retCh.isMultiChapter,
      chapterLabel: '闭卷隔日复测',
      headline,
      actionTitle: `${firstSubMeta?.shortName || '跨科'} · 闭卷隔日复测（${sameSubItems.length} 题）`,
      primaryCta: `开始闭卷复测 ${sameSubItems.length} 题 · 约 ${nextPendingTask.estMinutes} 分钟`,
      secondaryCta: altPendingTask ? `先做${altPendingTask.subjectName}` : '章节精读',
      secondaryTask: altPendingTask,
      itemCount: sameSubItems.length,
      estMinutes: nextPendingTask.estMinutes,
      reason: breakdownParts.length
        ? `来源核对（${dateLabel || '待复习'}）：${breakdownParts.join('、')}。闭卷复测隐藏答案与提示，仅独立首答计入隔日保留率。`
        : nextPendingTask.reason || '闭卷复测隐藏答案、错因与章节提示，独立首答结果才计入隔日保留率。',
      retentionBreakdown: {
        sourceDateKey: primarySourceDate,
        dateLabel: dateLabel || '待复习',
        totalCombined,
        batchCount: sameSubItems.length,
        siblingDueCount: dueRem,
        counts
      },
      whyDetails: [
        `任务来源：${dateLabel || '待复习'} · ${breakdownParts.join('、') || '待复习'}`,
        otherSubIds.length > 0
          ? `跨科队列拆分执行：本轮只启动 ${firstSubMeta?.shortName}（${sameSubItems.length} 题），其余 ${remItems.length - sameSubItems.length} 题保留在复测任务中等待继续，不会被误标为完成。`
          : '完成独立首答后，将按「独立首答 / 仍错 / 借助提示 / 待验证」四组清晰展示。',
        ...budgetSummary.tradeoffs.map((tr) => tr.reason)
      ],
      budgetSummary,
      task: nextPendingTask,
      taskId: nextPendingTask.id,
      remediation: null,
      activeExamSubject: null,
      invalidNotice: resumeState?.invalidNotice || null,
      hasAnyExamDate
    };
  }

  // Priority D2: Regular / Exam-Day / Low-Energy Pending Plan Task
  if (nextPendingTask) {
    const sid = nextPendingTask.subjectId && nextPendingTask.subjectId !== 'multi' ? nextPendingTask.subjectId : scopedSubjects[0]?.id;
    const subMeta = getSubjectMeta(sid);
    const sData = subjectDataMap[sid];
    const doneN = Math.min(nextPendingTask.targetCount || 0, nextPendingTask.doneCount || 0);
    const remN = Math.max(1, (nextPendingTask.targetCount || 0) - doneN);
    const remMin =
      doneN > 0 && nextPendingTask.targetCount > 0
        ? Math.max(1, Math.round((nextPendingTask.estMinutes || 1) * (remN / nextPendingTask.targetCount)))
        : nextPendingTask.estMinutes || 5;

    // Identify real chapter(s) of remaining queue so "这章我已经会了" NEVER defaults to chapter 0
    const qMap = new Map((sData?.questions || []).map((q) => [q.id, q]));
    const doneSet = new Set(nextPendingTask.completedIds || []);
    const remIds = (nextPendingTask.queueIds || []).filter((id) => !doneSet.has(`${sid}:${id}`));
    const taskCh = extractChapterContext(sid, remIds.length ? remIds : nextPendingTask.queueIds || [], subjectDataMap);
    const primaryChNum = taskCh.chapterIds[0] ?? null;
    const chObj = primaryChNum != null ? (sData?.chapters || []).find((c) => c.ch === primaryChNum) : null;
    const chTag = nextPendingTask.isCardTask
      ? '速记闪卡'
      : taskCh.isMultiChapter
        ? `${chObj ? chObj.code : '多章'} 等 ${taskCh.chapterIds.length} 章`
        : chObj
          ? `${chObj.code} ${chObj.title}`.trim()
          : nextPendingTask.stageLabel;

    const examDays = daysUntil(getExamDate(sid), now);
    const examNote =
      examDays === 0
        ? '今日考试，已停止普通新题，聚焦错题与高频要点。'
        : examDays !== null && examDays <= thresholds.examUrgentDays
          ? `距${subMeta?.shortName || ''}考试仅剩 ${examDays} 天，优先巩固高频失分与未验证内容。`
          : !hasAnyExamDate
            ? '暂未录入考试日期（不假设紧急程度），可随时补录以按考期重排。'
            : nextPendingTask.reason;

    const minimalHighlight = isMinimalDay
      ? `低状态最小日：还剩 ${remainingTodoCount} 题，约 ${remainingTodoMin} 分钟（原默认预算 ${defaultDailyMinutes} 分钟保留在设置）。`
      : null;

    return {
      kind: nextPendingTask.stage === 'exam_cram' ? 'exam_cram' : 'plan_task',
      fingerprint: `task:${nextPendingTask.id}:${doneN}:${remN}`,
      subjectId: sid,
      subjectName: subMeta?.shortName || nextPendingTask.subjectName,
      chapterIndex: taskCh.chapterIndex,
      chapterIds: taskCh.chapterIds,
      isMultiChapter: taskCh.isMultiChapter,
      chapterLabel: chTag,
      headline: minimalHighlight || (doneN > 0 ? `还剩 ${remN} 题，约 ${remMin} 分钟` : `${remN} 题 · 约 ${remMin} 分钟`),
      actionTitle: `${subMeta?.shortName || nextPendingTask.subjectName} · ${chTag}`,
      primaryCta: `${doneN > 0 ? '继续练习' : '开始练习'} ${remN} 题 · 约 ${remMin} 分钟`,
      secondaryCta: altPendingTask ? `先换${altPendingTask.subjectName}` : '章节精读',
      secondaryTask: altPendingTask,
      itemCount: remN,
      estMinutes: remMin,
      reason: examNote,
      whyDetails: [
        `安排依据：${nextPendingTask.reason}`,
        examDays != null ? `考期状态：${examDays === 0 ? '今日考试' : `距考试 ${examDays} 天`}` : '考期状态：未录入考期（按当前薄弱度与课程进度排程）',
        ...budgetSummary.tradeoffs.map((tr) => tr.reason)
      ],
      budgetSummary,
      task: nextPendingTask,
      taskId: nextPendingTask.id,
      remediation: null,
      activeExamSubject: null,
      invalidNotice: resumeState?.invalidNotice || null,
      hasAnyExamDate
    };
  }

  // Priority E1: All Completed
  if (plan?.allCompleted) {
    const totalDone = (plan.tasks || []).reduce((s, t) => s + Math.min(t.targetCount || 0, t.doneCount || 0), 0);
    return {
      kind: 'all_done',
      fingerprint: `done:${todayKey}:${scopeKey}:${totalDone}`,
      subjectId: null,
      subjectName: college?.shortName || '今日学习',
      chapterLabel: '今日计划已达标',
      headline: `今日计划 ${totalDone}/${plan.totalTargetCount} 题已完成，可以安心停下来休息。`,
      actionTitle: '今日目标已完成',
      primaryCta: '复盘错题与薄弱点',
      secondaryCta: '查看明日计划',
      itemCount: 0,
      estMinutes: 0,
      reason: '额外加练完全自愿并独立记账；明天将自动抽检今天学过内容的闭卷保留率。',
      whyDetails: [
        `今日累计有效学习 ${usedEffectiveMin} 分钟，计划已练 ${totalDone}/${plan.totalTargetCount} 题。`,
        plan.extraDoneCount ? `额外加练已独立记账：+${plan.extraDoneCount} 题。` : '现在就可以放心结束今天的复习。'
      ],
      budgetSummary,
      remediation: null,
      activeExamSubject: null,
      invalidNotice: resumeState?.invalidNotice || null,
      hasAnyExamDate
    };
  }

  // Priority E2: All remaining tasks deferred to tomorrow
  if ((plan?.tasks || []).length > 0 && pendingTasks.length === 0 && deferredTasks.length > 0) {
    const totalDone = (plan.tasks || []).reduce((s, t) => s + Math.min(t.targetCount || 0, t.doneCount || 0), 0);
    const deferredItems = deferredTasks.reduce(
      (s, t) => s + Math.max(0, (t.targetCount || 0) - Math.min(t.targetCount || 0, t.doneCount || 0)),
      0
    );
    return {
      kind: 'deferred',
      fingerprint: `deferred:${todayKey}:${scopeKey}:${deferredItems}`,
      subjectId: null,
      subjectName: college?.shortName || '今日学习',
      chapterLabel: '剩余任务已改期',
      headline: totalDone > 0 ? `今日已完成 ${totalDone} 题，其余 ${deferredItems} 题已改期至明日。` : `今日 ${deferredItems} 题已改期至明日（改期不计入完成）。`,
      actionTitle: '剩余任务已改期至明日',
      primaryCta: '查看明日计划',
      secondaryCta: '自由选课',
      itemCount: 0,
      estMinutes: 0,
      reason: '明日将按当天时间预算重新编排，不会一次性把超额欠题堆给你。',
      whyDetails: ['已改期任务未计入今日完成数，真实执行率保持透明。'],
      budgetSummary,
      remediation: null,
      activeExamSubject: null,
      invalidNotice: resumeState?.invalidNotice || null,
      hasAnyExamDate
    };
  }

  // Priority E3: Empty plan / all exams passed / brand-new with no active subjects
  return {
    kind: 'empty',
    fingerprint: `empty:${todayKey}:${scopeKey}`,
    subjectId: scopedSubjects[0]?.id || null,
    subjectName: college?.shortName || '今日学习',
    chapterLabel: '自由复习',
    headline: plan?.noWorkReason || '今日暂无待自动排程任务，你可以自由选课或先试几题。',
    actionTitle: hasAnyExamDate ? '今日暂无待排任务' : '从第一套轻量练习开始',
    primaryCta: hasAnyExamDate ? '浏览本院课程' : '设定最近考期',
    secondaryCta: '调整计划',
    itemCount: 0,
    estMinutes: 0,
    reason: hasAnyExamDate ? '所有纳入计划的课程已掌握、暂停或已考完，你仍可手动进入任意科目。' : '未录入考期前不假设紧急程度，录入后自动按考期排序。',
    whyDetails: [plan?.noWorkReason || '可点击调整计划启用科目或调整每日时间预算。'],
    budgetSummary,
    remediation: null,
    activeExamSubject: null,
    invalidNotice: resumeState?.invalidNotice || null,
    hasAnyExamDate
  };
}

/**
 * Build the 3-sentence truthful settlement narrative (Section V.2):
 * 1) What you did, 2) What still needs verification, 3) What is most worth doing next.
 */
export function buildThreeSentenceSettlement({
  summary,
  ledger,
  retentionCohort = null,
  tmrTop = null,
  todayPlan = null
} = {}) {
  const answered = ledger?.answered || 0;
  const indOk = ledger?.independentCorrect || 0;
  const wrong = ledger?.wrong || 0;
  const guessed = ledger?.guessed || 0;
  const hinted = ledger?.hinted || 0;
  const revealed = ledger?.revealed || 0;
  const skipped = ledger?.skipped || 0;
  const recitedCount = Number(summary?.recitedCount) || 0;

  // Sentence 1: What was done
  let s1 = '';
  if (summary?.isRemediation) {
    const rs = summary?.remediationStats || null;
    const fixed = rs ? rs.fixedCount : indOk + (ledger?.subjectiveCorrect || 0) + (ledger?.paperSelfCorrect || 0);
    const assistedFixed = rs ? rs.assistedFixedCount : hinted + guessed;
    const stillStuck = rs ? rs.stillStuckCount : wrong + revealed;
    const attempted = rs ? rs.attemptedCount : fixed + assistedFixed + wrong;
    const remSkipped = rs ? rs.skippedCount : skipped;

    if (attempted === 0 && revealed > 0) {
      s1 = `本轮短订正尝试 0，改对 0，仅看答案 ${revealed} 题（仍卡住 ${stillStuck}），同场订正单独记账，不覆盖独立首答。`;
    } else if (attempted === 0 && remSkipped > 0) {
      s1 = `本轮短订正跳过了 ${remSkipped} 题，未产生有效订正（尝试 0，改对 0）。`;
    } else if (stillStuck > 0) {
      s1 = `短订正结果：尝试 ${attempted}，改对 ${fixed}${assistedFixed > 0 ? `（受助改对 ${assistedFixed}）` : ''}，仍卡住 ${stillStuck}；同场订正单独记账，不覆盖独立首答。`;
    } else {
      s1 = `短订正结果：尝试 ${attempted}，改对 ${fixed}${assistedFixed > 0 ? `（受助改对 ${assistedFixed}）` : ''}，仍卡住 0；同场订正单独记账，不覆盖独立首答。`;
    }
  } else if (answered === 0 && recitedCount > 0) {
    s1 = `本轮背诵模式浏览了 ${recitedCount} 题，已直接统一查看答案与解析（不计入独立正确率与掌握度）。`;
  } else if (answered === 0 && skipped > 0) {
    s1 = `本轮跳过了 ${skipped} 题，未产生有效作答（跳过不计入完成量与正确率）。`;
  } else if (answered === 0 && revealed > 0) {
    s1 = `本轮直接查看了 ${revealed} 题解析，未产生独立作答。`;
  } else if (summary?.isRetention) {
    s1 = `本轮完成隔日闭卷复测 ${answered} 题，其中独立首答对 ${indOk} 题、仍错 ${wrong} 题${hinted + guessed > 0 ? `、借助提示或蒙对 ${hinted + guessed} 题` : ''}。`;
  } else {
    s1 = `本轮有效作答 ${answered} 题（独立答对 ${indOk} 题、答错 ${wrong} 题${guessed + hinted > 0 ? `、蒙对/提示 ${guessed + hinted} 题` : ''}）${recitedCount > 0 ? `，另背诵浏览 ${recitedCount} 题` : ''}。`;
  }

  // Sentence 2: What still needs verification
  let s2 = '';
  const needVerify = wrong + guessed + hinted + revealed;
  if (summary?.isRemediation) {
    const rs = summary?.remediationStats || null;
    const stillStuck = rs ? rs.stillStuckCount : wrong + revealed;
    s2 = stillStuck > 0
      ? `仍有 ${stillStuck} 题未改对，已保留在错题本与明日闭卷复测中，今天不强迫同题死循环。`
      : '明天闭卷再试一次，脱离解析与提示仍能独立答对才计入「隔日已验证」。';
  } else if (answered === 0 && recitedCount > 0) {
    s2 = '背诵浏览尚未经过闭卷作答检验，建议趁热切换回做题模式自测一次，才能确认真正记住。';
  } else if (retentionCohort?.hasSnapshot && retentionCohort.pendingVerifyCount > 0) {
    s2 = `今日隔日复测批次还有 ${retentionCohort.pendingVerifyCount} 题待验证（当前覆盖 ${retentionCohort.independentFirstCount}/${retentionCohort.expectedCount}）。`;
  } else if (needVerify > 0) {
    s2 = `还有 ${needVerify} 题（错题、蒙对、提示或看答案）尚未通过隔日独立验证，已自动排入明日闭卷复测。`;
  } else if (answered > 0) {
    s2 = '本轮答对的题目将于明天按遗忘曲线抽检，检验隔天不看答案还能否做对。';
  } else {
    s2 = '目前还没有产生新的待验证错题。';
  }

  // Sentence 3: What is most worth doing next
  let s3 = '';
  if (summary?.isRemediation) {
    const rs = summary?.remediationStats || null;
    const stillStuck = rs ? rs.stillStuckCount : wrong + revealed;
    s3 = stillStuck > 0
      ? '建议先换一科、把卡住的题标记待求助或今天就安心停在这里，明天换个视角再测。'
      : '现在可以回到原计划继续下一项、先换一科，或今天就安心停在这里。';
  } else if (answered === 0 && recitedCount > 0) {
    s3 = '下一步最值得直接点「切回做题自测本组题」，筛出还没背牢的薄弱题。';
  } else if (wrong >= 5 && indOk / Math.max(1, indOk + wrong) < 0.4) {
    s3 = '下一步最值得先看 1 个核心易错点并短订正 2 题，把误解挡在今天，不必整轮重刷。';
  } else if (todayPlan?.allCompleted) {
    s3 = '今日计划目标已全部达成，最值得现在停下来巩固记忆，明天再做闭卷复测。';
  } else if (tmrTop) {
    s3 = `下一步可返回今日首页继续未完成项；明日建议优先从「${tmrTop.title}」开始。`;
  } else {
    s3 = '下一步可以返回今日首页看下一项主建议，或按精力情况选择先学 5 分钟 / 结束今天。';
  }

  return [s1, s2, s3];
}
