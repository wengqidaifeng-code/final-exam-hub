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
export const QUEUE_SESSIONS_KEY = 'feh-queue-sessions-v1';
export const LAST_SUMMARY_KEY = 'feh-last-summary-v3';

const QUEUE_SESSION_MAX_AGE_MS = 7 * 24 * 3600 * 1000;
const QUEUE_SESSION_LIMIT = 24;

export function buildQueueFingerprint(subjectId, queue = []) {
  const list = Array.isArray(queue) ? queue : [];
  let h = 2166136261;
  const raw = `${subjectId || ''}|${list.length}|${list.join(',')}`;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `qf:${subjectId || ''}:${list.length}:${(h >>> 0).toString(36)}`;
}

export function hasSessionProgress(session) {
  if (!session || typeof session !== 'object' || !Array.isArray(session.queue) || !session.queue.length) return false;
  if ((Number(session.idx) || 0) > 0) return true;
  if ((session.ledger?.answered || 0) > 0 || (session.ledger?.revealed || 0) > 0) return true;
  if (session.resolvedSlots && typeof session.resolvedSlots === 'object') {
    if (Object.values(session.resolvedSlots).some((slot) => slot && slot.shown)) return true;
  }
  if (Array.isArray(session.draft) && session.draft.some((v) => String(v || '').trim() !== '')) return true;
  return false;
}

export function countSessionResolved(session) {
  if (!session || typeof session !== 'object') return 0;
  if (session.resolvedSlots && typeof session.resolvedSlots === 'object') {
    let n = 0;
    for (const slot of Object.values(session.resolvedSlots)) {
      if (
        slot &&
        slot.shown &&
        slot.outcome !== OUTCOMES.REVEALED_ONLY &&
        slot.result !== null &&
        slot.result !== undefined
      ) {
        n++;
      }
    }
    if (n > 0) return n;
  }
  return Number(session.ledger?.answered) || 0;
}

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
  queueKey = '',
  originTab = '',
  startedAt = Date.now()
} = {}) {
  return {
    id: `sess-${startedAt.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    subjectId,
    queue: [...queue],
    queueItems: Array.isArray(queueItems) ? [...queueItems] : null,
    queueKey: String(queueKey || ''),
    queueFingerprint: buildQueueFingerprint(subjectId, queue),
    originTab: String(originTab || ''),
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

function loadQueueSessionMap() {
  const raw = safeParseJson(safeGetItem(QUEUE_SESSIONS_KEY), null);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const now = Date.now();
  const clean = {};
  for (const [k, s] of Object.entries(raw)) {
    if (!s || typeof s !== 'object' || !Array.isArray(s.queue) || !s.queue.length) continue;
    if (now - (s.updatedAt || 0) > QUEUE_SESSION_MAX_AGE_MS) continue;
    clean[k] = s;
  }
  return clean;
}

function saveQueueSessionMap(map) {
  const entries = Object.entries(map || {})
    .filter(([, s]) => s && typeof s === 'object' && Array.isArray(s.queue) && s.queue.length)
    .sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0))
    .slice(0, QUEUE_SESSION_LIMIT);
  const trimmed = Object.fromEntries(entries);
  if (!entries.length) {
    safeRemoveItem(QUEUE_SESSIONS_KEY);
    return true;
  }
  return safeSetItem(QUEUE_SESSIONS_KEY, trimmed).ok;
}

function checkpointKeyForSession(session) {
  if (!session || !session.subjectId || !Array.isArray(session.queue) || !session.queue.length) return '';
  if (session.queueKey) return String(session.queueKey);
  if (session.queue.length > 1) {
    return session.queueFingerprint || buildQueueFingerprint(session.subjectId, session.queue);
  }
  return '';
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
  if (!session.queueFingerprint && session.subjectId) {
    session.queueFingerprint = buildQueueFingerprint(session.subjectId, session.queue);
  }
  const ok = safeSetItem(ACTIVE_SESSION_KEY, session).ok;
  const ck = checkpointKeyForSession(session);
  if (ck && hasSessionProgress(session)) {
    const map = loadQueueSessionMap();
    map[ck] = session;
    saveQueueSessionMap(map);
  }
  return ok;
}

export function findSavedQueueSession(subjectId, { queueKey = '', queue = null } = {}) {
  if (!subjectId) return null;
  const fp = Array.isArray(queue) && queue.length ? buildQueueFingerprint(subjectId, queue) : '';
  const candidates = [];

  const active = loadActiveSession();
  if (active && active.subjectId === subjectId) {
    const activeFp = active.queueFingerprint || buildQueueFingerprint(active.subjectId, active.queue);
    if ((queueKey && active.queueKey === queueKey) || (fp && activeFp === fp)) {
      candidates.push(active);
    }
  }

  const map = loadQueueSessionMap();
  if (queueKey && map[queueKey] && map[queueKey].subjectId === subjectId) {
    candidates.push(map[queueKey]);
  }
  if (fp) {
    for (const s of Object.values(map)) {
      if (!s || s.subjectId !== subjectId) continue;
      const sFp = s.queueFingerprint || buildQueueFingerprint(s.subjectId, s.queue);
      if (sFp === fp) candidates.push(s);
    }
  }

  if (!candidates.length) return null;
  candidates.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  return candidates[0];
}

export function clearSavedQueueSession(subjectId, { queueKey = '', queue = null, queueFingerprint = '' } = {}) {
  const fp =
    queueFingerprint ||
    (subjectId && Array.isArray(queue) && queue.length ? buildQueueFingerprint(subjectId, queue) : '');
  const map = loadQueueSessionMap();
  let changed = false;
  if (queueKey && map[queueKey]) {
    delete map[queueKey];
    changed = true;
  }
  if (fp) {
    for (const [k, s] of Object.entries(map)) {
      if (!s) continue;
      const sFp = s.queueFingerprint || buildQueueFingerprint(s.subjectId, s.queue);
      if ((!subjectId || s.subjectId === subjectId) && (k === fp || sFp === fp)) {
        delete map[k];
        changed = true;
      }
    }
  }
  if (changed) saveQueueSessionMap(map);
}

export function clearActiveSession(opts = null) {
  if (opts && typeof opts === 'object') {
    clearSavedQueueSession(opts.subjectId || '', {
      queueKey: opts.queueKey || '',
      queueFingerprint: opts.queueFingerprint || ''
    });
  }
  return safeRemoveItem(ACTIVE_SESSION_KEY);
}

export function saveLastSummary(summary) {
  return safeSetItem(LAST_SUMMARY_KEY, summary).ok;
}

export function loadLastSummary() {
  return safeParseJson(safeGetItem(LAST_SUMMARY_KEY), null);
}
