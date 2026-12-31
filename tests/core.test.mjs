import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Minimal localStorage mock for Node test environment
function installLocalStorageMock({ quotaLimitChars = Infinity } = {}) {
  const store = new Map();
  let totalChars = 0;
  const ls = {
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
      const str = String(v);
      const prev = store.has(k) ? store.get(k).length : 0;
      const nextTotal = totalChars - prev + str.length;
      if (nextTotal > quotaLimitChars) {
        const err = new Error('QuotaExceededError');
        err.name = 'QuotaExceededError';
        err.code = 22;
        throw err;
      }
      store.set(k, str);
      totalChars = nextTotal;
    },
    removeItem(k) {
      if (store.has(k)) {
        totalChars -= store.get(k).length;
        store.delete(k);
      }
    },
    clear() {
      store.clear();
      totalChars = 0;
    }
  };
  globalThis.localStorage = ls;
  return ls;
}

installLocalStorageMock();

const { daysUntil, getLocalDateKey, shiftLocalDateKey, formatExamCountdown } = await import('../src/core/dateUtils.js');
const {
  OUTCOMES,
  applyOutcomeToStat,
  isMasteredStat,
  computeIndependentAccuracy,
  applyVariantOutcome,
  STREAK_COOLDOWN_MS
} = await import('../src/core/mastery.js');
const {
  loadSubjectDB,
  saveSubjectDB,
  setExamDate,
  mergeSubjectDB,
  buildTransferBundle,
  previewAndMergeBundle,
  commitMergedBundle
} = await import('../src/core/storage.js');
const {
  recordStudyEvent,
  loadStudyEvents,
  loadDailySummaries,
  mergeEventsAndSummaries,
  recordQuickStartCompletion
} = await import('../src/core/studyEvents.js');
const {
  partitionSubjectReviewBuckets,
  buildRetentionQueue,
  computeRetentionStats
} = await import('../src/core/reviewScheduler.js');
const {
  getOrCreateTodayPlan,
  markPlanTaskProgress,
  savePlannerConfig,
  loadPlannerConfig,
  deferRemainingTasksToTomorrow,
  previewTomorrowPlan,
  buildQuickStartTask,
  estimateQuestionMinutes
} = await import('../src/core/studyPlanner.js');
const { createFocusTimer } = await import('../src/core/focusTimer.js');
const { analyzeProbabilityMotifs } = await import('../src/core/probabilityMotifs.js');
const { hasVariantGenerator, generateVariant } = await import('../src/core/variantEngine.js');
const { migrateAllStorageIfNeeded } = await import('../src/core/dataMigration.js');
const { computeStreaks, buildHeatmapCalendar, buildWeeklyReport } = await import('../src/core/learningAnalytics.js');
const { evaluateAchievements } = await import('../src/core/achievements.js');
const { createSessionRecord, recordOutcomeInLedger } = await import('../src/core/studySession.js');

const probData = JSON.parse(fs.readFileSync(new URL('../public/data/subjects/probability.json', import.meta.url), 'utf8'));
const analogData = JSON.parse(fs.readFileSync(new URL('../public/data/subjects/analog-electronics.json', import.meta.url), 'utf8'));
const maogaiData = JSON.parse(fs.readFileSync(new URL('../public/data/subjects/maogai.json', import.meta.url), 'utf8'));
const engData = JSON.parse(fs.readFileSync(new URL('../public/data/subjects/english-translation.json', import.meta.url), 'utf8'));

const ALL_DATA = {
  probability: probData,
  'analog-electronics': analogData,
  maogai: maogaiData,
  'english-translation': engData
};

/* ==================== 1. Date & Countdown (P0 #1) ==================== */
test('P0 #1: local calendar daysUntil handles yesterday, today (including 23:59), tomorrow, cross-month & cross-year', () => {
  const morningToday = new Date(2026, 11, 27, 0, 1, 0);
  const lateNightToday = new Date(2026, 11, 27, 23, 59, 50);

  assert.equal(daysUntil('2026-12-26', morningToday), -1);
  assert.equal(daysUntil('2026-12-27', morningToday), 0);
  assert.equal(daysUntil('2026-12-27', lateNightToday), 0);
  assert.equal(daysUntil('2026-12-28', morningToday), 1);
  assert.equal(daysUntil('2026-12-28', lateNightToday), 1);

  // Cross-year boundary
  const nye = new Date(2026, 11, 31, 23, 55, 0);
  assert.equal(daysUntil('2027-01-01', nye), 1);
  assert.equal(daysUntil('2026-12-31', nye), 0);

  // Cross-month leap year Feb 28 -> Mar 1
  const feb28 = new Date(2028, 1, 28, 12, 0, 0);
  assert.equal(daysUntil('2028-03-01', feb28), 2); // 2028 is leap year

  assert.equal(formatExamCountdown(-1), '已结束');
  assert.equal(formatExamCountdown(0), '今日考试');
  assert.equal(formatExamCountdown(1), '剩余 1 天');
  assert.equal(formatExamCountdown(null), '设考试日');
});

/* ==================== 2. Mastery & Anti-Fake Accuracy (P0 #2 & #5) ==================== */
test('P0 #2 & #5: Mastery distinguishes independent, guessed, hinted, revealed, paper-self, skipped & cooldown', () => {
  const t0 = Date.UTC(2026, 11, 27, 8, 0, 0);

  // 1) 3 rapid independent corrects within 1 minute MUST NOT reach streak 3 and MUST NOT push due further out
  let r1 = applyOutcomeToStat({}, OUTCOMES.INDEPENDENT_CORRECT, 10, { now: t0 });
  assert.equal(r1.stat.streak, 1);
  assert.equal(r1.cooledDown, false);
  const dueAfterFirst = r1.stat.due;

  let r2 = applyOutcomeToStat(r1.stat, OUTCOMES.INDEPENDENT_CORRECT, 10, { now: t0 + 60_000 });
  assert.equal(r2.stat.streak, 1);
  assert.equal(r2.cooledDown, true);
  assert.ok(r2.stat.due <= dueAfterFirst, 'Cooldown repeat must not push due later');

  let r3 = applyOutcomeToStat(r2.stat, OUTCOMES.INDEPENDENT_CORRECT, 10, { now: t0 + 120_000 });
  assert.equal(r3.stat.streak, 1);
  assert.equal(isMasteredStat(r3.stat), false);

  // 2) Cross-session (>= 4h apart) advances mastery to streak 3
  let c2 = applyOutcomeToStat(r1.stat, OUTCOMES.INDEPENDENT_CORRECT, 10, { now: t0 + STREAK_COOLDOWN_MS + 1000 });
  assert.equal(c2.stat.streak, 2);
  let c3 = applyOutcomeToStat(c2.stat, OUTCOMES.INDEPENDENT_CORRECT, 10, { now: t0 + 2 * STREAK_COOLDOWN_MS + 2000 });
  assert.equal(c3.stat.streak, 3);
  assert.equal(isMasteredStat(c3.stat), true);

  // 3) Revealing answer before submitting NEVER counts as independent correct or mastered
  const rev = applyOutcomeToStat({}, OUTCOMES.REVEALED_ONLY, 10, { now: t0 });
  assert.equal(rev.stat.tries, 0);
  assert.equal(rev.stat.indCorrect, 0);
  assert.equal(rev.stat.revealed, 1);
  assert.equal(isMasteredStat(rev.stat), false);

  // 4) Guessed right NEVER advances mastery or independent accuracy
  const guess = applyOutcomeToStat({ tries: 1, streak: 2, indTries: 1, indCorrect: 1 }, OUTCOMES.GUESSED_CORRECT, 10, { now: t0 });
  assert.equal(guess.stat.guessed, 1);
  assert.equal(guess.stat.indCorrect, 1);
  assert.ok(guess.stat.streak <= 1);
  assert.equal(isMasteredStat(guess.stat), false);

  // 5) Skipped NEVER alters stat
  const skip = applyOutcomeToStat({ tries: 0, streak: 0, due: 0 }, OUTCOMES.SKIPPED, 10, { now: t0 });
  assert.equal(skip.changed, false);
  assert.equal(skip.stat.tries, 0);

  // 6) Paper self-correct does not inflate indCorrect and caps objective streak at 2
  const p1 = applyOutcomeToStat({}, OUTCOMES.PAPER_SELF_CORRECT, 10, { now: t0 });
  const p2 = applyOutcomeToStat(p1.stat, OUTCOMES.PAPER_SELF_CORRECT, 10, { now: t0 + STREAK_COOLDOWN_MS + 1000 });
  const p3 = applyOutcomeToStat(p2.stat, OUTCOMES.PAPER_SELF_CORRECT, 10, { now: t0 + 2 * STREAK_COOLDOWN_MS + 2000 });
  assert.equal(p3.stat.indCorrect, 0);
  assert.equal(p3.stat.streak, 2);

  // 7) Independent accuracy excludes guessed/revealed/paper-self
  const acc = computeIndependentAccuracy([r1.stat, rev.stat, guess.stat, p1.stat]);
  assert.equal(acc.indTries, 2); // r1 (1) + guess's prev indTries (1)
  assert.equal(acc.indCorrect, 2);
  assert.equal(acc.rate, 100);

  // 8) Wrong answer schedules 10-min recheck and resets streak
  const wr = applyOutcomeToStat(c3.stat, OUTCOMES.INDEPENDENT_WRONG, 10, { now: t0 });
  assert.equal(wr.stat.streak, 0);
  assert.equal(wr.stat.due, t0 + 600_000);

  // 9) Variant mastery tracked separately
  const vs1 = applyVariantOutcome({}, true, t0);
  const vs2 = applyVariantOutcome(vs1, false, t0 + 1000);
  assert.equal(vs2.tries, 2);
  assert.equal(vs2.correct, 1);
  assert.equal(vs2.streak, 0);
});

/* ==================== 3. Skip Ledger (P0 #4) ==================== */
test('P0 #4: Skipping 15 questions records 0 answered and 15 skipped', () => {
  const sess = createSessionRecord({ subjectId: 'maogai', queue: Array.from({ length: 15 }, (_, i) => `q${i}`) });
  for (let i = 0; i < 15; i++) {
    recordOutcomeInLedger(sess.ledger, { outcome: OUTCOMES.SKIPPED, subjectId: 'maogai', itemId: `q${i}` });
  }
  assert.equal(sess.ledger.answered, 0);
  assert.equal(sess.ledger.skipped, 15);
  assert.equal(sess.ledger.independentCorrect, 0);
});

/* ==================== 4. SRS Scheduling & Deduplication (P0 #5) ==================== */
test('P0 #5: Auto-review only pulls due wrong items (not un-due freshly corrected) and separates flashcards', () => {
  const now = Date.UTC(2026, 11, 27, 12, 0, 0);
  const db = {
    stats: {
      q1: { tries: 2, errors: 1, streak: 1, due: now + 86400_000 }, // corrected, NOT due yet
      q2: { tries: 2, errors: 1, streak: 0, due: now - 1000 }, // DUE wrong
      q3: { tries: 2, errors: 0, streak: 1, due: now - 5000 }, // DUE regular
      fc1: { tries: 1, errors: 0, streak: 1, due: now - 1000 } // DUE flashcard
    },
    starred: {}
  };
  const b = partitionSubjectReviewBuckets(db, ['q1', 'q2', 'q3', 'q4'], ['fc1', 'fc2'], { now });
  assert.deepEqual(b.dueWrongIds, ['q2']);
  assert.deepEqual(b.manualWrongNotDueIds, ['q1']);
  assert.deepEqual(b.dueAllIds, ['q2', 'q3']);
  assert.deepEqual(b.unseenIds, ['q4']);
  assert.deepEqual(b.dueCardIds, ['fc1']);
});

/* ==================== 5. Probability Motifs & Variants (P0 #6) ==================== */
test('P0 #6: Probability motifs accurately separate 6 official papers (5 years) from EX5 & HW1-HW4 & match real func-dist variant', () => {
  const analysis = analyzeProbabilityMotifs(probData.questions);
  assert.equal(analysis.officialPapers.length, 6);
  assert.equal(analysis.academicYears.length, 5);
  assert.deepEqual(analysis.supplementaryPapers, ['EX5', 'SEL-2016-2017-A', 'SEL-2017-2018-A', 'SEL-2018-2019-A', 'SEL-2019-2020-A', 'SEL-2020-2021-A', 'COURSE26']);
  assert.deepEqual(analysis.homeworkPapers, ['HW1', 'HW2', 'HW3', 'HW4']);

  const bayes = analysis.motifs.find((m) => m.id === 'bayes');
  assert.ok(bayes.items.length < 15, 'Bayes motif must not blindly include all Ch1 event algebra questions');
  assert.equal(bayes.paperCount, 6);

  const funcDist = analysis.motifs.find((m) => m.id === 'func-dist');
  assert.equal(funcDist.variantKey, 'func-dist');
  assert.equal(hasVariantGenerator('probability', 'func-dist'), true);
  const variant = generateVariant('probability', 'func-dist');
  assert.ok(variant.title.includes('母题 3') && variant.title.includes('函数分布'));

  // Every motif variantKey must exist in variantEngine and carry matching motif code
  for (const m of analysis.motifs) {
    assert.equal(hasVariantGenerator('probability', m.variantKey), true, `Missing variant for ${m.id}`);
    const v = generateVariant('probability', m.variantKey);
    assert.ok(v.title.startsWith(m.code), `Variant title "${v.title}" should align with "${m.code}"`);
  }
});

test('Probability homework (HW1-HW4) is strictly scoped to AI & Low-Altitude general Probability course', async () => {
  const { SUBJECTS } = await import('../src/subjects/registry.js');
  const { isHomeworkQuestion, isHomeworkAllowedForSubject } = await import('../src/core/homeworkScope.js');

  const probMeta = SUBJECTS.find((s) => s.id === 'probability');
  const psMeta = SUBJECTS.find((s) => s.id === 'probability-statistics');
  const mathInfoMeta = SUBJECTS.find((s) => s.collegeId === 'math-info');

  assert.equal(probMeta.collegeId, 'ai-low-altitude');
  assert.equal(probMeta.majorId, 'general');
  assert.equal(isHomeworkAllowedForSubject(probMeta, probData.meta), true);
  assert.equal(isHomeworkAllowedForSubject(psMeta, probData.meta), false);
  assert.equal(isHomeworkAllowedForSubject(mathInfoMeta, probData.meta), false);

  // Verify homework banks stay strictly scoped to their designated subjects (no cross-subject leakage)
  for (const s of SUBJECTS) {
    const data = JSON.parse(
      fs.readFileSync(new URL(`../public/data/subjects/${s.id}.json`, import.meta.url), 'utf8')
    );
    const hwCount = (data.questions || []).filter(isHomeworkQuestion).length;
    if (s.id === 'probability') {
      assert.equal(hwCount, 92, 'General probability must contain all 92 Ch 1-4 homework questions');
    } else if (s.id === 'signals-and-systems') {
      assert.equal(hwCount, 31, 'IC Signals & Systems must contain all 31 Ch 1-4 & 6-9 homework questions');
      assert.equal(isHomeworkAllowedForSubject(s, data.meta), true);
      assert.equal(isHomeworkAllowedForSubject(probMeta, data.meta), false);
    } else {
      assert.equal(hwCount, 0, `Subject "${s.id}" must NOT contain scoped HW questions`);
    }
  }
});

/* ==================== 6. Smart Daily Planner & Pinned Targets (P0 #3 + P1) ==================== */
test('P0 #3 & P1: Daily planner pins targets for the day, handles exam day/past exam/completed/cross-day/extra practice', () => {
  installLocalStorageMock();
  const today = new Date(2026, 11, 27, 10, 0, 0);
  const todayKey = getLocalDateKey(today);

  // Exam dates: probability = today (0), analog = +3 days, maogai = -1 (ended), english = none
  setExamDate('probability', todayKey);
  setExamDate('analog-electronics', shiftLocalDateKey(todayKey, 3));
  setExamDate('maogai', shiftLocalDateKey(todayKey, -1));

  // Verify effort model distinguishes Analog circuit analysis from English MCQ
  const analogCalc = analogData.questions.find((q) => q.t === '电路分析题');
  const engMcq = engData.questions.find((q) => q.t === '单选题');
  assert.ok(
    estimateQuestionMinutes('analog-electronics', analogCalc) > estimateQuestionMinutes('english-translation', engMcq) * 4,
    'Analog circuit analysis must cost significantly more estimated minutes than English MCQ'
  );

  // Give probability 1 wrong question so exam-day cram task generates
  const pdb = loadSubjectDB('probability');
  pdb.stats[probData.questions[0].id] = { tries: 1, errors: 1, streak: 0, due: today.getTime() - 1000, lastAt: today.getTime() - 5000 };
  saveSubjectDB('probability', pdb);

  const plan1 = getOrCreateTodayPlan({ subjectDataMap: ALL_DATA, now: today });
  assert.equal(plan1.dateKey, todayKey);
  // Ended exam (maogai) must be auto-excluded
  assert.ok(plan1.excluded.some((e) => e.subjectId === 'maogai'));
  // Exam day (probability) must NOT generate new_study tasks
  assert.equal(plan1.tasks.some((t) => t.subjectId === 'probability' && t.stage === 'new_study'), false);
  assert.equal(plan1.tasks.some((t) => t.subjectId === 'probability' && t.stage === 'exam_cram'), true);

  // Completing all items in first task & refreshing MUST NOT regenerate fresh targets!
  const firstTask = plan1.tasks[0];
  const origTarget = firstTask.targetCount;
  for (let i = 0; i < origTarget; i++) {
    markPlanTaskProgress({ taskId: firstTask.id, subjectId: firstTask.subjectId, itemId: firstTask.queueIds[i], now: today });
  }
  // Extra practice after task complete goes to extraCount
  markPlanTaskProgress({ taskId: firstTask.id, subjectId: firstTask.subjectId, itemId: 'extra-q-1', now: today });

  const reloaded = getOrCreateTodayPlan({ subjectDataMap: ALL_DATA, now: today });
  const reloadedTask = reloaded.tasks.find((t) => t.id === firstTask.id);
  assert.equal(reloadedTask.targetCount, origTarget);
  assert.equal(reloadedTask.doneCount, origTarget);
  assert.equal(reloadedTask.status, 'done');
  assert.equal(reloaded.extraDoneCount, 1);

  // Deferring remaining tasks moves them to tomorrow preview
  const defRes = deferRemainingTasksToTomorrow(today);
  assert.ok(defRes.deferredCount >= 0);
  const tmr = previewTomorrowPlan({ subjectDataMap: ALL_DATA, now: today });
  assert.equal(tmr.dateKey, shiftLocalDateKey(todayKey, 1));

  // Crossing midnight generates a new day's plan
  const nextDay = new Date(2026, 11, 28, 9, 0, 0);
  const nextPlan = getOrCreateTodayPlan({ subjectDataMap: ALL_DATA, now: nextDay });
  assert.equal(nextPlan.dateKey, shiftLocalDateKey(todayKey, 1));

  // Quick 5-min start generates <= 5 lightweight items
  const quick5 = buildQuickStartTask({ subjectDataMap: ALL_DATA, now: today });
  assert.ok(quick5.queueIds.length > 0 && quick5.queueIds.length <= 5);
});

/* ==================== 7. Cross-Device Sync & Quota Failure (P0 #7) ==================== */
test('P0 #7: Sync preserves newer wrong answer over older due, syncs un-star/notes/events without dupes, preserves exam draft & catches QuotaExceeded', () => {
  installLocalStorageMock();
  const tOld = Date.UTC(2026, 11, 26, 10, 0, 0);
  const tNew = Date.UTC(2026, 11, 27, 10, 0, 0);

  const local = {
    version: 1,
    stats: {
      q1: { tries: 1, errors: 0, streak: 1, due: tOld + 86400_000 * 3, lastAt: tOld }
    },
    starred: { q1: true },
    starredMeta: { q1: { val: true, updatedAt: tOld } },
    notes: { q1: '旧的长笔记内容很多字' },
    noteMeta: { q1: { text: '旧的长笔记内容很多字', updatedAt: tOld } },
    exam: { title: '未交卷草稿', q: ['q1'], a: { q1: ['A'] } },
    history: []
  };

  // Remote has same tries=1, newer lastAt, WRONG answer (earlier due!), un-starred q1, updated shorter note
  const remote = {
    version: 1,
    stats: {
      q1: { tries: 1, errors: 1, streak: 0, due: tNew + 600_000, lastAt: tNew, lastOutcome: OUTCOMES.INDEPENDENT_WRONG }
    },
    starred: {},
    starredMeta: { q1: { val: false, updatedAt: tNew } },
    notes: { q1: '新简短笔记' },
    noteMeta: { q1: { text: '新简短笔记', updatedAt: tNew } },
    exam: null,
    history: []
  };

  const merged = mergeSubjectDB(local, remote);
  assert.equal(merged.stats.q1.streak, 0, 'Newer wrong record must win over older record with larger due');
  assert.equal(merged.stats.q1.errors, 1);
  assert.equal(merged.starred.q1, undefined, 'Newer un-star must propagate');
  assert.equal(merged.notes.q1, '新简短笔记', 'Newer note must overwrite older longer note');
  assert.equal(merged.exam.title, '未交卷草稿', 'Local unfinished exam draft must be preserved');

  // Event deduplication: re-merging same event IDs must never double count
  const ev = recordStudyEvent({
    id: 'ev-unique-1',
    subjectId: 'maogai',
    itemId: 'q1',
    outcome: OUTCOMES.INDEPENDENT_CORRECT,
    durationSec: 45,
    ts: tNew
  });
  assert.equal(ev.deduplicated, false);
  const dup = recordStudyEvent({
    id: 'ev-unique-1',
    subjectId: 'maogai',
    itemId: 'q1',
    outcome: OUTCOMES.INDEPENDENT_CORRECT,
    durationSec: 45,
    ts: tNew
  });
  assert.equal(dup.deduplicated, true);
  assert.equal(loadStudyEvents().filter((e) => e.id === 'ev-unique-1').length, 1);

  const mergedES = mergeEventsAndSummaries(loadStudyEvents(), loadStudyEvents(), loadDailySummaries(), loadDailySummaries());
  assert.equal(mergedES.events.filter((e) => e.id === 'ev-unique-1').length, 1);

  // Quota failure MUST report ok: false (never fake success!)
  const bundle = buildTransferBundle('maogai');
  const { mergedMap, mergedV3 } = previewAndMergeBundle(bundle);
  installLocalStorageMock({ quotaLimitChars: 50 }); // tiny quota triggers QuotaExceededError
  const commitRes = commitMergedBundle(bundle, mergedMap, mergedV3);
  assert.equal(commitRes.ok, false);
  assert.ok(commitRes.failedKeys.length > 0);
});

/* ==================== 8. Focus Timer (Wall-Clock, Sleep, Paper, Multi-Tab) ==================== */
test('Focus timer: accurate wall-clock progression, sleep guard, reload recovery & multi-tab lease', () => {
  installLocalStorageMock();
  const t0 = Date.UTC(2026, 11, 27, 14, 0, 0);
  const timer = createFocusTimer();
  timer.start({ presetId: 'pomodoro_25_5', subjectId: 'probability', now: t0 });

  // Advance 45 seconds cleanly
  timer.advanceByWallClock(t0 + 45_000);
  const snap1 = timer.getSnapshot(t0 + 45_000);
  assert.equal(snap1.effectiveSec, 45);
  assert.equal(snap1.remainingSec, 25 * 60 - 45);

  // System sleep jump (+10 minutes = 600s > 90s threshold) MUST NOT credit 600s to effectiveSec!
  timer.advanceByWallClock(t0 + 645_000);
  const snapSleep = timer.getSnapshot(t0 + 645_000);
  assert.equal(snapSleep.running, false);
  assert.equal(snapSleep.pausedReason, 'sleep');
  assert.equal(snapSleep.effectiveSec, 45);

  // Resume & simulate second tab stealing lock
  timer.resume(t0 + 650_000);
  localStorage.setItem('feh-focus-lock-v3', JSON.stringify({ tabId: 'other-tab', ts: t0 + 655_000 }));
  timer.advanceByWallClock(t0 + 656_000);
  assert.equal(timer.getSnapshot(t0 + 656_000).pausedReason, 'other_tab');

  // Reload recovery restores state without crashing
  const timer2 = createFocusTimer();
  const restored = timer2.restoreIfActive(t0 + 657_000);
  assert.ok(restored && restored.active);
  timer2.finish(t0 + 660_000);
  timer.destroy();
  timer2.destroy();
});

/* ==================== 9. Retention Review, Analytics, Achievements & Migration ==================== */
test('Retention stats, migration recovery, streaks, weekly report & anti-cheat achievements', () => {
  installLocalStorageMock();

  // Corrupted storage recovery + legacy v1 migration
  localStorage.setItem('feh-hub-meta-v1', '{broken json!!!');
  localStorage.setItem('maogai-2023-final-v1', JSON.stringify({
    version: 1,
    stats: { 'mg-1': { tries: 3, errors: 0, streak: 3, due: Date.now() + 86400_000 } },
    starred: { 'mg-1': true },
    notes: { 'mg-1': '老版本笔记' },
    history: []
  }));
  const mig = migrateAllStorageIfNeeded();
  assert.ok(mig.healedKeys.includes('feh-hub-meta-v1'));
  assert.ok(mig.migratedSubjects.includes('maogai'));
  const mgDb = loadSubjectDB('maogai');
  assert.equal(mgDb.starred['mg-1'], true);
  assert.equal(mgDb.notes['mg-1'], '老版本笔记');
  assert.equal(mgDb.stats['mg-1'].streak, 3);

  // Record Day 1 wrong + Day 2 retention correct -> 1-day retention = 100%
  const d1 = Date.UTC(2026, 11, 26, 10, 0, 0);
  const d2 = Date.UTC(2026, 11, 27, 10, 0, 0);
  recordStudyEvent({ subjectId: 'probability', itemId: 'prob-p2526a-1', outcome: OUTCOMES.INDEPENDENT_WRONG, durationSec: 40, ts: d1 });
  // Only skips on a day should NOT trigger first_step if nothing else happened, so verify real attempt triggers it
  const retQueue = buildRetentionQueue({ events: loadStudyEvents(), todayKey: '2026-12-27' });
  assert.equal(retQueue.totalDue, 1);
  assert.equal(retQueue.pending[0].itemId, 'prob-p2526a-1');

  recordStudyEvent({ subjectId: 'probability', itemId: 'prob-p2526a-1', outcome: OUTCOMES.INDEPENDENT_CORRECT, isRetention: true, durationSec: 35, ts: d2 });
  recordQuickStartCompletion('probability', d2);

  const retStats = computeRetentionStats(loadStudyEvents(), '2026-12-27');
  assert.equal(retStats.day1Rate, 100);
  assert.equal(retStats.day3Rate, null); // insufficient data => null

  const streaks = computeStreaks(loadDailySummaries(), '2026-12-27');
  assert.equal(streaks.currentStreak, 2);
  assert.equal(streaks.longestStreak, 2);

  const cal = buildHeatmapCalendar({ summaries: loadDailySummaries(), todayKey: '2026-12-27', daysCount: 28 });
  assert.equal(cal.cells.length, 28);

  const report = buildWeeklyReport({ subjectDataMap: ALL_DATA, summaries: loadDailySummaries(), now: new Date(2026, 11, 27, 12, 0, 0) });
  assert.ok(report.thisWeek.answered >= 2);
  assert.ok(report.naturalSummary.length > 10);

  const ach = evaluateAchievements(ALL_DATA, d2);
  assert.equal(ach.list.find((a) => a.id === 'first_step').unlocked, true);
  assert.equal(ach.list.find((a) => a.id === 'anti_procrastinator').unlocked, false); // only 1/3 done
});

/* ==================== 10. Extended Planner Edge Cases & Progress Code Roundtrip ==================== */
test('Extended edge cases: fresh user, conflicting exam dates, 100% mastered subject/all-subjects, FEZ/FE1 roundtrip', async () => {
  const { encodeProgressCode, decodeProgressCode, normalizeIncomingPayload } = await import('../src/core/storage.js');

  // 1) Brand-new user with no exam dates set
  installLocalStorageMock();
  const today = new Date(2026, 11, 27, 9, 0, 0);
  const freshPlan = getOrCreateTodayPlan({ subjectDataMap: ALL_DATA, now: today });
  assert.ok(freshPlan.tasks.length > 0, 'Fresh user with no exam dates should still get balanced tasks');

  // 2) Conflicting exam dates (probability & analog both tomorrow)
  installLocalStorageMock();
  const tmrKey = shiftLocalDateKey(getLocalDateKey(today), 1);
  setExamDate('probability', tmrKey);
  setExamDate('analog-electronics', tmrKey);
  const conflictPlan = getOrCreateTodayPlan({ subjectDataMap: ALL_DATA, now: today, forceRegenerate: true });
  const topTwoSubjects = new Set(conflictPlan.tasks.slice(0, 4).map((t) => t.subjectId));
  assert.ok(topTwoSubjects.has('probability') && topTwoSubjects.has('analog-electronics'), 'Both urgent exams must receive tasks');

  // 3) One subject 100% mastered -> excluded cleanly while others continue
  const mgDb = loadSubjectDB('maogai');
  for (const q of maogaiData.questions) {
    mgDb.stats[q.id] = { tries: 3, errors: 0, streak: 3, due: today.getTime() + 86400_000 * 10, lastAt: today.getTime() };
  }
  saveSubjectDB('maogai', mgDb);
  const partialPlan = getOrCreateTodayPlan({ subjectDataMap: ALL_DATA, now: today, forceRegenerate: true });
  assert.ok(partialPlan.excluded.some((e) => e.subjectId === 'maogai'));

  // 4) ALL 4 subjects 100% mastered -> empty tasks with truthful noWorkReason
  for (const [sid, data] of Object.entries(ALL_DATA)) {
    const db = loadSubjectDB(sid);
    for (const q of data.questions) {
      db.stats[q.id] = { tries: 3, errors: 0, streak: 3, due: today.getTime() + 86400_000 * 10, lastAt: today.getTime() };
    }
    saveSubjectDB(sid, db);
  }
  const allDonePlan = getOrCreateTodayPlan({ subjectDataMap: ALL_DATA, now: today, forceRegenerate: true });
  assert.equal(allDonePlan.tasks.length, 0);
  assert.ok(allDonePlan.noWorkReason && allDonePlan.noWorkReason.length > 5);

  // 5) Full FEZ / FE1 progress code encode -> decode -> re-import idempotency
  const bundle = buildTransferBundle(null);
  const code = await encodeProgressCode(bundle);
  assert.ok(/^FE[1Z]\./.test(code));
  const decoded = await decodeProgressCode(code);
  const norm = normalizeIncomingPayload(decoded);
  const { changes, eventsChanged } = previewAndMergeBundle(norm);
  assert.equal(changes.some((c) => c.changed), false, 'Re-importing identical progress code must not show false diffs');
  assert.equal(eventsChanged, false);
});

test('Optoelectronic 48h Probability & Statistics: dataset integrity, 100-pt past papers & stat variants', () => {
  const psData = JSON.parse(
    fs.readFileSync(new URL('../public/data/subjects/probability-statistics.json', import.meta.url), 'utf8')
  );
  assert.equal(psData.chapters.length, 7);
  assert.deepEqual(
    psData.chapters.map((c) => c.code),
    ['第1章', '第2章', '第3章', '第4章', '第6章', '第7章', '第8章']
  );

  // Two 48h past papers each sum to exactly 100 points
  const p2223 = psData.questions.filter((q) => q.paper === '2022-2023-48h-A');
  const p1819 = psData.questions.filter((q) => q.paper === '2018-2019-48h-A');
  assert.equal(p2223.length, 18);
  assert.equal(p2223.reduce((s, q) => s + q.w, 0), 100);
  assert.equal(p1819.length, 19);
  assert.equal(p1819.reduce((s, q) => s + q.w, 0), 100);

  // Ch6-8 exercise counts match 7 + 13 + 8 = 28
  assert.equal(psData.questions.filter((q) => q.paper === 'EX6').length, 7);
  assert.equal(psData.questions.filter((q) => q.paper === 'EX7').length, 13);
  assert.equal(psData.questions.filter((q) => q.paper === 'EX8').length, 8);

  // All 3 new statistics variant generators + 6 probability generators work cleanly
  for (const key of ['mle-param', 'ci-mean-t', 'hyp-test-t', 'bayes', 'func-dist']) {
    const v = generateVariant('probability-statistics', key);
    assert.ok(v && v.blanks.length >= 2 && v.solution.length > 10, `Variant ${key} should generate valid prompt & blanks`);
  }
});

test('Optoelectronic Analog Electronics dataset & 15 parametric variants integrate cleanly', async () => {
  const { listVariantKeys, generateVariant } = await import('../src/core/variantEngine.js');
  const aeoData = JSON.parse(
    fs.readFileSync(new URL('../public/data/subjects/analog-electronics-opto.json', import.meta.url), 'utf8')
  );

  assert.equal(aeoData.id, 'analog-electronics-opto');
  assert.equal(aeoData.chapters.length, 7);
  assert.ok(aeoData.questions.length >= 200);
  assert.ok(aeoData.chapters.every((c) => Array.isArray(c.studySections) && c.studySections.length >= 3));
  assert.ok(aeoData.questions.filter((q) => q.paper === 'SLIDE-EX').length >= 50);

  const optoKeys = listVariantKeys('analog-electronics-opto');
  assert.ok(optoKeys.length >= 15);
  for (const key of optoKeys) {
    const v = generateVariant('analog-electronics-opto', key);
    assert.ok(v && v.title && v.prompt && v.blanks.length >= 1, `opto analog variant ${key} valid`);
  }
});

test('IC Signals & Systems dataset, homework scoping & 8 parametric variants integrate cleanly', async () => {
  const { listVariantKeys, generateVariant } = await import('../src/core/variantEngine.js');
  const { getChapterVariantKeys } = await import('../src/core/chapterDiagnostic.js');
  const ssData = JSON.parse(
    fs.readFileSync(new URL('../public/data/subjects/signals-and-systems.json', import.meta.url), 'utf8')
  );

  assert.equal(ssData.id, 'signals-and-systems');
  assert.equal(ssData.chapters.length, 8);
  assert.deepEqual(
    ssData.chapters.map((c) => c.code),
    ['第1章', '第2章', '第3章', '第4章', '第6章', '第7章', '第8章', '第9章']
  );
  assert.equal(ssData.questions.length, 98);
  assert.equal(ssData.cards.length, 42);
  assert.ok(ssData.chapters.every((c) => Array.isArray(c.studySections) && c.studySections.length >= 2));

  const ssKeys = listVariantKeys('signals-and-systems');
  assert.equal(ssKeys.length, 8);
  for (const key of ssKeys) {
    const v = generateVariant('signals-and-systems', key);
    assert.ok(v && v.title && v.prompt && v.blanks.length >= 2 && v.solution.length > 10, `signals variant ${key} valid`);
  }
  for (const ch of ssData.chapters) {
    const chQs = ssData.questions.filter((q) => q.ch === ch.ch);
    const chVarKeys = getChapterVariantKeys('signals-and-systems', ch, chQs);
    assert.equal(chVarKeys.length, 1, `Chapter ${ch.code} should resolve 1 parametric variant`);
  }
});

test('User identity profile scopes courses by grade + college + major (+ general courses)', async () => {
  const {
    saveUserProfile,
    loadUserProfile,
    clearUserProfile,
    getSelectableMajors,
    getScopedSubjectsForCollege,
    getPlanScopeId
  } = await import('../src/core/userProfile.js');

  // AI & Low-Altitude college exposes all 4 concrete majors
  const selectableIds = getSelectableMajors('ai-low-altitude').map((m) => m.id);
  assert.deepEqual(selectableIds, [
    'electronic-info',
    'optoelectronic-info',
    'artificial-intelligence',
    'integrated-circuit'
  ]);

  // Electronic Info student gets 4 general (maogai, english-translation, english-iv, probability) + 1 EE course (analog)
  const ee = saveUserProfile({ gradeId: 'sophomore-fall', collegeId: 'ai-low-altitude', majorId: 'electronic-info' });
  const eeIds = getScopedSubjectsForCollege('ai-low-altitude', ee).map((s) => s.id).sort();
  assert.deepEqual(eeIds, ['analog-electronics', 'english-iv', 'english-translation', 'maogai', 'probability']);

  // Optoelectronic Info student only takes 48h Prob&Stat (excludes general Probability) + Opto Analog + 3 general courses
  const opto = saveUserProfile({ gradeId: 'sophomore-fall', collegeId: 'ai-low-altitude', majorId: 'optoelectronic-info' });
  const optoIds = getScopedSubjectsForCollege('ai-low-altitude', opto).map((s) => s.id).sort();
  assert.deepEqual(optoIds, [
    'analog-electronics-opto',
    'english-iv',
    'english-translation',
    'maogai',
    'probability-statistics'
  ]);

  // AI student gets the 4 shared general courses; IC student gets 4 general + Signals & Systems
  const ai = saveUserProfile({ gradeId: 'sophomore-fall', collegeId: 'ai-low-altitude', majorId: 'artificial-intelligence' });
  const aiIds = getScopedSubjectsForCollege('ai-low-altitude', ai).map((s) => s.id).sort();
  assert.deepEqual(aiIds, ['english-iv', 'english-translation', 'maogai', 'probability']);

  const ic = saveUserProfile({ gradeId: 'sophomore-fall', collegeId: 'ai-low-altitude', majorId: 'integrated-circuit' });
  const icIds = getScopedSubjectsForCollege('ai-low-altitude', ic).map((s) => s.id).sort();
  assert.deepEqual(icIds, ['english-iv', 'english-translation', 'maogai', 'probability', 'signals-and-systems']);

  const scopeSet = new Set([
    getPlanScopeId('ai-low-altitude', ee),
    getPlanScopeId('ai-low-altitude', opto),
    getPlanScopeId('ai-low-altitude', ai),
    getPlanScopeId('ai-low-altitude', ic)
  ]);
  assert.equal(scopeSet.size, 4);

  // Math & Info student (no major split) gets all 5 Math & Info sophomore courses
  const mi = saveUserProfile({ gradeId: 'sophomore-fall', collegeId: 'math-info', majorId: '' });
  assert.equal(getScopedSubjectsForCollege('math-info', mi).length, 5);
  assert.equal(loadUserProfile().collegeId, 'math-info');

  clearUserProfile();
  assert.equal(loadUserProfile().collegeId, '');
});

test('Sprint Planner: smart advice, ROI ordering, student self-authoring & sync merge', async () => {
  const {
    generateSprintPlan,
    createBlankSprintPlan,
    buildSubjectDiagnostics,
    buildRoiTiers,
    generateSprintAdvice,
    formatCountdown,
    computeSprintProgress,
    toggleSprintItem,
    resetSprintProgress,
    addSprintPhase,
    updateSprintPhase,
    deleteSprintPhase,
    addSprintItem,
    updateSprintItem,
    moveSprintItem,
    deleteSprintItem,
    appendSuggestedTaskToPlan,
    addNoteListItem,
    deleteNoteListItem,
    normalizeSprintPlan
  } = await import('../src/core/sprintPlanner.js');

  const aeData = JSON.parse(
    fs.readFileSync(new URL('../public/data/subjects/analog-electronics.json', import.meta.url), 'utf8')
  );
  const nowMs = new Date(2026, 11, 26, 18, 0, 0).getTime();
  const examDateTime = '2026-12-28T14:00'; // 44 hours away

  const cd = formatCountdown(examDateTime, nowMs);
  assert.equal(cd.valid, true);
  assert.equal(cd.expired, false);
  assert.equal(cd.hoursLeft, 44);

  // Simulate 2 wrong items in ch 1 so diagnostics & advice pick them up
  const mockDb = loadSubjectDB('analog-electronics');
  const ch1Qs = aeData.questions.filter((q) => q.ch === 1);
  mockDb.stats[ch1Qs[0].id] = { tries: 2, errors: 2, streak: 0, due: nowMs - 1000, lastAt: nowMs - 5000 };
  mockDb.stats[ch1Qs[1].id] = { tries: 1, errors: 1, streak: 0, due: nowMs - 1000, lastAt: nowMs - 5000 };

  const diag = buildSubjectDiagnostics({ subjectMeta: { id: 'analog-electronics', name: '模拟电子技术' }, subjectData: aeData, subjectDb: mockDb });
  assert.equal(diag.totalQ, 201);
  assert.equal(diag.wrongCount, 2);

  const plan = generateSprintPlan({
    subjectMeta: { id: 'analog-electronics', name: '模拟电子技术' },
    subjectData: aeData,
    subjectDb: mockDb,
    config: { examDateTime, startDateTime: '2026-12-26T18:00', dailyHours: 7, targetTier: 'high85', baseline: 'review' },
    nowMs
  });
  assert.ok(plan.phases.length >= 3, 'Generated sprint plan should have multiple phases');
  assert.ok(plan.survivalItems.length >= 3);
  assert.ok(plan.skipItems.length >= 2);
  assert.ok(plan.examTimeNote.includes('120'));

  const roi = buildRoiTiers({ diagnostics: diag, config: plan.config });
  assert.equal(roi.length, 4);

  const advice = generateSprintAdvice({ diagnostics: diag, config: plan.config, nowMs });
  assert.equal(advice.urgencyLevel, 'urgent');
  assert.ok(advice.tips.some((t) => t.id === 'adv-wrong'), 'Advice must highlight wrong questions');

  // Student self-authoring flow from blank + appending smart suggestion
  let custom = createBlankSprintPlan({
    subjectMeta: { id: 'analog-electronics', name: '模拟电子技术' },
    subjectData: aeData,
    subjectDb: mockDb,
    config: { examDateTime, dailyHours: 5, targetTier: 'pass60', baseline: 'zero' },
    nowMs
  });
  assert.equal(custom.mode, 'custom');
  custom = addSprintPhase(custom, { badge: '阶段二', title: '考前查漏补缺', goal: '清零错题' });
  assert.equal(custom.phases.length, 2);
  const p2 = custom.phases[1].id;
  custom = updateSprintPhase(custom, p2, { title: '考前错题清零' });
  assert.equal(custom.phases[1].title, '考前错题清零');

  custom = addSprintItem(custom, p2, { time: '09:00-10:00', title: '任务A', detail: '做10题' });
  custom = addSprintItem(custom, p2, { time: '10:00-11:00', title: '任务B', detail: '看错题' });
  assert.equal(custom.phases[1].items.length, 2);

  const itemBId = custom.phases[1].items[1].id;
  custom = moveSprintItem(custom, p2, itemBId, -1);
  assert.equal(custom.phases[1].items[0].id, itemBId);
  custom = updateSprintItem(custom, p2, itemBId, { title: '任务B-修订' });
  assert.equal(custom.phases[1].items[0].title, '任务B-修订');

  custom = toggleSprintItem(custom, p2, itemBId);
  assert.equal(computeSprintProgress(custom).done, 1);
  custom = resetSprintProgress(custom);
  assert.equal(computeSprintProgress(custom).done, 0);

  // Append a smart suggestion directly into student's own plan
  const beforeCnt = computeSprintProgress(custom).total;
  custom = appendSuggestedTaskToPlan(custom, advice.tips[0].suggestedItem);
  assert.equal(computeSprintProgress(custom).total, beforeCnt + 1);

  custom = addNoteListItem(custom, 'survivalItems', { title: '虚短虚断', detail: '$u_+=u_-$' });
  const addedSurv = custom.survivalItems[custom.survivalItems.length - 1];
  assert.equal(addedSurv.title, '虚短虚断');
  custom = deleteNoteListItem(custom, 'survivalItems', addedSurv.id);
  custom = deleteSprintItem(custom, p2, itemBId);
  custom = deleteSprintPhase(custom, p2);
  assert.equal(custom.phases.length, 1);
  assert.ok(normalizeSprintPlan(custom));

  // Verify mergeSubjectDB keeps newer sprintPlan
  const localDb = { ...mockDb, sprintPlan: { ...plan, updatedAt: 1000 } };
  const remoteDb = { ...mockDb, sprintPlan: { ...custom, updatedAt: 2000 } };
  const merged = mergeSubjectDB(localDb, remoteDb);
  assert.equal(merged.sprintPlan.updatedAt, 2000);
  assert.equal(merged.sprintPlan.mode, 'custom');
});

test('Maogai 2023 sprint notes: all 10 chapters carry structured studySections with bold cloze terms', () => {
  const mg = JSON.parse(
    fs.readFileSync(new URL('../public/data/subjects/maogai.json', import.meta.url), 'utf8')
  );
  assert.equal(mg.chapters.length, 10);
  assert.ok(mg.meta.studyGuideNotice && mg.meta.studyGuideNotice.includes('徐涛'));
  let totalSec = 0;
  let totalStrong = 0;
  for (const ch of mg.chapters) {
    assert.ok(Array.isArray(ch.studySections) && ch.studySections.length >= 2, `${ch.code} should have >=2 studySections`);
    for (const sec of ch.studySections) {
      totalSec++;
      assert.ok(sec.id && sec.title && sec.badge && sec.html);
      const strongs = sec.html.match(/<strong>[^<]+<\/strong>/g) || [];
      assert.ok(strongs.length >= 2, `${sec.id} should contain bolded cloze key terms`);
      totalStrong += strongs.length;
    }
  }
  assert.equal(totalSec, 26);
  assert.ok(totalStrong >= 100, 'Maogai sprint notes should provide >=100 clozeable key phrases');
});

test('Cloud API & Worker admin/presence/wiki/reports security and end-to-end flow', async () => {
  const { mergeOfficialAndCloudWiki } = await import('../src/core/cloudApi.js');
  const worker = (await import('../workers/comments-api/src/index.js')).default;

  // 1. Wiki override merge preserves official tips while prioritizing approved cloud updates
  const mergedWiki = mergeOfficialAndCloudWiki(
    {
      teacher: '',
      tips: [{ title: '旧经验', content: 'old' }],
      contributors: ['A'],
      updatedAt: '2026-12-20'
    },
    {
      teacher: '张老师',
      tips: [{ title: '新经验', content: 'new' }],
      contributors: ['B'],
      updatedAt: '2026-12-27'
    }
  );
  assert.equal(mergedWiki.teacher, '张老师');
  assert.equal(mergedWiki.tips.length, 2);
  assert.equal(mergedWiki.tips[0].title, '新经验');
  assert.deepEqual(mergedWiki.contributors, ['B', 'A']);

  // 2. Worker auth guardrail: /admin/overview rejects missing or wrong ADMIN_TOKEN
  const fakeEnv = { ADMIN_TOKEN: 'super-secret-token-123', DB: { prepare: () => { throw new Error('DB should not be called on 401'); } } };
  const unauthRes = await worker.fetch(new Request('https://api.example/admin/overview', { method: 'GET' }), fakeEnv);
  assert.equal(unauthRes.status, 401);

  const wrongRes = await worker.fetch(
    new Request('https://api.example/admin/overview', {
      method: 'GET',
      headers: { Authorization: 'Bearer wrong-token' }
    }),
    fakeEnv
  );
  assert.equal(wrongRes.status, 401);

  // 3. Worker unconfigured ADMIN_TOKEN fails closed with 503
  const noSecretRes = await worker.fetch(new Request('https://api.example/admin/overview', { method: 'GET' }), { DB: fakeEnv.DB });
  assert.equal(noSecretRes.status, 503);

  // 4. Health check responds cleanly
  const healthRes = await worker.fetch(new Request('https://api.example/health', { method: 'GET' }), fakeEnv);
  assert.equal(healthRes.status, 200);
  const healthBody = await healthRes.json();
  assert.equal(healthBody.ok, true);
});


test('Integrated Study Guides: external handbook URLs removed, 5 Math&Info guides embedded safely, kpMarks/chNotes merge', async () => {
  const { SUBJECTS } = await import('../src/subjects/registry.js');
  const { renderGuideHtml } = await import('../src/core/render.js');

  // 1. No external handbookUrl remains in registry or subject JSONs
  for (const s of SUBJECTS) {
    assert.equal(s.handbookUrl, undefined, `${s.id} should not keep external handbookUrl`);
    const data = JSON.parse(
      fs.readFileSync(new URL(`../public/data/subjects/${s.id}.json`, import.meta.url), 'utf8')
    );
    assert.equal(data.meta?.handbookUrl, undefined, `${s.id}.json should not keep external handbookUrl`);
  }

  // 2. All 5 Math & Info subjects have rich integrated studySections without raw <script>
  for (const sid of ['computer-networks', 'linux-os', 'database-principles', 'oop-java', 'csapp']) {
    const data = JSON.parse(
      fs.readFileSync(new URL(`../public/data/subjects/${sid}.json`, import.meta.url), 'utf8')
    );
    const totalSections = data.chapters.reduce((n, ch) => n + (ch.studySections?.length || 0), 0);
    assert.ok(totalSections >= 12, `${sid} should have >=12 integrated studySections, got ${totalSections}`);
    for (const ch of data.chapters) {
      assert.ok((ch.studySections?.length || 0) >= 1, `${sid} ${ch.code} should have at least 1 studySection`);
      for (const sec of ch.studySections) {
        assert.ok(sec.id && sec.title && sec.html.length > 40);
        assert.equal(/<script\b/i.test(sec.html), false, `${sid} ${sec.id} must not contain <script>`);
      }
    }
  }

  // 3. renderGuideHtml protects shell variables inside <code> while rendering math outside <code>
  const html = renderGuideHtml('<p>变量 <code>$1</code> 与 <code>$?</code>，复杂度 $O(\\log n)$</p>');
  assert.ok(html.includes('<code>$1</code>') && html.includes('<code>$?</code>'));
  assert.ok(html.includes('katex'), 'Math outside code should be rendered by KaTeX');

  // 4. kpMarks & chNotes persist and merge cleanly across devices
  const local = { kpMarks: { 'java-ch0-s1': 'review', 'java-ch0-s2': 'done' }, chNotes: { 0: '初记' } };
  const remote = { kpMarks: { 'java-ch0-s1': 'done', 'java-ch1-s1': 'done' }, chNotes: { 0: '更完整的老师划重点笔记', 2: 'switch穿透' } };
  const merged = mergeSubjectDB(local, remote);
  assert.equal(merged.kpMarks['java-ch0-s1'], 'done');
  assert.equal(merged.kpMarks['java-ch0-s2'], 'done');
  assert.equal(merged.kpMarks['java-ch1-s1'], 'done');
  assert.equal(merged.chNotes[0], '更完整的老师划重点笔记');
  assert.equal(merged.chNotes[2], 'switch穿透');
});

test('Analog Electronics: blue-circle ordering, contiguous n, safe rich snippets, bold render & valid variant physics', async () => {
  const { renderRich } = await import('../src/core/render.js');
  const { sortBlueQuestions, truncateRichSnippet } = await import('../src/views/subject/specialAnalog.js');
  const { generateVariant } = await import('../src/core/variantEngine.js');

  const ae = JSON.parse(
    fs.readFileSync(new URL('../public/data/subjects/analog-electronics.json', import.meta.url), 'utf8')
  );

  // 1. All 67 HW-BLUE questions in JSON are already sorted in canonical textbook order
  const hw = ae.questions.filter((q) => q.paper === 'HW-BLUE');
  assert.equal(hw.length, 67);
  const assigned = hw.filter((q) => q.alsoFrom?.includes('本次蓝圈作业'));
  const independent = hw.filter((q) => q.alsoFrom?.includes('第4章自练'));
  assert.deepEqual(ae.chapters.map((c) => assigned.filter((q) => q.ch === c.ch).length), [10, 6, 5, 0, 14, 8, 11, 0]);
  assert.deepEqual(independent.map((q) => q.id), ['ae-hw-14', 'ae-hw-15', 'ae-hw-17', 'ae-hw-18']);
  assert.equal(hw.filter((q) => !q.bluePages).length, 9);
  for (const q of [...assigned, ...independent]) {
    assert.ok(q.bluePages.split('–').every((page) => Number(page) >= 4 && Number(page) <= 43));
  }
  const fet = assigned.find((q) => q.id === 'ae-hw-1-fet');
  assert.equal(fet.o[fet.a[0].charCodeAt(0) - 65], '增大');
  assert.ok(!assigned.some((q) => q.id === 'ae-hw-39'));
  const sortedHw = sortBlueQuestions(hw);
  assert.deepEqual(
    hw.map((q) => q.id),
    sortedHw.map((q) => q.id),
    'HW-BLUE questions in analog-electronics.json must stay in canonical chapter & exercise order'
  );
  for (let i = 1; i < hw.length; i++) {
    assert.ok(hw[i].ch >= hw[i - 1].ch, `HW-BLUE chapter must be non-decreasing at ${hw[i].id}`);
  }

  // 2. Per-type sequence numbers `n` are strictly 1..N without duplicates or gaps
  const byType = new Map();
  for (const q of ae.questions) {
    if (!byType.has(q.t)) byType.set(q.t, []);
    byType.get(q.t).push(q.n);
  }
  for (const [t, ns] of byType.entries()) {
    assert.deepEqual(
      ns,
      ns.map((_, i) => i + 1),
      `Analog Electronics type "${t}" n must be contiguous 1..${ns.length}`
    );
  }

  // 3. No raw <b> HTML tags remain in cards/chapters
  for (const c of ae.cards) {
    for (const f of [c.ask, c.back, c.tip]) {
      assert.equal(/<\/?b>/i.test(f || ''), false, `Card ${c.id} must not contain raw <b> tags`);
    }
  }

  // 4. HANDBOOK_ROUTE covers all 67 HW-BLUE questions
  const specialSrc = fs.readFileSync(new URL('../src/views/subject/specialAnalog.js', import.meta.url), 'utf8');
  const routeIds = new Set([...specialSrc.matchAll(/'(ae-(?:hw|hb)-\d+(?:-[a-z]+)?)'/g)].map((m) => m[1]));
  for (const q of hw) {
    assert.ok(routeIds.has(q.id), `HANDBOOK_ROUTE must include HW-BLUE question ${q.id}`);
  }

  // 5. truncateRichSnippet never leaves unmatched '$' delimiters on any HW-BLUE question
  for (const q of hw) {
    const { text } = truncateRichSnippet(q.q, 120);
    const stripped = text.replace(/\$\$[\s\S]+?\$\$/g, '');
    const singles = (stripped.match(/(?<!\\)\$/g) || []).length;
    assert.equal(singles % 2, 0, `Truncated snippet for ${q.id} must not split inline math: ${text}`);
  }

  // 6. renderRich renders **bold** (including nested math) without touching code blocks
  const rendered = renderRich('结论：**$U_{BE}$ 倍增电路**与**放大区**，代码 `a**b` 不变');
  assert.ok(rendered.includes('<strong>') && rendered.includes('放大区</strong>'));
  assert.ok(rendered.includes('<code class="inlineCode">a**b</code>'));
  assert.equal(rendered.includes('**放大区**'), false);

  // 7. Parametric variants ae-hw-7 (NMOS constant-current) and aeo-s-40 (Rmin < Rmax) are always physically valid
  for (let i = 0; i < 120; i++) {
    const v7 = generateVariant('analog-electronics', 'ae-hw-7');
    const mUds = v7.solution.match(/U_\{DSQ\}=[^=]+=([+-]?\d+(?:\.\d+)?)\\text\{V\}/);
    assert.ok(mUds && Number(mUds[1]) >= 2, `ae-hw-7 U_DSQ must stay safely positive in constant-current region: ${v7.solution}`);

    const v40 = generateVariant('analog-electronics-opto', 'aeo-s-40');
    const rMin = Number(v40.blanks[0].answer);
    const rMax = Number(v40.blanks[1].answer);
    assert.ok(rMin > 0 && rMin < rMax, `aeo-s-40 must satisfy 0 < Rmin (${rMin}) < Rmax (${rMax})`);
  }
});

test('Probability source counts include shared questions and disputed prompts stay self-graded', () => {
  const { meta, questions } = probData;
  for (const { id, label } of meta.sourceFilters.filter((f) => f.id.startsWith('paper:'))) {
    const paper = id.slice(6);
    const matches = questions.filter((q) => q.paper === paper || q.alsoFrom?.includes(paper));
    assert.ok(label.includes('(' + matches.length + '题)'), label);
  }
  const shared = questions.find((q) => q.id === 'prob-hw1-8');
  assert.ok(shared.alsoFrom.includes('SEL-2020-2021-A'));
  const disputed = questions.filter((q) => q.q.includes('原题待核'));
  assert.equal(disputed.length, 2);
  assert.ok(disputed.every((q) => q.warn && q.t === '计算与解答题' && !q.a.length));
});

test('2026 课件指定作业复用题库，按教材题号对应正确章节', () => {
  const { questions, meta } = probData;
  const drills = questions.filter((q) => q.paper === 'COURSE26');
  assert.equal(drills.length, 20);
  const linked = new Set();
  for (const [ch, lesson] of meta.courseReview.entries()) {
    assert.ok(drills.some((q) => q.ch === ch));
    for (const { id, no } of lesson.assigned) {
      if (!id) continue;
      const q = questions.find((x) => x.id === id);
      assert.equal(q.ch, ch);
      if (ch < 4) assert.equal(q.n, no);
      else assert.ok(q.q.includes('习题' + no + '）'));
      linked.add(id);
    }
  }
  assert.equal(linked.size, 43);
});

test('原卷进度排除空卷和选题，同卷只保留最近一次有效交卷的失分题', async () => {
  const { originalPaperProgress } = await import('../src/views/subject/courseProbability.js');
  const Q = probData.questions;
  function report(paper) {
    const items = Q.filter((q) => q.paper === paper);
    return { q: items.map((q) => q.id), marks: Object.fromEntries(items.map((q) => [q.id, q.w])) };
  }
  const recent = report('2025-2026-A');
  const earlier = report('2025-2026-A');
  const blank = report('2024-2025-A');
  for (const id of blank.q) blank.marks[id] = 0;
  const partial = report('2022-2023-A');
  partial.q.pop();
  earlier.marks[earlier.q[1]] = 0;
  recent.marks[recent.q[0]] = 0;
  recent.marks[recent.q.at(-1)] -= 1;
  const history = [blank, partial, recent, earlier, report('COURSE26'), report('2023-2024-A'), report('2023-2024-B')];
  assert.deepEqual(originalPaperProgress(Q, history), {
    papers: ['2025-2026-A', '2023-2024-A', '2023-2024-B'],
    missed: [recent.q[0], recent.q.at(-1)]
  });
});
