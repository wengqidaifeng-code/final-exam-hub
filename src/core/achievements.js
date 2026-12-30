/**
 * Authentic Anti-Cheat Achievements System (P2).
 *
 * Every achievement unlocks strictly from real verified learning outcomes
 * (never from skipping, peeking answers, idling, or repeated blind clicks).
 */
import { SUBJECTS } from '../subjects/registry.js';
import { getLocalDateKey } from './dateUtils.js';
import { safeGetItem, safeSetItem, safeParseJson } from './dataMigration.js';
import { loadDailySummaries, loadStudyEvents } from './studyEvents.js';
import { loadSubjectDB } from './storage/subjectStore.js';
import { getSubjectProgressSummary } from './storage/progressSummary.js';
import { computeStreaks } from './learningAnalytics.js';
import { computeRetentionStats } from './reviewScheduler.js';
import { isMasteredStat } from './mastery.js';

export const ACHIEVEMENTS_KEY = 'feh-achievements-v3';

export const ACHIEVEMENT_DEFS = [
  {
    id: 'first_step',
    name: '第一次出发',
    badge: '启程',
    desc: '完成第 1 次有效学习作答（不含跳过与直接看答案）',
    target: 1,
    unit: '题',
    metric: (m) => m.totalAnswered
  },
  {
    id: 'anti_procrastinator',
    name: '拖延克星',
    badge: '破冰',
    desc: '完成 3 次「5 分钟快速启动」微任务，克服启动阻力',
    target: 3,
    unit: '次',
    metric: (m) => m.quickStartDone
  },
  {
    id: 'error_slayer',
    name: '错题终结者',
    badge: '攻坚',
    desc: '通过跨时段验证真正攻克 10 道历史错题',
    target: 10,
    unit: '题',
    metric: (m) => m.conqueredWrongs
  },
  {
    id: 'memory_master',
    name: '记忆大师',
    badge: '留存',
    desc: '完成至少 10 题闭卷隔日复测且独立复测正确率 ≥ 75%',
    target: 10,
    unit: '题(≥75%)',
    metric: (m) => (m.retentionRate !== null && m.retentionRate >= 75 ? m.retentionSample : Math.min(9, m.retentionSample)),
    check: (m) => m.retentionSample >= 10 && m.retentionRate !== null && m.retentionRate >= 75
  },
  {
    id: 'focus_ace',
    name: '专注达人',
    badge: '心流',
    desc: '累计完成 180 分钟真实有效专注学习（不含挂机/后台时间）',
    target: 180,
    unit: '分钟',
    metric: (m) => m.totalEffectiveMin
  },
  {
    id: 'steady_output',
    name: '稳定输出',
    badge: '自律',
    desc: '连续 5 天完成真实有效学习记录',
    target: 5,
    unit: '天',
    metric: (m) => m.longestStreak
  },
  {
    id: 'variant_solver',
    name: '举一反三',
    badge: '变式',
    desc: '独立算对 5 道改数变式重算题（真正掌握解题方法）',
    target: 5,
    unit: '题',
    metric: (m) => m.variantCorrect
  },
  {
    id: 'chapter_healer',
    name: '查漏补缺',
    badge: '补弱',
    desc: '将一个完整章节的题目提升至 ≥ 75% 稳定掌握',
    target: 1,
    unit: '章',
    metric: (m) => m.healedChapters
  },
  {
    id: 'exam_sprinter',
    name: '考前冲刺',
    badge: '统筹',
    desc: '在同一天内对至少 2 门科目进行有效复习，或完成 1 场全真模拟考试',
    target: 1,
    unit: '次',
    metric: (m) => (m.multiSubjectDay || m.totalExams >= 1 ? 1 : 0)
  },
  {
    id: 'true_mastery',
    name: '全面掌握',
    badge: '精通',
    desc: '累计有 30 道题目达到跨时段严格掌握条件（streak ≥ 3）',
    target: 30,
    unit: '题',
    metric: (m) => m.totalMastered
  },
  {
    id: 'deep_reflector',
    name: '复盘行者',
    badge: '反思',
    desc: '为至少 5 道错题标注错因或写下避坑笔记',
    target: 5,
    unit: '题',
    metric: (m) => m.totalReflected
  },
  {
    id: 'mock_warrior',
    name: '实战模拟家',
    badge: '模考',
    desc: '完成 3 场完整仿真模拟考试并生成失分复盘报告',
    target: 3,
    unit: '场',
    metric: (m) => m.totalExams
  }
];

export function loadAchievementsStore() {
  const raw = safeParseJson(safeGetItem(ACHIEVEMENTS_KEY), null);
  return {
    unlocked: raw?.unlocked && typeof raw.unlocked === 'object' ? { ...raw.unlocked } : {}
  };
}

export function saveAchievementsStore(store) {
  return safeSetItem(ACHIEVEMENTS_KEY, store).ok;
}

export function gatherAchievementMetrics(subjectDataMap = {}, now = Date.now()) {
  const todayKey = getLocalDateKey(now);
  const summaries = loadDailySummaries();
  const events = loadStudyEvents();
  const streaks = computeStreaks(summaries, todayKey);
  const subjectDBs = {};
  for (const s of SUBJECTS) subjectDBs[s.id] = loadSubjectDB(s.id);
  const retStats = computeRetentionStats(events, todayKey, { subjectDBs });

  let totalAnswered = 0;
  let totalEffectiveSec = 0;
  let quickStartDone = 0;
  let variantCorrect = 0;
  let multiSubjectDay = false;

  for (const s of Object.values(summaries)) {
    totalAnswered += s.answered || 0;
    totalEffectiveSec += s.effectiveSec || 0;
    quickStartDone += s.quickStartCompleted || 0;
    variantCorrect += s.variantCorrect || 0;
    const activeSubs = Object.values(s.subjectAnswered || {}).filter((n) => n > 0).length;
    if (activeSubs >= 2) multiSubjectDay = true;
  }

  let conqueredWrongs = 0;
  let totalMastered = 0;
  let totalExams = 0;
  let totalReflected = 0;
  let healedChapters = 0;
  let dbVariantCorrect = 0;

  for (const s of SUBJECTS) {
    const db = subjectDBs[s.id];
    const prog = getSubjectProgressSummary(s.id, subjectDataMap[s.id]?.questions?.length || s.statsHint.questions, now);
    totalMastered += prog.mastered;
    totalExams += (db.history || []).length;
    const reflectedIds = new Set([...Object.keys(db.mistakes || {}), ...Object.keys(db.notes || {})]);
    totalReflected += reflectedIds.size;

    for (const st of Object.values(db.stats || {})) {
      if ((st.errors || 0) > 0 && isMasteredStat(st)) conqueredWrongs++;
    }
    for (const vst of Object.values(db.variantStats || {})) {
      dbVariantCorrect += Number(vst.correct) || 0;
    }

    const data = subjectDataMap[s.id];
    if (data?.chapters?.length && data?.questions?.length) {
      for (const ch of data.chapters) {
        const chQs = data.questions.filter((q) => q.ch === ch.ch);
        if (chQs.length < 3) continue;
        const mCnt = chQs.filter((q) => isMasteredStat(db.stats?.[q.id])).length;
        if (mCnt / chQs.length >= 0.75) healedChapters++;
      }
    }
  }

  return {
    totalAnswered,
    totalEffectiveMin: Math.round(totalEffectiveSec / 60),
    quickStartDone,
    conqueredWrongs,
    retentionSample: retStats.independentRetentionSample,
    retentionRate: retStats.independentRetentionRate,
    longestStreak: streaks.longestStreak,
    currentStreak: streaks.currentStreak,
    variantCorrect: Math.max(variantCorrect, dbVariantCorrect),
    healedChapters,
    multiSubjectDay,
    totalMastered,
    totalReflected,
    totalExams
  };
}

/**
 * Evaluate all achievements against real metrics, persist any newly unlocked ones,
 * and return the full wall + `newlyUnlocked` array.
 */
export function evaluateAchievements(subjectDataMap = {}, now = Date.now()) {
  const store = loadAchievementsStore();
  const metrics = gatherAchievementMetrics(subjectDataMap, now);
  const newlyUnlocked = [];
  let dirty = false;

  const list = ACHIEVEMENT_DEFS.map((def) => {
    const current = Math.max(0, Number(def.metric(metrics)) || 0);
    const passed = def.check ? Boolean(def.check(metrics)) : current >= def.target;
    let unlockedAt = store.unlocked[def.id]?.unlockedAt || null;

    if (passed && !unlockedAt) {
      unlockedAt = now;
      store.unlocked[def.id] = { unlockedAt };
      newlyUnlocked.push({ ...def, unlockedAt });
      dirty = true;
    }

    const progressPct = unlockedAt ? 100 : Math.min(99, Math.round((Math.min(current, def.target) / def.target) * 100));

    return {
      ...def,
      current,
      unlocked: Boolean(unlockedAt),
      unlockedAt,
      progressPct
    };
  });

  if (dirty) saveAchievementsStore(store);

  return {
    list,
    unlockedCount: list.filter((a) => a.unlocked).length,
    totalCount: list.length,
    newlyUnlocked,
    metrics
  };
}
