import test from 'node:test';
import assert from 'node:assert/strict';

test('P1 Modular Refactor: studyPlanner facade preserves full public API and submodules load cleanly', async () => {
  const facade = await import('../src/core/studyPlanner.js');
  const expectedExports = [
    'PLANNER_CONFIG_KEY',
    'DAILY_PLAN_KEY',
    'TIME_BUDGET_PRESETS',
    'estimateQuestionMinutes',
    'defaultPlannerConfig',
    'loadPlannerConfig',
    'savePlannerConfig',
    'listSavedDailyPlanScopes',
    'isPlanAllCompleted',
    'loadSavedDailyPlan',
    'saveDailyPlan',
    'evaluateSubjectPriority',
    'estimateItemsMinutes',
    'generateDailyPlan',
    'recomputePlanTotals',
    'reconcileExamDateAcrossSavedPlans',
    'getOrCreateTodayPlan',
    'markPlanTaskProgress',
    'reorderPlanTask',
    'applyTodayBudgetOverride',
    'reallocateBudgetForRemediation',
    'deferRemainingTasksToTomorrow',
    'previewTomorrowPlan',
    'activateLowEnergyMinimalDay',
    'buildQuickStartTask'
  ];

  for (const name of expectedExports) {
    assert.ok(name in facade, `studyPlanner facade missing export: ${name}`);
  }

  const [cfg, prio, gen, life] = await Promise.all([
    import('../src/core/planner/configAndStore.js'),
    import('../src/core/planner/priorityAndTasks.js'),
    import('../src/core/planner/generator.js'),
    import('../src/core/planner/lifecycle.js')
  ]);

  assert.equal(facade.loadPlannerConfig, cfg.loadPlannerConfig);
  assert.equal(facade.evaluateSubjectPriority, prio.evaluateSubjectPriority);
  assert.equal(facade.generateDailyPlan, gen.generateDailyPlan);
  assert.equal(facade.getOrCreateTodayPlan, life.getOrCreateTodayPlan);
});
