import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

function installLocalStorageMock() {
  const store = new Map();
  globalThis.localStorage = {
    get length() {
      return store.size;
    },
    key(i) {
      return [...store.keys()][i] ?? null;
    },
    getItem(k) {
      return store.has(k) ? store.get(k) : null;
    },
    setItem(k, v) {
      store.set(k, String(v));
    },
    removeItem(k) {
      store.delete(k);
    },
    clear() {
      store.clear();
    }
  };
  return globalThis.localStorage;
}

installLocalStorageMock();

const {
  getChapterVariantKeys,
  isChapterReadyForDiagnostic,
  buildChapterDiagnosticQuiz,
  gradeDiagnosticQuiz,
  buildDiagnosticRemediation
} = await import('../src/core/chapterDiagnostic.js');

const {
  loadDisciplineState,
  updateDisciplineConfig,
  canDeferToday,
  recordDeferralLog,
  recordDailyPlanSnapshot,
  markMinimalDayActivated,
  evaluateTodayMinimumStatus,
  build7DayProcrastinationTrend,
  buildWeeklyDisciplineReview,
  saveWeeklyReviewReflection
} = await import('../src/core/disciplineChallenge.js');

const {
  getOrCreateTodayPlan,
  activateLowEnergyMinimalDay,
  markPlanTaskProgress,
  loadSavedDailyPlan
} = await import('../src/core/studyPlanner.js');

const {
  mergeSubjectDB,
  buildTransferBundle,
  previewAndMergeBundle,
  commitMergedBundle
} = await import('../src/core/storage.js');

const { OUTCOMES } = await import('../src/core/mastery.js');

const probData = JSON.parse(fs.readFileSync(new URL('../public/data/subjects/probability.json', import.meta.url), 'utf8'));
const analogData = JSON.parse(fs.readFileSync(new URL('../public/data/subjects/analog-electronics.json', import.meta.url), 'utf8'));
const maogaiData = JSON.parse(fs.readFileSync(new URL('../public/data/subjects/maogai.json', import.meta.url), 'utf8'));
const engData = JSON.parse(fs.readFileSync(new URL('../public/data/subjects/english-translation.json', import.meta.url), 'utf8'));

const AI_DATA = {
  maogai: maogaiData,
  'analog-electronics': analogData,
  probability: probData,
  'english-translation': engData
};

test('v3.2 Closed-Book Chapter Diagnostic: mixes methods, injects variants, detects rote gap & generates remediation', () => {
  const ch0 = probData.chapters[0];
  const ch0Qs = probData.questions.filter((q) => q.ch === ch0.ch);

  // Variant keys resolved for Probability Ch1 and Analog Ch1
  assert.deepEqual(getChapterVariantKeys('probability', ch0, ch0Qs), ['bayes']);
  const aeCh0 = analogData.chapters[0];
  const aeCh0Qs = analogData.questions.filter((q) => q.ch === aeCh0.ch);
  const aeVars = getChapterVariantKeys('analog-electronics', aeCh0, aeCh0Qs);
  assert.ok(aeVars.length >= 2, 'Analog Ch1 should map to blue-circle variant generators');

  // Auto-readiness detection
  const emptyStatus = isChapterReadyForDiagnostic(ch0, ch0Qs, { stats: {} });
  assert.equal(emptyStatus.recommended, false);
  const learnedStatus = isChapterReadyForDiagnostic(ch0, ch0Qs, { chMarks: { [ch0.ch]: 'done' }, stats: {} });
  assert.equal(learnedStatus.ready, true);
  assert.equal(learnedStatus.recommended, true);

  // Build quiz for Analog Ch1 (mixes original questions + parametric variants, closed-book)
  const quiz = buildChapterDiagnosticQuiz({
    subjectId: 'analog-electronics',
    chapter: aeCh0,
    allQuestions: analogData.questions,
    db: { stats: {} },
    size: 6,
    includeVariants: true
  });
  assert.equal(quiz.closedBook, true);
  assert.equal(quiz.hideHints, true);
  assert.ok(quiz.variantCount >= 1, 'Analog diagnostic quiz must include parametric variants');
  assert.ok(quiz.items.length >= 4);

  // Simulate student getting original objective questions right, failing variant(s), leaving 1 blank
  const answers = {};
  const subMarks = {};
  let blankAssigned = false;
  for (const item of quiz.items) {
    if (item.kind === 'variant') {
      answers[item.slotId] = item.blanks.map(() => '999999'); // wrong variant calculation
    } else if (!blankAssigned) {
      blankAssigned = true;
      answers[item.slotId] = []; // skipped (works whether objective or subjective)
    } else if (item.isSubjective) {
      subMarks[item.slotId] = true;
    } else {
      answers[item.slotId] = [...(item.question.a || [])]; // exact right answer
    }
  }

  const graded = gradeDiagnosticQuiz(quiz, answers, subMarks);
  assert.equal(graded.skipped, 1, 'Blank answer must be counted as skipped, not independent correct');
  assert.equal(graded.variantCorrect, 0);
  assert.ok(graded.variantTries >= 1);
  assert.equal(graded.roteGapDetected, true, 'Passing original questions while failing variants must flag rote gap');
  assert.ok(graded.weakVariantKeys.length >= 1);

  const remediation = buildDiagnosticRemediation(graded);
  assert.ok(remediation.some((a) => a.kind === 'rote_gap'), 'Remediation must include rote-gap warning');

  // Sync merge deduplicates diagnostics records cleanly
  const mergedDb = mergeSubjectDB(
    { diagnostics: [{ id: 'd1', ch: 0, finishedAt: 100 }] },
    { diagnostics: [{ id: 'd1', ch: 0, finishedAt: 100 }, { id: 'd2', ch: 1, finishedAt: 200 }] }
  );
  assert.equal(mergedDb.diagnostics.length, 2);
  assert.equal(mergedDb.diagnostics[0].id, 'd2');
});

test('v3.2 Self-Discipline Challenge Mode: voluntary opt-in, deferral limit/reasons, minimal day, 7d trend, weekly review & sync', () => {
  localStorage.clear();
  const day = new Date('2026-12-27T10:00:00+08:00');
  const todayKey = '2026-12-27';
  const scopeId = 'ai-low-altitude';

  // Disabled by default (non-intrusive for casual users)
  const initState = loadDisciplineState();
  assert.equal(initState.config.enabled, false);
  assert.equal(canDeferToday(initState, todayKey).enforced, false);

  // Enable Challenge Mode with daily floor & max 1 deferral/day
  const enabled = updateDisciplineConfig({
    enabled: true,
    minDailyMinutes: 20,
    minDailyAnswered: 10,
    maxDeferralsPerDay: 1,
    minimalDayMinutes: 10,
    minimalDayItems: 5
  });
  assert.equal(enabled.config.enabled, true);
  assert.equal(canDeferToday(enabled, todayKey).allowed, true);
  assert.equal(canDeferToday(enabled, todayKey).remaining, 1);

  // Record 1 deferral with structured reason -> hits daily cap (1/1)
  recordDeferralLog({
    dateKey: todayKey,
    scopeId,
    reasonId: 'low_energy',
    note: '晚课后精力不足',
    deferredItemCount: 20,
    deferredTaskCount: 2,
    ts: day.getTime()
  });
  const afterDef = canDeferToday(loadDisciplineState(), todayKey);
  assert.equal(afterDef.allowed, false);
  assert.equal(afterDef.remaining, 0);

  // Low-Energy Minimal Task Day shrinks plan without creating tomorrow backlog and adapts daily floor
  const plan = getOrCreateTodayPlan({ subjectDataMap: AI_DATA, now: day, scopeId });
  const topTask = plan.tasks[0];
  markPlanTaskProgress({ taskId: topTask.id, subjectId: topTask.subjectId, itemId: topTask.queueIds[0], now: day, scopeId });
  const minRes = activateLowEnergyMinimalDay({ now: day, scopeId, maxMinutes: 10, maxItems: 5 });
  assert.ok(minRes);
  assert.equal(minRes.plan.minimalDay, true);
  assert.ok(minRes.keptCount <= 5);
  assert.ok(minRes.plan.tasks.some((t) => t.status === 'done' && t.doneCount === 1), 'Minimal day preserves completed work');
  assert.equal(loadSavedDailyPlan(scopeId).overflowTasks.length, 0, 'Minimal day must not create punitive overflow');

  markMinimalDayActivated(todayKey, { scopeId, shrunkFrom: minRes.shrunkFrom, keptCount: minRes.keptCount, now: day.getTime() });
  recordDailyPlanSnapshot(minRes.plan, todayKey);

  // Daily minimum floor adapts on minimal day (5 items meets minimal day floor)
  const minEval = evaluateTodayMinimumStatus(loadDisciplineState(), { effectiveSec: 360, answered: 5 }, todayKey);
  assert.equal(minEval.isMinimal, true);
  assert.equal(minEval.met, true);

  // 7-day Procrastination Trend & Weekly Review
  const summaries = { [todayKey]: { effectiveSec: 360, answered: 5 } };
  const trend7 = build7DayProcrastinationTrend(loadDisciplineState(), summaries, todayKey);
  assert.equal(trend7.days.length, 7);
  assert.equal(trend7.totalDeferrals, 1);
  assert.equal(trend7.minimalDayCount, 1);
  assert.ok(trend7.executionRate !== null);

  const weekly = buildWeeklyDisciplineReview(loadDisciplineState(), summaries, day);
  assert.equal(weekly.weekDeferralsCount, 1);
  assert.equal(weekly.topReasons[0].reasonId, 'low_energy');
  saveWeeklyReviewReflection(weekly.weekKey, { reflection: '有晚课时提前切最小任务日', nextAction: '预算调整为 35 分钟' });
  const weeklyReloaded = buildWeeklyDisciplineReview(loadDisciplineState(), summaries, day);
  assert.equal(weeklyReloaded.savedReview.nextAction, '预算调整为 35 分钟');

  // Cross-device sync preserves discipline challenge state losslessly
  const bundle = buildTransferBundle(null);
  localStorage.clear();
  const preview = previewAndMergeBundle(bundle);
  assert.equal(preview.eventsChanged, true);
  const commit = commitMergedBundle(bundle, preview.mergedMap, preview.mergedV3);
  assert.equal(commit.ok, true);
  const synced = loadDisciplineState();
  assert.equal(synced.config.enabled, true);
  assert.equal(synced.deferralLog.length, 1);
  assert.equal(synced.weeklyReviews[weekly.weekKey].nextAction, '预算调整为 35 分钟');
});
