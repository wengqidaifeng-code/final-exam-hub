import test from 'node:test';
import assert from 'node:assert/strict';

test('P1 Phase 2: sprintPlanner facade preserves full public API and submodules load cleanly', async () => {
  const facade = await import('../src/core/sprintPlanner.js');
  const expectedExports = [
    'TARGET_TIERS',
    'BASELINE_LEVELS',
    'formatLocalDateTime',
    'parseLocalDateTime',
    'formatShortDateTime',
    'formatMonthDay',
    'formatCountdown',
    'defaultSprintConfig',
    'buildSubjectDiagnostics',
    'buildRoiTiers',
    'generateSprintAdvice',
    'generateSprintPlan',
    'createBlankSprintPlan',
    'normalizeSprintPlan',
    'computeSprintProgress',
    'toggleSprintItem',
    'resetSprintProgress',
    'addSprintPhase',
    'updateSprintPhase',
    'deleteSprintPhase',
    'addSprintItem',
    'updateSprintItem',
    'deleteSprintItem',
    'moveSprintItem',
    'appendSuggestedTaskToPlan',
    'addNoteListItem',
    'deleteNoteListItem'
  ];

  for (const name of expectedExports) {
    assert.ok(name in facade, `sprintPlanner facade missing export: ${name}`);
  }

  const [tc, da, pb, pm] = await Promise.all([
    import('../src/core/sprint/timeAndConfig.js'),
    import('../src/core/sprint/diagnosticsAndAdvice.js'),
    import('../src/core/sprint/planBuilder.js'),
    import('../src/core/sprint/planMutations.js')
  ]);

  assert.equal(facade.defaultSprintConfig, tc.defaultSprintConfig);
  assert.equal(facade.buildSubjectDiagnostics, da.buildSubjectDiagnostics);
  assert.equal(facade.generateSprintPlan, pb.generateSprintPlan);
  assert.equal(facade.normalizeSprintPlan, pm.normalizeSprintPlan);
});

test('P1 Phase 2: storage facade preserves full public API and submodules load cleanly', async () => {
  const facade = await import('../src/core/storage.js');
  const expectedExports = [
    'daysUntil',
    'defaultSubjectDB',
    'loadSubjectDB',
    'saveSubjectDB',
    'saveSubjectDBDetailed',
    'loadHubMeta',
    'saveHubMeta',
    'getColorMode',
    'setColorMode',
    'getExamDate',
    'setExamDate',
    'computeNextReview',
    'getSubjectProgressSummary',
    'computeDailyPlan',
    'mergeSubjectDB',
    'buildTransferBundle',
    'normalizeIncomingPayload',
    'previewAndMergeBundle',
    'commitMergedBundle',
    'encodeProgressCode',
    'decodeProgressCode'
  ];

  for (const name of expectedExports) {
    assert.ok(name in facade, `storage facade missing export: ${name}`);
  }

  const [ss, ps, sm, tb] = await Promise.all([
    import('../src/core/storage/subjectStore.js'),
    import('../src/core/storage/progressSummary.js'),
    import('../src/core/storage/syncMerge.js'),
    import('../src/core/storage/transferBundle.js')
  ]);

  assert.equal(facade.loadSubjectDB, ss.loadSubjectDB);
  assert.equal(facade.getSubjectProgressSummary, ps.getSubjectProgressSummary);
  assert.equal(facade.mergeSubjectDB, sm.mergeSubjectDB);
  assert.equal(facade.encodeProgressCode, tb.encodeProgressCode);
});
