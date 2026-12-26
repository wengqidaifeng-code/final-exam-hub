import { SUBJECTS, getSubjectMeta } from '../subjects/registry.js';

const HUB_META_KEY = 'feh-hub-meta-v1';

export function defaultSubjectDB() {
  return {
    version: 1,
    stats: {},
    history: [],
    last: null,
    exam: null,
    chMarks: {},
    subMarks: {}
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
        subMarks: raw.subMarks || {}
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
      return { examDates: raw.examDates || {} };
    }
  } catch {
    // ignore
  }
  return { examDates: {} };
}

export function saveHubMeta(meta) {
  try {
    localStorage.setItem(HUB_META_KEY, JSON.stringify(meta));
    return true;
  } catch {
    return false;
  }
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
  return Math.ceil((target.getTime() - Date.now()) / 86400000);
}

export function getSubjectProgressSummary(subjectId, totalQuestionsHint = 0) {
  const db = loadSubjectDB(subjectId);
  const now = Date.now();
  const entries = Object.entries(db.stats || {});
  let done = 0;
  let mastered = 0;
  let wrong = 0;
  let due = 0;
  let tries = 0;

  for (const [id, s] of entries) {
    if (!s || typeof s !== 'object') continue;
    tries += s.tries || 0;
    // Flashcards start with fc/c prefix; count questions separately if needed, or aggregate cleanly
    const isCard = /^(fc|c)\d+$/.test(id);
    if (isCard) continue;
    if (s.tries > 0) {
      done++;
      if (s.streak >= 3) mastered++;
      if (s.errors > 0 && s.streak < 3) wrong++;
      if (s.due > 0 && s.due <= now) due++;
    }
  }
  const total = Math.max(totalQuestionsHint, done);
  const pct = total ? Math.min(100, Math.round((done / total) * 100)) : 0;
  return { done, mastered, wrong, due, tries, total, pct, exams: (db.history || []).length };
}

/**
 * Conflict-free merge for a single subject DB.
 * Keeps higher attempt counts / fresher review state and deduplicates exam histories.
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

  // Merge exam history deduplicated by time-end
  const map = new Map();
  for (const h of [...(remote.history || []), ...(out.history || [])]) {
    if (h && h.time) map.set(`${h.time}-${h.end || 0}`, h);
  }
  out.history = [...map.values()].sort((a, b) => (b.end || 0) - (a.end || 0) || b.time - a.time);

  // Merge chapter & subjective marks (prefer non-empty / done over review)
  const rank = { '': 0, review: 1, done: 2 };
  for (const [k, v] of Object.entries(remote.chMarks || {})) {
    if ((rank[v] || 0) >= (rank[out.chMarks[k] || ''] || 0)) out.chMarks[k] = v;
  }
  for (const [k, v] of Object.entries(remote.subMarks || {})) {
    if ((rank[v] || 0) >= (rank[out.subMarks[k] || ''] || 0)) out.subMarks[k] = v;
  }

  if (!out.last && remote.last) out.last = remote.last;
  return out;
}

/**
 * Export either a full-hub bundle (all subjects + exam dates) or a single subject snapshot.
 */
export function buildTransferBundle(scopeSubjectId = null) {
  const subjects = {};
  const list = scopeSubjectId ? SUBJECTS.filter((s) => s.id === scopeSubjectId) : SUBJECTS;
  for (const s of list) {
    const db = loadSubjectDB(s.id);
    // Exclude active unfinished exam draft from shared transfer snapshot to avoid clobbering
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

/**
 * Parse an incoming JSON object — supports:
 * 1) Full hub bundle (`format: "final-exam-hub-bundle"`)
 * 2) Legacy single-subject backup (e.g. from 毛概2023期末自习室(1).html)
 */
export function normalizeIncomingPayload(parsed, fallbackSubjectId = 'maogai') {
  if (!parsed || typeof parsed !== 'object') throw new Error('数据格式无效');
  if (parsed.format === 'final-exam-hub-bundle' && parsed.subjects && typeof parsed.subjects === 'object') {
    return parsed;
  }
  // Legacy single-subject DB format (`{ version: 1, stats: {...}, ... }`)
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
