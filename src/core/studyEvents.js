/**
 * Unified Study Events Ledger & Incremental Daily Summaries.
 *
 * - Every study action gets a unique event ID for cross-device deduplication.
 * - Maintains incremental per-day summaries so calendar/stats/weekly reports
 *   avoid scanning the full event history on every render.
 * - Caps raw event log cleanly (keeping latest 3000 events) while preserving
 *   all historical daily rollups so localStorage stays compact.
 */
import { getLocalDateKey } from './dateUtils.js';
import { safeGetItem, safeSetItem, safeParseJson } from './dataMigration.js';
import { OUTCOMES, isCorrectOutcome, isWrongOutcome, isIndependentOutcome } from './mastery.js';

export const EVENTS_KEY = 'feh-study-events-v3';
export const DAILY_SUMMARIES_KEY = 'feh-daily-summaries-v3';
const MAX_STORED_EVENTS = 3000;

let seqCounter = 0;

export function generateEventId(ts = Date.now()) {
  seqCounter = (seqCounter + 1) % 10000;
  const rand = Math.random().toString(36).slice(2, 7);
  return `ev-${ts.toString(36)}-${seqCounter.toString(36)}-${rand}`;
}

export function emptyDailySummary(dateKey) {
  return {
    dateKey,
    effectiveSec: 0,
    staySec: 0,
    answered: 0,
    independentTries: 0,
    independentCorrect: 0,
    wrong: 0,
    guessed: 0,
    hinted: 0,
    revealed: 0,
    paperSelfCorrect: 0,
    paperSelfWrong: 0,
    subjectiveCorrect: 0,
    subjectiveWrong: 0,
    skipped: 0,
    cardsReviewed: 0,
    variantTries: 0,
    variantCorrect: 0,
    retentionTries: 0,
    retentionCorrect: 0,
    remediationTries: 0,
    remediationCorrect: 0,
    quickStartCompleted: 0,
    conqueredWrong: 0,
    newlyMastered: 0,
    subjectSec: {},
    subjectAnswered: {},
    mistakes: {},
    updatedAt: 0
  };
}

export function loadStudyEvents() {
  const parsed = safeParseJson(safeGetItem(EVENTS_KEY), []);
  return Array.isArray(parsed) ? parsed.filter((e) => e && typeof e === 'object' && e.id) : [];
}

export function saveStudyEvents(events) {
  const trimmed = events.length > MAX_STORED_EVENTS ? events.slice(-MAX_STORED_EVENTS) : events;
  return safeSetItem(EVENTS_KEY, trimmed);
}

export function loadDailySummaries() {
  const parsed = safeParseJson(safeGetItem(DAILY_SUMMARIES_KEY), {});
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
}

export function saveDailySummaries(summaries) {
  return safeSetItem(DAILY_SUMMARIES_KEY, summaries);
}

function applyEventToSummary(sum, ev) {
  const outcome = ev.outcome;
  const dur = Math.max(0, Math.min(1800, Number(ev.durationSec) || 0));
  const sid = ev.subjectId || 'unknown';

  if (ev.type === 'focus_chunk') {
    const eff = Math.max(0, Math.min(7200, Number(ev.effectiveSec) || 0));
    const stay = Math.max(eff, Math.min(14400, Number(ev.staySec) || eff));
    sum.effectiveSec += eff;
    sum.staySec += stay;
    sum.subjectSec[sid] = (sum.subjectSec[sid] || 0) + eff;
    sum.updatedAt = Math.max(sum.updatedAt || 0, ev.ts || Date.now());
    return;
  }

  if (ev.type === 'quick5_done') {
    sum.quickStartCompleted = (sum.quickStartCompleted || 0) + 1;
    sum.updatedAt = Math.max(sum.updatedAt || 0, ev.ts || Date.now());
    return;
  }

  // Question / card / variant attempt event
  if (outcome === OUTCOMES.SKIPPED) {
    sum.skipped++;
    sum.updatedAt = Math.max(sum.updatedAt || 0, ev.ts || Date.now());
    return;
  }

  // Defect #2 Fix: REVEALED_ONLY (peeking answer without attempting) NEVER credits effectiveSec
  if (outcome === OUTCOMES.REVEALED_ONLY) {
    sum.revealed++;
    if (dur > 0 && !ev.countedInFocusTimer) {
      sum.staySec += Math.min(180, dur);
    }
    if (ev.mistakeReason) {
      sum.mistakes[ev.mistakeReason] = (sum.mistakes[ev.mistakeReason] || 0) + 1;
    }
    sum.updatedAt = Math.max(sum.updatedAt || 0, ev.ts || Date.now());
    return;
  }

  if (dur > 0 && !ev.countedInFocusTimer) {
    const cappedDur = Math.min(300, dur);
    sum.effectiveSec += cappedDur;
    sum.staySec += cappedDur;
    sum.subjectSec[sid] = (sum.subjectSec[sid] || 0) + cappedDur;
  }

  if (ev.isRemediation) {
    sum.remediationTries = (sum.remediationTries || 0) + 1;
    if (isCorrectOutcome(outcome)) sum.remediationCorrect = (sum.remediationCorrect || 0) + 1;
    if (ev.mistakeReason) {
      sum.mistakes[ev.mistakeReason] = (sum.mistakes[ev.mistakeReason] || 0) + 1;
    }
    sum.updatedAt = Math.max(sum.updatedAt || 0, ev.ts || Date.now());
    return;
  }

  sum.answered++;
  sum.subjectAnswered[sid] = (sum.subjectAnswered[sid] || 0) + 1;

  if (ev.itemType === 'card') sum.cardsReviewed++;
  if (ev.isVariant) {
    sum.variantTries++;
    if (isCorrectOutcome(outcome)) sum.variantCorrect++;
  }
  if (ev.isRetention && outcome !== OUTCOMES.REVEALED_ONLY) {
    sum.retentionTries++;
    if (outcome === OUTCOMES.INDEPENDENT_CORRECT || outcome === OUTCOMES.SUBJECTIVE_CORRECT) {
      sum.retentionCorrect++;
    }
  }

  if (outcome === OUTCOMES.INDEPENDENT_CORRECT) {
    sum.independentTries++;
    sum.independentCorrect++;
  } else if (outcome === OUTCOMES.INDEPENDENT_WRONG) {
    sum.independentTries++;
    sum.wrong++;
  } else if (outcome === OUTCOMES.GUESSED_CORRECT) {
    sum.guessed++;
  } else if (outcome === OUTCOMES.HINT_CORRECT) {
    sum.hinted++;
  } else if (outcome === OUTCOMES.PAPER_SELF_CORRECT) {
    sum.paperSelfCorrect++;
  } else if (outcome === OUTCOMES.PAPER_SELF_WRONG) {
    sum.paperSelfWrong++;
    sum.wrong++;
  } else if (outcome === OUTCOMES.SUBJECTIVE_CORRECT) {
    sum.subjectiveCorrect++;
  } else if (outcome === OUTCOMES.SUBJECTIVE_WRONG) {
    sum.subjectiveWrong++;
    sum.wrong++;
  }

  if (ev.conqueredWrong) sum.conqueredWrong++;
  if (ev.newlyMastered) sum.newlyMastered++;
  if (ev.mistakeReason) {
    sum.mistakes[ev.mistakeReason] = (sum.mistakes[ev.mistakeReason] || 0) + 1;
  }
  sum.updatedAt = Math.max(sum.updatedAt || 0, ev.ts || Date.now());
}

/**
 * Record a learning event with unique ID deduplication and incremental daily summary update.
 */
export function recordStudyEvent(raw) {
  const ts = Number(raw.ts) || Date.now();
  const dateKey = raw.dateKey || getLocalDateKey(ts);
  const id = raw.id || generateEventId(ts);

  const events = loadStudyEvents();
  if (events.some((e) => e.id === id)) {
    return { ok: true, deduplicated: true, event: events.find((e) => e.id === id) };
  }

  const outcome = raw.outcome || OUTCOMES.SKIPPED;
  const ev = {
    id,
    type: raw.type || 'attempt',
    dateKey,
    ts,
    subjectId: raw.subjectId || '',
    itemId: raw.itemId || '',
    itemType: raw.itemType || 'question',
    chapter: raw.chapter ?? null,
    topic: raw.topic || '',
    mode: raw.mode || 'practice',
    outcome,
    ok:
      outcome === OUTCOMES.SKIPPED || outcome === OUTCOMES.REVEALED_ONLY
        ? null
        : isCorrectOutcome(outcome),
    independent: isIndependentOutcome(outcome),
    usedHint: Boolean(raw.usedHint || outcome === OUTCOMES.HINT_CORRECT),
    revealedBeforeAnswer: Boolean(raw.revealedBeforeAnswer || outcome === OUTCOMES.REVEALED_ONLY),
    isVariant: Boolean(raw.isVariant),
    isRetention: Boolean(raw.isRetention),
    isRemediation: Boolean(raw.isRemediation),
    scopeId: raw.scopeId || null,
    mistakeReason: raw.mistakeReason || null,
    mistakeReflection: raw.mistakeReflection ? String(raw.mistakeReflection).slice(0, 160) : null,
    durationSec: Math.max(0, Math.round(Number(raw.durationSec) || 0)),
    countedInFocusTimer: Boolean(raw.countedInFocusTimer),
    effectiveSec: raw.effectiveSec != null ? Math.max(0, Math.round(Number(raw.effectiveSec))) : undefined,
    staySec: raw.staySec != null ? Math.max(0, Math.round(Number(raw.staySec))) : undefined,
    taskId: raw.taskId || null,
    conqueredWrong: Boolean(raw.conqueredWrong),
    newlyMastered: Boolean(raw.newlyMastered)
  };

  events.push(ev);
  const r1 = saveStudyEvents(events);

  const summaries = loadDailySummaries();
  const sum = summaries[dateKey] ? { ...emptyDailySummary(dateKey), ...summaries[dateKey] } : emptyDailySummary(dateKey);
  sum.subjectSec = { ...(sum.subjectSec || {}) };
  sum.subjectAnswered = { ...(sum.subjectAnswered || {}) };
  sum.mistakes = { ...(sum.mistakes || {}) };
  applyEventToSummary(sum, ev);
  summaries[dateKey] = sum;
  const r2 = saveDailySummaries(summaries);

  return { ok: r1.ok && r2.ok, deduplicated: false, event: ev, error: r1.error || r2.error };
}

export function updateEventMistake(eventId, mistakeReason, mistakeReflection = '') {
  if (!eventId) return false;
  const events = loadStudyEvents();
  const idx = events.findIndex((e) => e.id === eventId);
  if (idx < 0) return false;
  const prevReason = events[idx].mistakeReason;
  events[idx] = {
    ...events[idx],
    mistakeReason: mistakeReason || null,
    mistakeReflection: String(mistakeReflection || '').trim().slice(0, 160) || null
  };
  saveStudyEvents(events);

  if (prevReason !== mistakeReason) {
    const summaries = loadDailySummaries();
    const dk = events[idx].dateKey;
    const sum = summaries[dk];
    if (sum) {
      sum.mistakes = { ...(sum.mistakes || {}) };
      if (prevReason && sum.mistakes[prevReason] > 0) sum.mistakes[prevReason]--;
      if (mistakeReason) sum.mistakes[mistakeReason] = (sum.mistakes[mistakeReason] || 0) + 1;
      saveDailySummaries(summaries);
    }
  }
  return true;
}

/**
 * Defect #1 Fix: Replace an existing event's outcome in-place (e.g. when user marks
 * "蒙对了", "纸笔自评", or flips subjective self-grade) and rebuild that day's summary
 * cleanly so there is ZERO double-counting or ghost independent accuracy.
 */
export function replaceStudyEventOutcome(eventId, nextOutcome, { newlyMastered = false, conqueredWrong = false } = {}) {
  if (!eventId) return false;
  const events = loadStudyEvents();
  const idx = events.findIndex((e) => e.id === eventId);
  if (idx < 0) return false;

  const prev = events[idx];
  const dk = prev.dateKey || getLocalDateKey(prev.ts || Date.now());
  events[idx] = {
    ...prev,
    outcome: nextOutcome,
    ok:
      nextOutcome === OUTCOMES.SKIPPED || nextOutcome === OUTCOMES.REVEALED_ONLY
        ? null
        : isCorrectOutcome(nextOutcome),
    independent: isIndependentOutcome(nextOutcome),
    usedHint: Boolean(prev.usedHint || nextOutcome === OUTCOMES.HINT_CORRECT),
    revealedBeforeAnswer: nextOutcome === OUTCOMES.REVEALED_ONLY,
    newlyMastered: Boolean(newlyMastered),
    conqueredWrong: Boolean(conqueredWrong)
  };
  saveStudyEvents(events);

  // Rebuild that single date's summary cleanly from all events of that date
  const summaries = loadDailySummaries();
  const fresh = emptyDailySummary(dk);
  for (const ev of events) {
    if (ev.dateKey === dk) applyEventToSummary(fresh, ev);
  }
  summaries[dk] = fresh;
  saveDailySummaries(summaries);
  return true;
}

export function recordFocusChunk({ subjectId = 'hub', effectiveSec = 0, staySec = 0, mode = 'focus', taskId = null, ts = Date.now() }) {
  const eff = Math.max(0, Math.round(Number(effectiveSec) || 0));
  const stay = Math.max(eff, Math.round(Number(staySec) || eff));
  if (eff <= 0 && stay <= 0) return { ok: true, deduplicated: false };
  return recordStudyEvent({
    type: 'focus_chunk',
    ts,
    dateKey: getLocalDateKey(ts),
    subjectId,
    mode,
    taskId,
    effectiveSec: eff,
    staySec: stay,
    outcome: OUTCOMES.SKIPPED // ignored by focus_chunk branch
  });
}

export function recordQuickStartCompletion(subjectId = 'hub', ts = Date.now()) {
  return recordStudyEvent({
    type: 'quick5_done',
    ts,
    dateKey: getLocalDateKey(ts),
    subjectId,
    mode: 'quick5',
    outcome: OUTCOMES.SKIPPED
  });
}

/**
 * Merge remote study events & daily summaries without duplicating any event ID.
 * Recomputes daily summaries cleanly for affected dates that exist in the event log,
 * while retaining historical summaries for dates older than the event window.
 */
export function mergeEventsAndSummaries(localEvents, remoteEvents, localSummaries, remoteSummaries) {
  const map = new Map();
  for (const e of [...(localEvents || []), ...(remoteEvents || [])]) {
    if (e && e.id) {
      const prev = map.get(e.id);
      if (!prev || (e.mistakeReason && !prev.mistakeReason)) {
        map.set(e.id, e);
      }
    }
  }
  const mergedEvents = [...map.values()]
    .sort((a, b) => (a.ts || 0) - (b.ts || 0))
    .slice(-MAX_STORED_EVENTS);

  const outSummaries = {};
  const allDates = new Set([
    ...Object.keys(localSummaries || {}),
    ...Object.keys(remoteSummaries || {})
  ]);

  // First preserve older summaries where events may have aged out
  for (const dk of allDates) {
    const l = localSummaries?.[dk];
    const r = remoteSummaries?.[dk];
    if (l && r) {
      outSummaries[dk] = (l.updatedAt || 0) >= (r.updatedAt || 0) ? { ...l } : { ...r };
    } else {
      outSummaries[dk] = { ...(l || r) };
    }
  }

  // Recompute summaries for every date present in mergedEvents for 100% deduplicated accuracy
  const eventsByDate = new Map();
  for (const ev of mergedEvents) {
    const dk = ev.dateKey || getLocalDateKey(ev.ts || Date.now());
    if (!eventsByDate.has(dk)) eventsByDate.set(dk, []);
    eventsByDate.get(dk).push(ev);
  }
  for (const [dk, list] of eventsByDate.entries()) {
    const fresh = emptyDailySummary(dk);
    for (const ev of list) applyEventToSummary(fresh, ev);
    outSummaries[dk] = fresh;
  }

  return { events: mergedEvents, summaries: outSummaries };
}

export function getTodaySummary(dateKey = getLocalDateKey()) {
  const summaries = loadDailySummaries();
  return summaries[dateKey]
    ? { ...emptyDailySummary(dateKey), ...summaries[dateKey] }
    : emptyDailySummary(dateKey);
}

/**
 * Build daily summaries strictly scoped to a specific set of subjectIds
 * (e.g. current college / major) so statistics from different colleges never mix.
 */
export function getScopedDailySummaries(subjectIds, { events = loadStudyEvents(), summaries = loadDailySummaries() } = {}) {
  if (!Array.isArray(subjectIds) || !subjectIds.length) return summaries;
  const subSet = new Set(subjectIds);
  const out = {};
  const datesWithEvents = new Set();

  for (const ev of events || []) {
    if (!ev || !ev.dateKey) continue;
    datesWithEvents.add(ev.dateKey);
    if (!subSet.has(ev.subjectId)) continue;
    if (!out[ev.dateKey]) out[ev.dateKey] = emptyDailySummary(ev.dateKey);
    applyEventToSummary(out[ev.dateKey], ev);
  }

  // Preserve historical summaries for dates older than the raw event window using per-subject rollups
  for (const [dk, sum] of Object.entries(summaries || {})) {
    if (datesWithEvents.has(dk) || !sum) continue;
    let ans = 0;
    let sec = 0;
    const subSec = {};
    const subAns = {};
    for (const sid of subSet) {
      if (sum.subjectAnswered?.[sid]) {
        ans += sum.subjectAnswered[sid];
        subAns[sid] = sum.subjectAnswered[sid];
      }
      if (sum.subjectSec?.[sid]) {
        sec += sum.subjectSec[sid];
        subSec[sid] = sum.subjectSec[sid];
      }
    }
    if (ans > 0 || sec > 0) {
      const base = emptyDailySummary(dk);
      base.answered = ans;
      base.effectiveSec = sec;
      base.staySec = sec;
      base.subjectAnswered = subAns;
      base.subjectSec = subSec;
      base.updatedAt = sum.updatedAt || 0;
      out[dk] = base;
    }
  }

  return out;
}

export function getTodaySummaryForSubjects(subjectIds, dateKey = getLocalDateKey()) {
  if (!Array.isArray(subjectIds) || !subjectIds.length) return getTodaySummary(dateKey);
  const scoped = getScopedDailySummaries(subjectIds);
  return scoped[dateKey] ? { ...emptyDailySummary(dateKey), ...scoped[dateKey] } : emptyDailySummary(dateKey);
}

export function getAverageItemDurationSec(subjectId, itemType = 'question') {
  const events = loadStudyEvents();
  const sample = events
    .filter(
      (e) =>
        e.type === 'attempt' &&
        e.subjectId === subjectId &&
        e.itemType === itemType &&
        e.durationSec >= 5 &&
        e.durationSec <= 900 &&
        e.outcome !== OUTCOMES.SKIPPED
    )
    .slice(-30);
  if (sample.length < 3) return null;
  const sorted = sample.map((e) => e.durationSec).sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}
