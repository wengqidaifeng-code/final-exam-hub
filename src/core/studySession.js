/**
 * Active Study Session State & Interrupt-Resume Manager (v5.0 Coach Edition).
 *
 * Guarantees:
 * - Persists the active learning queue, current index, unsubmitted draft, subject,
 *   task link, scope (college/major), dateKey, mode, and authentic per-round ledger.
 * - Preserves paused task sessions in a scoped stash so running Quick-5, switching
 *   subjects, or entering/exiting a mock exam NEVER silently overwrites an in-progress
 *   daily-plan task draft.
 * - Validates session freshness (same local day, same college/major scope, exam not ended,
 *   task not completed, items still exist in bank) and explains clearly when a draft expires.
 */
import { safeGetItem, safeSetItem, safeRemoveItem, safeParseJson } from './dataMigration.js';
import { getLocalDateKey, daysUntil } from './dateUtils.js';
import { OUTCOMES } from './mastery.js';

export const ACTIVE_SESSION_KEY = 'feh-active-session-v3';
export const SESSION_STASH_KEY = 'feh-session-stash-v5';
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
  if (Array.isArray(session.recitedIds) && session.recitedIds.length > 1) return true;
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
    subjectBreakdown: {},
    itemOutcomes: {}
  };
}

export function createSessionRecord({
  subjectId,
  queue = [],
  idx = 0,
  mode = 'practice', // 'practice' | 'daily' | 'retention' | 'quick5' | 'focus' | 'remediation'
  taskId = null,
  taskTitle = '',
  focusMode = 'normal', // 'normal' | 'strict'
  isRetention = false,
  isQuick5 = false,
  isRemediation = false,
  remediationMeta = null,
  paceSec = 0,
  cardMode = false,
  reciteMode = false,
  reciteLayout = 'single',
  queueItems = null, // optional cross-subject items [{ subjectId, itemId, itemType }]
  scopeId = null,
  collegeId = null,
  majorId = '',
  dateKey = null,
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
    isRemediation: Boolean(isRemediation),
    remediationMeta: remediationMeta || null,
    paceSec: Number(paceSec) || 0,
    cardMode: Boolean(cardMode),
    reciteMode: Boolean(reciteMode) && !isRetention && !isRemediation,
    reciteLayout: reciteLayout === 'all' ? 'all' : 'single',
    recitedIds: [],
    scopeId: scopeId || null,
    collegeId: collegeId || null,
    majorId: majorId || '',
    dateKey: dateKey || getLocalDateKey(startedAt),
    startedAt,
    itemStartedAt: startedAt,
    updatedAt: startedAt,
    resolvedSlots: {},
    ledger: emptySessionLedger()
  };
}

export function recordOutcomeInLedger(ledger, { outcome, subjectId, itemId, durationSec = 0, newlyMastered = false, conqueredWrong = false }) {
  const out = ledger || emptySessionLedger();
  out.itemOutcomes = out.itemOutcomes && typeof out.itemOutcomes === 'object' ? out.itemOutcomes : {};
  const dur = Math.max(0, Math.min(1800, Math.round(Number(durationSec) || 0)));

  if (itemId) {
    out.itemOutcomes[itemId] = outcome;
  }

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

function loadSessionStashMap() {
  const raw = safeParseJson(safeGetItem(SESSION_STASH_KEY), {});
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
}

function saveSessionStashMap(map) {
  const entries = Object.entries(map || {})
    .filter(([, s]) => s && typeof s === 'object' && Array.isArray(s.queue) && s.queue.length)
    .sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0))
    .slice(0, 12);
  return safeSetItem(SESSION_STASH_KEY, Object.fromEntries(entries)).ok;
}

function stashKeyForSession(session) {
  if (!session) return null;
  if (session.taskId) return `task:${session.scopeId || session.collegeId || 'global'}:${session.taskId}:${session.subjectId}`;
  if (session.subjectId) return `sub:${session.scopeId || session.collegeId || 'global'}:${session.subjectId}:${session.mode || 'practice'}`;
  return null;
}

export function loadAllStashedSessions() {
  const map = loadSessionStashMap();
  const active = loadActiveSession({ includeExpired: true });
  const list = [];
  const seen = new Set();
  if (active && active.id) {
    seen.add(active.id);
    list.push(active);
  }
  for (const s of Object.values(map)) {
    if (s && s.id && !seen.has(s.id)) {
      seen.add(s.id);
      list.push(s);
    }
  }
  return list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export function loadActiveSession({ includeExpired = false } = {}) {
  const s = safeParseJson(safeGetItem(ACTIVE_SESSION_KEY), null);
  if (!s || typeof s !== 'object' || !Array.isArray(s.queue) || !s.queue.length) return null;
  if (!includeExpired && Date.now() - (s.updatedAt || 0) > 48 * 3600 * 1000) {
    clearActiveSession();
    return null;
  }
  return s;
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

export function saveActiveSession(session, { preservePreviousToStash = true } = {}) {
  if (!session || !Array.isArray(session.queue) || !session.queue.length) {
    clearActiveSession();
    return false;
  }
  const map = loadSessionStashMap();
  if (preservePreviousToStash) {
    const prev = safeParseJson(safeGetItem(ACTIVE_SESSION_KEY), null);
    if (prev && prev.id && prev.id !== session.id && Array.isArray(prev.queue) && prev.queue.length) {
      // Preserve in-progress daily/retention/practice sessions when running a short quick5 or switching subjects
      const prevKey = stashKeyForSession(prev);
      if (prevKey && !prev.isQuick5) {
        map[prevKey] = prev;
      }
    }
  }
  session.updatedAt = Date.now();
  if (!session.dateKey) session.dateKey = getLocalDateKey(session.startedAt || session.updatedAt);
  if (!session.queueFingerprint && session.subjectId) {
    session.queueFingerprint = buildQueueFingerprint(session.subjectId, session.queue);
  }
  const curKey = stashKeyForSession(session);
  if (curKey && !session.isQuick5) {
    map[curKey] = session;
  }
  saveSessionStashMap(map);

  const ok = safeSetItem(ACTIVE_SESSION_KEY, session).ok;
  const ck = checkpointKeyForSession(session);
  if (ck && hasSessionProgress(session)) {
    const qMap = loadQueueSessionMap();
    qMap[ck] = session;
    saveQueueSessionMap(qMap);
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

export function removeSessionFromStash(session) {
  if (!session) return;
  const map = loadSessionStashMap();
  let changed = false;
  for (const [k, s] of Object.entries(map)) {
    if (
      (session.id && s?.id === session.id) ||
      (session.taskId && s?.taskId === session.taskId && s?.subjectId === session.subjectId)
    ) {
      delete map[k];
      changed = true;
    }
  }
  if (changed) saveSessionStashMap(map);
}

export function clearActiveSession(opts = null) {
  const safeOpts = opts && typeof opts === 'object' ? opts : {};
  const removeFromStash = safeOpts.removeFromStash !== undefined ? Boolean(safeOpts.removeFromStash) : true;
  if (safeOpts.subjectId || safeOpts.queueKey || safeOpts.queueFingerprint) {
    clearSavedQueueSession(safeOpts.subjectId || '', {
      queueKey: safeOpts.queueKey || '',
      queueFingerprint: safeOpts.queueFingerprint || ''
    });
  }
  const prev = safeParseJson(safeGetItem(ACTIVE_SESSION_KEY), null);
  if (removeFromStash && prev) {
    removeSessionFromStash(prev);
  }
  return safeRemoveItem(ACTIVE_SESSION_KEY);
}

/**
 * Validate whether a saved session is still valid for the current user/scope/day/bank/plan.
 * Returns { valid, code, reason, recoverableAnswered, validQueueIds, droppedIds }.
 */
export function validateSession(
  session,
  {
    now = new Date(),
    todayKey = null,
    scopeId = null,
    collegeId = null,
    majorId = null,
    subjectData = null,
    examDate = null,
    plan = null
  } = {}
) {
  if (!session || typeof session !== 'object' || !Array.isArray(session.queue) || !session.queue.length) {
    return { valid: false, code: 'empty', reason: '暂无可恢复的暂存进度', recoverableAnswered: 0, validQueueIds: [], droppedIds: [] };
  }

  const refDateKey = todayKey || getLocalDateKey(now);
  const sessDateKey = session.dateKey || getLocalDateKey(session.startedAt || session.updatedAt || now);
  const recoverableAnswered = Number(session.ledger?.answered) || 0;

  // 1. Cross-day check (daily/retention/quick5 sessions from a prior calendar day expire cleanly)
  if (sessDateKey !== refDateKey && (session.mode === 'daily' || session.mode === 'retention' || session.isQuick5 || session.taskId)) {
    return {
      valid: false,
      code: 'cross_day',
      reason: `该暂存来自 ${sessDateKey}，已跨日；已提交的 ${recoverableAnswered} 题记录已永久保存。`,
      recoverableAnswered,
      validQueueIds: [],
      droppedIds: [...session.queue]
    };
  }

  // 2. College / major scope isolation check
  if (collegeId && session.collegeId && session.collegeId !== collegeId) {
    return {
      valid: false,
      code: 'cross_college',
      reason: '该暂存属于其他学院空间，已为你隔离保护。',
      recoverableAnswered,
      validQueueIds: [],
      droppedIds: []
    };
  }
  if (scopeId && session.scopeId && session.scopeId !== scopeId) {
    return {
      valid: false,
      code: 'cross_scope',
      reason: '你已切换专业或学习范围，原专业暂存进度已保留在原空间中。',
      recoverableAnswered,
      validQueueIds: [],
      droppedIds: []
    };
  }
  if (majorId !== null && session.majorId && majorId && session.majorId !== majorId) {
    return {
      valid: false,
      code: 'cross_major',
      reason: '该暂存属于其他专业范围，未跨专业混入。',
      recoverableAnswered,
      validQueueIds: [],
      droppedIds: []
    };
  }

  // 3. Exam already ended check
  if (examDate) {
    const d = daysUntil(examDate, now);
    if (d !== null && d < 0 && (session.mode === 'daily' || session.taskId)) {
      return {
        valid: false,
        code: 'exam_ended',
        reason: '该科考期已过，自动计划暂存已失效；已作答记录仍完整保留，你可手动进入本科目复习。',
        recoverableAnswered,
        validQueueIds: [],
        droppedIds: []
      };
    }
    if (d === 0 && session.mode === 'daily' && session.taskId && String(session.taskId).endsWith('-new')) {
      return {
        valid: false,
        code: 'exam_day_new_blocked',
        reason: '今日已到该科考试日，原新题暂存已自动停用，优先切换考前急救复习。',
        recoverableAnswered,
        validQueueIds: [],
        droppedIds: []
      };
    }
  }

  // 4. Plan task already completed / deferred check
  if (plan && session.taskId && Array.isArray(plan.tasks)) {
    const matchedTask = plan.tasks.find((t) => t.id === session.taskId);
    if (matchedTask && matchedTask.status === 'done') {
      return {
        valid: false,
        code: 'task_completed',
        reason: '该计划任务已全部完成，无需重复恢复旧草稿。',
        recoverableAnswered,
        validQueueIds: [],
        droppedIds: []
      };
    }
    if (matchedTask && matchedTask.status === 'deferred') {
      return {
        valid: false,
        code: 'task_deferred',
        reason: '该任务已改期至明日，已完成的题目记录已保留。',
        recoverableAnswered,
        validQueueIds: [],
        droppedIds: []
      };
    }
  }

  // 5. Question bank integrity check (detect removed/renamed IDs)
  let validQueueIds = [...session.queue];
  let droppedIds = [];
  if (subjectData) {
    const validSet = new Set([
      ...(subjectData.questions || []).map((q) => q.id),
      ...(subjectData.cards || []).map((c) => c.id)
    ]);
    validQueueIds = session.queue.filter((id) => validSet.has(id));
    droppedIds = session.queue.filter((id) => !validSet.has(id));
    if (!validQueueIds.length) {
      return {
        valid: false,
        code: 'bank_changed',
        reason: '题库内容已更新，原暂存队列题目已变更；已提交的作答记录不受影响。',
        recoverableAnswered,
        validQueueIds: [],
        droppedIds
      };
    }
  }

  // Check if all items in the session are already resolved
  const resolvedCount = Object.values(session.resolvedSlots || {}).filter(
    (s) => s && s.shown && s.outcome !== OUTCOMES.REVEALED_ONLY && s.result !== null
  ).length;
  if (resolvedCount >= validQueueIds.length && session.idx >= validQueueIds.length - 1 && !session.draft?.length) {
    return {
      valid: false,
      code: 'all_resolved',
      reason: '该轮暂存题目已全部完成。',
      recoverableAnswered,
      validQueueIds,
      droppedIds
    };
  }

  return {
    valid: true,
    code: droppedIds.length ? 'partial_bank_change' : 'ok',
    reason: droppedIds.length
      ? `题库变动移除了 ${droppedIds.length} 道失效题，已为你保留其余 ${validQueueIds.length} 道与当前草稿。`
      : null,
    recoverableAnswered,
    validQueueIds,
    droppedIds
  };
}

/**
 * Find the exact matching valid session for a plan task across active + stashed sessions.
 * Ensures top hero button, task row, resume card, and subject home ALL restore the exact same round!
 */
export function findResumableSessionForTask(
  task,
  {
    now = new Date(),
    todayKey = null,
    scopeId = null,
    collegeId = null,
    majorId = null,
    subjectDataMap = {},
    getExamDateFn = null,
    plan = null
  } = {}
) {
  if (!task) return null;
  const targetSubjectId =
    task.subjectId && task.subjectId !== 'multi'
      ? task.subjectId
      : task.queueItems?.[0]?.subjectId || null;

  const candidates = loadAllStashedSessions();
  for (const sess of candidates) {
    if (!sess) continue;
    const sameTask = Boolean(task.id && sess.taskId && sess.taskId === task.id);
    const sameSubject = !targetSubjectId || sess.subjectId === targetSubjectId;
    if (!sameTask) continue;
    if (!sameSubject && task.stage !== 'retention') continue;

    const sData = subjectDataMap?.[sess.subjectId] || null;
    const examDate = typeof getExamDateFn === 'function' ? getExamDateFn(sess.subjectId) : null;
    const check = validateSession(sess, {
      now,
      todayKey,
      scopeId,
      collegeId,
      majorId,
      subjectData: sData,
      examDate,
      plan
    });
    if (check.valid) {
      return { session: sess, validation: check };
    }
  }
  return null;
}

/**
 * Find the best resumable session for the current college/scope dashboard (prefers active, then stashed).
 * Also returns any invalidated session with an explicit reason so the UI can explain why it expired.
 */
export function resolveScopedResumeState({
  now = new Date(),
  todayKey = null,
  scopeId = null,
  collegeId = null,
  majorId = null,
  scopedSubjectIds = [],
  subjectDataMap = {},
  getExamDateFn = null,
  plan = null
} = {}) {
  const scopedSet = new Set(scopedSubjectIds || []);
  const all = loadAllStashedSessions();
  let invalidNotice = null;

  for (const sess of all) {
    if (scopedSet.size && !scopedSet.has(sess.subjectId)) continue;
    if (collegeId && sess.collegeId && sess.collegeId !== collegeId) continue;
    const sData = subjectDataMap?.[sess.subjectId] || null;
    const examDate = typeof getExamDateFn === 'function' ? getExamDateFn(sess.subjectId) : null;
    const check = validateSession(sess, {
      now,
      todayKey,
      scopeId,
      collegeId,
      majorId,
      subjectData: sData,
      examDate,
      plan
    });
    if (check.valid) {
      return { session: sess, validation: check, invalidNotice: null };
    }
    if (
      !invalidNotice &&
      ['cross_day', 'exam_ended', 'exam_day_new_blocked', 'bank_changed'].includes(check.code)
    ) {
      invalidNotice = { session: sess, ...check };
    }
  }

  return { session: null, validation: null, invalidNotice };
}

export function saveLastSummary(summary) {
  return safeSetItem(LAST_SUMMARY_KEY, summary).ok;
}

export function loadLastSummary() {
  return safeParseJson(safeGetItem(LAST_SUMMARY_KEY), null);
}
