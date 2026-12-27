import { SUBJECTS, getSubjectMeta } from '../subjects/registry.js';

const HUB_META_KEY = 'feh-hub-meta-v1';
const STREAK_COOLDOWN_MS = 4 * 3600 * 1000; // 4 hours anti-fake-mastery cooldown
const DAY_MS = 86400000;

export function defaultSubjectDB() {
  return {
    version: 1,
    stats: {},
    history: [],
    last: null,
    exam: null,
    chMarks: {},
    subMarks: {},
    starred: {},
    notes: {},
    templates: []
  };
}

export function loadSubjectDB(subjectId) {
  const meta = getSubjectMeta(subjectId);
  if (!meta) return defaultSubjectDB();
  try {
    const raw = JSON.parse(localStorage.getItem(meta.storageKey));
    if (raw && raw.version === 1 && typeof raw.stats === 'object') {
      return {
        ...defaultSubjectDB(),
        ...raw,
        stats: raw.stats || {},
        history: Array.isArray(raw.history) ? raw.history : [],
        chMarks: raw.chMarks || {},
        subMarks: raw.subMarks || {},
        starred: raw.starred && typeof raw.starred === 'object' ? raw.starred : {},
        notes: raw.notes && typeof raw.notes === 'object' ? raw.notes : {},
        templates: Array.isArray(raw.templates) ? raw.templates : []
      };
    }
  } catch {
    // ignore storage errors
  }
  return defaultSubjectDB();
}

export function saveSubjectDB(subjectId, db) {
  const meta = getSubjectMeta(subjectId);
  if (!meta) return false;
  try {
    localStorage.setItem(meta.storageKey, JSON.stringify(db));
    return true;
  } catch {
    return false;
  }
}

export function loadHubMeta() {
  try {
    const raw = JSON.parse(localStorage.getItem(HUB_META_KEY));
    if (raw && typeof raw === 'object') {
      return {
        examDates: raw.examDates || {},
        colorMode: ['light', 'warm', 'dark'].includes(raw.colorMode) ? raw.colorMode : 'light'
      };
    }
  } catch {
    // ignore
  }
  return { examDates: {}, colorMode: 'light' };
}

export function saveHubMeta(meta) {
  try {
    localStorage.setItem(HUB_META_KEY, JSON.stringify(meta));
    return true;
  } catch {
    return false;
  }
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
  return hub.examDates[subjectId] || meta?.defaultExamDate || '';
}

export function setExamDate(subjectId, dateStr) {
  const hub = loadHubMeta();
  if (dateStr) hub.examDates[subjectId] = dateStr;
  else delete hub.examDates[subjectId];
  saveHubMeta(hub);
}

export function daysUntil(dateStr) {
  if (!dateStr) return null;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const target = new Date(parts[0], parts[1] - 1, parts[2], 23, 59, 59);
  return Math.ceil((target.getTime() - Date.now()) / DAY_MS);
}

/**
 * Exam-Aware Spaced Repetition (SRS) with anti-fake-mastery cooldown:
 * - Wrong answer: resets streak to 0 and schedules re-check in 10 minutes.
 * - First correct (streak 0 -> 1) or post-cooldown (>= 4h) correct: advances streak.
 * - Rapid repeat correct within 4h when streak >= 1: records attempt without artificially
 *   jumping mastery to streak 3 in one sitting.
 * - If an exam date is set ahead (examDaysLeft > 0), caps the interval so unmastered/recent
 *   items resurface before exam day instead of after the exam.
 */
export function computeNextReview(prevStat = {}, ok = false, examDaysLeft = null) {
  const now = Date.now();
  const s = {
    tries: prevStat.tries || 0,
    errors: prevStat.errors || 0,
    streak: prevStat.streak || 0,
    due: prevStat.due || 0,
    lastAt: prevStat.lastAt || 0,
    lastOkAt: prevStat.lastOkAt || 0
  };

  s.tries++;
  s.lastAt = now;

  if (!ok) {
    s.errors++;
    s.streak = 0;
    s.due = now + 600000; // 10 minutes
    return { stat: s, cooledDown: false };
  }

  let cooledDown = false;
  if (s.streak === 0) {
    s.streak = 1;
    s.lastOkAt = now;
  } else if (!s.lastOkAt || now - s.lastOkAt >= STREAK_COOLDOWN_MS) {
    s.streak = s.streak + 1;
    s.lastOkAt = now;
  } else {
    cooledDown = true;
  }

  const baseDays = [1, 3, 7, 14][Math.min(Math.max(s.streak - 1, 0), 3)];
  let intervalMs = baseDays * DAY_MS;

  if (examDaysLeft !== null && examDaysLeft > 0) {
    if (examDaysLeft <= 2) {
      intervalMs = Math.min(intervalMs, (s.streak >= 3 ? 1 : 0.35) * DAY_MS);
    } else if (examDaysLeft <= 5) {
      const capDays = s.streak >= 3 ? Math.max(1, examDaysLeft - 1) : Math.max(0.5, (examDaysLeft - 1) * 0.45);
      intervalMs = Math.min(intervalMs, capDays * DAY_MS);
    } else {
      const capDays = Math.max(1, (examDaysLeft - 1) * (s.streak >= 3 ? 0.85 : 0.6));
      intervalMs = Math.min(intervalMs, capDays * DAY_MS);
    }
  }

  s.due = now + Math.round(intervalMs);
  return { stat: s, cooledDown };
}

export function getSubjectProgressSummary(subjectId, totalQuestionsHint = 0) {
  const db = loadSubjectDB(subjectId);
  const now = Date.now();
  const entries = Object.entries(db.stats || {});
  let done = 0;
  let mastered = 0;
  let wrong = 0;
  let due = 0;
  let dueCards = 0;
  let tries = 0;
  let errors = 0;

  for (const [id, s] of entries) {
    if (!s || typeof s !== 'object') continue;
    const isCard = /^(fc|c)\d+$/.test(id);
    if (isCard) {
      if (s.tries > 0 && s.due > 0 && s.due <= now) dueCards++;
      continue;
    }
    tries += s.tries || 0;
    errors += s.errors || 0;
    if (s.tries > 0) {
      done++;
      if (s.streak >= 3) mastered++;
      if (s.errors > 0 && s.streak < 3) wrong++;
      if (s.due > 0 && s.due <= now) due++;
    }
  }

  const starred = Object.values(db.starred || {}).filter(Boolean).length;
  const total = Math.max(totalQuestionsHint, done);
  const pct = total ? Math.min(100, Math.round((done / total) * 100)) : 0;
  const accuracy = tries ? Math.round(((tries - errors) / tries) * 100) : null;
  return {
    done,
    mastered,
    wrong,
    due,
    dueCards,
    starred,
    tries,
    errors,
    accuracy,
    total,
    pct,
    exams: (db.history || []).length
  };
}

export function computeDailyPlan(subjectId, totalQuestionsHint = 0) {
  const prog = getSubjectProgressSummary(subjectId, totalQuestionsHint);
  const examDate = getExamDate(subjectId);
  const days = daysUntil(examDate);
  const remaining = Math.max(0, prog.total - prog.done);

  let dailyNew = 0;
  if (remaining > 0) {
    if (days !== null && days > 0) {
      // Reserve 1 final day for pure review/mock exams when possible
      const studyDays = Math.max(1, days > 2 ? days - 1 : days);
      dailyNew = Math.min(remaining, Math.max(5, Math.ceil(remaining / studyDays)));
    } else if (days === 0) {
      dailyNew = 0; // Exam day: focus on wrong + starred + due
    } else {
      dailyNew = Math.min(remaining, 15);
    }
  }

  const reviewQuota = prog.due + prog.wrong;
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
    hasWork: dailyNew > 0 || reviewQuota > 0 || prog.dueCards > 0
  };
}

/**
 * Conflict-free merge for a single subject DB.
 * Keeps higher attempt counts / fresher review state, unions starred items & notes,
 * and deduplicates exam histories.
 */
export function mergeSubjectDB(local, remote) {
  if (!remote || typeof remote !== 'object') return local;
  const out = JSON.parse(JSON.stringify(local || defaultSubjectDB()));
  const rStats = remote.stats || {};

  for (const [id, rs] of Object.entries(rStats)) {
    if (!rs || typeof rs !== 'object') continue;
    const ls = out.stats[id];
    if (!ls) {
      out.stats[id] = { ...rs };
    } else if (
      (rs.tries || 0) > (ls.tries || 0) ||
      ((rs.tries || 0) === (ls.tries || 0) && (rs.due || 0) > (ls.due || 0))
    ) {
      out.stats[id] = { ...rs };
    }
  }

  const map = new Map();
  for (const h of [...(remote.history || []), ...(out.history || [])]) {
    if (h && h.time) map.set(`${h.time}-${h.end || 0}`, h);
  }
  out.history = [...map.values()].sort((a, b) => (b.end || 0) - (a.end || 0) || b.time - a.time);

  const rank = { '': 0, review: 1, done: 2 };
  for (const [k, v] of Object.entries(remote.chMarks || {})) {
    if ((rank[v] || 0) >= (rank[out.chMarks[k] || ''] || 0)) out.chMarks[k] = v;
  }
  for (const [k, v] of Object.entries(remote.subMarks || {})) {
    if ((rank[v] || 0) >= (rank[out.subMarks[k] || ''] || 0)) out.subMarks[k] = v;
  }

  out.starred = out.starred || {};
  for (const [k, v] of Object.entries(remote.starred || {})) {
    if (v) out.starred[k] = true;
  }

  out.notes = out.notes || {};
  for (const [k, v] of Object.entries(remote.notes || {})) {
    const clean = String(v || '').trim();
    if (!clean) continue;
    const localNote = String(out.notes[k] || '').trim();
    if (!localNote || clean.length > localNote.length) out.notes[k] = clean;
  }

  const tplMap = new Map();
  for (const t of [...(out.templates || []), ...(remote.templates || [])]) {
    if (!t || !t.id) continue;
    const prev = tplMap.get(t.id);
    if (!prev || (t.updatedAt || 0) >= (prev.updatedAt || 0)) tplMap.set(t.id, t);
  }
  out.templates = [...tplMap.values()];

  if (!out.last && remote.last) out.last = remote.last;
  return out;
}

export function buildTransferBundle(scopeSubjectId = null) {
  const subjects = {};
  const list = scopeSubjectId ? SUBJECTS.filter((s) => s.id === scopeSubjectId) : SUBJECTS;
  for (const s of list) {
    const db = loadSubjectDB(s.id);
    subjects[s.id] = { ...db, exam: null };
  }
  return {
    format: 'final-exam-hub-bundle',
    version: 1,
    exportedAt: Date.now(),
    scope: scopeSubjectId || 'all',
    hub: loadHubMeta(),
    subjects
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
  return { changes, mergedMap };
}

export function commitMergedBundle(bundle, mergedMap) {
  for (const [sid, next] of Object.entries(mergedMap)) {
    saveSubjectDB(sid, next);
  }
  if (bundle.hub?.examDates) {
    const hub = loadHubMeta();
    hub.examDates = { ...bundle.hub.examDates, ...hub.examDates };
    saveHubMeta(hub);
  }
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
  if (window.CompressionStream && window.DecompressionStream) {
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
