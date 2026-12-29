import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

function createMemoryStorage() {
  const store = new Map();
  return {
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
}

globalThis.localStorage = createMemoryStorage();

const {
  setExamDate,
  getExamDate,
  loadSubjectDB,
  saveSubjectDB,
  buildTransferBundle,
  previewAndMergeBundle,
  commitMergedBundle
} = await import('../src/core/storage.js');
const {
  getOrCreateTodayPlan,
  loadSavedDailyPlan,
  markPlanTaskProgress,
  activateLowEnergyMinimalDay,
  applyTodayBudgetOverride,
  reallocateBudgetForRemediation,
  buildQuickStartTask,
  reconcileExamDateAcrossSavedPlans,
  savePlannerConfig,
  defaultPlannerConfig
} = await import('../src/core/studyPlanner.js');
const {
  recordStudyEvent,
  replaceStudyEventOutcome,
  loadStudyEvents,
  getTodaySummaryForSubjects,
  getScopedDailySummaries
} = await import('../src/core/studyEvents.js');
const {
  loadDisciplineState,
  recordDailyPlanSnapshot,
  recordDeferralLog,
  markMinimalDayActivated,
  build7DayProcrastinationTrend,
  buildWeeklyDisciplineReview
} = await import('../src/core/disciplineChallenge.js');
const {
  createSessionRecord,
  saveActiveSession,
  validateSession,
  findResumableSessionForTask,
  resolveScopedResumeState
} = await import('../src/core/studySession.js');
const {
  buildRetentionQueue,
  computeRetentionCohortMetrics
} = await import('../src/core/reviewScheduler.js');
const {
  COACH_THRESHOLDS,
  decideNextCoachAction,
  dismissCoachOffer,
  markRemediationCompleted,
  loadCoachState,
  ensureRetentionCohortSnapshot,
  buildGuidedRemediationStep,
  applySuggestedBudgetAdjustment,
  undoLastBudgetAdjustment
} = await import('../src/core/learningCoach.js');
const { originalPaperCoverage } = await import('../src/views/subject/courseProbability.js');
const { OUTCOMES, applyOutcomeToStat, isNextDayVerifiedStat } = await import('../src/core/mastery.js');
const { getLocalDateKey } = await import('../src/core/dateUtils.js');
const { SUBJECTS, COLLEGES, getSubjectsByCollege } = await import('../src/subjects/registry.js');

const ALL_SUBJECT_DATA = Object.fromEntries(
  SUBJECTS.map((s) => [
    s.id,
    JSON.parse(fs.readFileSync(new URL(`../public/data/subjects/${s.id}.json`, import.meta.url), 'utf8'))
  ])
);

const AI_ALL_DATA = Object.fromEntries(
  getSubjectsByCollege('ai-low-altitude').map((s) => [s.id, ALL_SUBJECT_DATA[s.id]])
);
const MATH_ALL_DATA = Object.fromEntries(
  getSubjectsByCollege('math-info').map((s) => [s.id, ALL_SUBJECT_DATA[s.id]])
);

function resetEnv() {
  globalThis.localStorage = createMemoryStorage();
}

function shanghaiDate(iso) {
  return new Date(`${iso}+08:00`);
}

test('T01: Unified interrupt-resume preserves Q2/14 draft B across top/task/card, quick5, subject switch & validates expiry', () => {
  resetEnv();
  const day1 = shanghaiDate('2026-12-28T10:00:00');
  const scopeId = 'ai-low-altitude';
  const plan = getOrCreateTodayPlan({ subjectDataMap: AI_ALL_DATA, now: day1, scopeId });
  const mgTask = plan.tasks.find((t) => t.subjectId === 'maogai');
  assert.ok(mgTask && mgTask.queueIds.length >= 2);

  // Q1 submitted, Q2 selects B without submitting
  const sess = createSessionRecord({
    subjectId: 'maogai',
    queue: mgTask.queueIds,
    idx: 1,
    mode: 'daily',
    taskId: mgTask.id,
    taskTitle: mgTask.title,
    scopeId,
    collegeId: 'ai-low-altitude',
    dateKey: '2026-12-28',
    startedAt: day1.getTime()
  });
  sess.draft = ['B'];
  sess.ledger.answered = 1;
  sess.resolvedSlots[`0:${mgTask.queueIds[0]}`] = { shown: true, result: false, draft: ['A'], outcome: OUTCOMES.INDEPENDENT_WRONG };
  saveActiveSession(sess);
  markPlanTaskProgress({ taskId: mgTask.id, subjectId: 'maogai', itemId: mgTask.queueIds[0], now: day1, scopeId });

  // Run a short Quick-5 in another subject -> MUST NOT wipe the stashed daily maogai draft!
  const q5Sess = createSessionRecord({
    subjectId: 'english-translation',
    queue: ALL_SUBJECT_DATA['english-translation'].questions.slice(0, 3).map((q) => q.id),
    idx: 0,
    mode: 'quick5',
    isQuick5: true,
    scopeId,
    collegeId: 'ai-low-altitude',
    dateKey: '2026-12-28',
    startedAt: day1.getTime() + 60_000
  });
  saveActiveSession(q5Sess);

  // Finding session for mgTask restores exact Q2/14, draft=['B'], answered=1, same session id!
  const found = findResumableSessionForTask(mgTask, {
    now: day1,
    scopeId,
    collegeId: 'ai-low-altitude',
    subjectDataMap: AI_ALL_DATA,
    getExamDateFn: getExamDate,
    plan: loadSavedDailyPlan(scopeId)
  });
  assert.ok(found?.session, 'Daily task draft must survive Quick-5 & subject switch');
  assert.equal(found.session.id, sess.id);
  assert.equal(found.session.idx, 1);
  assert.equal(found.session.queue.length, mgTask.queueIds.length);
  assert.deepEqual(found.session.draft, ['B']);
  assert.equal(found.session.ledger.answered, 1);

  // Cross-day invalidation explains why & reports recoverable answered count
  const day2 = shanghaiDate('2026-12-29T09:00:00');
  const crossDayCheck = validateSession(sess, { now: day2, scopeId, collegeId: 'ai-low-altitude', subjectData: ALL_SUBJECT_DATA.maogai });
  assert.equal(crossDayCheck.valid, false);
  assert.equal(crossDayCheck.code, 'cross_day');
  assert.equal(crossDayCheck.recoverableAnswered, 1);

  // Cross-college invalidation
  const crossColCheck = validateSession(sess, { now: day1, scopeId: 'math-info', collegeId: 'math-info' });
  assert.equal(crossColCheck.valid, false);
  assert.equal(crossColCheck.code, 'cross_college');

  // Exam ended invalidation
  const examEndedCheck = validateSession(sess, { now: day1, scopeId, collegeId: 'ai-low-altitude', examDate: '2026-12-27' });
  assert.equal(examEndedCheck.valid, false);
  assert.equal(examEndedCheck.code, 'exam_ended');

  // Bank changed invalidation
  const bankCheck = validateSession(sess, {
    now: day1,
    scopeId,
    collegeId: 'ai-low-altitude',
    subjectData: { questions: [], cards: [] }
  });
  assert.equal(bankCheck.valid, false);
  assert.equal(bankCheck.code, 'bank_changed');
});

test('T02: Exam-date additions on 2026-12-28 keep remaining todo within 45m budget and list tradeoffs', () => {
  resetEnv();
  const now = shanghaiDate('2026-12-28T10:00:00');
  const scopeId = 'ai-low-altitude';
  const cfg = defaultPlannerConfig();
  cfg.dailyMinutes = 45;
  savePlannerConfig(cfg);

  const p0 = getOrCreateTodayPlan({ subjectDataMap: AI_ALL_DATA, now, scopeId });
  assert.ok(p0.totalEstMinutes <= 45, `Initial plan ${p0.totalEstMinutes}m should be <= 45m`);

  // Step 1: set analog-electronics exam to 2026-12-29 (tomorrow)
  setExamDate('analog-electronics', '2026-12-29');
  reconcileExamDateAcrossSavedPlans('analog-electronics', now);
  const p1 = getOrCreateTodayPlan({ subjectDataMap: AI_ALL_DATA, now, scopeId });
  assert.ok(p1.totalEstMinutes <= 45, `After adding 模电 12-29, estMinutes (${p1.totalEstMinutes}) must NOT exceed 45m`);

  // Step 2: set probability-statistics exam to 2026-12-30 and maogai to 2027-01-11
  setExamDate('probability-statistics', '2026-12-30');
  reconcileExamDateAcrossSavedPlans('probability-statistics', now);
  setExamDate('maogai', '2027-01-11');
  reconcileExamDateAcrossSavedPlans('maogai', now);
  const p2 = getOrCreateTodayPlan({ subjectDataMap: AI_ALL_DATA, now, scopeId });
  assert.ok(p2.totalEstMinutes <= 45, `After adding 概统 12-30 & 毛概 01-11, estMinutes (${p2.totalEstMinutes}) must NOT exceed 45m`);
  assert.equal(p2.tasks[0].subjectId, 'analog-electronics', 'Tomorrow exam 模电 should rank first');
  assert.ok(Array.isArray(p2.budgetTradeoffs), 'Tradeoffs array should be recorded');

  // Contrast: pre-set exam dates before generating plan -> also strictly <= 45m and prioritizes 模电
  resetEnv();
  savePlannerConfig(cfg);
  setExamDate('analog-electronics', '2026-12-29');
  setExamDate('probability-statistics', '2026-12-30');
  setExamDate('maogai', '2027-01-11');
  const pFresh = getOrCreateTodayPlan({ subjectDataMap: AI_ALL_DATA, now, scopeId });
  assert.ok(pFresh.totalEstMinutes <= 45);
  assert.equal(pFresh.tasks[0].subjectId, 'analog-electronics');

  // Explicit today budget override ("从现在起还有 15 分钟") does NOT overwrite default 45m config
  const ov = applyTodayBudgetOverride({ scopeId, minutes: 15, mode: 'remaining', usedEffectiveMin: 5, subjectDataMap: AI_ALL_DATA, now });
  assert.ok(ov.plan.remainingEstMinutes <= 15);
  assert.equal(ov.plan.defaultDailyMinutes, 45);
});

test('T03: Low-energy minimal day after completing 2 questions has consistent remaining count & minutes (no 45/10/17/7 conflict)', () => {
  resetEnv();
  const now = shanghaiDate('2026-12-28T10:00:00');
  const scopeId = 'ai-low-altitude';
  const cfg = defaultPlannerConfig();
  cfg.dailyMinutes = 45;
  savePlannerConfig(cfg);

  const p0 = getOrCreateTodayPlan({ subjectDataMap: AI_ALL_DATA, now, scopeId });
  const firstTask = p0.tasks[0];
  assert.ok(firstTask && firstTask.queueIds.length >= 3);

  markPlanTaskProgress({ taskId: firstTask.id, subjectId: firstTask.subjectId, itemId: firstTask.queueIds[0], now, scopeId });
  markPlanTaskProgress({ taskId: firstTask.id, subjectId: firstTask.subjectId, itemId: firstTask.queueIds[1], now, scopeId });

  const res = activateLowEnergyMinimalDay({ now, scopeId, maxMinutes: 10, maxItems: 5, subjectDataMap: AI_ALL_DATA });
  assert.ok(res && res.plan);
  const plan = res.plan;

  const doneTasks = plan.tasks.filter((t) => t.status === 'done');
  const pendingTasks = plan.tasks.filter((t) => t.status !== 'done' && t.status !== 'deferred');
  const doneEst = doneTasks.reduce((s, t) => s + (t.estMinutes || 0), 0);
  const remEst = pendingTasks.reduce((s, t) => s + (t.estMinutes || 0), 0);
  const remCount = pendingTasks.reduce((s, t) => s + Math.max(0, (t.targetCount || 0) - (t.doneCount || 0)), 0);

  assert.ok(remCount <= 5);
  assert.ok(remEst <= 10);
  assert.ok(doneEst < firstTask.estMinutes, `Done split est (${doneEst}) must be smaller than original full task est (${firstTask.estMinutes})`);
  assert.equal(plan.remainingEstMinutes, remEst);
  assert.equal(plan.remainingTargetCount, remCount);
  assert.equal(plan.overflowTasks.length, 0);

  // Edge case: only 2 minutes left for a 5.5-min analog problem -> switches to recall cards or suggests stop, never fakes 2 min
  resetEnv();
  const tightPlan = getOrCreateTodayPlan({ subjectDataMap: { 'analog-electronics': ALL_SUBJECT_DATA['analog-electronics'] }, now, scopeId: 'tight' });
  const tightRes = activateLowEnergyMinimalDay({
    now,
    scopeId: 'tight',
    maxMinutes: 2,
    maxItems: 5,
    subjectDataMap: { 'analog-electronics': ALL_SUBJECT_DATA['analog-electronics'] }
  });
  assert.ok(tightRes.plan.remainingEstMinutes <= 2, 'Tight 2m remaining must not schedule a 6m big problem');
});

test('T04: Quick-5 deduplicates just-mastered cards & just-answered questions and blocks exam-day new items', () => {
  resetEnv();
  const now = shanghaiDate('2026-12-28T10:00:00');
  const q5First = buildQuickStartTask({ subjectDataMap: { maogai: ALL_SUBJECT_DATA.maogai }, now });
  assert.equal(q5First.queueIds.length, 5);
  assert.equal(q5First.doesNotAlterDailyBudget, true);

  const db = loadSubjectDB('maogai');
  for (const id of q5First.queueIds) {
    const isCard = /^fc\d+/.test(id);
    const outcome = isCard ? OUTCOMES.SUBJECTIVE_CORRECT : OUTCOMES.INDEPENDENT_CORRECT;
    db.stats[id] = applyOutcomeToStat(db.stats[id] || {}, outcome, null, { now: now.getTime() }).stat;
    recordStudyEvent({
      subjectId: 'maogai',
      itemId: id,
      itemType: isCard ? 'card' : 'question',
      mode: 'quick5',
      outcome,
      durationSec: 15,
      ts: now.getTime()
    });
  }
  saveSubjectDB('maogai', db);

  const q5Second = buildQuickStartTask({
    subjectDataMap: { maogai: ALL_SUBJECT_DATA.maogai },
    now: new Date(now.getTime() + 60_000),
    excludeIds: q5First.queueIds
  });
  const overlap = q5Second.queueIds.filter((id) => q5First.queueIds.includes(id));
  assert.deepEqual(overlap, []);

  // Exam day guard
  resetEnv();
  setExamDate('maogai', getLocalDateKey(now));
  const q5ExamDay = buildQuickStartTask({ subjectDataMap: { maogai: ALL_SUBJECT_DATA.maogai }, now });
  const qMap = new Map(ALL_SUBJECT_DATA.maogai.questions.map((q) => [q.id, q]));
  for (const it of q5ExamDay.items) {
    if (it.itemType === 'question') {
      assert.ok(Boolean(qMap.get(it.itemId)?.ex));
    }
  }
});

test('T05: Two-day flagship flow (Day 1 14/14 wrong -> Short Remediation -> Dismissal vs Accept -> Day 2 8 retention + 6 due)', () => {
  resetEnv();
  const day1 = shanghaiDate('2026-12-28T10:00:00');
  const day1Key = '2026-12-28';
  const scopeId = 'ai-low-altitude';
  const aiCollege = COLLEGES.find((c) => c.id === 'ai-low-altitude');
  const aiSubjects = getSubjectsByCollege('ai-low-altitude');

  const cfg = defaultPlannerConfig();
  cfg.dailyMinutes = 45;
  savePlannerConfig(cfg);

  const plan1 = getOrCreateTodayPlan({ subjectDataMap: AI_ALL_DATA, now: day1, scopeId });
  const mgTask = plan1.tasks.find((t) => t.subjectId === 'maogai');
  assert.ok(mgTask && mgTask.queueIds.length >= 10);

  // Simulate answering all 14 (or full batch) Maogai intro questions independently WRONG
  const mgDb = loadSubjectDB('maogai');
  const mgQs = mgTask.queueIds.slice(0, 14);
  const qMap = new Map(ALL_SUBJECT_DATA.maogai.questions.map((q) => [q.id, q]));
  for (let i = 0; i < mgQs.length; i++) {
    const qid = mgQs[i];
    const q = qMap.get(qid);
    const ts = day1.getTime() + i * 25_000;
    mgDb.stats[qid] = applyOutcomeToStat(mgDb.stats[qid] || {}, OUTCOMES.INDEPENDENT_WRONG, null, { now: ts, dateKey: day1Key }).stat;
    recordStudyEvent({
      subjectId: 'maogai',
      itemId: qid,
      chapter: q?.ch ?? 0,
      mode: 'daily',
      outcome: OUTCOMES.INDEPENDENT_WRONG,
      durationSec: 25,
      taskId: mgTask.id,
      scopeId,
      ts,
      dateKey: day1Key
    });
    markPlanTaskProgress({ taskId: mgTask.id, subjectId: 'maogai', itemId: qid, now: day1, scopeId });
  }
  saveSubjectDB('maogai', mgDb);

  // Coach decision is deterministic & triggers short_remediation (never mutating studyEvents!)
  const evCountBefore = loadStudyEvents().length;
  const coach1 = decideNextCoachAction({
    now: day1,
    scopeId,
    college: aiCollege,
    scopedSubjects: aiSubjects,
    subjectDataMap: AI_ALL_DATA,
    plan: loadSavedDailyPlan(scopeId),
    todaySummary: getTodaySummaryForSubjects(aiSubjects.map((s) => s.id), day1Key),
    events: loadStudyEvents(),
    coachState: loadCoachState()
  });
  const coach1Repeat = decideNextCoachAction({
    now: day1,
    scopeId,
    college: aiCollege,
    scopedSubjects: aiSubjects,
    subjectDataMap: AI_ALL_DATA,
    plan: loadSavedDailyPlan(scopeId),
    todaySummary: getTodaySummaryForSubjects(aiSubjects.map((s) => s.id), day1Key),
    events: loadStudyEvents(),
    coachState: loadCoachState()
  });
  assert.equal(loadStudyEvents().length, evCountBefore, 'Deciding coach action must NEVER log study events');
  assert.equal(coach1.kind, 'short_remediation');
  assert.equal(coach1.fingerprint, coach1Repeat.fingerprint, 'Same input must produce stable deterministic recommendation');
  assert.equal(coach1.remediation.pickedIds.length, COACH_THRESHOLDS.remediationPickCount);
  assert.ok(coach1.headline.includes('独立答对 0 题'), `Headline should report 0 correct factually: ${coach1.headline}`);
  assert.equal(coach1.reason.includes('粗心'), false, 'Must NEVER fabricate 粗心 when student did not tag it');

  // Accept remediation: reallocate time from unstarted pending task without inflating daily budget
  const beforeEst = loadSavedDailyPlan(scopeId).totalEstMinutes;
  const realloc = reallocateBudgetForRemediation({
    scopeId,
    minutesNeeded: coach1.estMinutes,
    subjectDataMap: AI_ALL_DATA,
    now: day1
  });
  assert.equal(realloc.adjusted, true, 'Should reallocate minutes from unstarted task');
  assert.ok(loadSavedDailyPlan(scopeId).totalEstMinutes <= beforeEst);

  // Complete 2 remediation items on Day 1 (isRemediation: true) -> MUST NOT erase Day 2 retention!
  const remDb = loadSubjectDB('maogai');
  for (const rid of coach1.remediation.pickedIds) {
    remDb.stats[rid] = applyOutcomeToStat(remDb.stats[rid], OUTCOMES.INDEPENDENT_CORRECT, null, {
      now: day1.getTime() + 600_000,
      dateKey: day1Key,
      isRemediation: true
    }).stat;
    recordStudyEvent({
      subjectId: 'maogai',
      itemId: rid,
      chapter: qMap.get(rid)?.ch ?? 0,
      mode: 'remediation',
      outcome: OUTCOMES.INDEPENDENT_CORRECT,
      isRemediation: true,
      durationSec: 30,
      scopeId,
      ts: day1.getTime() + 600_000,
      dateKey: day1Key
    });
  }
  saveSubjectDB('maogai', remDb);
  markRemediationCompleted(coach1.fingerprint, { dateKey: day1Key, scopeId, count: 2, itemIds: coach1.remediation.pickedIds });

  // After remediation, same offer does NOT nag again
  const coachAfterRem = decideNextCoachAction({
    now: day1,
    scopeId,
    college: aiCollege,
    scopedSubjects: aiSubjects,
    subjectDataMap: AI_ALL_DATA,
    plan: loadSavedDailyPlan(scopeId),
    todaySummary: getTodaySummaryForSubjects(aiSubjects.map((s) => s.id), day1Key),
    events: loadStudyEvents(),
    coachState: loadCoachState()
  });
  assert.notEqual(coachAfterRem.kind, 'short_remediation');

  // Day 2 (2026-12-29): all 14 wrong items STILL due -> split dynamically into closed-book retention (8) + due_review (6)!
  const day2 = shanghaiDate('2026-12-29T10:00:00');
  const day2Key = '2026-12-29';
  const plan2 = getOrCreateTodayPlan({ subjectDataMap: AI_ALL_DATA, now: day2, scopeId });
  const retTask = plan2.tasks.find((t) => t.stage === 'retention');
  const dueTask = plan2.tasks.find((t) => t.stage === 'due_review' && t.subjectId === 'maogai');
  assert.ok(retTask, 'Day 2 must schedule closed-book retention');
  assert.ok(dueTask, 'Day 2 must schedule remaining due wrong items in due_review');
  const combinedDay2 = new Set([...retTask.queueIds, ...dueTask.queueIds]);
  assert.equal(combinedDay2.size, mgQs.length, `Day 1 remediation must NOT erase Day 2 verification pool (expected ${mgQs.length}, got ${combinedDay2.size})`);

  const coachDay2 = decideNextCoachAction({
    now: day2,
    scopeId,
    college: aiCollege,
    scopedSubjects: aiSubjects,
    subjectDataMap: AI_ALL_DATA,
    plan: plan2,
    todaySummary: getTodaySummaryForSubjects(aiSubjects.map((s) => s.id), day2Key),
    events: loadStudyEvents(),
    coachState: loadCoachState()
  });
  assert.equal(coachDay2.kind, 'retention');
  assert.ok(coachDay2.headline.includes('闭卷试'), `Day 2 headline should lead with closed-book test: ${coachDay2.headline}`);

  // Cross-day independent verification sets verifiedDateKey!
  const verifiedRes = applyOutcomeToStat(remDb.stats[mgQs[0]], OUTCOMES.INDEPENDENT_CORRECT, null, {
    now: day2.getTime(),
    dateKey: day2Key
  });
  assert.equal(isNextDayVerifiedStat(verifiedRes.stat), true, 'Cross-day independent correct must mark next-day verified');

  // Dismissal test: refusing remediation suppresses repeat trigger for same round
  const dismissFp = 'rem:test-dismiss';
  dismissCoachOffer(dismissFp, { dateKey: day1Key, scopeId });
  assert.ok(loadCoachState().dismissedOffers[dismissFp]);
});

test('T06: College/major discipline stats stay strictly isolated and unrelated subjects never show 题库尚未加载', () => {
  resetEnv();
  const now = shanghaiDate('2026-12-28T10:00:00');
  const todayKey = getLocalDateKey(now);
  const aiScope = 'ai-low-altitude';
  const mathScope = 'math-info';

  const aiPlan = getOrCreateTodayPlan({ subjectDataMap: AI_ALL_DATA, now, scopeId: aiScope });
  const mathIds = new Set(getSubjectsByCollege('math-info').map((s) => s.id));
  const leakedExcluded = (aiPlan.excluded || []).filter((e) => mathIds.has(e.subjectId));
  assert.deepEqual(leakedExcluded, []);

  const firstAi = aiPlan.tasks[0];
  markPlanTaskProgress({ taskId: firstAi.id, subjectId: firstAi.subjectId, itemId: firstAi.queueIds[0], now, scopeId: aiScope });
  recordStudyEvent({
    subjectId: firstAi.subjectId,
    itemId: firstAi.queueIds[0],
    outcome: OUTCOMES.INDEPENDENT_CORRECT,
    durationSec: 25,
    ts: now.getTime()
  });
  recordDailyPlanSnapshot(loadSavedDailyPlan(aiScope), todayKey, aiScope);
  recordDeferralLog({ dateKey: todayKey, scopeId: aiScope, reasonId: 'low_energy', deferredItemCount: 3, deferredTaskCount: 1, ts: now.getTime() });
  markMinimalDayActivated(todayKey, { scopeId: aiScope, shrunkFrom: 10, keptCount: 5, now: now.getTime() });

  const mathPlan = getOrCreateTodayPlan({ subjectDataMap: MATH_ALL_DATA, now, scopeId: mathScope });
  recordDailyPlanSnapshot(mathPlan, todayKey, mathScope);
  const mathIdsArr = [...mathIds];
  const mathTodaySum = getTodaySummaryForSubjects(mathIdsArr, todayKey);
  const mathSummaries = getScopedDailySummaries(mathIdsArr);
  const discState = loadDisciplineState();

  const mathTrend = build7DayProcrastinationTrend(discState, mathSummaries, todayKey, mathScope);
  const aiTrend = build7DayProcrastinationTrend(discState, getScopedDailySummaries(Object.keys(AI_ALL_DATA)), todayKey, aiScope);

  assert.equal(mathTodaySum.answered, 0);
  assert.equal(mathTrend.executionRate, 0);
  assert.equal(mathTrend.totalDeferrals, 0);
  assert.equal(mathTrend.minimalDayCount, 0);
  assert.ok(aiTrend.executionRate > 0);
  assert.equal(aiTrend.totalDeferrals, 1);
  assert.equal(aiTrend.minimalDayCount, 1);

  const mathWeekly = buildWeeklyDisciplineReview(discState, mathSummaries, now, mathScope);
  assert.equal(mathWeekly.weekDeferralsCount, 0);

  // Sync roundtrip & duplicate import idempotency
  const bundle = buildTransferBundle(null);
  const p1 = previewAndMergeBundle(bundle);
  commitMergedBundle(bundle, p1.mergedMap, p1.mergedV3);
  const p2 = previewAndMergeBundle(bundle);
  commitMergedBundle(bundle, p2.mergedMap, p2.mergedV3);
  const afterSyncMath = build7DayProcrastinationTrend(loadDisciplineState(), mathSummaries, todayKey, mathScope);
  assert.equal(afterSyncMath.executionRate, 0);
  assert.equal(afterSyncMath.totalDeferrals, 0);
});

test('T07: Probability mock exam coverage separates submitted papers from 3/52 answered, omitted, paper-0, remediation & verification', () => {
  resetEnv();
  const probQs = ALL_SUBJECT_DATA.probability.questions;
  const targetPapers = ['2025-2026-A', '2024-2025-A', '2023-2024-A'];
  const day1 = shanghaiDate('2026-12-28T10:00:00');
  const day2 = shanghaiDate('2026-12-29T10:00:00');

  // Build 3 exams where only question #1 is answered, all others blank, subjective self-graded 0
  const history = targetPapers.map((paper, idx) => {
    const pQs = probQs.filter((q) => q.paper === paper);
    const marks = Object.fromEntries(pQs.map((q) => [q.id, 0]));
    const answers = {};
    answers[pQs[0].id] = [...(pQs[0].a || ['A'])];
    marks[pQs[0].id] = pQs[0].w || 3;
    return {
      title: `${paper} 原卷`,
      q: pQs.map((q) => q.id),
      a: answers,
      marks,
      paperAttempted: {},
      time: day1.getTime() + idx * 1000,
      end: day1.getTime() + idx * 1000 + 60_000
    };
  });

  // Also add a completely blank submission (should be excluded!)
  const p22 = probQs.filter((q) => q.paper === '2022-2023-A');
  history.push({
    title: '2022-2023-A 空白卷',
    q: p22.map((q) => q.id),
    a: {},
    marks: Object.fromEntries(p22.map((q) => [q.id, 0])),
    time: day1.getTime() - 10_000,
    end: day1.getTime() - 5_000
  });

  const prog = originalPaperCoverage(probQs, history, { stats: {} }, []);
  const expectedTotal = targetPapers.reduce((s, p) => s + probQs.filter((q) => q.paper === p).length, 0);
  assert.equal(prog.papers.length, 3, 'Should count 3 submitted non-blank papers');
  assert.equal(prog.totalQuestions, expectedTotal, `Total questions across 3 papers should match real bank (${expectedTotal})`);
  assert.equal(prog.answeredQuestions, 3, 'Only 3 questions were genuinely answered');
  assert.equal(prog.unansweredQuestions, expectedTotal - 3, 'Remaining questions must be counted as omitted');
  assert.equal(prog.fullPapers.length, 0, 'Submitting 1 question per paper MUST NOT count as full training complete');
  assert.equal(prog.blankSubmissionsExcluded, 1);

  // Explicit paperAttempted 0-score subjective question is distinguished from omitted
  const subQ = probQs.find((q) => q.paper === '2025-2026-A' && q.t === '计算与解答题');
  history[0].paperAttempted = { [subQ.id]: true };
  const progPaperZero = originalPaperCoverage(probQs, history, { stats: {} }, []);
  assert.equal(progPaperZero.answeredQuestions, 4, 'Confirmed paper-attempted 0-score subjective must count as answered (0 pts), not omitted');
  assert.equal(progPaperZero.paperAnsweredZeroCount, 1);

  // Post-exam remediation & Day-2 independent verification tracked separately without shrinking missed pool
  const missedId = prog.missed[0];
  const postEvents = [
    {
      id: 'ev-rem-1',
      type: 'attempt',
      subjectId: 'probability',
      itemId: missedId,
      mode: 'practice',
      outcome: OUTCOMES.INDEPENDENT_CORRECT,
      dateKey: '2026-12-29',
      ts: day2.getTime()
    }
  ];
  const progPost = originalPaperCoverage(probQs, history, { stats: {} }, postEvents);
  assert.equal(progPost.remediatedMissedCount, 1);
  assert.equal(progPost.verifiedNextDayCount, 1);
});

test('T08: Retention cohort metrics (10 items -> 6/10 coverage, 4/6 independent accuracy, anti-inflation & cross-subject isolation)', () => {
  resetEnv();
  const targetDateKey = '2026-12-29';
  const baseTs = shanghaiDate('2026-12-29T09:00:00').getTime();

  const expected10 = Array.from({ length: 10 }, (_, i) => ({
    subjectId: 'maogai',
    itemId: `q-${i + 1}`,
    itemType: 'question'
  }));
  // Add duplicate multi-source entry for q-1 -> must deduplicate to 10!
  expected10.push({ subjectId: 'maogai', itemId: 'q-1', itemType: 'question' });

  const events = [
    // q-1..q-4: clean independent_correct (4)
    ...[1, 2, 3, 4].map((n) => ({
      id: `ok-${n}`,
      type: 'attempt',
      subjectId: 'maogai',
      itemId: `q-${n}`,
      itemType: 'question',
      dateKey: targetDateKey,
      outcome: OUTCOMES.INDEPENDENT_CORRECT,
      ok: true,
      ts: baseTs + n * 1000
    })),
    // q-5, q-6: independent_wrong FIRST, then immediately redone right same day -> MUST stay wrong (4/6)!
    ...[5, 6].flatMap((n) => [
      {
        id: `wrong-${n}`,
        type: 'attempt',
        subjectId: 'maogai',
        itemId: `q-${n}`,
        itemType: 'question',
        dateKey: targetDateKey,
        outcome: OUTCOMES.INDEPENDENT_WRONG,
        ok: false,
        ts: baseTs + n * 1000
      },
      {
        id: `redo-${n}`,
        type: 'attempt',
        subjectId: 'maogai',
        itemId: `q-${n}`,
        itemType: 'question',
        dateKey: targetDateKey,
        outcome: OUTCOMES.INDEPENDENT_CORRECT,
        ok: true,
        ts: baseTs + n * 1000 + 500
      }
    ]),
    // q-7, q-8: revealed_only first, then retried right same day -> CANNOT become independent first-attempt!
    ...[7, 8].flatMap((n) => [
      {
        id: `rev-${n}`,
        type: 'attempt',
        subjectId: 'maogai',
        itemId: `q-${n}`,
        itemType: 'question',
        dateKey: targetDateKey,
        outcome: OUTCOMES.REVEALED_ONLY,
        revealedBeforeAnswer: true,
        ok: null,
        ts: baseTs + n * 1000
      },
      {
        id: `after-rev-${n}`,
        type: 'attempt',
        subjectId: 'maogai',
        itemId: `q-${n}`,
        itemType: 'question',
        dateKey: targetDateKey,
        outcome: OUTCOMES.INDEPENDENT_CORRECT,
        ok: true,
        ts: baseTs + n * 1000 + 500
      }
    ]),
    // Same itemId in a DIFFERENT subject (probability:q-9) must NOT merge into maogai:q-9!
    {
      id: 'other-sub-9',
      type: 'attempt',
      subjectId: 'probability',
      itemId: 'q-9',
      itemType: 'question',
      dateKey: targetDateKey,
      outcome: OUTCOMES.INDEPENDENT_CORRECT,
      ok: true,
      ts: baseTs + 9000
    }
    // q-9 & q-10 untouched -> pending
  ];

  const m = computeRetentionCohortMetrics({ expectedItems: expected10, events, targetDateKey });
  assert.equal(m.expectedCount, 10);
  assert.equal(m.independentFirstCount, 6);
  assert.equal(m.independentFirstCorrect, 4);
  assert.equal(m.independentFirstWrong, 2);
  assert.equal(m.assistedCount, 2);
  assert.equal(m.unattemptedCount, 2);
  assert.equal(m.pendingVerifyCount, 4);
  assert.equal(m.coverageRate, 60);
  assert.equal(m.independentAccuracyRate, 67);

  // Zero denominator -> "暂无样本"
  const zeroM = computeRetentionCohortMetrics({ expectedItems: [], events: [], targetDateKey });
  assert.equal(zeroM.coverageRate, null);
  assert.equal(zeroM.coverageDisplay, '暂无样本');

  // Non-zero denominator with 0 attempts -> coverage 0%, accuracy "尚未验证"
  const unattemptedM = computeRetentionCohortMetrics({ expectedItems: expected10, events: [], targetDateKey });
  assert.equal(unattemptedM.coverageRate, 0);
  assert.equal(unattemptedM.independentAccuracyRate, null);
  assert.equal(unattemptedM.accuracyDisplay, '尚未验证');

  // Missing snapshot -> snapshotMissing: true (no fabricated historical coverage)
  const missingSnap = computeRetentionCohortMetrics({ expectedItems: null, events, targetDateKey });
  assert.equal(missingSnap.snapshotMissing, true);
  assert.equal(missingSnap.coverageRate, null);

  // Reclassifying event replaces in-place without double counting
  const evRes = recordStudyEvent({
    subjectId: 'maogai',
    itemId: 'q-reclass',
    outcome: OUTCOMES.INDEPENDENT_CORRECT,
    durationSec: 20,
    dateKey: targetDateKey,
    ts: baseTs + 20_000
  });
  replaceStudyEventOutcome(evRes.event.id, OUTCOMES.GUESSED_CORRECT);
  const reclassM = computeRetentionCohortMetrics({
    expectedItems: [{ subjectId: 'maogai', itemId: 'q-reclass', itemType: 'question' }],
    events: loadStudyEvents(),
    targetDateKey
  });
  assert.equal(reclassM.independentFirstCount, 0);
  assert.equal(reclassM.assistedCount, 1);

  // Weekly budget adjustment apply & undo
  const adj = applySuggestedBudgetAdjustment(30, 'test');
  assert.equal(adj.nextDailyMinutes, 30);
  const undone = undoLastBudgetAdjustment();
  assert.equal(undone.prevDailyMinutes, adj.prevDailyMinutes);
});

test('T09: Every registered subject (all 13) produces valid plan task, coach decision & guided remediation fallback', () => {
  const now = shanghaiDate('2026-12-28T10:00:00');
  for (const s of SUBJECTS) {
    resetEnv();
    const data = ALL_SUBJECT_DATA[s.id];
    assert.ok(data && data.questions.length > 0, `Subject ${s.id} must have questions`);
    const plan = getOrCreateTodayPlan({ subjectDataMap: { [s.id]: data }, now, scopeId: `sub-${s.id}` });
    assert.ok(plan.tasks.length >= 1, `Subject ${s.id} must produce at least 1 plan task`);

    const coach = decideNextCoachAction({
      now,
      scopeId: `sub-${s.id}`,
      scopedSubjects: [s],
      subjectDataMap: { [s.id]: data },
      plan,
      todaySummary: {},
      events: [],
      coachState: loadCoachState()
    });
    assert.ok(coach.primaryCta && coach.headline, `Subject ${s.id} must yield actionable coach card`);

    // Guided remediation works for every subject & every mistake reason (including subjects without variants)
    const sampleQ = data.questions[0];
    for (const rid of ['concept', 'formula', 'method', 'calculation', 'misread', 'clueless']) {
      const step = buildGuidedRemediationStep({ subjectId: s.id, question: sampleQ, subjectData: data, reasonId: rid });
      assert.ok(step.recallPrompt && step.badge, `Guided remediation failed for ${s.id}:${rid}`);
    }
  }
});
