/**
 * Subject progress summary and legacy-compatible single-subject daily plan snapshot.
 */
import {
  isMasteredStat,
  isWeakStat,
  computeIndependentAccuracy
} from '../mastery.js';
import { isCardId, isDueStat } from '../reviewScheduler.js';
import { daysUntil, loadSubjectDB, getExamDate } from './subjectStore.js';

export function getSubjectProgressSummary(subjectId, totalQuestionsHint = 0, now = Date.now()) {
  const db = loadSubjectDB(subjectId);
  const entries = Object.entries(db.stats || {});
  let done = 0;
  let mastered = 0;
  let wrong = 0;
  let due = 0;
  let dueWrong = 0;
  let dueCards = 0;
  let tries = 0;
  let errors = 0;
  const questionStats = [];

  for (const [id, s] of entries) {
    if (!s || typeof s !== 'object') continue;
    if (isCardId(id)) {
      if (isDueStat(s, now)) dueCards++;
      continue;
    }
    questionStats.push(s);
    tries += s.tries || 0;
    errors += s.errors || 0;
    const touched = (s.tries || 0) > 0 || (s.revealed || 0) > 0;
    if (touched) {
      if ((s.tries || 0) > 0) done++;
      if (isMasteredStat(s)) mastered++;
      const weak = isWeakStat(s);
      if (weak) wrong++;
      if (isDueStat(s, now)) {
        due++;
        if (weak) dueWrong++;
      }
    }
  }

  const indAcc = computeIndependentAccuracy(questionStats);
  const starred = Object.values(db.starred || {}).filter(Boolean).length;
  const total = Math.max(totalQuestionsHint, done);
  const pct = total ? Math.min(100, Math.round((done / total) * 100)) : 0;
  const masteryPct = total ? Math.min(100, Math.round((mastered / total) * 100)) : 0;

  return {
    done,
    mastered,
    masteryPct,
    wrong,
    due,
    dueWrong,
    dueCards,
    starred,
    tries,
    errors,
    accuracy: indAcc.rate,
    indCorrect: indAcc.indCorrect,
    indTries: indAcc.indTries,
    accuracyIsLegacy: indAcc.legacyFallback,
    total,
    pct,
    exams: (db.history || []).length
  };
}

/**
 * Legacy-compatible single-subject daily plan snapshot (fixed by local date via planner when available).
 * Exam day (days === 0): dailyNew = 0, focus on due/wrong/starred.
 * Past exam (days < 0): auto sprint disabled (hasWork = false unless manual).
 */
export function computeDailyPlan(subjectId, totalQuestionsHint = 0) {
  const prog = getSubjectProgressSummary(subjectId, totalQuestionsHint);
  const examDate = getExamDate(subjectId);
  const days = daysUntil(examDate);
  const remaining = Math.max(0, prog.total - prog.done);

  if (days !== null && days < 0) {
    return {
      days,
      examDate,
      remaining,
      dailyNew: 0,
      due: prog.due,
      wrong: prog.wrong,
      dueCards: prog.dueCards,
      starred: prog.starred,
      reviewQuota: 0,
      hasWork: false,
      ended: true
    };
  }

  let dailyNew = 0;
  if (remaining > 0) {
    if (days !== null && days > 0) {
      const studyDays = Math.max(1, days > 2 ? days - 1 : days);
      dailyNew = Math.min(remaining, Math.max(4, Math.ceil(remaining / studyDays)));
    } else if (days === 0) {
      dailyNew = 0;
    } else {
      dailyNew = Math.min(remaining, 12);
    }
  }

  // Only count DUE items in automatic review quota (not freshly corrected un-due wrong items)
  const reviewQuota = prog.due;
  return {
    days,
    examDate,
    remaining,
    dailyNew,
    due: prog.due,
    wrong: prog.wrong,
    dueCards: prog.dueCards,
    starred: prog.starred,
    reviewQuota,
    hasWork: dailyNew > 0 || reviewQuota > 0 || prog.dueCards > 0 || (days === 0 && (prog.wrong > 0 || prog.starred > 0)),
    ended: false
  };
}
