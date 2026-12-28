/**
 * Intelligent Cross-Subject Daily Study Planner (Public Facade).
 *
 * Modularized under `src/core/planner/`:
 * - `configAndStore.js`: planner config, time estimation, and scoped plan storage
 * - `priorityAndTasks.js`: explainable subject priority scoring & task assembly
 * - `generator.js`: daily plan generation & exam-date reconciliation
 * - `lifecycle.js`: today-plan retrieval, progress updates, deferral, minimal day & quick start
 */
export {
  PLANNER_CONFIG_KEY,
  DAILY_PLAN_KEY,
  TIME_BUDGET_PRESETS,
  estimateQuestionMinutes,
  defaultPlannerConfig,
  loadPlannerConfig,
  savePlannerConfig,
  listSavedDailyPlanScopes,
  isPlanAllCompleted,
  loadSavedDailyPlan,
  saveDailyPlan
} from './planner/configAndStore.js';

export { evaluateSubjectPriority } from './planner/priorityAndTasks.js';

export { generateDailyPlan } from './planner/generator.js';

export {
  reconcileExamDateAcrossSavedPlans,
  getOrCreateTodayPlan,
  markPlanTaskProgress,
  reorderPlanTask,
  deferRemainingTasksToTomorrow,
  previewTomorrowPlan,
  activateLowEnergyMinimalDay,
  buildQuickStartTask
} from './planner/lifecycle.js';
