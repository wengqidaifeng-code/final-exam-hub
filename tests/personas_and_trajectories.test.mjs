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
    },
    dump() {
      return new Map(store);
    },
    restore(snap) {
      store.clear();
      for (const [k, v] of snap.entries()) store.set(k, v);
    }
  };
}

globalThis.localStorage = createMemoryStorage();

const { getLocalDateKey, shiftLocalDateKey, daysUntil } = await import('../src/core/dateUtils.js');
const {
  OUTCOMES,
  applyOutcomeToStat,
  isMasteredStat,
  applyVariantOutcome,
  STREAK_COOLDOWN_MS
} = await import('../src/core/mastery.js');
const {
  loadSubjectDB,
  saveSubjectDB,
  setExamDate,
  buildTransferBundle,
  encodeProgressCode,
  decodeProgressCode,
  normalizeIncomingPayload,
  previewAndMergeBundle,
  commitMergedBundle
} = await import('../src/core/storage.js');
const {
  recordStudyEvent,
  replaceStudyEventOutcome,
  recordQuickStartCompletion,
  recordFocusChunk,
  loadStudyEvents,
  loadDailySummaries,
  getTodaySummary
} = await import('../src/core/studyEvents.js');
const { buildRetentionQueue, computeRetentionStats } = await import('../src/core/reviewScheduler.js');
const {
  getOrCreateTodayPlan,
  markPlanTaskProgress,
  loadPlannerConfig,
  savePlannerConfig,
  buildQuickStartTask
} = await import('../src/core/studyPlanner.js');
const { createSessionRecord, recordOutcomeInLedger, replaceOutcomeInLedger } = await import('../src/core/studySession.js');
const {
  saveQuestionMistake,
  getMistakeRecommendation,
  buildKnowledgeMap
} = await import('../src/core/mistakeAnalysis.js');
const {
  isAuthenticStudyDay,
  computeStreaks,
  buildHeatmapCalendar,
  buildWeeklyReport
} = await import('../src/core/learningAnalytics.js');
const { evaluateAchievements } = await import('../src/core/achievements.js');

const ALL_DATA = {
  probability: JSON.parse(fs.readFileSync(new URL('../public/data/subjects/probability.json', import.meta.url), 'utf8')),
  'analog-electronics': JSON.parse(fs.readFileSync(new URL('../public/data/subjects/analog-electronics.json', import.meta.url), 'utf8')),
  maogai: JSON.parse(fs.readFileSync(new URL('../public/data/subjects/maogai.json', import.meta.url), 'utf8')),
  'english-translation': JSON.parse(fs.readFileSync(new URL('../public/data/subjects/english-translation.json', import.meta.url), 'utf8'))
};

function resetEnv() {
  globalThis.localStorage = createMemoryStorage();
}

function makeDate(y, m, d, hh = 10, mm = 0) {
  return new Date(y, m - 1, d, hh, mm, 0);
}

/* ==================== PERSONA 1: 刚开始复习的学生 ==================== */
test('Persona 1 (Brand-new student): clean plan, no fake metrics, full Quick-5', () => {
  resetEnv();
  const now = makeDate(2026, 12, 27);
  const plan = getOrCreateTodayPlan({ subjectDataMap: ALL_DATA, now });
  assert.ok(plan.tasks.length >= 2, 'Should produce concrete initial tasks');
  assert.equal(plan.allCompleted, false);

  const ret = computeRetentionStats(loadStudyEvents(), getLocalDateKey(now));
  assert.equal(ret.day1Rate, null);
  assert.equal(ret.day3Rate, null);
  assert.equal(ret.day7Rate, null);

  const streaks = computeStreaks(loadDailySummaries(), getLocalDateKey(now));
  assert.equal(streaks.currentStreak, 0);
  assert.equal(streaks.studyDayIndex, 1);

  const ach = evaluateAchievements(ALL_DATA, now.getTime());
  assert.equal(ach.unlockedCount, 0);

  const q5 = buildQuickStartTask({ subjectDataMap: ALL_DATA, now });
  assert.equal(q5.queueIds.length, 5, 'Quick-5 should supply a full 5-item low-friction batch');
});

/* ==================== PERSONA 2, 3, 4, 5: 距考 14天 / 3天 / 明天 / 今天 ==================== */
test('Personas 2-5 (14d / 3d / 1d / 0d exam timelines): priority, SRS compression & exam-day behavior', () => {
  resetEnv();
  const now = makeDate(2026, 12, 27, 15, 0);
  const todayKey = getLocalDateKey(now);

  // Persona 2: 14 days out -> normal SRS interval (~1d first correct), balanced plan
  setExamDate('maogai', shiftLocalDateKey(todayKey, 14));
  const r14 = applyOutcomeToStat({}, OUTCOMES.INDEPENDENT_CORRECT, 14, { now: now.getTime() });
  const gap14Hours = (r14.stat.due - now.getTime()) / 3600_000;
  assert.ok(gap14Hours >= 23 && gap14Hours <= 25, `14d exam first correct should be ~24h, got ${gap14Hours}h`);

  // Persona 3: 3 days out -> urgency dominates priority, SRS compressed to <= 1.0d
  setExamDate('probability', shiftLocalDateKey(todayKey, 3));
  const r3 = applyOutcomeToStat({}, OUTCOMES.INDEPENDENT_CORRECT, 3, { now: now.getTime() });
  const gap3Hours = (r3.stat.due - now.getTime()) / 3600_000;
  assert.ok(gap3Hours <= 24, `3d exam unmastered interval must compress <= 24h, got ${gap3Hours}h`);

  const plan3 = getOrCreateTodayPlan({ subjectDataMap: ALL_DATA, now, forceRegenerate: true });
  assert.equal(plan3.tasks[0].subjectId, 'probability');
  assert.ok(plan3.tasks[0].reason.includes('3 天'));

  // Persona 4: Tomorrow (1 day out) -> SRS compressed to <= 9 hours (~0.35d) + flashcards scheduled
  setExamDate('analog-electronics', shiftLocalDateKey(todayKey, 1));
  const r1 = applyOutcomeToStat({}, OUTCOMES.INDEPENDENT_CORRECT, 1, { now: now.getTime() });
  const gap1Hours = (r1.stat.due - now.getTime()) / 3600_000;
  assert.ok(gap1Hours <= 9, `1d exam unmastered interval must compress <= 9h, got ${gap1Hours}h`);
  const plan1 = getOrCreateTodayPlan({ subjectDataMap: ALL_DATA, now, forceRegenerate: true });
  assert.equal(plan1.tasks[0].subjectId, 'analog-electronics');
  assert.ok(plan1.tasks.some((t) => t.subjectId === 'analog-electronics' && t.stage === 'card_review'));

  // Persona 5: Exam TODAY (0 days out) even for a brand-new student with 0 wrong items
  resetEnv();
  setExamDate('english-translation', todayKey);
  assert.equal(daysUntil(todayKey, makeDate(2026, 12, 27, 23, 59)), 0);
  const plan0 = getOrCreateTodayPlan({ subjectDataMap: ALL_DATA, now, forceRegenerate: true });
  assert.equal(plan0.tasks.some((t) => t.subjectId === 'english-translation' && t.stage === 'new_study'), false);
  assert.equal(plan0.tasks.some((t) => t.subjectId === 'english-translation' && t.stage === 'exam_cram'), true);
});

/* ==================== PERSONA 6: 已完成大部分题库的学生 (85%+ Mastered) ==================== */
test('Persona 6 (85%+ mastered student): never re-queues mastered items, fixed goal completes cleanly', () => {
  resetEnv();
  const now = makeDate(2026, 12, 27);
  const db = loadSubjectDB('english-translation');
  const qs = ALL_DATA['english-translation'].questions;
  const masteredIds = new Set();

  // Master first 90% of questions with future due
  for (let i = 0; i < Math.floor(qs.length * 0.9); i++) {
    masteredIds.add(qs[i].id);
    db.stats[qs[i].id] = {
      tries: 3,
      errors: 0,
      streak: 3,
      indTries: 3,
      indCorrect: 3,
      due: now.getTime() + 86400_000 * 7,
      lastAt: now.getTime() - 3600_000,
      lastOkAt: now.getTime() - 3600_000,
      lastOutcome: OUTCOMES.INDEPENDENT_CORRECT
    };
  }
  saveSubjectDB('english-translation', db);

  // Focus only on English to inspect exact queue
  const cfg = loadPlannerConfig();
  for (const sid of Object.keys(cfg.subjects)) cfg.subjects[sid].enabled = sid === 'english-translation';
  savePlannerConfig(cfg);

  const plan = getOrCreateTodayPlan({ subjectDataMap: ALL_DATA, now, forceRegenerate: true });
  for (const t of plan.tasks) {
    if (t.isCardTask) continue;
    for (const id of t.queueIds) {
      assert.equal(masteredIds.has(id), false, `Already mastered item ${id} must not be re-scheduled`);
    }
  }

  // Complete all tasks in today's plan -> allCompleted becomes true and stays true on reload
  for (const t of plan.tasks) {
    for (const id of t.queueIds) {
      markPlanTaskProgress({ taskId: t.id, subjectId: t.subjectId, itemId: id, isCard: t.isCardTask, now });
    }
  }
  const reloaded = getOrCreateTodayPlan({ subjectDataMap: ALL_DATA, now });
  assert.equal(reloaded.allCompleted, true);
});

/* ==================== PERSONA 7: 基础薄弱且经常答错的学生 ==================== */
test('Persona 7 (Weak foundation): mistake reasons drive targeted recommendations & knowledge map ranks weak first', () => {
  resetEnv();
  const now = makeDate(2026, 12, 27);
  const aeQs = ALL_DATA['analog-electronics'].questions;
  const db = loadSubjectDB('analog-electronics');

  // Fail 5 Ch1 questions including ae-hw-1 (has variant generator)
  const ch0Qs = aeQs.filter((q) => q.ch === 0).slice(0, 5);
  for (const q of ch0Qs) {
    const r = applyOutcomeToStat({}, OUTCOMES.INDEPENDENT_WRONG, 7, { now: now.getTime() - 3600_000 });
    db.stats[q.id] = r.stat;
    recordStudyEvent({
      subjectId: 'analog-electronics',
      itemId: q.id,
      chapter: q.ch,
      outcome: OUTCOMES.INDEPENDENT_WRONG,
      mistakeReason: q.id === 'ae-hw-1' ? 'calculation' : 'formula',
      durationSec: 40,
      ts: now.getTime() - 3600_000
    });
  }
  saveSubjectDB('analog-electronics', db);

  saveQuestionMistake('analog-electronics', 'ae-hw-1', 'calculation', '单位 mA/uA 换算错');
  saveQuestionMistake('analog-electronics', ch0Qs[1].id, 'formula', '忘记 r_be 公式');

  const recCalc = getMistakeRecommendation('analog-electronics', aeQs.find((q) => q.id === 'ae-hw-1'), 'calculation');
  assert.equal(recCalc.targetAction, 'variant');

  const recForm = getMistakeRecommendation('analog-electronics', ch0Qs[1], 'formula');
  assert.equal(recForm.targetAction, 'cards');

  const km = buildKnowledgeMap(ALL_DATA, { subjectId: 'analog-electronics', masteryFilter: 'weak' });
  assert.ok(km.length > 0);
  assert.equal(km[0].chapterIndex, 0, 'Weakest chapter with 5 errors must rank first');
  assert.equal(km[0].errorCount, 5);
});

/* ==================== PERSONA 8: 拖延且每天仅 15 分钟 + 反作弊验证 ==================== */
test('Persona 8 (15-min procrastinator & anti-cheat): 15m budget focuses 1 subject; skips/reveals/idle cannot fake progress or achievements', () => {
  resetEnv();
  const now = makeDate(2026, 12, 27);
  const todayKey = getLocalDateKey(now);

  const cfg = loadPlannerConfig();
  cfg.dailyMinutes = 15;
  savePlannerConfig(cfg);

  const plan = getOrCreateTodayPlan({ subjectDataMap: ALL_DATA, now, forceRegenerate: true });
  const uniqueSubs = new Set(plan.tasks.map((t) => t.subjectId));
  assert.equal(uniqueSubs.size, 1, '15-min budget must focus on 1 subject to prevent overwhelm');

  // Attempt to cheat: skip 20 questions + idle 300s and reveal 10 answers without submitting
  for (let i = 0; i < 20; i++) {
    recordStudyEvent({ subjectId: 'maogai', itemId: `skip-${i}`, outcome: OUTCOMES.SKIPPED, durationSec: 0, ts: now.getTime() + i });
  }
  for (let i = 0; i < 10; i++) {
    recordStudyEvent({ subjectId: 'maogai', itemId: `rev-${i}`, outcome: OUTCOMES.REVEALED_ONLY, durationSec: 300, ts: now.getTime() + 100 + i });
  }

  const sum = getTodaySummary(todayKey);
  assert.equal(sum.answered, 0);
  assert.equal(sum.effectiveSec, 0, 'REVEALED_ONLY idle time must NEVER count as effectiveSec');
  assert.equal(isAuthenticStudyDay(sum), false, 'Skips + answer peeks must NOT qualify as a valid study day');
  assert.equal(evaluateAchievements(ALL_DATA, now.getTime()).unlockedCount, 0);

  // Test Defect #1 Fix: Independent correct reclassified to "蒙对了" leaves ZERO ghost independentCorrect
  const sess = createSessionRecord({ subjectId: 'maogai', queue: ['q-1'] });
  const evRes = recordStudyEvent({
    subjectId: 'maogai',
    itemId: 'q-1',
    outcome: OUTCOMES.INDEPENDENT_CORRECT,
    durationSec: 25,
    ts: now.getTime() + 500
  });
  recordOutcomeInLedger(sess.ledger, { outcome: OUTCOMES.INDEPENDENT_CORRECT, subjectId: 'maogai', itemId: 'q-1', durationSec: 25 });
  replaceStudyEventOutcome(evRes.event.id, OUTCOMES.GUESSED_CORRECT);
  replaceOutcomeInLedger(sess.ledger, {
    prevOutcome: OUTCOMES.INDEPENDENT_CORRECT,
    nextOutcome: OUTCOMES.GUESSED_CORRECT,
    subjectId: 'maogai',
    itemId: 'q-1'
  });

  const sumAfter = getTodaySummary(todayKey);
  assert.equal(sumAfter.answered, 1, 'Reclassification must not double-count answered');
  assert.equal(sumAfter.independentCorrect, 0, 'Ghost independentCorrect must be removed');
  assert.equal(sumAfter.guessed, 1);
  assert.equal(sess.ledger.answered, 1);
  assert.equal(sess.ledger.independentCorrect, 0);
  assert.equal(sess.ledger.guessed, 1);

  // Completing 3 Quick-5 runs unlocks anti_procrastinator
  recordQuickStartCompletion('maogai', now.getTime() + 1000);
  recordQuickStartCompletion('maogai', now.getTime() + 2000);
  recordQuickStartCompletion('maogai', now.getTime() + 3000);
  const achAfter = evaluateAchievements(ALL_DATA, now.getTime() + 4000);
  assert.equal(achAfter.list.find((a) => a.id === 'anti_procrastinator').unlocked, true);
});

/* ==================== PERSONA 9: 手机 + 电脑双端同时学习同步 ==================== */
test('Persona 9 (Phone + PC dual-device sync): lossless same-day plan merge, newer wrong wins, un-star/notes/variants/exam draft preserved', async () => {
  const today = makeDate(2026, 12, 27, 10, 0);
  const tEarly = today.getTime();
  const tLate = tEarly + 3600_000;

  // Device A (Phone)
  const phoneLS = createMemoryStorage();
  globalThis.localStorage = phoneLS;
  const phonePlan = getOrCreateTodayPlan({ subjectDataMap: ALL_DATA, now: today });
  const tA = phonePlan.tasks[0];
  markPlanTaskProgress({ taskId: tA.id, subjectId: tA.subjectId, itemId: tA.queueIds[0], now: today });

  const phoneProb = loadSubjectDB('probability');
  const qId1 = ALL_DATA.probability.questions[0].id;
  const qId2 = ALL_DATA.probability.questions[1].id;
  const qId3 = ALL_DATA.probability.questions[2].id;
  phoneProb.stats[qId1] = applyOutcomeToStat({}, OUTCOMES.INDEPENDENT_WRONG, 5, { now: tLate }).stat;
  phoneProb.starredMeta[qId2] = { val: false, updatedAt: tLate };
  phoneProb.noteMeta[qId3] = { text: '新短笔记', updatedAt: tLate };
  phoneProb.notes[qId3] = '新短笔记';
  phoneProb.variantStats['bayes'] = applyVariantOutcome({}, true, tLate);
  saveSubjectDB('probability', phoneProb);
  recordStudyEvent({ subjectId: 'probability', itemId: qId1, outcome: OUTCOMES.INDEPENDENT_WRONG, durationSec: 30, ts: tLate });
  const phoneCode = await encodeProgressCode(buildTransferBundle(null));

  // Device B (PC)
  const pcLS = createMemoryStorage();
  globalThis.localStorage = pcLS;
  const pcPlan = getOrCreateTodayPlan({ subjectDataMap: ALL_DATA, now: today });
  const tB = pcPlan.tasks[1] || pcPlan.tasks[0];
  markPlanTaskProgress({ taskId: tB.id, subjectId: tB.subjectId, itemId: tB.queueIds[0], now: today });

  const pcProb = loadSubjectDB('probability');
  pcProb.stats[qId1] = applyOutcomeToStat({}, OUTCOMES.INDEPENDENT_CORRECT, 5, { now: tEarly }).stat; // older right with larger due!
  pcProb.starred[qId2] = true;
  pcProb.starredMeta[qId2] = { val: true, updatedAt: tEarly };
  pcProb.notes[qId3] = '旧的很长的笔记内容需要被更新掉';
  pcProb.noteMeta[qId3] = { text: '旧的很长的笔记内容需要被更新掉', updatedAt: tEarly };
  pcProb.exam = { title: 'PC 未交卷概率模考', q: [qId1], a: { [qId1]: ['A'] } };
  saveSubjectDB('probability', pcProb);

  // Merge Phone into PC
  const decoded = await decodeProgressCode(phoneCode);
  const bundle = normalizeIncomingPayload(decoded);
  const { mergedMap, mergedV3 } = previewAndMergeBundle(bundle);
  const commit = commitMergedBundle(bundle, mergedMap, mergedV3);
  assert.equal(commit.ok, true);

  const afterProb = loadSubjectDB('probability');
  assert.equal(afterProb.stats[qId1].streak, 0, 'Newer Phone wrong answer must NOT be lost to older PC due');
  assert.equal(afterProb.starred[qId2], undefined, 'Phone un-star must propagate');
  assert.equal(afterProb.notes[qId3], '新短笔记', 'Phone newer shorter note must win');
  assert.equal(afterProb.variantStats['bayes'].correct, 1);
  assert.equal(afterProb.exam?.title, 'PC 未交卷概率模考', 'PC unfinished exam draft preserved');

  // Same-day plan preserves BOTH Device A and Device B completed tasks!
  const mergedPlan = getOrCreateTodayPlan({ subjectDataMap: ALL_DATA, now: today });
  const mergedTA = mergedPlan.tasks.find((t) => t.id === tA.id);
  const mergedTB = mergedPlan.tasks.find((t) => t.id === tB.id);
  assert.ok(mergedTA.doneCount >= 1 && mergedTB.doneCount >= 1, 'Same-day progress from both Phone and PC must be preserved');

  // Re-importing same Phone code produces ZERO duplicate events
  const evCountBefore = loadStudyEvents().length;
  const second = previewAndMergeBundle(normalizeIncomingPayload(await decodeProgressCode(phoneCode)));
  commitMergedBundle(normalizeIncomingPayload(await decodeProgressCode(phoneCode)), second.mergedMap, second.mergedV3);
  assert.equal(loadStudyEvents().length, evCountBefore);
});

/* ==================== 7 / 14 / 30-DAY CONTINUOUS TRAJECTORY (CROSS-YEAR) ==================== */
test('7 / 14 / 30-day continuous simulation across year boundary (2026-12-10 -> 2027-01-08)', () => {
  resetEnv();
  const startDateKey = '2026-12-10';
  // Maogai exam on Day 15 (2026-12-24), Probability on Day 28 (2027-01-06)
  setExamDate('maogai', '2026-12-24');
  setExamDate('probability', '2027-01-06');

  const probQs = ALL_DATA.probability.questions;
  const mgQs = ALL_DATA.maogai.questions;
  const checkpoints = {};

  for (let day = 0; day < 30; day++) {
    const dk = shiftLocalDateKey(startDateKey, day);
    const [y, m, d] = dk.split('-').map(Number);
    const now = makeDate(y, m, d, 19, 0);
    const ts = now.getTime();

    // Generate today's plan
    const plan = getOrCreateTodayPlan({ subjectDataMap: ALL_DATA, now });

    // 1. Run pending retention review (if any) -> verifies retention truly impacts daily schedule
    const retTask = plan.tasks.find((t) => t.stage === 'retention');
    if (retTask) {
      for (const qi of retTask.queueItems || []) {
        const db = loadSubjectDB(qi.subjectId);
        const daysLeft = daysUntil(qi.subjectId === 'maogai' ? '2026-12-24' : '2027-01-06', now);
        const res = applyOutcomeToStat(db.stats[qi.itemId], OUTCOMES.INDEPENDENT_CORRECT, daysLeft, { now: ts });
        db.stats[qi.itemId] = res.stat;
        saveSubjectDB(qi.subjectId, db);
        recordStudyEvent({
          subjectId: qi.subjectId,
          itemId: qi.itemId,
          outcome: OUTCOMES.INDEPENDENT_CORRECT,
          isRetention: true,
          durationSec: 45,
          ts: ts + 1000
        });
        markPlanTaskProgress({ taskId: retTask.id, subjectId: qi.subjectId, itemId: qi.itemId, now });
      }
    }

    // 2. Daily practice: answer 2 Probability questions + 1 Maogai question (until Maogai ends)
    const pQ = probQs[day % probQs.length];
    const pDb = loadSubjectDB('probability');
    const pOutcome = day < 7 && day % 2 === 0 ? OUTCOMES.INDEPENDENT_WRONG : OUTCOMES.INDEPENDENT_CORRECT;
    const pRes = applyOutcomeToStat(pDb.stats[pQ.id], pOutcome, daysUntil('2027-01-06', now), { now: ts + 5000 });
    pDb.stats[pQ.id] = pRes.stat;
    if (pOutcome === OUTCOMES.INDEPENDENT_WRONG) {
      saveQuestionMistake('probability', pQ.id, 'method', '公式选错');
    }
    saveSubjectDB('probability', pDb);
    recordStudyEvent({
      subjectId: 'probability',
      itemId: pQ.id,
      outcome: pOutcome,
      mistakeReason: pOutcome === OUTCOMES.INDEPENDENT_WRONG ? 'method' : null,
      durationSec: 60,
      ts: ts + 5000
    });

    // Also do a variant drill every 3rd day & focus chunk (12 min/day -> 360 min over 30 days)
    if (day % 3 === 0) {
      const pdb2 = loadSubjectDB('probability');
      pdb2.variantStats['bayes'] = applyVariantOutcome(pdb2.variantStats['bayes'], true, ts + 8000);
      saveSubjectDB('probability', pdb2);
      recordStudyEvent({ subjectId: 'probability', itemId: 'bayes', itemType: 'variant', isVariant: true, outcome: OUTCOMES.INDEPENDENT_CORRECT, durationSec: 50, ts: ts + 8000 });
    }
    recordFocusChunk({ subjectId: 'probability', effectiveSec: 720, staySec: 780, ts: ts + 10000 });

    if (daysUntil('2026-12-24', now) >= 0) {
      const mQ = mgQs[day % mgQs.length];
      const mDb = loadSubjectDB('maogai');
      const mRes = applyOutcomeToStat(mDb.stats[mQ.id], OUTCOMES.INDEPENDENT_CORRECT, daysUntil('2026-12-24', now), { now: ts + 12000 });
      mDb.stats[mQ.id] = mRes.stat;
      saveSubjectDB('maogai', mDb);
      recordStudyEvent({ subjectId: 'maogai', itemId: mQ.id, outcome: OUTCOMES.INDEPENDENT_CORRECT, durationSec: 30, ts: ts + 12000 });
    }

    if (day === 6 || day === 10 || day === 13 || day === 29) {
      const sums = loadDailySummaries();
      const evs = loadStudyEvents();
      const subjectDBs = Object.fromEntries(Object.keys(ALL_DATA).map((id) => [id, loadSubjectDB(id)]));
      checkpoints[day + 1] = {
        dateKey: dk,
        plan,
        streaks: computeStreaks(sums, dk),
        retStats: computeRetentionStats(evs, dk, { subjectDBs }),
        weekly: buildWeeklyReport({ subjectDataMap: ALL_DATA, summaries: sums, now }),
        cal: buildHeatmapCalendar({ summaries: sums, todayKey: dk, daysCount: 35 }),
        ach: evaluateAchievements(ALL_DATA, ts + 15000)
      };
    }
  }

  // Day 7 checks (2026-12-16 is Wednesday -> 3 study days so far in ISO week Mon Dec 14..Sun Dec 20)
  assert.equal(checkpoints[7].streaks.currentStreak, 7);
  assert.equal(checkpoints[7].ach.list.find((a) => a.id === 'steady_output').unlocked, true);
  assert.ok(checkpoints[7].retStats.day1Rate !== null && checkpoints[7].retStats.day1Rate >= 80);
  assert.equal(checkpoints[7].weekly.thisWeek.studyDays, 3);
  // Day 11 checks (2026-12-20 is Sunday -> full 7/7 ISO calendar week!)
  assert.equal(checkpoints[11].weekly.thisWeek.studyDays, 7);

  // Day 14 checks
  assert.equal(checkpoints[14].streaks.currentStreak, 14);
  assert.equal(checkpoints[14].ach.list.find((a) => a.id === 'variant_solver').unlocked, true); // 5 variants done by day 13
  assert.ok(checkpoints[14].ach.list.find((a) => a.id === 'memory_master').unlocked, 'Memory master unlocks after >=10 high-accuracy retention items');

  // Day 30 checks (2027-01-08: crossed year-end AND both Maogai 12-24 & Probability 01-06 have ended!)
  assert.equal(checkpoints[30].dateKey, '2027-01-08');
  assert.equal(checkpoints[30].streaks.currentStreak, 30);
  assert.equal(checkpoints[30].streaks.longestStreak, 30);
  assert.equal(checkpoints[30].ach.list.find((a) => a.id === 'focus_ace').unlocked, true); // 30 * 12 = 360 min >= 180 min
  assert.ok(checkpoints[30].plan.excluded.some((e) => e.subjectId === 'maogai'), 'Ended Maogai exited auto-plan');
  assert.ok(checkpoints[30].plan.excluded.some((e) => e.subjectId === 'probability'), 'Ended Probability exited auto-plan');
  assert.equal(checkpoints[30].cal.cells.some((c) => c.dateKey === '2026-12-31' && c.level > 0), true);
  assert.equal(checkpoints[30].cal.cells.some((c) => c.dateKey === '2027-01-01' && c.level > 0), true);
});
