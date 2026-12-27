/**
 * Active Study Session State & Interrupt-Resume Manager (P0 #4 + P1 Interrupt Recovery).
 *
 * - Persists the active learning queue, current index, unsubmitted draft, subject,
 *   task link, mode (practice / daily / retention / quick5 / focus), and authentic
 *   per-round outcome ledger so skipping all questions NEVER counts as completed practice.
 */
import { safeGetItem, safeSetItem, safeRemoveItem, safeParseJson } from './dataMigration.js';
import { OUTCOMES } from './mastery.js';

export const ACTIVE_SESSION_KEY = 'feh-active-session-v3';
export const LAST_SUMMARY_KEY = 'feh-last-summary-v3';

export function emptySessionLedger() {
  return {
    answered: 0,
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
    effectiveSec: 0,
    newlyMasteredIds: [],
    conqueredWrongIds: [],
    wrongIds: [],
    subjectBreakdown: {}
  };
}

export function createSessionRecord({
  subjectId,
  queue = [],
  idx = 0,
  mode = 'practice', // 'practice' | 'daily' | 'retention' | 'quick5' | 'focus'
  taskId = null,
  taskTitle = '',
  focusMode = 'normal', // 'normal' | 'strict'
  isRetention = false,
  isQuick5 = false,
  paceSec = 0,
  cardMode = false,
  queueItems = null, // optional cross-subject items [{ subjectId, itemId, itemType }]
  startedAt = Date.now()
} = {}) {
  return {
    id: `sess-${startedAt.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    subjectId,
    queue: [...queue],
    queueItems: Array.isArray(queueItems) ? [...queueItems] : null,
    idx: Math.max(0, Math.min(idx, Math.max(0, queue.length - 1))),
    draft: [],
    mode,
    taskId,
    taskTitle,
    focusMode,
    isRetention: Boolean(isRetention),
    isQuick5: Boolean(isQuick5),
    paceSec: Number(paceSec) || 0,
    cardMode: Boolean(cardMode),
    startedAt,
    itemStartedAt: startedAt,
    updatedAt: startedAt,
    ledger: emptySessionLedger()
  };
}

export function recordOutcomeInLedger(ledger, { outcome, subjectId, itemId, durationSec = 0, newlyMastered = false, conqueredWrong = false }) {
  const out = ledger || emptySessionLedger();
  const dur = Math.max(0, Math.min(1800, Math.round(Number(durationSec) || 0)));

  if (outcome === OUTCOMES.SKIPPED) {
    out.skipped++;
    return out;
  }

  if (outcome === OUTCOMES.REVEALED_ONLY) {
    out.revealed++;
    return out;
  }

  out.effectiveSec += dur;
  if (subjectId) {
    out.subjectBreakdown[subjectId] = out.subjectBreakdown[subjectId] || { answered: 0, correct: 0, sec: 0 };
    out.subjectBreakdown[subjectId].sec += dur;
  }

  out.answered++;
  if (subjectId) out.subjectBreakdown[subjectId].answered++;

  const pushUnique = (arr, val) => {
    if (val && !arr.includes(val)) arr.push(val);
  };

  if (outcome === OUTCOMES.INDEPENDENT_CORRECT) {
    out.independentCorrect++;
    if (subjectId) out.subjectBreakdown[subjectId].correct++;
  } else if (outcome === OUTCOMES.INDEPENDENT_WRONG) {
    out.wrong++;
    pushUnique(out.wrongIds, itemId);
  } else if (outcome === OUTCOMES.GUESSED_CORRECT) {
    out.guessed++;
  } else if (outcome === OUTCOMES.HINT_CORRECT) {
    out.hinted++;
  } else if (outcome === OUTCOMES.PAPER_SELF_CORRECT) {
    out.paperSelfCorrect++;
    if (subjectId) out.subjectBreakdown[subjectId].correct++;
  } else if (outcome === OUTCOMES.PAPER_SELF_WRONG) {
    out.paperSelfWrong++;
    out.wrong++;
    pushUnique(out.wrongIds, itemId);
  } else if (outcome === OUTCOMES.SUBJECTIVE_CORRECT) {
    out.subjectiveCorrect++;
    if (subjectId) out.subjectBreakdown[subjectId].correct++;
  } else if (outcome === OUTCOMES.SUBJECTIVE_WRONG) {
    out.subjectiveWrong++;
    out.wrong++;
    pushUnique(out.wrongIds, itemId);
  }

  if (newlyMastered) pushUnique(out.newlyMasteredIds, itemId);
  if (conqueredWrong) pushUnique(out.conqueredWrongIds, itemId);
  return out;
}

/**
 * Defect #1 Fix: Reverse a previous outcome in the session ledger before applying a
 * reclassified outcome (e.g. independent_correct -> guessed_correct, revealed_only -> paper_self_correct).
 */
export function replaceOutcomeInLedger(
  ledger,
  { prevOutcome, nextOutcome, subjectId, itemId, durationSec = 0, newlyMastered = false, conqueredWrong = false }
) {
  const out = ledger || emptySessionLedger();
  const dec = (field) => {
    out[field] = Math.max(0, (out[field] || 0) - 1);
  };
  const removeItem = (arr, val) => {
    if (!Array.isArray(arr)) return;
    const idx = arr.indexOf(val);
    if (idx >= 0) arr.splice(idx, 1);
  };

  if (prevOutcome === OUTCOMES.SKIPPED) {
    dec('skipped');
  } else if (prevOutcome === OUTCOMES.REVEALED_ONLY) {
    dec('revealed');
  } else if (prevOutcome) {
    dec('answered');
    if (subjectId && out.subjectBreakdown[subjectId]) {
      out.subjectBreakdown[subjectId].answered = Math.max(0, out.subjectBreakdown[subjectId].answered - 1);
    }
    if (prevOutcome === OUTCOMES.INDEPENDENT_CORRECT) {
      dec('independentCorrect');
      if (subjectId && out.subjectBreakdown[subjectId]) {
        out.subjectBreakdown[subjectId].correct = Math.max(0, out.subjectBreakdown[subjectId].correct - 1);
      }
    } else if (prevOutcome === OUTCOMES.INDEPENDENT_WRONG) {
      dec('wrong');
      removeItem(out.wrongIds, itemId);
    } else if (prevOutcome === OUTCOMES.GUESSED_CORRECT) {
      dec('guessed');
    } else if (prevOutcome === OUTCOMES.HINT_CORRECT) {
      dec('hinted');
    } else if (prevOutcome === OUTCOMES.PAPER_SELF_CORRECT) {
      dec('paperSelfCorrect');
      if (subjectId && out.subjectBreakdown[subjectId]) {
        out.subjectBreakdown[subjectId].correct = Math.max(0, out.subjectBreakdown[subjectId].correct - 1);
      }
    } else if (prevOutcome === OUTCOMES.PAPER_SELF_WRONG) {
      dec('paperSelfWrong');
      dec('wrong');
      removeItem(out.wrongIds, itemId);
    } else if (prevOutcome === OUTCOMES.SUBJECTIVE_CORRECT) {
      dec('subjectiveCorrect');
      if (subjectId && out.subjectBreakdown[subjectId]) {
        out.subjectBreakdown[subjectId].correct = Math.max(0, out.subjectBreakdown[subjectId].correct - 1);
      }
    } else if (prevOutcome === OUTCOMES.SUBJECTIVE_WRONG) {
      dec('subjectiveWrong');
      dec('wrong');
      removeItem(out.wrongIds, itemId);
    }
    removeItem(out.newlyMasteredIds, itemId);
    removeItem(out.conqueredWrongIds, itemId);
  }

  return recordOutcomeInLedger(out, {
    outcome: nextOutcome,
    subjectId,
    itemId,
    durationSec: prevOutcome === OUTCOMES.REVEALED_ONLY ? durationSec : 0,
    newlyMastered,
    conqueredWrong
  });
}

export function loadActiveSession() {
  const s = safeParseJson(safeGetItem(ACTIVE_SESSION_KEY), null);
  if (!s || typeof s !== 'object' || !Array.isArray(s.queue) || !s.queue.length) return null;
  // Auto-expire abandoned sessions older than 48 hours
  if (Date.now() - (s.updatedAt || 0) > 48 * 3600 * 1000) {
    clearActiveSession();
    return null;
  }
  return s;
}

export function saveActiveSession(session) {
  if (!session || !Array.isArray(session.queue) || !session.queue.length) {
    clearActiveSession();
    return false;
  }
  session.updatedAt = Date.now();
  return safeSetItem(ACTIVE_SESSION_KEY, session).ok;
}

export function clearActiveSession() {
  return safeRemoveItem(ACTIVE_SESSION_KEY);
}

export function saveLastSummary(summary) {
  return safeSetItem(LAST_SUMMARY_KEY, summary).ok;
}

export function loadLastSummary() {
  return safeParseJson(safeGetItem(LAST_SUMMARY_KEY), null);
}
