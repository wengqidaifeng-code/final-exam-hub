/**
 * Intelligent Cross-Subject Daily Study Planner (Public Facade).
 *
 * Modularized under `src/core/planner/`:
 * - `configAndStore.js`: planner config, time estimation, and scoped plan storage
 * - `priorityAndTasks.js`: explainable subject priority scoring & task assembly
 * - `generator.js`: daily plan generation, totals & exam-date reconciliation
 * - `lifecycle.js`: today-plan retrieval, progress updates, budget overrides, deferral, minimal day & quick start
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

export {
  evaluateSubjectPriority,
  estimateItemsMinutes
} from './planner/priorityAndTasks.js';

export {
  generateDailyPlan,
  recomputePlanTotals
} from './planner/generator.js';

export {
  reconcileExamDateAcrossSavedPlans,
  getOrCreateTodayPlan,
  markPlanTaskProgress,
  reorderPlanTask,
  applyTodayBudgetOverride,
  reallocateBudgetForRemediation,
  deferRemainingTasksToTomorrow,
  previewTomorrowPlan,
  activateLowEnergyMinimalDay,
  buildQuickStartTask
} from './planner/lifecycle.js';
