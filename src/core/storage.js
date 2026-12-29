/**
 * Core Storage, Exam Dates, Progress Summary & Conflict-Free Cross-Device Sync (v3.0).
 *
 * P0 Fixes included:
 * - #1 Local-calendar `daysUntil` (via dateUtils.js)
 * - #2 Authentic mastery & independent accuracy (via mastery.js)
 * - #5 Exam-aware SRS without cooldown due-drift (via mastery.js & reviewScheduler.js)
 * - #7 Reliable conflict resolution by real `lastAt`, `starredMeta`, `noteMeta`,
 *      unique-ID studyEvents deduplication, dailyPlan sync, local exam draft preservation,
 *      and strict write-error reporting (never claims success when localStorage fails).
 */
import { SUBJECTS, getSubjectMeta } from '../subjects/registry.js';
import { daysUntil as calendarDaysUntil, getLocalDateKey } from './dateUtils.js';
import {
  HUB_META_KEY,
  STORAGE_SCHEMA_VERSION,
  normalizeSubjectDB,
  safeGetItem,
  safeSetItem,
  safeParseJson
} from './dataMigration.js';
import {
  OUTCOMES,
  applyOutcomeToStat,
  isMasteredStat,
  isWeakStat,
  computeIndependentAccuracy
} from './mastery.js';
import { isCardId, isDueStat } from './reviewScheduler.js';
import {
  loadStudyEvents,
  saveStudyEvents,
  loadDailySummaries,
  saveDailySummaries,
  mergeEventsAndSummaries
} from './studyEvents.js';
import { DISCIPLINE_KEY, mergeDisciplineState } from './disciplineChallenge.js';

const COACH_STATE_STORAGE_KEY = 'feh-coach-state-v5';

function mergeCoachStatePayload(localRaw, remoteRaw) {
  const local = localRaw && typeof localRaw === 'object' ? localRaw : {};
  if (!remoteRaw || typeof remoteRaw !== 'object') return localRaw || null;
  const mergeByTs = (a = {}, b = {}, key) => {
    const out = { ...a };
    for (const [k, v] of Object.entries(b)) {
      if (!out[k] || (v?.[key] || 0) > (out[k]?.[key] || 0)) out[k] = v;
    }
    return out;
  };
  const retentionSnapshots = { ...(local.retentionSnapshots || {}) };
  for (const [sk, byDate] of Object.entries(remoteRaw.retentionSnapshots || {})) {
    retentionSnapshots[sk] = { ...(retentionSnapshots[sk] || {}) };
    for (const [dk, snap] of Object.entries(byDate || {})) {
      const cur = retentionSnapshots[sk][dk];
      if (!cur || (snap?.expectedItems?.length || 0) > (cur?.expectedItems?.length || 0)) {
        retentionSnapshots[sk][dk] = snap;
      }
    }
  }
  return {
    version: 1,
    dismissedOffers: mergeByTs(local.dismissedOffers, remoteRaw.dismissedOffers, 'dismissedAt'),
    remediatedOffers: mergeByTs(local.remediatedOffers, remoteRaw.remediatedOffers, 'completedAt'),
    voluntaryStops: mergeByTs(local.voluntaryStops, remoteRaw.voluntaryStops, 'stoppedAt'),
    skippedTasks: (remoteRaw.updatedAt || 0) > (local.updatedAt || 0) ? remoteRaw.skippedTasks || {} : local.skippedTasks || {},
    retentionSnapshots,
    budgetAdjustmentUndo: local.budgetAdjustmentUndo || remoteRaw.budgetAdjustmentUndo || null,
    updatedAt: Math.max(Number(local.updatedAt) || 0, Number(remoteRaw.updatedAt) || 0)
  };
}

export const daysUntil = calendarDaysUntil;

export function defaultSubjectDB() {
  return normalizeSubjectDB(null);
}

export function loadSubjectDB(subjectId) {
  const meta = getSubjectMeta(subjectId);
  if (!meta) return defaultSubjectDB();
  const parsed = safeParseJson(safeGetItem(meta.storageKey), null);
  return normalizeSubjectDB(parsed);
}

export function saveSubjectDB(subjectId, db) {
  const meta = getSubjectMeta(subjectId);
  if (!meta) return false;
  const res = safeSetItem(meta.storageKey, db);
  return res.ok;
}

export function saveSubjectDBDetailed(subjectId, db) {
  const meta = getSubjectMeta(subjectId);
  if (!meta) return { ok: false, error: '未知科目' };
  return safeSetItem(meta.storageKey, db);
}

export function loadHubMeta() {
  const raw = safeParseJson(safeGetItem(HUB_META_KEY), null);
  if (raw && typeof raw === 'object') {
    return {
      examDates: raw.examDates && typeof raw.examDates === 'object' ? { ...raw.examDates } : {},
      examDateMeta: raw.examDateMeta && typeof raw.examDateMeta === 'object' ? { ...raw.examDateMeta } : {},
      colorMode: ['light', 'warm', 'dark'].includes(raw.colorMode) ? raw.colorMode : 'light',
      schemaVersion: Number(raw.schemaVersion) || STORAGE_SCHEMA_VERSION,
      firstSeenDate: raw.firstSeenDate || getLocalDateKey()
    };
  }
  const initial = {
    examDates: {},
    examDateMeta: {},
    colorMode: 'light',
    schemaVersion: STORAGE_SCHEMA_VERSION,
    firstSeenDate: getLocalDateKey()
  };
  return initial;
}

export function saveHubMeta(meta) {
  return safeSetItem(HUB_META_KEY, meta).ok;
}

export function getColorMode() {
  return loadHubMeta().colorMode || 'light';
}

export function setColorMode(mode) {
  const safe = ['light', 'warm', 'dark'].includes(mode) ? mode : 'light';
  const hub = loadHubMeta();
  hub.colorMode = safe;
  saveHubMeta(hub);
  return safe;
}

export function getExamDate(subjectId) {
  const hub = loadHubMeta();
  const meta = getSubjectMeta(subjectId);
  if (Object.prototype.hasOwnProperty.call(hub.examDates, subjectId)) {
    return hub.examDates[subjectId] || '';
  }
  return meta?.defaultExamDate || '';
}

export function setExamDate(subjectId, dateStr) {
  const hub = loadHubMeta();
  const clean = String(dateStr || '').trim();
  const now = Date.now();
  hub.examDateMeta = hub.examDateMeta || {};
  if (clean) {
    hub.examDates[subjectId] = clean;
    hub.examDateMeta[subjectId] = { val: clean, updatedAt: now };
  } else {
    delete hub.examDates[subjectId];
    hub.examDateMeta[subjectId] = { val: '', updatedAt: now };
  }
  saveHubMeta(hub);
}

/**
 * Backward-compatible wrapper around `applyOutcomeToStat`.
 * Callers may pass boolean `ok` (legacy) or an explicit `OUTCOMES` string.
 */
export function computeNextReview(prevStat = {}, okOrOutcome = false, examDaysLeft = null, opts = {}) {
  let outcome = okOrOutcome;
  if (typeof okOrOutcome === 'boolean') {
    outcome = okOrOutcome ? OUTCOMES.INDEPENDENT_CORRECT : OUTCOMES.INDEPENDENT_WRONG;
  }
  return applyOutcomeToStat(prevStat, outcome, examDaysLeft, opts);
}

export function getSubjectProgressSummary(subjectId, totalQuestionsHint = 0, now = Date.now()) {
  const db = loadSubjectDB(subjectId);
  const entries = Object.entries(db.stats || {});
  let done = 0;
  let mastered = 0;
  let wrong = 0;
  let due = 0;
  let dueWrong = 0;
  let dueCards = 0;
  let tries = 0;
  let errors = 0;
  const questionStats = [];

  for (const [id, s] of entries) {
    if (!s || typeof s !== 'object') continue;
    if (isCardId(id)) {
      if (isDueStat(s, now)) dueCards++;
      continue;
    }
    questionStats.push(s);
    tries += s.tries || 0;
    errors += s.errors || 0;
    const touched = (s.tries || 0) > 0 || (s.revealed || 0) > 0;
    if (touched) {
      if ((s.tries || 0) > 0) done++;
      if (isMasteredStat(s)) mastered++;
      const weak = isWeakStat(s);
      if (weak) wrong++;
      if (isDueStat(s, now)) {
        due++;
        if (weak) dueWrong++;
      }
    }
  }

  const indAcc = computeIndependentAccuracy(questionStats);
  const starred = Object.values(db.starred || {}).filter(Boolean).length;
  const total = Math.max(totalQuestionsHint, done);
  const pct = total ? Math.min(100, Math.round((done / total) * 100)) : 0;
  const masteryPct = total ? Math.min(100, Math.round((mastered / total) * 100)) : 0;

  return {
    done,
    mastered,
    masteryPct,
    wrong,
    due,
    dueWrong,
    dueCards,
    starred,
    tries,
    errors,
    accuracy: indAcc.rate,
    indCorrect: indAcc.indCorrect,
    indTries: indAcc.indTries,
    accuracyIsLegacy: indAcc.legacyFallback,
    total,
    pct,
    exams: (db.history || []).length
  };
}

/**
 * Legacy-compatible single-subject daily plan snapshot (fixed by local date via planner when available).
 * Exam day (days === 0): dailyNew = 0, focus on due/wrong/starred.
 * Past exam (days < 0): auto sprint disabled (hasWork = false unless manual).
 */
export function computeDailyPlan(subjectId, totalQuestionsHint = 0) {
  const prog = getSubjectProgressSummary(subjectId, totalQuestionsHint);
  const examDate = getExamDate(subjectId);
  const days = daysUntil(examDate);
  const remaining = Math.max(0, prog.total - prog.done);

  if (days !== null && days < 0) {
    return {
      days,
      examDate,
      remaining,
      dailyNew: 0,
      due: prog.due,
      wrong: prog.wrong,
      dueCards: prog.dueCards,
      starred: prog.starred,
      reviewQuota: 0,
      hasWork: false,
      ended: true
    };
  }

  let dailyNew = 0;
  if (remaining > 0) {
    if (days !== null && days > 0) {
      const studyDays = Math.max(1, days > 2 ? days - 1 : days);
      dailyNew = Math.min(remaining, Math.max(4, Math.ceil(remaining / studyDays)));
    } else if (days === 0) {
      dailyNew = 0;
    } else {
      dailyNew = Math.min(remaining, 12);
    }
  }

  // Only count DUE items in automatic review quota (not freshly corrected un-due wrong items)
  const reviewQuota = prog.due;
  return {
    days,
    examDate,
    remaining,
    dailyNew,
    due: prog.due,
    wrong: prog.wrong,
    dueCards: prog.dueCards,
    starred: prog.starred,
    reviewQuota,
    hasWork: dailyNew > 0 || reviewQuota > 0 || prog.dueCards > 0 || (days === 0 && (prog.wrong > 0 || prog.starred > 0)),
    ended: false
  };
}

/**
 * P0 #7 Fix: Reliable conflict-free merge for a single subject DB.
 * - Compares real attempt timestamp (`lastAt`) first so a newer wrong answer is NEVER overwritten
 *   by an older record that happened to have a larger `due` timestamp.
 * - Merges `starredMeta` and `noteMeta` by `updatedAt` so un-starring and note edits/deletions sync properly.
 * - Preserves local unfinished `exam` draft untouched.
 */
export function mergeSubjectDB(localRaw, remoteRaw) {
  const out = normalizeSubjectDB(localRaw);
  if (!remoteRaw || typeof remoteRaw !== 'object') return out;
  const remote = normalizeSubjectDB(remoteRaw);

  // 1. Merge question/card stats by authentic timestamp + cumulative counters
  for (const [id, rs] of Object.entries(remote.stats || {})) {
    if (!rs || typeof rs !== 'object') continue;
    const ls = out.stats[id];
    if (!ls) {
      out.stats[id] = { ...rs };
      continue;
    }
    const rLast = Number(rs.lastAt) || 0;
    const lLast = Number(ls.lastAt) || 0;

    // Pick the fresher state as primary when timestamps differ; tie-break by tries then errors (conservative)
    let newer;
    let older;
    if (rLast !== lLast) {
      newer = rLast > lLast ? rs : ls;
      older = rLast > lLast ? ls : rs;
    } else if ((rs.tries || 0) !== (ls.tries || 0)) {
      newer = (rs.tries || 0) > (ls.tries || 0) ? rs : ls;
      older = (rs.tries || 0) > (ls.tries || 0) ? ls : rs;
    } else {
      // Same timestamp & tries: keep more conservative (earlier due / higher errors) so errors are not lost
      newer = (rs.errors || 0) >= (ls.errors || 0) ? rs : ls;
      older = newer === rs ? ls : rs;
    }

    const mergedStat = {
      ...older,
      ...newer,
      tries: Math.max(newer.tries || 0, older.tries || 0),
      errors: Math.max(newer.errors || 0, older.errors || 0),
      lastAt: Math.max(rLast, lLast),
      lastOkAt: Math.max(Number(rs.lastOkAt) || 0, Number(ls.lastOkAt) || 0)
    };
    for (const k of ['indTries', 'indCorrect', 'guessed', 'hinted', 'revealed', 'paperCorrect', 'subCorrect', 'lastWrongAt']) {
      const v = Math.max(Number(rs[k]) || 0, Number(ls[k]) || 0);
      if (v > 0 || Object.prototype.hasOwnProperty.call(ls, k) || Object.prototype.hasOwnProperty.call(rs, k)) {
        mergedStat[k] = v;
      }
    }
    out.stats[id] = mergedStat;
  }

  // 2. Merge variantStats
  for (const [vid, rv] of Object.entries(remote.variantStats || {})) {
    const lv = out.variantStats[vid];
    if (!lv || (rv.lastAt || 0) > (lv.lastAt || 0)) {
      out.variantStats[vid] = {
        ...rv,
        tries: Math.max(rv.tries || 0, lv?.tries || 0),
        correct: Math.max(rv.correct || 0, lv?.correct || 0)
      };
    }
  }

  // 3. Deduplicate exam history
  const map = new Map();
  for (const h of [...(remote.history || []), ...(out.history || [])]) {
    if (h && h.time) map.set(`${h.time}-${h.end || 0}`, h);
  }
  out.history = [...map.values()].sort((a, b) => (b.end || 0) - (a.end || 0) || b.time - a.time);

  // 4. Chapter & subjective study marks
  const rank = { '': 0, review: 1, done: 2 };
  for (const [k, v] of Object.entries(remote.chMarks || {})) {
    if ((rank[v] || 0) >= (rank[out.chMarks[k] || ''] || 0)) out.chMarks[k] = v;
  }
  for (const [k, v] of Object.entries(remote.kpMarks || {})) {
    if ((rank[v] || 0) >= (rank[out.kpMarks[k] || ''] || 0)) out.kpMarks[k] = v;
  }
  for (const [k, v] of Object.entries(remote.chNotes || {})) {
    const clean = String(v || '').trim();
    if (clean && (!out.chNotes[k] || clean.length >= String(out.chNotes[k]).length)) {
      out.chNotes[k] = clean;
    }
  }
  for (const [k, v] of Object.entries(remote.subMarks || {})) {
    if ((rank[v] || 0) >= (rank[out.subMarks[k] || ''] || 0)) out.subMarks[k] = v;
  }

  // 5. Starred & un-starred sync via timestamped starredMeta
  for (const [k, rm] of Object.entries(remote.starredMeta || {})) {
    const lm = out.starredMeta[k];
    if (!lm || (rm.updatedAt || 0) > (lm.updatedAt || 0)) {
      out.starredMeta[k] = { val: Boolean(rm.val), updatedAt: Number(rm.updatedAt) || 1 };
      if (rm.val) out.starred[k] = true;
      else delete out.starred[k];
    }
  }

  // 6. Notes updates & deletions sync via timestamped noteMeta
  for (const [k, rm] of Object.entries(remote.noteMeta || {})) {
    const lm = out.noteMeta[k];
    if (!lm || (rm.updatedAt || 0) > (lm.updatedAt || 0)) {
      const clean = String(rm.text || '').trim();
      out.noteMeta[k] = { text: clean, updatedAt: Number(rm.updatedAt) || 1 };
      if (clean) out.notes[k] = clean;
      else delete out.notes[k];
    }
  }

  // 7. Mistakes & vocabMarks
  for (const [k, rm] of Object.entries(remote.mistakes || {})) {
    const lm = out.mistakes[k];
    if (!lm || (rm.updatedAt || 0) > (lm.updatedAt || 0)) {
      out.mistakes[k] = { ...rm };
    }
  }
  for (const [k, rv] of Object.entries(remote.vocabMarks || {})) {
    const lv = out.vocabMarks[k];
    if (!lv || (rv.updatedAt || 0) > (lv.updatedAt || 0)) {
      out.vocabMarks[k] = { ...rv };
    }
  }

  // 8. Templates
  const tplMap = new Map();
  for (const t of [...(out.templates || []), ...(remote.templates || [])]) {
    if (!t || !t.id) continue;
    const prev = tplMap.get(t.id);
    if (!prev || (t.updatedAt || 0) >= (prev.updatedAt || 0)) tplMap.set(t.id, t);
  }
  out.templates = [...tplMap.values()];

  // 9. Sprint plan sync (latest updatedAt wins)
  if (remote.sprintPlan && typeof remote.sprintPlan === 'object' && Array.isArray(remote.sprintPlan.phases)) {
    const localAt = Number(out.sprintPlan?.updatedAt) || 0;
    const remoteAt = Number(remote.sprintPlan.updatedAt) || 0;
    if (!out.sprintPlan || remoteAt > localAt) {
      out.sprintPlan = remote.sprintPlan;
    }
  }

  // 10. Closed-book chapter diagnostics deduplication by id
  const diagMap = new Map();
  for (const d of [...(out.diagnostics || []), ...(remote.diagnostics || [])]) {
    if (d && d.id) diagMap.set(d.id, d);
  }
  out.diagnostics = [...diagMap.values()].sort((a, b) => (b.finishedAt || 0) - (a.finishedAt || 0)).slice(0, 40);

  if (!out.last && remote.last) out.last = remote.last;
  // Local unfinished exam draft (`out.exam`) is ALWAYS preserved untouched
  return out;
}

const DAILY_PLAN_PREFIX = 'feh-daily-plan-v3';
const DEFAULT_PLAN_SCOPE_TOKEN = '__default__';

function storageKeyForPlanScope(scopeToken) {
  return !scopeToken || scopeToken === DEFAULT_PLAN_SCOPE_TOKEN
    ? DAILY_PLAN_PREFIX
    : `${DAILY_PLAN_PREFIX}:${scopeToken}`;
}

function collectAllStoredDailyPlans() {
  const plans = {};
  if (typeof localStorage === 'undefined') return plans;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k === DAILY_PLAN_PREFIX) {
        const parsed = safeParseJson(safeGetItem(k), null);
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.tasks)) {
          plans[DEFAULT_PLAN_SCOPE_TOKEN] = parsed;
        }
      } else if (k && k.startsWith(`${DAILY_PLAN_PREFIX}:`)) {
        const scopeToken = k.slice(DAILY_PLAN_PREFIX.length + 1);
        const parsed = safeParseJson(safeGetItem(k), null);
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.tasks)) {
          plans[scopeToken] = parsed;
        }
      }
    }
  } catch {
    // ignore
  }
  return plans;
}

function taskOwnsEventItem(t, subjectId, itemId) {
  if (!t || !subjectId || !itemId) return false;
  if (t.stage === 'retention' && Array.isArray(t.queueItems)) {
    return t.queueItems.some((qi) => qi.subjectId === subjectId && qi.itemId === itemId);
  }
  return t.subjectId === subjectId && Array.isArray(t.queueIds) && t.queueIds.includes(itemId);
}

function mergeDailyPlanRecord(localPlan, remotePlan, { onlySubjectId = null, mergedEvents = [] } = {}) {
  if (!remotePlan || typeof remotePlan !== 'object' || !Array.isArray(remotePlan.tasks)) {
    return localPlan || null;
  }

  let nextPlan = null;
  if (!localPlan || !Array.isArray(localPlan.tasks)) {
    if (onlySubjectId) return null;
    nextPlan = JSON.parse(JSON.stringify(remotePlan));
  } else if ((remotePlan.dateKey || '') > (localPlan.dateKey || '')) {
    if (onlySubjectId) return localPlan;
    nextPlan = JSON.parse(JSON.stringify(remotePlan));
  } else if ((remotePlan.dateKey || '') < (localPlan.dateKey || '')) {
    nextPlan = JSON.parse(JSON.stringify(localPlan));
  } else {
    // Same-day merge across devices (Phone & PC)
    const base = onlySubjectId
      ? localPlan
      : (remotePlan.updatedAt || 0) >= (localPlan.updatedAt || 0)
        ? remotePlan
        : localPlan;
    const other = base === remotePlan ? localPlan : remotePlan;

    const findPartnerTask = (t) => {
      const byId = (other.tasks || []).find((x) => x.id === t.id);
      if (byId) return byId;
      return (other.tasks || []).find((x) => x.subjectId === t.subjectId && x.stage === t.stage);
    };

    const mergedTasks = (base.tasks || []).map((t) => {
      if (onlySubjectId && t.subjectId !== onlySubjectId) return { ...t };
      const ot = findPartnerTask(t);
      if (!ot) return { ...t };
      const unionIds = [...new Set([...(t.completedIds || []), ...(ot.completedIds || [])])];
      const validUnionIds = Array.isArray(t.queueIds) && t.stage !== 'retention'
        ? unionIds.filter((tok) => {
            const prefix = `${t.subjectId}:`;
            return !tok.startsWith(prefix) || t.queueIds.includes(tok.slice(prefix.length));
          })
        : unionIds;
      const doneCount = Math.min(t.targetCount || 0, Math.max(t.doneCount || 0, ot.doneCount || 0, validUnionIds.length));
      const extraCount = Math.max(t.extraCount || 0, ot.extraCount || 0);
      const status =
        doneCount >= (t.targetCount || 0) && (t.targetCount || 0) > 0
          ? 'done'
          : t.status === 'deferred' && ot.status === 'deferred'
            ? 'deferred'
            : doneCount > 0
              ? 'in_progress'
              : t.status === 'deferred' || ot.status === 'deferred'
                ? 'deferred'
                : 'pending';
      return { ...t, completedIds: validUnionIds, doneCount, extraCount, status };
    });

    nextPlan = {
      ...base,
      tasks: mergedTasks,
      deferredForDate: base.deferredForDate || other.deferredForDate || undefined,
      deferredTasks:
        Array.isArray(base.deferredTasks) && base.deferredTasks.length
          ? base.deferredTasks
          : Array.isArray(other.deferredTasks)
            ? other.deferredTasks
            : undefined,
      extraDoneCount: Math.max(localPlan.extraDoneCount || 0, remotePlan.extraDoneCount || 0),
      updatedAt: Math.max(localPlan.updatedAt || 0, remotePlan.updatedAt || 0)
    };
  }

  // Reconcile any answered attempt events from the same date into task progress
  if (nextPlan && Array.isArray(nextPlan.tasks) && Array.isArray(mergedEvents) && mergedEvents.length) {
    const dayEvents = mergedEvents.filter(
      (ev) =>
        ev &&
        ev.type === 'attempt' &&
        ev.dateKey === nextPlan.dateKey &&
        ev.outcome !== OUTCOMES.SKIPPED &&
        ev.outcome !== OUTCOMES.REVEALED_ONLY &&
        ev.subjectId &&
        ev.itemId &&
        (!onlySubjectId || ev.subjectId === onlySubjectId)
    );
    for (const ev of dayEvents) {
      const token = `${ev.subjectId}:${ev.itemId}`;
      for (const t of nextPlan.tasks) {
        if (!taskOwnsEventItem(t, ev.subjectId, ev.itemId)) continue;
        t.completedIds = Array.isArray(t.completedIds) ? t.completedIds : [];
        if (!t.completedIds.includes(token)) {
          t.completedIds.push(token);
          if ((t.doneCount || 0) < (t.targetCount || 0)) {
            t.doneCount = (t.doneCount || 0) + 1;
          }
          t.status = t.doneCount >= (t.targetCount || 0) && (t.targetCount || 0) > 0 ? 'done' : t.doneCount > 0 ? 'in_progress' : t.status;
        }
        break;
      }
    }
  }

  if (nextPlan && Array.isArray(nextPlan.tasks)) {
    // Strict completion: deferred tasks are NOT completed
    nextPlan.allCompleted = nextPlan.tasks.length > 0 && nextPlan.tasks.every((t) => t.status === 'done');
  }
  return nextPlan;
}

export function buildTransferBundle(scopeSubjectId = null) {
  const subjects = {};
  const list = scopeSubjectId ? SUBJECTS.filter((s) => s.id === scopeSubjectId) : SUBJECTS;
  for (const s of list) {
    const db = loadSubjectDB(s.id);
    subjects[s.id] = { ...db, exam: null };
  }
  const allEvents = loadStudyEvents();
  const scopedEvents = scopeSubjectId ? allEvents.filter((e) => e.subjectId === scopeSubjectId) : allEvents;
  const allPlans = collectAllStoredDailyPlans();

  let scopedDailyPlans = allPlans;
  let scopedSummaries = loadDailySummaries();
  let scopedPlannerConfig = safeParseJson(safeGetItem('feh-planner-config-v3'), null);
  let scopedHub = loadHubMeta();

  if (scopeSubjectId) {
    // Keep single-subject exports strictly scoped so importing one subject never overwrites other subjects' config/dates
    const singleExamDate = scopedHub.examDates?.[scopeSubjectId];
    const singleExamMeta = scopedHub.examDateMeta?.[scopeSubjectId];
    scopedHub = {
      ...scopedHub,
      examDates: singleExamDate !== undefined ? { [scopeSubjectId]: singleExamDate } : {},
      examDateMeta: singleExamMeta ? { [scopeSubjectId]: singleExamMeta } : {}
    };
    scopedSummaries = {};
    scopedPlannerConfig = scopedPlannerConfig?.subjects?.[scopeSubjectId]
      ? {
          partialSubjectId: scopeSubjectId,
          updatedAt: scopedPlannerConfig.updatedAt || 0,
          subjects: { [scopeSubjectId]: scopedPlannerConfig.subjects[scopeSubjectId] }
        }
      : null;
    scopedDailyPlans = {};
    for (const [scopeToken, plan] of Object.entries(allPlans)) {
      const subTasks = (plan.tasks || []).filter((t) => t.subjectId === scopeSubjectId);
      if (subTasks.length) {
        scopedDailyPlans[scopeToken] = { ...plan, tasks: subTasks, partialSubjectId: scopeSubjectId };
      }
    }
  }

  return {
    format: 'final-exam-hub-bundle',
    version: 3,
    exportedAt: Date.now(),
    scope: scopeSubjectId || 'all',
    hub: scopedHub,
    subjects,
    v3: {
      events: scopedEvents.slice(-1500),
      dailySummaries: scopedSummaries,
      plannerConfig: scopedPlannerConfig,
      dailyPlan: scopeSubjectId ? null : allPlans[DEFAULT_PLAN_SCOPE_TOKEN] || null,
      dailyPlans: scopedDailyPlans,
      achievements: scopeSubjectId ? null : safeParseJson(safeGetItem('feh-achievements-v3'), null),
      discipline: scopeSubjectId ? null : safeParseJson(safeGetItem(DISCIPLINE_KEY), null),
      coachState: scopeSubjectId ? null : safeParseJson(safeGetItem(COACH_STATE_STORAGE_KEY), null)
    }
  };
}

export function normalizeIncomingPayload(parsed, fallbackSubjectId = 'maogai') {
  if (!parsed || typeof parsed !== 'object') throw new Error('数据格式无效');
  if (parsed.format === 'final-exam-hub-bundle' && parsed.subjects && typeof parsed.subjects === 'object') {
    return parsed;
  }
  if (parsed.version === 1 && parsed.stats && typeof parsed.stats === 'object') {
    return {
      format: 'final-exam-hub-bundle',
      version: 1,
      exportedAt: Date.now(),
      scope: fallbackSubjectId,
      hub: null,
      subjects: { [fallbackSubjectId]: parsed }
    };
  }
  throw new Error('无法识别的进度文件或进度码');
}

export function previewAndMergeBundle(bundle) {
  const changes = [];
  const mergedMap = {};
  for (const [sid, rdb] of Object.entries(bundle.subjects || {})) {
    const meta = getSubjectMeta(sid);
    if (!meta) continue;
    const local = loadSubjectDB(sid);
    const next = mergeSubjectDB(local, rdb);
    const countTries = (d) => Object.values(d.stats || {}).reduce((n, x) => n + (x.tries || 0), 0);
    const beforeT = countTries(local);
    const afterT = countTries(next);
    const beforeH = (local.history || []).length;
    const afterH = (next.history || []).length;
    mergedMap[sid] = next;
    changes.push({
      sid,
      name: meta.name,
      beforeT,
      afterT,
      beforeH,
      afterH,
      changed: JSON.stringify({ ...local, exam: null }) !== JSON.stringify({ ...next, exam: null })
    });
  }

  let eventsChanged = false;
  let mergedV3 = null;
  if (bundle.v3 && typeof bundle.v3 === 'object') {
    const localEvents = loadStudyEvents();
    const localSummaries = loadDailySummaries();
    const mergedES = mergeEventsAndSummaries(
      localEvents,
      bundle.v3.events || [],
      localSummaries,
      bundle.v3.dailySummaries || {}
    );

    const onlySubjectId = bundle.scope && bundle.scope !== 'all' ? bundle.scope : null;
    const localPlans = collectAllStoredDailyPlans();
    const incomingPlans = {};
    if (bundle.v3.dailyPlans && typeof bundle.v3.dailyPlans === 'object') {
      for (const [scopeToken, rPlan] of Object.entries(bundle.v3.dailyPlans)) {
        if (rPlan && typeof rPlan === 'object' && Array.isArray(rPlan.tasks)) {
          incomingPlans[scopeToken] = rPlan;
        }
      }
    }
    // Backward compatibility with legacy single unscoped `dailyPlan`
    if (bundle.v3.dailyPlan && typeof bundle.v3.dailyPlan === 'object' && Array.isArray(bundle.v3.dailyPlan.tasks)) {
      const legacyScope = bundle.v3.dailyPlan.scopeId || DEFAULT_PLAN_SCOPE_TOKEN;
      if (!incomingPlans[legacyScope]) incomingPlans[legacyScope] = bundle.v3.dailyPlan;
      if (!incomingPlans[DEFAULT_PLAN_SCOPE_TOKEN]) incomingPlans[DEFAULT_PLAN_SCOPE_TOKEN] = bundle.v3.dailyPlan;
    }

    const mergedPlans = {};
    let plansChanged = false;
    const allScopes = new Set([...Object.keys(localPlans), ...Object.keys(incomingPlans)]);
    for (const scopeToken of allScopes) {
      const localP = localPlans[scopeToken] || null;
      const remoteP = incomingPlans[scopeToken] || null;
      if (remoteP) {
        const nextP = mergeDailyPlanRecord(localP, remoteP, {
          onlySubjectId: remoteP.partialSubjectId || onlySubjectId,
          mergedEvents: mergedES.events
        });
        if (nextP) {
          mergedPlans[scopeToken] = nextP;
          if (JSON.stringify(localP) !== JSON.stringify(nextP)) plansChanged = true;
        }
      } else if (localP && mergedES.events.length > localEvents.length) {
        // Even if remote didn't carry this scope's plan, reflect newly merged events into local plan
        const nextP = mergeDailyPlanRecord(localP, localP, {
          onlySubjectId,
          mergedEvents: mergedES.events
        });
        if (nextP && JSON.stringify(localP) !== JSON.stringify(nextP)) {
          mergedPlans[scopeToken] = nextP;
          plansChanged = true;
        }
      }
    }

    const localDiscipline = safeParseJson(safeGetItem(DISCIPLINE_KEY), null);
    const mergedDiscipline = bundle.v3.discipline ? mergeDisciplineState(localDiscipline, bundle.v3.discipline) : null;
    const disciplineChanged =
      Boolean(mergedDiscipline) && JSON.stringify(localDiscipline) !== JSON.stringify(mergedDiscipline);

    const localCoach = safeParseJson(safeGetItem(COACH_STATE_STORAGE_KEY), null);
    const mergedCoach = bundle.v3.coachState ? mergeCoachStatePayload(localCoach, bundle.v3.coachState) : null;
    const coachChanged = Boolean(mergedCoach) && JSON.stringify(localCoach) !== JSON.stringify(mergedCoach);

    eventsChanged =
      mergedES.events.length !== localEvents.length ||
      JSON.stringify(mergedES.summaries) !== JSON.stringify(localSummaries) ||
      plansChanged ||
      disciplineChanged ||
      coachChanged;

    mergedV3 = {
      events: mergedES.events,
      dailySummaries: mergedES.summaries,
      plannerConfig: bundle.v3.plannerConfig || null,
      dailyPlan: mergedPlans[DEFAULT_PLAN_SCOPE_TOKEN] || bundle.v3.dailyPlan || null,
      dailyPlans: mergedPlans,
      achievements: bundle.v3.achievements || null,
      discipline: mergedDiscipline,
      coachState: mergedCoach
    };
  }

  return { changes, mergedMap, mergedV3, eventsChanged };
}

/**
 * Commit merged bundle atomically-as-possible and strictly report any write failure.
 * Returns { ok: boolean, failedKeys: string[], error: string | null }.
 */
export function commitMergedBundle(bundle, mergedMap, mergedV3 = null) {
  const failedKeys = [];
  let lastError = null;

  for (const [sid, next] of Object.entries(mergedMap || {})) {
    const res = saveSubjectDBDetailed(sid, next);
    if (!res.ok) {
      failedKeys.push(sid);
      lastError = res.error;
    }
  }

  if (bundle.hub) {
    const hub = loadHubMeta();
    hub.examDateMeta = hub.examDateMeta || {};
    const remoteDates = bundle.hub.examDates || {};
    const remoteMeta = bundle.hub.examDateMeta || {};

    for (const [sid, val] of Object.entries(remoteDates)) {
      const rm = remoteMeta[sid] || { val, updatedAt: 1 };
      const lm = hub.examDateMeta[sid];
      if (!lm || (rm.updatedAt || 0) > (lm.updatedAt || 0)) {
        if (rm.val) hub.examDates[sid] = rm.val;
        else delete hub.examDates[sid];
        hub.examDateMeta[sid] = rm;
      }
    }
    const r = safeSetItem(HUB_META_KEY, hub);
    if (!r.ok) {
      failedKeys.push('hub');
      lastError = r.error;
    }
  }

  if (mergedV3) {
    const r1 = saveStudyEvents(mergedV3.events);
    const r2 = saveDailySummaries(mergedV3.dailySummaries);
    if (!r1.ok || !r2.ok) {
      failedKeys.push('events');
      lastError = r1.error || r2.error;
    }
    if (mergedV3.plannerConfig) {
      const localCfg = safeParseJson(safeGetItem('feh-planner-config-v3'), null);
      if (mergedV3.plannerConfig.partialSubjectId) {
        const sid = mergedV3.plannerConfig.partialSubjectId;
        if (localCfg && mergedV3.plannerConfig.subjects?.[sid]) {
          const nextCfg = {
            ...localCfg,
            subjects: { ...(localCfg.subjects || {}), [sid]: mergedV3.plannerConfig.subjects[sid] }
          };
          const r3 = safeSetItem('feh-planner-config-v3', nextCfg);
          if (!r3.ok) {
            failedKeys.push('plannerConfig');
            lastError = r3.error;
          }
        }
      } else if (!localCfg || (mergedV3.plannerConfig.updatedAt || 0) > (localCfg.updatedAt || 0)) {
        const r3 = safeSetItem('feh-planner-config-v3', mergedV3.plannerConfig);
        if (!r3.ok) {
          failedKeys.push('plannerConfig');
          lastError = r3.error;
        }
      }
    }
    if (mergedV3.dailyPlans && Object.keys(mergedV3.dailyPlans).length > 0) {
      for (const [scopeToken, nextPlan] of Object.entries(mergedV3.dailyPlans)) {
        if (!nextPlan) continue;
        const r4 = safeSetItem(storageKeyForPlanScope(scopeToken), nextPlan);
        if (!r4.ok) {
          failedKeys.push(`dailyPlan:${scopeToken}`);
          lastError = r4.error;
        }
      }
    } else if (mergedV3.dailyPlan) {
      const localPlan = safeParseJson(safeGetItem(DAILY_PLAN_PREFIX), null);
      const nextPlan = mergeDailyPlanRecord(localPlan, mergedV3.dailyPlan, { mergedEvents: mergedV3.events });
      if (nextPlan) {
        const r4 = safeSetItem(DAILY_PLAN_PREFIX, nextPlan);
        if (!r4.ok) {
          failedKeys.push('dailyPlan');
          lastError = r4.error;
        }
      }
    }
    if (mergedV3.achievements) {
      const localAch = safeParseJson(safeGetItem('feh-achievements-v3'), { unlocked: {} });
      const nextAch = { unlocked: { ...(localAch?.unlocked || {}) } };
      for (const [aid, info] of Object.entries(mergedV3.achievements.unlocked || {})) {
        if (!nextAch.unlocked[aid] || (info.unlockedAt || 0) < (nextAch.unlocked[aid].unlockedAt || Infinity)) {
          nextAch.unlocked[aid] = info;
        }
      }
      safeSetItem('feh-achievements-v3', nextAch);
    }
    if (mergedV3.discipline) {
      const r5 = safeSetItem(DISCIPLINE_KEY, mergedV3.discipline);
      if (!r5.ok) {
        failedKeys.push('discipline');
        lastError = r5.error;
      }
    }
    if (mergedV3.coachState) {
      const r6 = safeSetItem(COACH_STATE_STORAGE_KEY, mergedV3.coachState);
      if (!r6.ok) {
        failedKeys.push('coachState');
        lastError = r6.error;
      }
    }
  }

  return {
    ok: failedKeys.length === 0,
    failedKeys,
    error: failedKeys.length ? lastError || `写入失败（${failedKeys.join(', ')}）` : null
  };
}

/* ---- Gzip + Base64 compact progress code (FEZ.xxx / FE1.xxx) ---- */
const utf = new TextEncoder();

function toBase64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(s);
}

export async function encodeProgressCode(bundle) {
  const bytes = utf.encode(JSON.stringify(bundle));
  if (typeof globalThis.CompressionStream === 'function' && typeof globalThis.DecompressionStream === 'function') {
    try {
      const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
      const buf = new Uint8Array(await new Response(stream).arrayBuffer());
      return 'FEZ.' + toBase64(buf);
    } catch {
      // fall through to plain base64
    }
  }
  return 'FE1.' + toBase64(bytes);
}

export async function decodeProgressCode(code) {
  const s = String(code || '').replace(/\s/g, '');
  if (!/^FE[1Z]\./.test(s) || s.length > 12000000) {
    throw new Error('进度码格式不正确（应以 FEZ. 或 FE1. 开头）');
  }
  const bytes = Uint8Array.from(atob(s.slice(4)), (c) => c.charCodeAt(0));
  if (s.startsWith('FE1.')) {
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  let size = 0;
  const chunks = [];
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 8000000) {
      await reader.cancel();
      throw new Error('进度码体积超出限制');
    }
    chunks.push(value);
  }
  const text = await new Blob(chunks).text();
  return JSON.parse(text);
}
