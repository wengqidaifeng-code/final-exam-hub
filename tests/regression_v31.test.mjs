import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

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
  setExamDate,
  getExamDate,
  buildTransferBundle,
  previewAndMergeBundle,
  commitMergedBundle
} = await import('../src/core/storage.js');
const {
  generateDailyPlan,
  getOrCreateTodayPlan,
  loadSavedDailyPlan,
  markPlanTaskProgress,
  deferRemainingTasksToTomorrow,
  reconcileExamDateAcrossSavedPlans,
  savePlannerConfig,
  defaultPlannerConfig
} = await import('../src/core/studyPlanner.js');
const {
  recordStudyEvent,
  getScopedDailySummaries,
  getTodaySummaryForSubjects
} = await import('../src/core/studyEvents.js');
const { computeStreaks } = await import('../src/core/learningAnalytics.js');
const { defaultSprintConfig, normalizeSprintPlan, generateSprintPlan } = await import('../src/core/sprintPlanner.js');
const { OUTCOMES } = await import('../src/core/mastery.js');
const { getSubjectsByCollege } = await import('../src/subjects/registry.js');

const probData = JSON.parse(fs.readFileSync(new URL('../public/data/subjects/probability.json', import.meta.url), 'utf8'));
const analogData = JSON.parse(fs.readFileSync(new URL('../public/data/subjects/analog-electronics.json', import.meta.url), 'utf8'));
const maogaiData = JSON.parse(fs.readFileSync(new URL('../public/data/subjects/maogai.json', import.meta.url), 'utf8'));
const engData = JSON.parse(fs.readFileSync(new URL('../public/data/subjects/english-translation.json', import.meta.url), 'utf8'));

const AI_COLLEGE_DATA = {
  maogai: maogaiData,
  'analog-electronics': analogData,
  probability: probData,
  'english-translation': engData
};

test('v3.1 P0 #1: no view calls start(ids, optionsObject) missing index parameter', () => {
  const viewsDir = path.resolve(process.cwd(), 'src/views');
  const offenders = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.js')) {
        const text = fs.readFileSync(full, 'utf8');
        const bad = text.match(/\bstart\([^,\n]+,\s*\{/g);
        if (bad) offenders.push({ file: path.relative(process.cwd(), full), matches: bad });
      }
    }
  }
  walk(viewsDir);
  assert.deepEqual(offenders, [], `Found start(ids, opts) missing index argument: ${JSON.stringify(offenders)}`);
});

test('v3.1 P0 #2: exam date changes reconcile today plan (today, past, tomorrow, clear) & preserve completed work', () => {
  localStorage.clear();
  const day = new Date('2026-12-27T10:00:00+08:00');
  const scopeId = 'ai-low-altitude';

  // Initial plan with no exam date -> maogai gets new_study
  const p1 = getOrCreateTodayPlan({ subjectDataMap: AI_COLLEGE_DATA, now: day, scopeId });
  const maogaiNew = p1.tasks.find((t) => t.subjectId === 'maogai' && t.stage === 'new_study');
  assert.ok(maogaiNew, 'Initial plan should include maogai new_study');

  // Complete 1 item in maogai before changing exam date
  const firstQ = maogaiNew.queueIds[0];
  markPlanTaskProgress({ taskId: maogaiNew.id, subjectId: 'maogai', itemId: firstQ, now: day, scopeId });

  // 1) Set exam date to TODAY -> must remove remaining new_study, preserve completed work, and schedule exam_cram
  setExamDate('maogai', '2026-12-27');
  reconcileExamDateAcrossSavedPlans('maogai', day);
  const pToday = getOrCreateTodayPlan({ subjectDataMap: AI_COLLEGE_DATA, now: day, scopeId });
  assert.equal(
    pToday.tasks.some((t) => t.subjectId === 'maogai' && t.stage === 'new_study' && t.status !== 'done'),
    false,
    'Exam day must not have unfinished new_study tasks'
  );
  const preservedDone = pToday.tasks.find((t) => t.subjectId === 'maogai' && t.status === 'done');
  assert.equal(preservedDone?.doneCount, 1, 'Completed progress must be preserved');

  // 2) Set exam date to PAST (yesterday) -> no unfinished tasks for maogai, listed in excluded
  setExamDate('maogai', '2026-12-26');
  reconcileExamDateAcrossSavedPlans('maogai', day);
  const pPast = getOrCreateTodayPlan({ subjectDataMap: AI_COLLEGE_DATA, now: day, scopeId });
  assert.equal(
    pPast.tasks.some((t) => t.subjectId === 'maogai' && t.status !== 'done'),
    false,
    'Past exam subject must have no unfinished tasks'
  );
  assert.ok(pPast.excluded.some((e) => e.subjectId === 'maogai'), 'Past exam subject must appear in excluded');

  // 3) Set exam date to TOMORROW -> maogai re-enters active plan with non-exam_cram tasks
  setExamDate('maogai', '2026-12-28');
  reconcileExamDateAcrossSavedPlans('maogai', day);
  const pTomorrow = getOrCreateTodayPlan({ subjectDataMap: AI_COLLEGE_DATA, now: day, scopeId });
  assert.ok(
    pTomorrow.tasks.some((t) => t.subjectId === 'maogai' && t.status !== 'done' && t.stage !== 'exam_cram'),
    'Tomorrow exam subject should get normal sprint tasks'
  );

  // 4) Clear exam date -> stays active cleanly
  setExamDate('maogai', '');
  reconcileExamDateAcrossSavedPlans('maogai', day);
  const pCleared = getOrCreateTodayPlan({ subjectDataMap: AI_COLLEGE_DATA, now: day, scopeId });
  assert.equal(getExamDate('maogai'), '');
  assert.ok(pCleared.tasks.some((t) => t.subjectId === 'maogai'));

  // 5) Sprint default exam date is clearly flagged as default until explicitly confirmed
  const defCfg = defaultSprintConfig({ examDate: '', nowMs: day.getTime() });
  assert.equal(defCfg.examDateIsDefault, true);
  const explicitCfg = defaultSprintConfig({ examDate: '2026-12-27', nowMs: day.getTime() });
  assert.equal(explicitCfg.examDateIsDefault, false);
  const sp = normalizeSprintPlan(generateSprintPlan({
    subjectMeta: { id: 'maogai', name: '毛概', shortName: '毛概' },
    subjectData: maogaiData,
    subjectDb: { stats: {}, starred: {} },
    config: defCfg,
    nowMs: day.getTime()
  }));
  assert.equal(sp.config.examDateIsDefault, true);
});

test('v3.1 P0 #3 & P1/P2: deferral never marks completed, deduplicates across consecutive & exam days, enforces budget & new-user copy', () => {
  localStorage.clear();
  const cfg = defaultPlannerConfig();
  cfg.dailyMinutes = 45;
  savePlannerConfig(cfg);

  const day1 = new Date('2026-12-27T10:00:00+08:00');
  const scopeId = 'ai-low-altitude';

  const plan1 = getOrCreateTodayPlan({ subjectDataMap: AI_COLLEGE_DATA, now: day1, scopeId });
  assert.ok(plan1.totalEstMinutes <= 45, `45m budget must not be exceeded (got ${plan1.totalEstMinutes})`);
  assert.equal(
    plan1.tasks.some((t) => String(t.reason || '').includes('已 7 天未复习该科')),
    false,
    'Brand-new user must not see "已 7 天未复习该科"'
  );

  // Defer all remaining tasks
  const def1 = deferRemainingTasksToTomorrow(day1, scopeId);
  assert.equal(def1.plan.allCompleted, false, 'Deferred tasks must NEVER set allCompleted = true');
  assert.ok(def1.deferredCount > 0);

  // Day 2: deferred tasks merged FIRST with ZERO duplicates and strictly within budget
  const day2 = new Date('2026-12-28T10:00:00+08:00');
  const plan2 = getOrCreateTodayPlan({ subjectDataMap: AI_COLLEGE_DATA, now: day2, scopeId });
  const keys2 = plan2.tasks.flatMap((t) => (t.queueIds || []).map((q) => `${t.subjectId}:${q}`));
  assert.equal(keys2.length, new Set(keys2).size, 'Day 2 deferred plan must have zero duplicate items');
  assert.ok(plan2.totalEstMinutes <= 45, `Day 2 estMinutes (${plan2.totalEstMinutes}) must stay within 45m budget`);

  // Defer a second consecutive day across maogai exam day (2026-12-29)
  setExamDate('maogai', '2026-12-29');
  deferRemainingTasksToTomorrow(day2, scopeId);
  const day3 = new Date('2026-12-29T10:00:00+08:00');
  const plan3 = getOrCreateTodayPlan({ subjectDataMap: AI_COLLEGE_DATA, now: day3, scopeId });
  const keys3 = plan3.tasks.flatMap((t) => (t.queueIds || []).map((q) => `${t.subjectId}:${q}`));
  assert.equal(keys3.length, new Set(keys3).size, 'Consecutive day 3 deferral must have zero duplicate items');
  assert.equal(
    plan3.tasks.some((t) => t.subjectId === 'maogai' && t.stage === 'new_study'),
    false,
    'Deferral across exam day must drop maogai new_study'
  );
});

test('v3.1 P0 #4: markPlanTaskProgress strictly validates queue membership (exam question cannot advance paused task)', () => {
  localStorage.clear();
  const day = new Date('2026-12-27T10:00:00+08:00');
  const scopeId = 'ai-low-altitude';
  const plan = getOrCreateTodayPlan({ subjectDataMap: AI_COLLEGE_DATA, now: day, scopeId });
  const maogaiTask = plan.tasks.find((t) => t.subjectId === 'maogai');
  assert.ok(maogaiTask);

  const outsideItem = maogaiData.questions.find((q) => !maogaiTask.queueIds.includes(q.id));
  assert.ok(outsideItem);

  // Even if someone passes taskId or null, an item outside queueIds must NOT increment doneCount
  markPlanTaskProgress({ taskId: maogaiTask.id, subjectId: 'maogai', itemId: outsideItem.id, now: day, scopeId });
  markPlanTaskProgress({ taskId: null, subjectId: 'maogai', itemId: outsideItem.id, now: day, scopeId });
  const afterOutside = loadSavedDailyPlan(scopeId);
  assert.equal(afterOutside.tasks.find((t) => t.id === maogaiTask.id).doneCount, 0);
  assert.equal(afterOutside.extraDoneCount, 2);

  // An item actually in queueIds DOES increment doneCount
  markPlanTaskProgress({ taskId: maogaiTask.id, subjectId: 'maogai', itemId: maogaiTask.queueIds[0], now: day, scopeId });
  const afterInside = loadSavedDailyPlan(scopeId);
  assert.equal(afterInside.tasks.find((t) => t.id === maogaiTask.id).doneCount, 1);
});

test('v3.1 P0 #6 & P1: scoped college plans sync cleanly across devices and college stats stay isolated', () => {
  const day = new Date('2026-12-27T10:00:00+08:00');
  const scopeAI = 'ai-low-altitude';
  const scopeMath = 'math-info';

  // Device A: creates AI college plan and answers question 0
  localStorage.clear();
  const planA = getOrCreateTodayPlan({ subjectDataMap: AI_COLLEGE_DATA, now: day, scopeId: scopeAI });
  const topTaskA = planA.tasks[0];
  const q0 = topTaskA.queueIds[0];
  recordStudyEvent({
    subjectId: topTaskA.subjectId,
    itemId: q0,
    outcome: OUTCOMES.INDEPENDENT_CORRECT,
    durationSec: 15,
    ts: day.getTime()
  });
  markPlanTaskProgress({ taskId: topTaskA.id, subjectId: topTaskA.subjectId, itemId: q0, now: day, scopeId: scopeAI });
  const bundleA = buildTransferBundle(null);

  // Device B: fresh state with same AI college plan (0 done) + answers q1 on Device B + separate math-info plan
  localStorage.clear();
  const planB = getOrCreateTodayPlan({ subjectDataMap: AI_COLLEGE_DATA, now: day, scopeId: scopeAI });
  const q1 = planB.tasks[0].queueIds[1];
  recordStudyEvent({
    subjectId: planB.tasks[0].subjectId,
    itemId: q1,
    outcome: OUTCOMES.INDEPENDENT_CORRECT,
    durationSec: 20,
    ts: day.getTime() + 5000
  });
  markPlanTaskProgress({ taskId: planB.tasks[0].id, subjectId: planB.tasks[0].subjectId, itemId: q1, now: day, scopeId: scopeAI });
  const mathPlan = generateDailyPlan({ subjectDataMap: {}, now: day });
  localStorage.setItem(`feh-daily-plan-v3:${scopeMath}`, JSON.stringify(mathPlan));

  // Merge A -> B
  const preview = previewAndMergeBundle(bundleA);
  assert.equal(preview.eventsChanged, true);
  const res = commitMergedBundle(bundleA, preview.mergedMap, preview.mergedV3);
  assert.equal(res.ok, true);

  const mergedAI = loadSavedDailyPlan(scopeAI);
  assert.equal(mergedAI.tasks[0].doneCount, 2, 'Two-way sync must merge both devices completed items');
  assert.ok(loadSavedDailyPlan(scopeMath), 'Other college plan must not be overwritten');

  // Repeated import produces no diff
  const previewAgain = previewAndMergeBundle(bundleA);
  assert.equal(previewAgain.eventsChanged, false);

  // College-scoped stats isolation: math-info must show 0 answered and 0 streak
  const mathSubjectIds = getSubjectsByCollege('math-info').map((s) => s.id);
  const aiSubjectIds = getSubjectsByCollege('ai-low-altitude').map((s) => s.id);
  const mathToday = getTodaySummaryForSubjects(mathSubjectIds, '2026-12-27');
  const aiToday = getTodaySummaryForSubjects(aiSubjectIds, '2026-12-27');
  assert.equal(mathToday.answered, 0);
  assert.equal(aiToday.answered, 2);
  assert.equal(computeStreaks(getScopedDailySummaries(mathSubjectIds), '2026-12-27').currentStreak, 0);
  assert.equal(computeStreaks(getScopedDailySummaries(aiSubjectIds), '2026-12-27').currentStreak, 1);
});
