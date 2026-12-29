/**
 * Authentic Mastery & Anti-Fake-Accuracy Engine.
 *
 * Explicitly separates:
 * - independent_correct: answered & submitted before reveal, no hint (objective)
 * - independent_wrong: answered & submitted before reveal, wrong (objective)
 * - guessed_correct: objective answered right by guessing ("蒙对了")
 * - hint_correct: answered right after peeking at hint/keywords
 * - revealed_only: revealed standard answer without submitting an answer
 * - paper_self_correct / paper_self_wrong: objective solved on paper, self-graded after reveal
 * - subjective_correct / subjective_wrong: subjective question or flashcard self-graded
 * - skipped: skipped without attempting (NEVER counts as completed or correct)
 */
import { DAY_MS, getLocalDateKey, diffDateKeys } from './dateUtils.js';

export const STREAK_COOLDOWN_MS = 4 * 3600 * 1000; // 4 hours cross-session verification

export const OUTCOMES = Object.freeze({
  INDEPENDENT_CORRECT: 'independent_correct',
  INDEPENDENT_WRONG: 'independent_wrong',
  GUESSED_CORRECT: 'guessed_correct',
  HINT_CORRECT: 'hint_correct',
  REVEALED_ONLY: 'revealed_only',
  PAPER_SELF_CORRECT: 'paper_self_correct',
  PAPER_SELF_WRONG: 'paper_self_wrong',
  SUBJECTIVE_CORRECT: 'subjective_correct',
  SUBJECTIVE_WRONG: 'subjective_wrong',
  SKIPPED: 'skipped'
});

export function isCorrectOutcome(outcome) {
  return (
    outcome === OUTCOMES.INDEPENDENT_CORRECT ||
    outcome === OUTCOMES.GUESSED_CORRECT ||
    outcome === OUTCOMES.HINT_CORRECT ||
    outcome === OUTCOMES.PAPER_SELF_CORRECT ||
    outcome === OUTCOMES.SUBJECTIVE_CORRECT
  );
}

export function isWrongOutcome(outcome) {
  return (
    outcome === OUTCOMES.INDEPENDENT_WRONG ||
    outcome === OUTCOMES.PAPER_SELF_WRONG ||
    outcome === OUTCOMES.SUBJECTIVE_WRONG
  );
}

export function isIndependentOutcome(outcome) {
  return outcome === OUTCOMES.INDEPENDENT_CORRECT || outcome === OUTCOMES.INDEPENDENT_WRONG;
}

export function compressIntervalForExam(intervalMs, streak, examDaysLeft) {
  if (examDaysLeft === null || examDaysLeft === undefined || examDaysLeft < 0) {
    return intervalMs;
  }
  if (examDaysLeft === 0) {
    // Exam day: keep non-mastered items cycling within a few hours
    return Math.min(intervalMs, (streak >= 3 ? 0.5 : 0.15) * DAY_MS);
  }
  if (examDaysLeft <= 2) {
    return Math.min(intervalMs, (streak >= 3 ? 1 : 0.35) * DAY_MS);
  }
  if (examDaysLeft <= 5) {
    const capDays = streak >= 3 ? Math.max(1, examDaysLeft - 1) : Math.max(0.5, (examDaysLeft - 1) * 0.45);
    return Math.min(intervalMs, capDays * DAY_MS);
  }
  const capDays = Math.max(1, (examDaysLeft - 1) * (streak >= 3 ? 0.85 : 0.6));
  return Math.min(intervalMs, capDays * DAY_MS);
}

/**
 * Apply a graded outcome to an item's stat record.
 * Guarantees:
 * 1. `skipped` NEVER modifies attempts, streak, or due.
 * 2. `revealed_only` NEVER counts as correct or mastered; schedules short review.
 * 3. `guessed_correct` and `hint_correct` NEVER advance mastery to >=2; resurfaces quickly.
 * 4. `paper_self_correct` distinguishes paper self-assessment from independent objective submission.
 * 5. Rapid repeat correct within 4h cooldown NEVER inflates streak and NEVER pushes an existing future `due` later.
 */
export function applyOutcomeToStat(prevStat = {}, outcome, examDaysLeft = null, opts = {}) {
  const now = opts.now ?? Date.now();
  const prevDue = Number(prevStat.due) || 0;

  if (outcome === OUTCOMES.SKIPPED) {
    return { stat: { ...prevStat }, cooledDown: false, changed: false };
  }

  const s = {
    tries: Number(prevStat.tries) || 0,
    errors: Number(prevStat.errors) || 0,
    streak: Number(prevStat.streak) || 0,
    due: prevDue,
    lastAt: Number(prevStat.lastAt) || 0,
    lastOkAt: Number(prevStat.lastOkAt) || 0,
    lastWrongAt: Number(prevStat.lastWrongAt) || 0,
    lastOutcome: prevStat.lastOutcome || null,
    indTries: Number(prevStat.indTries) || 0,
    indCorrect: Number(prevStat.indCorrect) || 0,
    guessed: Number(prevStat.guessed) || 0,
    hinted: Number(prevStat.hinted) || 0,
    revealed: Number(prevStat.revealed) || 0,
    paperCorrect: Number(prevStat.paperCorrect) || 0,
    subCorrect: Number(prevStat.subCorrect) || 0,
    remediated: Number(prevStat.remediated) || 0,
    lastRemediatedAt: Number(prevStat.lastRemediatedAt) || 0,
    firstStudyDateKey: prevStat.firstStudyDateKey || (prevStat.lastAt ? getLocalDateKey(prevStat.lastAt) : null),
    lastStudyDateKey: prevStat.lastStudyDateKey || (prevStat.lastAt ? getLocalDateKey(prevStat.lastAt) : null),
    lastAttemptDateKey: prevStat.lastAttemptDateKey || null,
    lastAttemptDayFirstOutcome: prevStat.lastAttemptDayFirstOutcome || null,
    lastAttemptDayUsedHint: Boolean(prevStat.lastAttemptDayUsedHint),
    verifiedDateKey: prevStat.verifiedDateKey || null,
    crossDayVerifiedCount: Number(prevStat.crossDayVerifiedCount) || 0,
    masteryScore: Number(prevStat.masteryScore) || 0
  };

  const todayKey = opts.dateKey || getLocalDateKey(now);
  const prevStudyDay = s.lastStudyDateKey || s.firstStudyDateKey;
  const isFirstNonRemEventToday = s.lastAttemptDateKey !== todayKey;

  // Same-day instant remediation: record correction separately without faking independent first-attempt
  // or erasing next-day closed-book verification eligibility!
  if (opts.isRemediation) {
    s.lastAt = now;
    if (!s.firstStudyDateKey) s.firstStudyDateKey = todayKey;
    s.lastStudyDateKey = todayKey;
    if (isCorrectOutcome(outcome)) {
      s.remediated++;
      s.lastRemediatedAt = now;
      // Keep item due for next-day verification (12h cap) so instant correction never erases tomorrow's check
      const nextDayCap = now + 12 * 3600 * 1000;
      s.due = prevDue > 0 ? Math.min(prevDue, nextDayCap) : nextDayCap;
    } else if (isWrongOutcome(outcome)) {
      s.lastWrongAt = now;
      s.due = now + 10 * 60 * 1000;
    }
    s.masteryScore = computeMasteryScore(s);
    return { stat: s, cooledDown: false, changed: true };
  }

  s.lastAt = now;
  s.lastOutcome = outcome;
  if (!s.firstStudyDateKey) s.firstStudyDateKey = todayKey;
  s.lastStudyDateKey = todayKey;
  if (isFirstNonRemEventToday) {
    s.lastAttemptDateKey = todayKey;
    s.lastAttemptDayFirstOutcome = outcome;
    s.lastAttemptDayUsedHint = Boolean(opts.usedHint || outcome === OUTCOMES.HINT_CORRECT);
  }

  if (outcome === OUTCOMES.REVEALED_ONLY) {
    // Viewing answer before attempting does NOT count as independent attempt or correct
    s.revealed++;
    s.streak = 0;
    s.due = now + 30 * 60 * 1000; // resurface in 30 min (and in next-day retention)
    s.masteryScore = computeMasteryScore(s);
    return { stat: s, cooledDown: false, changed: true };
  }

  s.tries++;

  if (isWrongOutcome(outcome)) {
    s.errors++;
    if (outcome === OUTCOMES.INDEPENDENT_WRONG && !opts.usedHint) {
      s.indTries++;
    }
    s.streak = 0;
    s.lastWrongAt = now;
    s.due = now + 10 * 60 * 1000; // 10 minutes short-term recheck
    s.masteryScore = computeMasteryScore(s);
    return { stat: s, cooledDown: false, changed: true };
  }

  if (outcome === OUTCOMES.GUESSED_CORRECT) {
    // Guessed right: does NOT count as independent mastery; bring back quickly (12h)
    s.guessed++;
    s.streak = Math.min(s.streak, 1);
    const intervalMs = compressIntervalForExam(0.5 * DAY_MS, s.streak, examDaysLeft);
    s.due = now + Math.round(intervalMs);
    s.masteryScore = computeMasteryScore(s);
    return { stat: s, cooledDown: false, changed: true };
  }

  if (outcome === OUTCOMES.HINT_CORRECT) {
    // Used hint: cap streak at 1 so it must be solved unassisted later
    s.hinted++;
    s.streak = Math.min(Math.max(s.streak, 1), 1);
    const intervalMs = compressIntervalForExam(0.75 * DAY_MS, s.streak, examDaysLeft);
    s.due = now + Math.round(intervalMs);
    s.masteryScore = computeMasteryScore(s);
    return { stat: s, cooledDown: false, changed: true };
  }

  // Genuine correct outcomes: INDEPENDENT_CORRECT, PAPER_SELF_CORRECT, SUBJECTIVE_CORRECT
  if (outcome === OUTCOMES.INDEPENDENT_CORRECT) {
    s.indTries++;
    s.indCorrect++;
  } else if (outcome === OUTCOMES.PAPER_SELF_CORRECT) {
    s.paperCorrect++;
  } else if (outcome === OUTCOMES.SUBJECTIVE_CORRECT) {
    s.subCorrect++;
  }

  // Authentic cross-day independent verification:
  // Strictly requires clean INDEPENDENT_CORRECT (never paper_self / subjective / hinted / revealed / variant),
  // on a later local calendar day than a prior study day, AND as the FIRST non-remediation attempt of today!
  const isCleanIndependentTodayFirst =
    outcome === OUTCOMES.INDEPENDENT_CORRECT &&
    !opts.usedHint &&
    !opts.revealedBeforeAnswer &&
    !opts.isVariant &&
    isFirstNonRemEventToday;

  if (isCleanIndependentTodayFirst && prevStudyDay && diffDateKeys(prevStudyDay, todayKey) >= 1) {
    s.verifiedDateKey = todayKey;
    s.crossDayVerifiedCount = (Number(s.crossDayVerifiedCount) || 0) + 1;
  }

  let cooledDown = false;
  // Paper self-assessment on objective questions caps streak at 2 unless already verified independently
  const maxAllowedStreak = outcome === OUTCOMES.PAPER_SELF_CORRECT ? 2 : 99;

  if (s.streak === 0) {
    s.streak = 1;
    s.lastOkAt = now;
  } else if (!s.lastOkAt || now - s.lastOkAt >= STREAK_COOLDOWN_MS) {
    s.streak = Math.min(maxAllowedStreak, s.streak + 1);
    s.lastOkAt = now;
  } else {
    cooledDown = true;
  }

  const baseDays = [1, 3, 7, 14][Math.min(Math.max(s.streak - 1, 0), 3)];
  const intervalMs = compressIntervalForExam(baseDays * DAY_MS, s.streak, examDaysLeft);
  const candidateDue = now + Math.round(intervalMs);

  // P0 #5 Fix: Repeat correct during 4h cooldown MUST NOT keep pushing existing future due later
  if (cooledDown && prevDue > now) {
    s.due = Math.min(prevDue, candidateDue);
  } else {
    s.due = candidateDue;
  }

  s.masteryScore = computeMasteryScore(s);
  return { stat: s, cooledDown, changed: true };
}

/**
 * Computes a 0-100 mastery score reflecting authentic retention rather than inflated clicks.
 */
export function computeMasteryScore(st = {}) {
  const tries = Number(st.tries) || 0;
  const revealed = Number(st.revealed) || 0;
  if (tries === 0 && revealed === 0) return 0;

  const streak = Number(st.streak) || 0;
  const errors = Number(st.errors) || 0;
  const guessed = Number(st.guessed) || 0;
  const hinted = Number(st.hinted) || 0;

  let base = [15, 45, 72, 92][Math.min(3, streak)];
  if (tries === 0 && revealed > 0) base = 10;

  // Penalize unverified guesses / answer peeks / high error rate
  const errRatio = tries > 0 ? errors / tries : 0;
  const penalty = Math.round(errRatio * 20) + Math.min(18, guessed * 6) + Math.min(15, hinted * 5) + Math.min(18, revealed * 6);

  // Bonus for verified independent correct attempts
  const indBonus = Math.min(8, (Number(st.indCorrect) || 0) * 3);

  // If the most recent action was revealed_only or guessed_correct, cap score
  let cap = 100;
  if (st.lastOutcome === OUTCOMES.REVEALED_ONLY) cap = 30;
  else if (st.lastOutcome === OUTCOMES.GUESSED_CORRECT) cap = 55;
  else if (st.lastOutcome === OUTCOMES.HINT_CORRECT) cap = 65;
  else if (st.lastOutcome === OUTCOMES.PAPER_SELF_CORRECT && streak <= 2) cap = 78;

  return Math.max(0, Math.min(cap, base + indBonus - penalty));
}

/**
 * Strict mastery check:
 * - Never mastered if last outcome was revealed_only / guessed_correct / hint_correct / wrong.
 * - Requires streak >= 3 (which already requires cross-session >= 4h verification).
 * - Backward compatible with legacy v1/v2 records that have streak >= 3 and no lastOutcome.
 */
export function isMasteredStat(st = {}) {
  if (!st || (Number(st.streak) || 0) < 3) return false;
  if (
    st.lastOutcome === OUTCOMES.REVEALED_ONLY ||
    st.lastOutcome === OUTCOMES.GUESSED_CORRECT ||
    st.lastOutcome === OUTCOMES.HINT_CORRECT ||
    isWrongOutcome(st.lastOutcome)
  ) {
    return false;
  }
  return true;
}

/**
 * Distinct from 4h-cooldown `isMasteredStat`:
 * True ONLY when an item has authentic independent correct evidence across distinct local calendar days.
 * Legacy records lacking `verifiedDateKey` return false ("待隔日验证") while preserving their full history.
 */
export function isNextDayVerifiedStat(st = {}) {
  if (!st || !st.verifiedDateKey) return false;
  if (
    st.lastOutcome === OUTCOMES.REVEALED_ONLY ||
    st.lastOutcome === OUTCOMES.GUESSED_CORRECT ||
    st.lastOutcome === OUTCOMES.HINT_CORRECT ||
    st.lastOutcome === OUTCOMES.PAPER_SELF_CORRECT ||
    st.lastOutcome === OUTCOMES.SUBJECTIVE_CORRECT ||
    isWrongOutcome(st.lastOutcome)
  ) {
    return false;
  }
  return (Number(st.crossDayVerifiedCount) || 0) >= 1;
}

/**
 * Shared, authoritative first-attempt evidence evaluator for a single item on a given calendar day.
 *
 * Strictly separates:
 * - 'independent_correct': first non-remediation, non-variant, non-skipped event is clean INDEPENDENT_CORRECT
 * - 'independent_wrong': first event is clean INDEPENDENT_WRONG (same-day redo does NOT upgrade it!)
 * - 'assisted': first event used hint, revealed answer first, or guessed_correct
 * - 'self_graded': first event was paper_self_* or subjective_* (never mixed with independent objective pass)
 * - 'pending': no qualifying original-item event on that day
 */
export function evaluateDayFirstAttemptEvidence(dayEvents = []) {
  const valid = (dayEvents || [])
    .filter(
      (e) =>
        e &&
        e.type === 'attempt' &&
        !e.isVariant &&
        !e.isRemediation &&
        e.outcome !== OUTCOMES.SKIPPED
    )
    .sort((a, b) => (a.ts || 0) - (b.ts || 0));

  if (!valid.length) {
    return {
      status: 'pending',
      independentPassed: false,
      isIndependentAttempt: false,
      firstOutcome: null,
      laterCorrected: false,
      eventId: null,
      dateKey: null
    };
  }

  const first = valid[0];
  const out = first.outcome;
  const usedAssist = Boolean(first.usedHint || first.revealedBeforeAnswer);
  const cleanInd = !usedAssist && (out === OUTCOMES.INDEPENDENT_CORRECT || out === OUTCOMES.INDEPENDENT_WRONG);

  if (cleanInd && out === OUTCOMES.INDEPENDENT_CORRECT) {
    return {
      status: 'independent_correct',
      independentPassed: true,
      isIndependentAttempt: true,
      firstOutcome: out,
      laterCorrected: false,
      eventId: first.id || null,
      dateKey: first.dateKey || null
    };
  }
  if (cleanInd && out === OUTCOMES.INDEPENDENT_WRONG) {
    return {
      status: 'independent_wrong',
      independentPassed: false,
      isIndependentAttempt: true,
      firstOutcome: out,
      laterCorrected: valid.slice(1).some((e) => e.ok === true),
      eventId: first.id || null,
      dateKey: first.dateKey || null
    };
  }
  if (
    out === OUTCOMES.HINT_CORRECT ||
    out === OUTCOMES.REVEALED_ONLY ||
    out === OUTCOMES.GUESSED_CORRECT ||
    usedAssist
  ) {
    return {
      status: 'assisted',
      independentPassed: false,
      isIndependentAttempt: false,
      firstOutcome: out,
      laterCorrected: valid.slice(1).some((e) => e.ok === true),
      eventId: first.id || null,
      dateKey: first.dateKey || null
    };
  }
  if (
    out === OUTCOMES.SUBJECTIVE_CORRECT ||
    out === OUTCOMES.SUBJECTIVE_WRONG ||
    out === OUTCOMES.PAPER_SELF_CORRECT ||
    out === OUTCOMES.PAPER_SELF_WRONG
  ) {
    return {
      status: 'self_graded',
      independentPassed: false,
      isIndependentAttempt: false,
      firstOutcome: out,
      ok: first.ok === true,
      laterCorrected: false,
      eventId: first.id || null,
      dateKey: first.dateKey || null
    };
  }
  return {
    status: 'pending',
    independentPassed: false,
    isIndependentAttempt: false,
    firstOutcome: out,
    laterCorrected: false,
    eventId: first.id || null,
    dateKey: first.dateKey || null
  };
}

/**
 * Shared, unified evaluator for "隔日独立通过" (Next-Day Independent Pass) across mastery,
 * retention cohorts, original-paper coverage, stats, and settlement.
 *
 * Checks scopeId, subjectId, itemType, original itemId, afterTs/afterDateKey, deduplicates
 * synced events by id, and evaluates strictly by the first qualifying event of each verification day.
 * Explicitly separates:
 * - independentPassed (true ONLY when a later calendar day's first qualifying event is clean INDEPENDENT_CORRECT)
 * - selfGradedPassed (paper_self_correct / subjective_correct on a later day)
 * - remediated (any post-baseline correction, including same-day remediation)
 * - transferPassed (variant-only correct practice)
 */
export function evaluateNextDayIndependentEvidence({
  events = [],
  subjectId,
  itemId,
  itemType = 'question',
  scopeId = null,
  afterDateKey = null,
  afterTs = 0,
  excludeModes = ['exam']
} = {}) {
  if (!subjectId || !itemId) {
    return {
      status: 'pending_verify',
      independentPassed: false,
      selfGradedPassed: false,
      remediated: false,
      transferPassed: false,
      verifiedDateKey: null,
      firstVerificationDay: null
    };
  }

  const excludedModeSet = new Set(excludeModes || []);
  // Deduplicate by event ID (keeping latest corrected entry if duplicated during sync)
  const dedupMap = new Map();
  let anonIdx = 0;
  for (const ev of events || []) {
    if (!ev || ev.type !== 'attempt') continue;
    if (ev.subjectId !== subjectId || ev.itemId !== itemId) continue;
    if (scopeId && ev.scopeId && ev.scopeId !== scopeId) continue;
    if (excludedModeSet.has(ev.mode)) continue;
    if (afterTs && (ev.ts || 0) <= afterTs) continue;
    const key = ev.id || `anon:${anonIdx++}`;
    dedupMap.set(key, ev);
  }
  const matched = [...dedupMap.values()].sort((a, b) => (a.ts || 0) - (b.ts || 0));

  let remediated = false;
  let transferPassed = false;
  const byDay = new Map();

  for (const ev of matched) {
    if (ev.outcome === OUTCOMES.SKIPPED) continue;
    const evItemType = ev.itemType || (/^(fc|c)\d+$/.test(String(ev.itemId || '')) ? 'card' : 'question');
    if (ev.isVariant || evItemType === 'variant') {
      if (isCorrectOutcome(ev.outcome)) transferPassed = true;
      continue;
    }
    if (evItemType !== itemType) continue;

    if (isCorrectOutcome(ev.outcome)) {
      remediated = true;
    }
    if (ev.isRemediation) continue;

    const dk = ev.dateKey || (ev.ts ? getLocalDateKey(ev.ts) : null);
    if (!dk) continue;
    if (afterDateKey) {
      const gap = diffDateKeys(afterDateKey, dk);
      if (gap == null || gap < 1) continue;
    }
    if (!byDay.has(dk)) byDay.set(dk, []);
    byDay.get(dk).push(ev);
  }

  const sortedDays = [...byDay.keys()].sort();
  let independentPassed = false;
  let selfGradedPassed = false;
  let verifiedDateKey = null;
  let firstVerificationDay = null;

  for (const dk of sortedDays) {
    const dayRes = evaluateDayFirstAttemptEvidence(byDay.get(dk));
    if (!firstVerificationDay && dayRes.status !== 'pending') {
      firstVerificationDay = { dateKey: dk, ...dayRes };
    }
    if (dayRes.independentPassed) {
      independentPassed = true;
      verifiedDateKey = dk;
      break;
    }
    if (dayRes.status === 'self_graded' && dayRes.ok) {
      selfGradedPassed = true;
    }
  }

  const status = independentPassed
    ? 'independent_passed'
    : selfGradedPassed
      ? 'self_graded_only'
      : firstVerificationDay?.status === 'independent_wrong'
        ? 'independent_failed'
        : firstVerificationDay?.status === 'assisted'
          ? 'assisted_only'
          : 'pending_verify';

  return {
    status,
    independentPassed,
    selfGradedPassed,
    remediated,
    transferPassed,
    verifiedDateKey,
    firstVerificationDay
  };
}

export function isWeakStat(st = {}) {
  if (!st) return false;
  const errors = Number(st.errors) || 0;
  const revealed = Number(st.revealed) || 0;
  const guessed = Number(st.guessed) || 0;
  if (isMasteredStat(st)) return false;
  return errors > 0 || revealed > 0 || (guessed > 0 && (Number(st.streak) || 0) < 2);
}

export function getMasteryTier(st = {}) {
  if (!st || ((Number(st.tries) || 0) === 0 && (Number(st.revealed) || 0) === 0)) {
    return { id: 'unseen', label: '未学习' };
  }
  if (isMasteredStat(st)) return { id: 'mastered', label: '已掌握' };
  if (st.lastOutcome === OUTCOMES.REVEALED_ONLY) return { id: 'weak', label: '看答案待巩固' };
  if (st.lastOutcome === OUTCOMES.GUESSED_CORRECT) return { id: 'learning', label: '蒙对需复测' };
  if ((Number(st.streak) || 0) >= 2) return { id: 'familiar', label: '熟悉' };
  if ((Number(st.streak) || 0) === 1 && !isWeakStat(st)) return { id: 'learning', label: '初识' };
  return { id: 'weak', label: '待巩固' };
}

/**
 * Compute authentic independent first-attempt accuracy across a map/list of stats.
 * Returns { rate: number|null, indCorrect, indTries, legacyFallback: boolean }.
 */
export function computeIndependentAccuracy(statsList = []) {
  let indTries = 0;
  let indCorrect = 0;
  let legacyTries = 0;
  let legacyErrors = 0;

  for (const st of statsList) {
    if (!st || typeof st !== 'object') continue;
    if ((Number(st.indTries) || 0) > 0) {
      indTries += Number(st.indTries) || 0;
      indCorrect += Number(st.indCorrect) || 0;
    } else if ((Number(st.tries) || 0) > 0 && !st.lastOutcome) {
      // Legacy v1/v2 stat before outcome tracking existed
      legacyTries += Number(st.tries) || 0;
      legacyErrors += Number(st.errors) || 0;
    }
  }

  if (indTries > 0) {
    return {
      rate: Math.round((indCorrect / indTries) * 100),
      indCorrect,
      indTries,
      legacyFallback: false
    };
  }
  if (legacyTries > 0) {
    const ok = Math.max(0, legacyTries - legacyErrors);
    return {
      rate: Math.round((ok / legacyTries) * 100),
      indCorrect: ok,
      indTries: legacyTries,
      legacyFallback: true
    };
  }
  return { rate: null, indCorrect: 0, indTries: 0, legacyFallback: false };
}

/**
 * Separate mastery update for parametric variant drills ("原题与变式题掌握度分离").
 */
export function applyVariantOutcome(prevVarStat = {}, ok = false, now = Date.now()) {
  const s = {
    tries: Number(prevVarStat.tries) || 0,
    correct: Number(prevVarStat.correct) || 0,
    streak: Number(prevVarStat.streak) || 0,
    lastAt: now
  };
  s.tries++;
  if (ok) {
    s.correct++;
    s.streak++;
  } else {
    s.streak = 0;
  }
  return s;
}
