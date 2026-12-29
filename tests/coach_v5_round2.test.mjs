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
  loadSubjectDB,
  saveSubjectDB
} = await import('../src/core/storage.js');
const {
  getOrCreateTodayPlan,
  loadSavedDailyPlan,
  applyTodayBudgetOverride,
  savePlannerConfig,
  defaultPlannerConfig
} = await import('../src/core/studyPlanner.js');
const {
  recordStudyEvent,
  loadStudyEvents,
  getTodaySummaryForSubjects
} = await import('../src/core/studyEvents.js');
const {
  buildRetentionQueue,
  computeRetentionCohortMetrics
} = await import('../src/core/reviewScheduler.js');
const {
  decideNextCoachAction,
  loadCoachState,
  ensureRetentionCohortSnapshot,
  buildGuidedRemediationStep,
  buildThreeSentenceSettlement,
  markRemediationCompleted
} = await import('../src/core/learningCoach.js');
const { originalPaperCoverage } = await import('../src/views/subject/courseProbability.js');
const {
  OUTCOMES,
  applyOutcomeToStat,
  isNextDayVerifiedStat,
  evaluateNextDayIndependentEvidence
} = await import('../src/core/mastery.js');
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

function resetEnv() {
  globalThis.localStorage = createMemoryStorage();
}

function shanghaiDate(iso) {
  return new Date(`${iso}+08:00`);
}

/* ==================== A: 全对不叫错题 + 隔天日期不错位 ==================== */
test('R2-A: All-correct 15 items on 2026-12-28 must NOT be called 错题 on 12-29, and skipping 12-29 must show 2026-12-28 (not 昨天) on 12-30', () => {
  resetEnv();
  const day1 = shanghaiDate('2026-12-28T10:00:00');
  const day2 = shanghaiDate('2026-12-29T10:15:00');
  const day3 = shanghaiDate('2026-12-30T10:15:00');
  const scopeId = 'ai-low-altitude';
  const aiCollege = COLLEGES.find((c) => c.id === 'ai-low-altitude');
  const aiSubjects = getSubjectsByCollege('ai-low-altitude');

  const cfg = defaultPlannerConfig();
  cfg.dailyMinutes = 45;
  savePlannerConfig(cfg);

  // Day 1: 15 Maogai questions all independently CORRECT
  const mgQs = ALL_SUBJECT_DATA.maogai.questions.slice(0, 15);
  const mgDb = loadSubjectDB('maogai');
  for (let i = 0; i < mgQs.length; i++) {
    const q = mgQs[i];
    const ts = day1.getTime() + i * 20_000;
    mgDb.stats[q.id] = applyOutcomeToStat(mgDb.stats[q.id] || {}, OUTCOMES.INDEPENDENT_CORRECT, null, {
      now: ts,
      dateKey: '2026-12-28'
    }).stat;
    recordStudyEvent({
      subjectId: 'maogai',
      itemId: q.id,
      chapter: q.ch ?? 0,
      mode: 'daily',
      outcome: OUTCOMES.INDEPENDENT_CORRECT,
      durationSec: 20,
      scopeId,
      ts,
      dateKey: '2026-12-28'
    });
  }
  saveSubjectDB('maogai', mgDb);

  // Day 2 (2026-12-29): retention sampling of correct items still happens, but MUST NOT call them "错题"!
  const plan2 = getOrCreateTodayPlan({ subjectDataMap: AI_ALL_DATA, now: day2, scopeId });
  const retTask2 = plan2.tasks.find((t) => t.stage === 'retention');
  assert.ok(retTask2 && retTask2.queueIds.length > 0, 'Reasonable sampling of correct items must still be kept');

  const coach2 = decideNextCoachAction({
    now: day2,
    scopeId,
    college: aiCollege,
    scopedSubjects: aiSubjects,
    subjectDataMap: AI_ALL_DATA,
    plan: plan2,
    todaySummary: getTodaySummaryForSubjects(aiSubjects.map((s) => s.id), '2026-12-29'),
    events: loadStudyEvents(),
    coachState: loadCoachState()
  });
  assert.equal(coach2.kind, 'retention');
  assert.equal(
    coach2.headline.includes('错题'),
    false,
    `All-correct Day 1 must NEVER be labeled 错题 on Day 2, got: ${coach2.headline}`
  );

  // Day 3 (2026-12-30, absent on 12-29): must use concrete date 2026-12-28, NOT "昨天"
  const plan3 = getOrCreateTodayPlan({ subjectDataMap: AI_ALL_DATA, now: day3, scopeId });
  const retQueue3 = buildRetentionQueue({
    events: loadStudyEvents(),
    subjectDBs: { maogai: loadSubjectDB('maogai') },
    todayKey: '2026-12-30'
  });
  assert.equal(retQueue3.sourceDateKey, '2026-12-28');
  assert.equal(
    retQueue3.allCandidates.some((c) => c.reason.includes('昨天') || c.reason.includes('昨日')),
    false,
    `2026-12-28 items viewed on 2026-12-30 must NOT say 昨日/昨天: ${retQueue3.allCandidates[0]?.reason}`
  );

  const coach3 = decideNextCoachAction({
    now: day3,
    scopeId,
    college: aiCollege,
    scopedSubjects: aiSubjects,
    subjectDataMap: AI_ALL_DATA,
    plan: plan3,
    todaySummary: getTodaySummaryForSubjects(aiSubjects.map((s) => s.id), '2026-12-30'),
    events: loadStudyEvents(),
    coachState: loadCoachState()
  });
  assert.equal(coach3.kind, 'retention');
  assert.equal(
    coach3.headline.includes('昨天') || coach3.headline.includes('昨日'),
    false,
    `Absent on 12-29 -> 12-30 headline must NOT say 昨天, got: ${coach3.headline}`
  );
  assert.ok(
    coach3.headline.includes('2026-12-28') || coach3.headline.includes('12-28'),
    `12-30 headline should cite concrete date 2026-12-28, got: ${coach3.headline}`
  );
});

/* ==================== B: 提示不泄题 ==================== */
test('R2-B: First-layer minimalHint must NOT leak exact answer (e.g. 一九三八) or flashcard back', () => {
  resetEnv();
  const mgData = ALL_SUBJECT_DATA.maogai;
  // Find a year question in Maogai whose key or answer contains a year like 1938 / 一九三八
  const yearQ = mgData.questions.find(
    (q) =>
      String(q.q || '').includes('年') &&
      Array.isArray(q.o) &&
      Array.isArray(q.a) &&
      q.a.length === 1 &&
      q.key
  );
  assert.ok(yearQ, 'Maogai should have a year question with key');
  const ansIdx = 'ABCDEFGH'.indexOf(yearQ.a[0]);
  const ansText = String(yearQ.o[ansIdx] || '').trim();

  const stepDefault = buildGuidedRemediationStep({
    subjectId: 'maogai',
    question: yearQ,
    subjectData: mgData,
    reasonId: null
  });
  if (stepDefault.minimalHint) {
    assert.equal(
      stepDefault.minimalHint.includes(ansText),
      false,
      `minimalHint must NOT leak answer "${ansText}": ${stepDefault.minimalHint}`
    );
  }

  // Also test reasonId='forgot' where old code leaked matchCard.back!
  const stepForgot = buildGuidedRemediationStep({
    subjectId: 'maogai',
    question: yearQ,
    subjectData: mgData,
    reasonId: 'forgot'
  });
  const chCard = (mgData.cards || []).find((c) => c.ch === yearQ.ch) || mgData.cards?.[0];
  if (stepForgot.minimalHint && chCard?.back) {
    assert.equal(
      stepForgot.minimalHint.includes(String(chCard.back).slice(0, 20)),
      false,
      `forgot minimalHint must NOT leak card back: ${stepForgot.minimalHint}`
    );
  }
});

/* ==================== C: 订正失败必须被学生识别 + btnRemTryAgain可达 ==================== */
test('R2-C: Failed 2/2 remediation must report 尝试 2 / 改对 0 / 仍卡住 2, NOT 已订正 2 题', () => {
  resetEnv();
  const ledgerAllWrong = {
    answered: 2,
    independentCorrect: 0,
    wrong: 2,
    guessed: 0,
    hinted: 0,
    revealed: 0,
    paperSelfCorrect: 0,
    subjectiveCorrect: 0,
    skipped: 0,
    wrongIds: ['q1', 'q2']
  };
  const sentences = buildThreeSentenceSettlement({
    summary: { isRemediation: true },
    ledger: ledgerAllWrong
  });
  assert.equal(
    sentences[0].includes('已订正 2 题'),
    false,
    `Failed remediation must NOT claim 已订正 2 题, got: ${sentences[0]}`
  );
  assert.ok(
    sentences[0].includes('尝试 2') && sentences[0].includes('改对 0') && sentences[0].includes('仍卡住 2'),
    `Failed remediation must clearly report 尝试 2, 改对 0, 仍卡住 2, got: ${sentences[0]}`
  );
});

/* ==================== D: 推荐对象传递真实章节ID（不默认第0章） ==================== */
test('R2-D: Coach recommendation for non-chapter-0 task must carry real chapterIndex / chapterIds (never default to ch 0)', () => {
  resetEnv();
  const day1 = shanghaiDate('2026-12-28T10:00:00');
  const scopeId = 'ai-low-altitude';
  const aiCollege = COLLEGES.find((c) => c.id === 'ai-low-altitude');
  const etData = ALL_SUBJECT_DATA['english-translation'];
  const unit2Qs = etData.questions.filter((q) => q.ch === 1).slice(0, 4);
  assert.ok(unit2Qs.length >= 2, 'English Translation Unit 2 (ch=1) should have questions');

  const fakePlan = {
    dateKey: '2026-12-28',
    budgetMinutes: 45,
    defaultDailyMinutes: 45,
    tasks: [
      {
        id: 'task-et-u2',
        stage: 'new_study',
        stageLabel: '新题推进',
        subjectId: 'english-translation',
        subjectName: '英汉互译',
        title: '英汉互译 · Unit 2（4 题）',
        reason: '测试 Unit 2',
        priority: 80,
        estMinutes: 5,
        targetCount: unit2Qs.length,
        doneCount: 0,
        completedIds: [],
        queueIds: unit2Qs.map((q) => q.id),
        status: 'pending'
      }
    ]
  };

  const coach = decideNextCoachAction({
    now: day1,
    scopeId,
    college: aiCollege,
    scopedSubjects: getSubjectsByCollege('ai-low-altitude'),
    subjectDataMap: AI_ALL_DATA,
    plan: fakePlan,
    todaySummary: {},
    events: [],
    coachState: loadCoachState()
  });
  assert.equal(coach.subjectId, 'english-translation');
  assert.equal(coach.chapterIndex, 1, `Expected chapterIndex=1 (Unit 2), got ${coach.chapterIndex}`);
  assert.deepEqual(coach.chapterIds, [1]);
});

/* ==================== E: 统一隔日独立通过证据 + 完整候选与预算截断分离 ==================== */
test('R2-E: Unified next-day independent pass rejects paper_self, subjective, wrong-then-right, reveal-then-right, and variant-only', () => {
  resetEnv();
  const probQs = ALL_SUBJECT_DATA.probability.questions;
  const p25 = probQs.filter((q) => q.paper === '2025-2026-A');
  const day1 = shanghaiDate('2026-12-28T10:00:00');
  const day2 = shanghaiDate('2026-12-29T10:00:00');

  const marks = Object.fromEntries(p25.map((q) => [q.id, 0]));
  const a = { [p25[0].id]: [...(p25[0].a || ['A'])] };
  marks[p25[0].id] = p25[0].w || 3;
  const history = [
    {
      title: '2025-2026-A 原卷',
      q: p25.map((q) => q.id),
      a,
      marks,
      paperAttempted: {},
      time: day1.getTime(),
      end: day1.getTime() + 60_000
    }
  ];

  // Pick 5 missed items from this paper
  const missed5 = p25.slice(1, 6).map((q) => q.id);
  const events = [
    // 1. paper_self_correct on Day 2 -> MUST NOT count as independent pass
    { id: 'e1', type: 'attempt', subjectId: 'probability', itemId: missed5[0], itemType: 'question', mode: 'practice', outcome: OUTCOMES.PAPER_SELF_CORRECT, ok: true, dateKey: '2026-12-29', ts: day2.getTime() + 1000 },
    // 2. subjective_correct on Day 2 -> MUST NOT count as independent pass
    { id: 'e2', type: 'attempt', subjectId: 'probability', itemId: missed5[1], itemType: 'question', mode: 'practice', outcome: OUTCOMES.SUBJECTIVE_CORRECT, ok: true, dateKey: '2026-12-29', ts: day2.getTime() + 2000 },
    // 3. wrong FIRST, then right on Day 2 -> MUST NOT count as independent pass
    { id: 'e3a', type: 'attempt', subjectId: 'probability', itemId: missed5[2], itemType: 'question', mode: 'practice', outcome: OUTCOMES.INDEPENDENT_WRONG, ok: false, dateKey: '2026-12-29', ts: day2.getTime() + 3000 },
    { id: 'e3b', type: 'attempt', subjectId: 'probability', itemId: missed5[2], itemType: 'question', mode: 'practice', outcome: OUTCOMES.INDEPENDENT_CORRECT, ok: true, dateKey: '2026-12-29', ts: day2.getTime() + 3500 },
    // 4. revealed_only FIRST, then right on Day 2 -> MUST NOT count as independent pass
    { id: 'e4a', type: 'attempt', subjectId: 'probability', itemId: missed5[3], itemType: 'question', mode: 'practice', outcome: OUTCOMES.REVEALED_ONLY, revealedBeforeAnswer: true, ok: null, dateKey: '2026-12-29', ts: day2.getTime() + 4000 },
    { id: 'e4b', type: 'attempt', subjectId: 'probability', itemId: missed5[3], itemType: 'question', mode: 'practice', outcome: OUTCOMES.INDEPENDENT_CORRECT, ok: true, dateKey: '2026-12-29', ts: day2.getTime() + 4500 },
    // 5. variant-only correct on Day 2 -> MUST NOT count as original item independent pass
    { id: 'e5', type: 'attempt', subjectId: 'probability', itemId: missed5[4], itemType: 'variant', isVariant: true, mode: 'practice', outcome: OUTCOMES.INDEPENDENT_CORRECT, ok: true, dateKey: '2026-12-29', ts: day2.getTime() + 5000 }
  ];

  // Also test applyOutcomeToStat: paper_self_correct across days must NOT set isNextDayVerifiedStat=true
  const stDay1 = applyOutcomeToStat({}, OUTCOMES.INDEPENDENT_WRONG, null, { now: day1.getTime(), dateKey: '2026-12-28' }).stat;
  const stDay2Paper = applyOutcomeToStat(stDay1, OUTCOMES.PAPER_SELF_CORRECT, null, { now: day2.getTime(), dateKey: '2026-12-29' }).stat;
  assert.equal(isNextDayVerifiedStat(stDay2Paper), false, 'paper_self_correct must NOT satisfy isNextDayVerifiedStat');

  const prog = originalPaperCoverage(probQs, history, { stats: {} }, events);
  assert.equal(
    prog.verifiedNextDayCount,
    0,
    `None of paper_self / subjective / wrong->right / reveal->right / variant-only may count as verifiedNextDayCount, got ${prog.verifiedNextDayCount}`
  );

  // Also check retention snapshot preserves full 15-item cohort separate from 8-item budget batch
  const full15 = Array.from({ length: 15 }, (_, i) => ({ subjectId: 'maogai', itemId: `q-${i + 1}`, itemType: 'question', reason: '昨日答错复测' }));
  const snap = ensureRetentionCohortSnapshot({
    scopeId: 'test-scope',
    dateKey: '2026-12-29',
    retentionQueue: {
      sourceDateKey: '2026-12-28',
      allCandidates: full15.slice(0, 8),
      fullCandidatePool: full15
    },
    now: day2.getTime()
  });
  assert.equal(
    snap.fullExpectedItems?.length,
    15,
    `Snapshot must preserve all 15 full-day candidates separate from 8-item batch, got ${snap.fullExpectedItems?.length}`
  );
  assert.equal(snap.batchExpectedItems?.length, 8);
});

/* ==================== F: "从现在起还有 5 分钟" 用时 120s 后必须递减到 3 分钟 ==================== */
test('R2-F: Remaining budget "从现在起还有 5 分钟" must decrement to 3 min after 120s effective study, and 45->5->20 can recover trimmed tasks', () => {
  resetEnv();
  const now = shanghaiDate('2026-12-28T10:00:00');
  const todayKey = '2026-12-28';
  const scopeId = 'ai-low-altitude';
  const aiCollege = COLLEGES.find((c) => c.id === 'ai-low-altitude');
  const aiSubjects = getSubjectsByCollege('ai-low-altitude');
  const aiSubjectIds = aiSubjects.map((s) => s.id);

  const cfg = defaultPlannerConfig();
  cfg.dailyMinutes = 45;
  savePlannerConfig(cfg);

  const p0 = getOrCreateTodayPlan({ subjectDataMap: AI_ALL_DATA, now, scopeId });
  const initialTodoMin = p0.remainingEstMinutes;
  assert.ok(initialTodoMin >= 20, `Initial 45m plan should have >=20m todo, got ${initialTodoMin}`);

  // Set "从现在起还有 5 分钟" at usedEffectiveSec = 0
  applyTodayBudgetOverride({
    scopeId,
    minutes: 5,
    mode: 'remaining',
    usedEffectiveMin: 0,
    usedEffectiveSec: 0,
    subjectDataMap: AI_ALL_DATA,
    now
  });

  // Complete 1st question taking 120 seconds
  const planAfter5 = loadSavedDailyPlan(scopeId);
  const firstTask = planAfter5.tasks.find((t) => t.status !== 'done' && t.status !== 'deferred');
  assert.ok(firstTask && firstTask.queueIds?.length >= 1);
  recordStudyEvent({
    subjectId: firstTask.subjectId,
    itemId: firstTask.queueIds[0],
    mode: 'daily',
    outcome: OUTCOMES.INDEPENDENT_CORRECT,
    durationSec: 120,
    scopeId,
    ts: now.getTime() + 120_000,
    dateKey: todayKey
  });

  const coachAfter120s = decideNextCoachAction({
    now: new Date(now.getTime() + 120_000),
    scopeId,
    college: aiCollege,
    scopedSubjects: aiSubjects,
    subjectDataMap: AI_ALL_DATA,
    plan: loadSavedDailyPlan(scopeId),
    todaySummary: getTodaySummaryForSubjects(aiSubjectIds, todayKey),
    events: loadStudyEvents(),
    coachState: loadCoachState()
  });

  assert.equal(
    coachAfter120s.budgetSummary.remainingAvailableMin,
    3,
    `After 120s (2m) of effective study from "从现在起还有 5 分钟", remainingAvailableMin must be 3, got ${coachAfter120s.budgetSummary.remainingAvailableMin}`
  );

  // Increase budget back from 5 -> 20: should recover previously trimmed candidates!
  const expanded = applyTodayBudgetOverride({
    scopeId,
    minutes: 20,
    mode: 'remaining',
    usedEffectiveMin: 2,
    usedEffectiveSec: 120,
    subjectDataMap: AI_ALL_DATA,
    now: new Date(now.getTime() + 120_000)
  });
  assert.ok(
    expanded.plan.remainingEstMinutes > 5 && expanded.plan.remainingEstMinutes <= 20,
    `Expanding 5m -> 20m should recover trimmed candidates (expected 6..20m, got ${expanded.plan.remainingEstMinutes}m)`
  );

  // Boundary: 0 minutes remaining -> remainingAvailableMin = 0 and does not drop done/deferred/locked/activeTaskId
  const lockedPlan = loadSavedDailyPlan(scopeId);
  const activeId = lockedPlan.tasks[0]?.id || null;
  const zeroRes = applyTodayBudgetOverride({
    scopeId,
    minutes: 0,
    mode: 'remaining',
    usedEffectiveMin: 2,
    usedEffectiveSec: 120,
    activeTaskId: activeId,
    subjectDataMap: AI_ALL_DATA,
    now: new Date(now.getTime() + 120_000)
  });
  assert.ok(zeroRes.plan.tasks.some((t) => t.id === activeId), 'Active draft task must NOT be dropped on 0m override');
  const coachZero = decideNextCoachAction({
    now: new Date(now.getTime() + 120_000),
    scopeId,
    college: aiCollege,
    scopedSubjects: aiSubjects,
    subjectDataMap: AI_ALL_DATA,
    plan: loadSavedDailyPlan(scopeId),
    todaySummary: getTodaySummaryForSubjects(aiSubjectIds, todayKey),
    events: loadStudyEvents(),
    coachState: loadCoachState()
  });
  assert.equal(coachZero.budgetSummary.remainingAvailableMin, 0);
});

/* ==================== R2-Extra: Mixed retention, C states, D multi-chapter, E scope/dedup, Section 3 ==================== */
test('R2-Extra: Mixed retention breakdown, C remediation states, D multi-chapter, E scope/dedup & Section 3 teaching cues', () => {
  resetEnv();
  const day1 = shanghaiDate('2026-12-28T10:00:00');
  const day2 = shanghaiDate('2026-12-29T10:15:00');
  const scopeId = 'ai-low-altitude';
  const aiCollege = COLLEGES.find((c) => c.id === 'ai-low-altitude');
  const aiSubjects = getSubjectsByCollege('ai-low-altitude');

  // Mixed Day 1: 2 wrong, 2 correct, 1 guessed, 1 revealed + cross-subject 1 wrong in english-translation
  const mgQs = ALL_SUBJECT_DATA.maogai.questions.slice(0, 6);
  const etQ = ALL_SUBJECT_DATA['english-translation'].questions[0];
  const outcomes = [
    OUTCOMES.INDEPENDENT_WRONG,
    OUTCOMES.INDEPENDENT_WRONG,
    OUTCOMES.INDEPENDENT_CORRECT,
    OUTCOMES.INDEPENDENT_CORRECT,
    OUTCOMES.GUESSED_CORRECT,
    OUTCOMES.REVEALED_ONLY
  ];
  const mgDb = loadSubjectDB('maogai');
  for (let i = 0; i < mgQs.length; i++) {
    const q = mgQs[i];
    const ts = day1.getTime() + i * 15_000;
    mgDb.stats[q.id] = applyOutcomeToStat(mgDb.stats[q.id] || {}, outcomes[i], null, { now: ts, dateKey: '2026-12-28' }).stat;
    recordStudyEvent({ subjectId: 'maogai', itemId: q.id, chapter: q.ch ?? 0, mode: 'daily', outcome: outcomes[i], durationSec: 15, scopeId, ts, dateKey: '2026-12-28' });
  }
  saveSubjectDB('maogai', mgDb);
  recordStudyEvent({ subjectId: 'english-translation', itemId: etQ.id, chapter: etQ.ch ?? 0, mode: 'daily', outcome: OUTCOMES.INDEPENDENT_WRONG, durationSec: 20, scopeId, ts: day1.getTime() + 120_000, dateKey: '2026-12-28' });

  const retQ = buildRetentionQueue({ events: loadStudyEvents(), subjectDBs: { maogai: mgDb }, todayKey: '2026-12-29' });
  assert.equal(retQ.breakdown.wrong, 3);
  assert.equal(retQ.breakdown.correct_check, 2);
  assert.equal(retQ.breakdown.guessed, 1);
  assert.equal(retQ.breakdown.assisted, 1);

  // C: markRemediationCompleted separates fixed / assisted / stillStuck / skipped
  markRemediationCompleted('rem:test-mixed', {
    dateKey: '2026-12-28',
    scopeId,
    shownIds: ['q1', 'q2'],
    attemptedIds: ['q1', 'q2'],
    fixedIds: ['q1'],
    assistedFixedIds: [],
    stillStuckIds: ['q2'],
    skippedIds: []
  });
  const savedRem = loadCoachState().remediatedOffers['rem:test-mixed'];
  assert.deepEqual(savedRem.fixedIds, ['q1']);
  assert.deepEqual(savedRem.stillStuckIds, ['q2']);
  assert.equal(savedRem.status, 'partial');
  assert.equal(savedRem.roundHandled, true);

  // C: all-skipped remediation sentence
  const skipSentences = buildThreeSentenceSettlement({
    summary: { isRemediation: true, remediationStats: { attemptedCount: 0, fixedCount: 0, assistedFixedCount: 0, stillStuckCount: 0, skippedCount: 2 } },
    ledger: { answered: 0, skipped: 2, wrong: 0, independentCorrect: 0, revealed: 0, hinted: 0, guessed: 0 }
  });
  assert.ok(skipSentences[0].includes('跳过') && skipSentences[0].includes('改对 0'));

  // D: multi-chapter task sets isMultiChapter=true and chapterIndex=null (never defaults to 0!)
  const multiPlan = {
    dateKey: '2026-12-29',
    budgetMinutes: 45,
    defaultDailyMinutes: 45,
    tasks: [
      {
        id: 'task-multi-ch',
        stage: 'new_study',
        stageLabel: '新题推进',
        subjectId: 'english-translation',
        subjectName: '英汉互译',
        title: '英汉互译 · 跨章',
        reason: '跨章测试',
        priority: 80,
        estMinutes: 5,
        targetCount: 2,
        doneCount: 0,
        completedIds: [],
        queueIds: [
          ALL_SUBJECT_DATA['english-translation'].questions.find((q) => q.ch === 0).id,
          ALL_SUBJECT_DATA['english-translation'].questions.find((q) => q.ch === 1).id
        ],
        status: 'pending'
      }
    ]
  };
  const multiCoach = decideNextCoachAction({
    now: day2,
    scopeId,
    college: aiCollege,
    scopedSubjects: aiSubjects,
    subjectDataMap: AI_ALL_DATA,
    plan: multiPlan,
    todaySummary: {},
    events: [],
    coachState: loadCoachState()
  });
  assert.equal(multiCoach.isMultiChapter, true);
  assert.equal(multiCoach.chapterIndex, null);
  assert.deepEqual(multiCoach.chapterIds.sort(), [0, 1]);

  // E: shared evaluator scope isolation, duplicate synced events, and clean pass
  const dupEvs = [
    { id: 'sync-1', type: 'attempt', subjectId: 'maogai', itemId: 'q1', itemType: 'question', scopeId: 'ai-low-altitude', outcome: OUTCOMES.INDEPENDENT_CORRECT, ok: true, dateKey: '2026-12-29', ts: day2.getTime() },
    { id: 'sync-1', type: 'attempt', subjectId: 'maogai', itemId: 'q1', itemType: 'question', scopeId: 'ai-low-altitude', outcome: OUTCOMES.INDEPENDENT_CORRECT, ok: true, dateKey: '2026-12-29', ts: day2.getTime() }
  ];
  const evPass = evaluateNextDayIndependentEvidence({ events: dupEvs, subjectId: 'maogai', itemId: 'q1', scopeId: 'ai-low-altitude', afterDateKey: '2026-12-28' });
  assert.equal(evPass.independentPassed, true);
  const evWrongScope = evaluateNextDayIndependentEvidence({ events: dupEvs, subjectId: 'maogai', itemId: 'q1', scopeId: 'math-info', afterDateKey: '2026-12-28' });
  assert.equal(evWrongScope.independentPassed, false);

  // Section 3: discipline-specific cues & transfer drill
  const probStep = buildGuidedRemediationStep({ subjectId: 'probability', question: ALL_SUBJECT_DATA.probability.questions[0], subjectData: ALL_SUBJECT_DATA.probability });
  assert.ok(probStep.subjectCue.includes('先判条件'));
  const analogStep = buildGuidedRemediationStep({ subjectId: 'analog-electronics', question: ALL_SUBJECT_DATA['analog-electronics'].questions[0], subjectData: ALL_SUBJECT_DATA['analog-electronics'] });
  assert.ok(analogStep.subjectCue.includes('先判状态'));
  const engStep = buildGuidedRemediationStep({ subjectId: 'english-translation', question: ALL_SUBJECT_DATA['english-translation'].questions[0], subjectData: ALL_SUBJECT_DATA['english-translation'] });
  assert.ok(engStep.subjectCue.includes('先找材料'));
  const mgStep = buildGuidedRemediationStep({ subjectId: 'maogai', question: ALL_SUBJECT_DATA.maogai.questions[0], subjectData: ALL_SUBJECT_DATA.maogai });
  assert.ok(mgStep.subjectCue.includes('主动回忆'));
  assert.ok(mgStep.transferDrill && mgStep.transferDrill.isTransfer === true);
});
