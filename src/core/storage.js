/**
 * Core Storage, Exam Dates, Progress Summary & Conflict-Free Cross-Device Sync (Public Facade).
 *
 * Modularized under `src/core/storage/`:
 * - `subjectStore.js`: per-subject DB storage, hub metadata, exam dates & SRS wrapper
 * - `progressSummary.js`: subject progress metrics & single-subject daily plan snapshot
 * - `syncMerge.js`: conflict-free subject DB merge & same-day daily plan reconciliation
 * - `transferBundle.js`: bundle export, preview/merge, atomic commit & FEZ/FE1 codec
 */
export {
  daysUntil,
  defaultSubjectDB,
  loadSubjectDB,
  saveSubjectDB,
  saveSubjectDBDetailed,
  loadHubMeta,
  saveHubMeta,
  getColorMode,
  setColorMode,
  getExamDate,
  setExamDate,
  computeNextReview
} from './storage/subjectStore.js';

export {
  getSubjectProgressSummary,
  computeDailyPlan
} from './storage/progressSummary.js';

export { mergeSubjectDB } from './storage/syncMerge.js';

export {
  buildTransferBundle,
  normalizeIncomingPayload,
  previewAndMergeBundle,
  commitMergedBundle,
  encodeProgressCode,
  decodeProgressCode
} from './storage/transferBundle.js';
