/**
 * Backward-compatible storage safety, quota handling, corrupted-data recovery,
 * and v1/v2 -> v3 localStorage migration.
 */
import { SUBJECTS } from '../subjects/registry.js';

export const STORAGE_SCHEMA_VERSION = 3;
export const HUB_META_KEY = 'feh-hub-meta-v1';

export function safeParseJson(raw, fallback = null) {
  if (raw == null || raw === '') return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function safeGetItem(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeSetItem(key, value) {
  try {
    const str = typeof value === 'string' ? value : JSON.stringify(value);
    localStorage.setItem(key, str);
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      try {
        window.dispatchEvent(new CustomEvent('feh-storage-mutated', { detail: { key } }));
      } catch {
        // ignore event dispatch errors
      }
    }
    return { ok: true, quotaExceeded: false, error: null, bytes: str.length * 2 };
  } catch (err) {
    const name = err?.name || '';
    const quotaExceeded =
      name === 'QuotaExceededError' ||
      name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      err?.code === 22 ||
      err?.code === 1014;
    return {
      ok: false,
      quotaExceeded,
      error: quotaExceeded
        ? '浏览器本地存储空间已满，无法保存数据。请先导出 JSON 备份或清理旧缓存。'
        : err?.message || '本地存储写入失败'
    };
  }
}

export function safeRemoveItem(key) {
  try {
    localStorage.removeItem(key);
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      try {
        window.dispatchEvent(new CustomEvent('feh-storage-mutated', { detail: { key, removed: true } }));
      } catch {
        // ignore event dispatch errors
      }
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Normalize & heal a subject DB object (preserves all v1/v2 fields safely).
 */
export function normalizeSubjectDB(raw) {
  const base = {
    version: 1,
    schemaVersion: STORAGE_SCHEMA_VERSION,
    stats: {},
    variantStats: {},
    history: [],
    last: null,
    exam: null,
    chMarks: {},
    kpMarks: {},
    chNotes: {},
    subMarks: {},
    starred: {},
    starredMeta: {},
    notes: {},
    noteMeta: {},
    mistakes: {},
    vocabMarks: {},
    templates: [],
    sprintPlan: null,
    diagnostics: []
  };

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return base;
  }

  const out = {
    ...base,
    ...raw,
    version: 1,
    schemaVersion: STORAGE_SCHEMA_VERSION,
    stats: raw.stats && typeof raw.stats === 'object' && !Array.isArray(raw.stats) ? { ...raw.stats } : {},
    variantStats:
      raw.variantStats && typeof raw.variantStats === 'object' && !Array.isArray(raw.variantStats)
        ? { ...raw.variantStats }
        : {},
    history: Array.isArray(raw.history) ? raw.history.filter((h) => h && typeof h === 'object') : [],
    chMarks: raw.chMarks && typeof raw.chMarks === 'object' ? { ...raw.chMarks } : {},
    kpMarks: raw.kpMarks && typeof raw.kpMarks === 'object' ? { ...raw.kpMarks } : {},
    chNotes: raw.chNotes && typeof raw.chNotes === 'object' ? { ...raw.chNotes } : {},
    subMarks: raw.subMarks && typeof raw.subMarks === 'object' ? { ...raw.subMarks } : {},
    starred: raw.starred && typeof raw.starred === 'object' ? { ...raw.starred } : {},
    starredMeta: raw.starredMeta && typeof raw.starredMeta === 'object' ? { ...raw.starredMeta } : {},
    notes: raw.notes && typeof raw.notes === 'object' ? { ...raw.notes } : {},
    noteMeta: raw.noteMeta && typeof raw.noteMeta === 'object' ? { ...raw.noteMeta } : {},
    mistakes: raw.mistakes && typeof raw.mistakes === 'object' ? { ...raw.mistakes } : {},
    vocabMarks: raw.vocabMarks && typeof raw.vocabMarks === 'object' ? { ...raw.vocabMarks } : {},
    templates: Array.isArray(raw.templates) ? raw.templates.filter((t) => t && t.id) : [],
    sprintPlan: raw.sprintPlan && typeof raw.sprintPlan === 'object' && Array.isArray(raw.sprintPlan.phases) ? raw.sprintPlan : null,
    diagnostics: Array.isArray(raw.diagnostics) ? raw.diagnostics.filter((d) => d && typeof d === 'object' && d.id).slice(0, 40) : []
  };

  // Sanitize stats entries against malformed/corrupted objects
  for (const [id, st] of Object.entries(out.stats)) {
    if (!st || typeof st !== 'object') {
      delete out.stats[id];
      continue;
    }
    const clean = {
      ...st,
      tries: Math.max(0, Number(st.tries) || 0),
      errors: Math.max(0, Number(st.errors) || 0),
      streak: Math.max(0, Number(st.streak) || 0),
      due: Math.max(0, Number(st.due) || 0),
      lastAt: Math.max(0, Number(st.lastAt) || 0),
      lastOkAt: Math.max(0, Number(st.lastOkAt) || 0)
    };
    if (clean.errors > clean.tries) clean.errors = clean.tries;
    out.stats[id] = clean;
  }

  // Backfill starredMeta for legacy starred items without overwriting existing timestamps
  for (const [id, val] of Object.entries(out.starred)) {
    if (!out.starredMeta[id]) {
      out.starredMeta[id] = { val: Boolean(val), updatedAt: 1 };
    }
  }
  for (const [id, meta] of Object.entries(out.starredMeta)) {
    if (meta && typeof meta === 'object') {
      if (meta.val) out.starred[id] = true;
      else delete out.starred[id];
    }
  }

  // Backfill noteMeta for legacy notes
  for (const [id, text] of Object.entries(out.notes)) {
    const cleanText = String(text || '').trim();
    if (!out.noteMeta[id] && cleanText) {
      out.noteMeta[id] = { text: cleanText, updatedAt: 1 };
    }
  }
  for (const [id, meta] of Object.entries(out.noteMeta)) {
    if (meta && typeof meta === 'object') {
      const cleanText = String(meta.text || '').trim();
      if (cleanText) out.notes[id] = cleanText;
      else delete out.notes[id];
    }
  }

  return out;
}

/**
 * Idempotent startup migration: upgrades v1/v2 localStorage data to v3 in-place
 * without deleting or overwriting any existing learning progress or exam drafts.
 */
export function migrateAllStorageIfNeeded() {
  const report = { migratedSubjects: [], healedKeys: [], errors: [], schemaVersion: STORAGE_SCHEMA_VERSION };
  try {
    const rawMetaStr = safeGetItem(HUB_META_KEY);
    let meta = safeParseJson(rawMetaStr, null);
    if (rawMetaStr && !meta) {
      // Corrupted hub meta: quarantine raw string & recover safely
      safeSetItem('feh-corrupted-backup-hub', rawMetaStr.slice(0, 4000));
      report.healedKeys.push(HUB_META_KEY);
      meta = {};
    }
    meta = meta && typeof meta === 'object' ? meta : {};
    const prevVersion = Number(meta.schemaVersion || 1);

    for (const s of SUBJECTS) {
      const rawStr = safeGetItem(s.storageKey);
      if (!rawStr) continue;
      const parsed = safeParseJson(rawStr, null);
      if (!parsed) {
        safeSetItem(`feh-corrupted-backup-${s.id}`, rawStr.slice(0, 8000));
        report.healedKeys.push(s.storageKey);
        continue;
      }
      if (Number(parsed.schemaVersion || 1) < STORAGE_SCHEMA_VERSION) {
        const upgraded = normalizeSubjectDB(parsed);
        const res = safeSetItem(s.storageKey, upgraded);
        if (res.ok) report.migratedSubjects.push(s.id);
        else report.errors.push(`${s.id}: ${res.error}`);
      }
    }

    if (prevVersion < STORAGE_SCHEMA_VERSION) {
      const nextMeta = {
        examDates: meta.examDates && typeof meta.examDates === 'object' ? meta.examDates : {},
        examDateMeta: meta.examDateMeta && typeof meta.examDateMeta === 'object' ? meta.examDateMeta : {},
        colorMode: ['light', 'warm', 'dark'].includes(meta.colorMode) ? meta.colorMode : 'light',
        schemaVersion: STORAGE_SCHEMA_VERSION,
        migratedAt: Date.now(),
        firstSeenDate: meta.firstSeenDate || null
      };
      const res = safeSetItem(HUB_META_KEY, nextMeta);
      if (!res.ok) report.errors.push(res.error);
    }
  } catch (err) {
    report.errors.push(err?.message || '迁移异常');
  }
  return report;
}

export function getStorageHealth() {
  let totalChars = 0;
  const breakdown = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      const v = localStorage.getItem(k) || '';
      const chars = k.length + v.length;
      totalChars += chars;
      if (k.startsWith('feh-') || k.startsWith('maogai-')) {
        breakdown[k] = Math.round((chars * 2) / 1024); // KB
      }
    }
  } catch {
    // ignore
  }
  const usedKB = Math.round((totalChars * 2) / 1024);
  const softLimitKB = 4500;
  return {
    usedKB,
    softLimitKB,
    pct: Math.min(100, Math.round((usedKB / softLimitKB) * 100)),
    nearLimit: usedKB > 3600,
    breakdown
  };
}
