/**
 * Learning Analytics, Study Calendar Heatmap, Authentic Streaks & Weekly Report (P2).
 *
 * Strictly grounded in real recorded events and daily summaries — zero fabricated data.
 */
import { SUBJECTS, getSubjectMeta } from '../subjects/registry.js';
import { getLocalDateKey, getDayRangeKeys, getWeekRangeKeys, shiftLocalDateKey, daysUntil } from './dateUtils.js';
import { loadDailySummaries, emptyDailySummary } from './studyEvents.js';
import { loadSubjectDB, getExamDate } from './storage/subjectStore.js';
import { getSubjectProgressSummary } from './storage/progressSummary.js';
import { getMistakeReasonMeta, buildKnowledgeMap } from './mistakeAnalysis.js';
import { loadPlannerConfig } from './studyPlanner.js';

/**
 * A day counts as a valid study day ONLY if the user completed >= 1 authentic answered item
 * OR accumulated >= 3 minutes (180s) of real effective focus time.
 * Skipping questions or peeking answers alone does NOT qualify.
 */
export function isAuthenticStudyDay(sum) {
  if (!sum) return false;
  return (sum.answered || 0) >= 1 || (sum.effectiveSec || 0) >= 180;
}

export function computeStreaks(summaries = loadDailySummaries(), todayKey = getLocalDateKey()) {
  const validDates = Object.entries(summaries)
    .filter(([, s]) => isAuthenticStudyDay(s))
    .map(([dk]) => dk)
    .sort();

  const totalStudyDays = validDates.length;
  if (!validDates.length) {
    return {
      totalStudyDays: 0,
      studyDayIndex: 1,
      currentStreak: 0,
      longestStreak: 0,
      studiedToday: false
    };
  }

  const validSet = new Set(validDates);
  const studiedToday = validSet.has(todayKey);

  // Current streak: count backwards from today (or yesterday if not studied yet today)
  let currentStreak = 0;
  let cursor = studiedToday ? todayKey : shiftLocalDateKey(todayKey, -1);
  while (validSet.has(cursor)) {
    currentStreak++;
    cursor = shiftLocalDateKey(cursor, -1);
  }

  // Longest historical streak
  let longestStreak = 0;
  let run = 0;
  let prev = null;
  for (const dk of validDates) {
    if (prev && shiftLocalDateKey(prev, 1) === dk) {
      run++;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prev = dk;
  }

  return {
    totalStudyDays,
    studyDayIndex: studiedToday ? totalStudyDays : totalStudyDays + 1,
    currentStreak,
    longestStreak,
    studiedToday
  };
}

/**
 * Build GitHub-style contribution heatmap cells for the last `daysCount` days (default 112 = 16 weeks).
 */
export function buildHeatmapCalendar({ summaries = loadDailySummaries(), todayKey = getLocalDateKey(), daysCount = 112, dailyBudgetMin = 45 } = {}) {
  const keys = getDayRangeKeys(todayKey, daysCount);
  const cells = keys.map((dk) => {
    const raw = summaries[dk] || emptyDailySummary(dk);
    const effMin = Math.round((raw.effectiveSec || 0) / 60);
    const answered = raw.answered || 0;
    const indTries = raw.independentTries || 0;
    const indAcc = indTries > 0 ? Math.round(((raw.independentCorrect || 0) / indTries) * 100) : null;
    const retTries = raw.retentionTries || 0;
    const retRate = retTries > 0 ? Math.round(((raw.retentionCorrect || 0) / retTries) * 100) : null;
    const goalPct = dailyBudgetMin > 0 ? Math.min(100, Math.round((effMin / dailyBudgetMin) * 100)) : 0;

    let level = 0;
    if (isAuthenticStudyDay(raw)) {
      if (effMin >= dailyBudgetMin || answered >= 30) level = 4;
      else if (effMin >= dailyBudgetMin * 0.6 || answered >= 15) level = 3;
      else if (effMin >= dailyBudgetMin * 0.25 || answered >= 5) level = 2;
      else level = 1;
    }

    return {
      dateKey: dk,
      level,
      effectiveSec: raw.effectiveSec || 0,
      effectiveMin: effMin,
      staySec: raw.staySec || 0,
      answered,
      independentTries: indTries,
      independentCorrect: raw.independentCorrect || 0,
      accuracy: indAcc,
      wrong: raw.wrong || 0,
      guessed: raw.guessed || 0,
      revealed: raw.revealed || 0,
      skipped: raw.skipped || 0,
      retentionTries: retTries,
      retentionRate: retRate,
      goalPct,
      subjectSec: raw.subjectSec || {},
      subjectAnswered: raw.subjectAnswered || {},
      conqueredWrong: raw.conqueredWrong || 0,
      newlyMastered: raw.newlyMastered || 0,
      isToday: dk === todayKey
    };
  });

  return {
    todayKey,
    daysCount,
    cells,
    streaks: computeStreaks(summaries, todayKey)
  };
}

/**
 * Generate a truthful Weekly Study Report from local daily summaries & real subject stats.
 */
export function buildWeeklyReport({ subjectDataMap = {}, summaries = loadDailySummaries(), scopedSubjects = null, now = new Date() } = {}) {
  const thisWeekKeys = getWeekRangeKeys(now);
  const prevWeekEnd = shiftLocalDateKey(thisWeekKeys[0], -1);
  const prevWeekKeys = getDayRangeKeys(prevWeekEnd, 7);

  const aggregateRange = (keys) => {
    let effectiveSec = 0;
    let staySec = 0;
    let studyDays = 0;
    let answered = 0;
    let indTries = 0;
    let indCorrect = 0;
    let wrong = 0;
    let conqueredWrong = 0;
    let newlyMastered = 0;
    const subjectSec = {};
    const subjectAnswered = {};
    const mistakes = {};

    for (const dk of keys) {
      const s = summaries[dk];
      if (!s) continue;
      if (isAuthenticStudyDay(s)) studyDays++;
      effectiveSec += s.effectiveSec || 0;
      staySec += s.staySec || 0;
      answered += s.answered || 0;
      indTries += s.independentTries || 0;
      indCorrect += s.independentCorrect || 0;
      wrong += s.wrong || 0;
      conqueredWrong += s.conqueredWrong || 0;
      newlyMastered += s.newlyMastered || 0;

      for (const [sid, sec] of Object.entries(s.subjectSec || {})) {
        subjectSec[sid] = (subjectSec[sid] || 0) + sec;
      }
      for (const [sid, cnt] of Object.entries(s.subjectAnswered || {})) {
        subjectAnswered[sid] = (subjectAnswered[sid] || 0) + cnt;
      }
      for (const [mk, cnt] of Object.entries(s.mistakes || {})) {
        mistakes[mk] = (mistakes[mk] || 0) + cnt;
      }
    }

    const accuracy = indTries > 0 ? Math.round((indCorrect / indTries) * 100) : null;
    return {
      effectiveSec,
      effectiveMin: Math.round(effectiveSec / 60),
      staySec,
      studyDays,
      answered,
      indTries,
      indCorrect,
      accuracy,
      wrong,
      conqueredWrong,
      newlyMastered,
      subjectSec,
      subjectAnswered,
      mistakes
    };
  };

  const cur = aggregateRange(thisWeekKeys);
  const prev = aggregateRange(prevWeekKeys);
  const accuracyDelta =
    cur.accuracy !== null && prev.accuracy !== null ? cur.accuracy - prev.accuracy : null;

  // Subject time distribution (scoped to current college/major when provided)
  const targetSubjects = Array.isArray(scopedSubjects) && scopedSubjects.length ? scopedSubjects : SUBJECTS;
  const subjectDistribution = targetSubjects.map((s) => ({
    subjectId: s.id,
    name: s.shortName,
    sec: cur.subjectSec[s.id] || 0,
    minutes: Math.round((cur.subjectSec[s.id] || 0) / 60),
    answered: cur.subjectAnswered[s.id] || 0,
    daysLeft: daysUntil(getExamDate(s.id), now),
    prog: getSubjectProgressSummary(s.id, subjectDataMap[s.id]?.questions?.length || s.statsHint.questions, now.getTime())
  }));

  // Weakest knowledge points
  const knowledgeNodes = buildKnowledgeMap(subjectDataMap, { masteryFilter: 'weak' });
  const weakestNodes = knowledgeNodes.slice(0, 3);

  // Top mistake reasons
  const topMistakes = Object.entries(cur.mistakes)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id, count]) => ({ id, count, meta: getMistakeReasonMeta(id) }));

  // Identify subject needing most investment next week (exam urgency + low mastery + low recent study time)
  const cfg = loadPlannerConfig();
  const investmentRanked = subjectDistribution
    .filter((x) => {
      const sc = cfg.subjects?.[x.subjectId];
      return (!sc || (sc.enabled && !sc.paused)) && (x.daysLeft === null || x.daysLeft >= 0);
    })
    .map((x) => {
      const urgency = x.daysLeft !== null && x.daysLeft <= 7 ? 35 : x.daysLeft !== null && x.daysLeft <= 14 ? 20 : 8;
      const gap = Math.max(0, 100 - x.prog.masteryPct) * 0.4;
      const neglect = x.minutes < 15 ? 15 : 0;
      const wrongLoad = Math.min(20, x.prog.wrong * 2);
      return { ...x, needScore: Math.round(urgency + gap + neglect + wrongLoad) };
    })
    .sort((a, b) => b.needScore - a.needScore);

  const mostNeededSubject = investmentRanked[0] || null;

  // Natural-language summary strictly derived from real numbers
  const summaryLines = [];
  if (cur.studyDays === 0 && cur.answered === 0) {
    summaryLines.push('本周还没有产生有效学习记录。建议点击首页的「5 分钟快速启动」先完成一组轻量练习，迈出第一步。');
  } else {
    summaryLines.push(
      `本周共坚持学习 ${cur.studyDays} 天，累计有效学习 ${cur.effectiveMin} 分钟，完成有效作答 ${cur.answered} 题${
        cur.conqueredWrong > 0 ? `，攻克历史错题 ${cur.conqueredWrong} 道` : ''
      }。`
    );
    if (cur.accuracy !== null) {
      summaryLines.push(
        `独立首答正确率为 ${cur.accuracy}%${
          accuracyDelta !== null
            ? accuracyDelta > 0
              ? `（较上周提升 +${accuracyDelta}%）`
              : accuracyDelta < 0
                ? `（较上周下降 ${accuracyDelta}%，需放慢节奏复盘错题）`
                : '（与上周持平）'
            : ''
        }。`
      );
    }
    if (topMistakes.length) {
      summaryLines.push(`本周最高频错因是「${topMistakes[0].meta?.label || topMistakes[0].id}」（${topMistakes[0].count} 次），建议配合对应的专项纠偏任务。`);
    }
    if (mostNeededSubject) {
      summaryLines.push(
        `下周最建议增加投入的科目是「${mostNeededSubject.name}」${
          mostNeededSubject.daysLeft !== null ? `（距考试剩 ${mostNeededSubject.daysLeft} 天，` : '（'
        }当前掌握度 ${mostNeededSubject.prog.masteryPct}%，待巩固 ${mostNeededSubject.prog.wrong} 题）。`
      );
    }
  }

  // Next week suggestions
  const nextWeekPlan = [];
  if (mostNeededSubject) {
    nextWeekPlan.push(`将每日时间预算的 40% 倾斜给「${mostNeededSubject.name}」，优先清理已到期错题与薄弱章节。`);
  }
  if (weakestNodes.length) {
    nextWeekPlan.push(
      `重点攻克薄弱知识点：${weakestNodes.map((n) => `${n.subjectName}·${n.code}`).join('、')}。`
    );
  }
  if (topMistakes.length && topMistakes[0].meta) {
    nextWeekPlan.push(`针对「${topMistakes[0].meta.label}」：${topMistakes[0].meta.tip}`);
  }
  if (!nextWeekPlan.length) {
    nextWeekPlan.push('保持每天开启 5~10 分钟闭卷隔日复测，稳步推进未学新题与仿真模考。');
  }

  return {
    rangeLabel: `${thisWeekKeys[0]} ~ ${thisWeekKeys[6]}`,
    thisWeek: cur,
    prevWeek: prev,
    accuracyDelta,
    subjectDistribution,
    weakestNodes,
    topMistakes,
    mostNeededSubject,
    naturalSummary: summaryLines.join(' '),
    nextWeekPlan
  };
}
