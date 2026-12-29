/**
 * Per-Subject Interactive Sprint Planner & Smart Advice Engine (Public Facade).
 *
 * Modularized under `src/core/sprint/`:
 * - `timeAndConfig.js`: target tiers, baselines, date/time formatters & default config
 * - `diagnosticsAndAdvice.js`: subject diagnostics, ROI tiers & personalized sprint advice
 * - `planBuilder.js`: suggested/blank sprint plan builders & survival/skip checklists
 * - `planMutations.js`: plan normalization, progress tracking & immutable editing helpers
 */
export {
  TARGET_TIERS,
  BASELINE_LEVELS,
  formatLocalDateTime,
  parseLocalDateTime,
  formatShortDateTime,
  formatMonthDay,
  formatCountdown,
  defaultSprintConfig
} from './sprint/timeAndConfig.js';

export {
  buildSubjectDiagnostics,
  buildRoiTiers,
  generateSprintAdvice
} from './sprint/diagnosticsAndAdvice.js';

export {
  generateSprintPlan,
  createBlankSprintPlan
} from './sprint/planBuilder.js';

export {
  normalizeSprintPlan,
  computeSprintProgress,
  toggleSprintItem,
  resetSprintProgress,
  addSprintPhase,
  updateSprintPhase,
  deleteSprintPhase,
  addSprintItem,
  updateSprintItem,
  deleteSprintItem,
  moveSprintItem,
  appendSuggestedTaskToPlan,
  addNoteListItem,
  deleteNoteListItem
} from './sprint/planMutations.js';
