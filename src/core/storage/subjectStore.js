/**
 * Per-subject localStorage persistence, hub metadata, exam dates, and SRS wrapper.
 */
import { getSubjectMeta } from '../../subjects/registry.js';
import { daysUntil as calendarDaysUntil, getLocalDateKey } from '../dateUtils.js';
import {
  HUB_META_KEY,
  STORAGE_SCHEMA_VERSION,
  normalizeSubjectDB,
  safeGetItem,
  safeSetItem,
  safeParseJson
} from '../dataMigration.js';
import { OUTCOMES, applyOutcomeToStat } from '../mastery.js';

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
