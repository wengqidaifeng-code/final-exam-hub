/**
 * Unified Review Scheduler:
 * 1. Exam-aware SRS due queue (NEVER auto-pulls non-due wrong items!).
 * 2. Separate flashcard due queue so cards never starve behind questions.
 * 3. Closed-book Next-Day Retention Review generator & 1/3/7-day retention statistics.
 * 4. Deduplicates items across retention & SRS queues so the same question never appears twice.
 */
import { getLocalDateKey, shiftLocalDateKey, diffDateKeys } from './dateUtils.js';
import {
  OUTCOMES,
  isMasteredStat,
  isWeakStat,
  isWrongOutcome,
  evaluateDayFirstAttemptEvidence
} from './mastery.js';
import { loadStudyEvents } from './studyEvents.js';
import { hasVariantGenerator } from './variantEngine.js';

export function isCardId(id) {
  return /^(fc|c)\d+$/.test(String(id || ''));
}

export function isDueStat(st, now = Date.now()) {
  if (!st || typeof st !== 'object') return false;
  const touched = (Number(st.tries) || 0) > 0 || (Number(st.revealed) || 0) > 0;
  return touched && Number(st.due) > 0 && Number(st.due) <= now;
}

/**
 * Partition a subject's items into strictly deduplicated scheduling buckets.
 * Auto-review queues ONLY pull items whose `due <= now`, keeping freshly-corrected
 * wrong items out of automatic review until their scheduled interval elapses.
 */
export function partitionSubjectReviewBuckets(db, questionIds = [], cardIds = [], opts = {}) {
  const now = opts.now ?? Date.now();
  const excludeSet = new Set(opts.excludeIds || []);
  const stats = db?.stats || {};
  const starred = db?.starred || {};

  const dueWrong = [];
  const dueRegular = [];
  const manualWrongNotDue = [];
  const unseen = [];
  const starredList = [];
  const dueCards = [];

  for (const id of questionIds) {
    if (excludeSet.has(id)) continue;
    const st = stats[id];
    if (starred[id]) starredList.push(id);

    const touched = st && ((Number(st.tries) || 0) > 0 || (Number(st.revealed) || 0) > 0);
    if (!touched) {
      unseen.push(id);
      continue;
    }

    const dueNow = isDueStat(st, now);
    const weak = isWeakStat(st);
    if (dueNow) {
      if (weak) dueWrong.push({ id, due: st.due, errors: st.errors || 0 });
      else if (!isMasteredStat(st) || st.due <= now) dueRegular.push({ id, due: st.due });
    } else if (weak) {
      manualWrongNotDue.push({ id, due: st.due, errors: st.errors || 0 });
    }
  }

  // Sort most overdue / highest error count first
  dueWrong.sort((a, b) => a.due - b.due || b.errors - a.errors);
  dueRegular.sort((a, b) => a.due - b.due);
  manualWrongNotDue.sort((a, b) => b.errors - a.errors || a.due - b.due);

  for (const cid of cardIds) {
    if (excludeSet.has(cid)) continue;
    const st = stats[cid];
    if (isDueStat(st, now)) {
      dueCards.push({ id: cid, due: st.due });
    }
  }
  dueCards.sort((a, b) => a.due - b.due);

  return {
    dueWrongIds: dueWrong.map((x) => x.id),
    dueRegularIds: dueRegular.map((x) => x.id),
    dueAllIds: [...dueWrong.map((x) => x.id), ...dueRegular.map((x) => x.id)],
    manualWrongNotDueIds: manualWrongNotDue.map((x) => x.id),
    unseenIds: unseen,
    starredIds: starredList,
    dueCardIds: dueCards.map((x) => x.id)
  };
}

/**
 * Build the Next-Day Closed-Book Retention Review Queue across all (or one) subjects.
 * Priority order (per specification):
 * 1. Yesterday's wrong items
 * 2. Yesterday's guessed items (guessed_correct)
 * 3. Yesterday's revealed/hinted items
 * 4. Yesterday's newly learned items
 * 5. Repeatedly missed historical items (errors >= 2 & not mastered)
 * 6. Matching variant drills where available
 */
export function buildRetentionQueue({
  events = loadStudyEvents(),
  subjectDBs = {},
  todayKey = getLocalDateKey(),
  subjectFilter = null,
  excludeSubjectIds = [],
  maxItems = 12
} = {}) {
  const yesterdayKey = shiftLocalDateKey(todayKey, -1);
  const excludedSubSet = new Set(excludeSubjectIds || []);

  // Track items already tested in retention OR answered independently today (excluding instant remediation)
  const testedToday = new Set();
  for (const ev of events) {
    if (
      ev.dateKey === todayKey &&
      !ev.isRemediation &&
      ev.outcome !== OUTCOMES.SKIPPED &&
      ev.outcome !== OUTCOMES.REVEALED_ONLY
    ) {
      if (ev.isRetention || ev.type === 'attempt') {
        testedToday.add(`${ev.subjectId}:${ev.itemId}`);
      }
    }
  }

  // Gather candidate events from yesterday (or most recent prior study day within 3 days if yesterday was empty)
  let sourceDateKey = yesterdayKey;
  let priorEvents = events.filter(
    (e) =>
      e.type === 'attempt' &&
      !e.isRemediation &&
      e.dateKey === yesterdayKey &&
      e.outcome !== OUTCOMES.SKIPPED &&
      (!subjectFilter || e.subjectId === subjectFilter) &&
      !excludedSubSet.has(e.subjectId)
  );

  if (!priorEvents.length) {
    const recentPriorDates = [...new Set(
      events
        .filter(
          (e) =>
            e.type === 'attempt' &&
            !e.isRemediation &&
            e.dateKey < todayKey &&
            diffDateKeys(e.dateKey, todayKey) <= 3 &&
            !excludedSubSet.has(e.subjectId)
        )
        .map((e) => e.dateKey)
    )].sort().reverse();
    if (recentPriorDates.length) {
      sourceDateKey = recentPriorDates[0];
      priorEvents = events.filter(
        (e) =>
          e.type === 'attempt' &&
          !e.isRemediation &&
          e.dateKey === sourceDateKey &&
          e.outcome !== OUTCOMES.SKIPPED &&
          (!subjectFilter || e.subjectId === subjectFilter) &&
          !excludedSubSet.has(e.subjectId)
      );
    }
  }

  const sourceDateLabel = sourceDateKey === yesterdayKey ? '昨天' : sourceDateKey;
  const scored = new Map();
  const addCandidate = (
    subjectId,
    itemId,
    itemType,
    priority,
    reason,
    variantKey = null,
    meta = {}
  ) => {
    if (!subjectId || !itemId) return;
    const resolvedType = itemType || (isCardId(itemId) ? 'card' : 'question');
    const key = `${subjectId}:${itemId}`;
    const prev = scored.get(key);
    if (!prev || priority > prev.priority) {
      scored.set(key, {
        key,
        subjectId,
        itemId,
        itemType: resolvedType,
        priority,
        reason,
        sourceDateKey: meta.sourceDateKey ?? null,
        sourceKind: meta.sourceKind || 'other_due',
        variantKey,
        completedToday: testedToday.has(key)
      });
    }
  };

  for (const ev of priorEvents) {
    if (ev.isVariant) continue;
    const variantKey = hasVariantGenerator(ev.subjectId, ev.itemId) ? ev.itemId : null;
    if (isWrongOutcome(ev.outcome)) {
      addCandidate(ev.subjectId, ev.itemId, ev.itemType, 100, `${sourceDateLabel}答错复测`, variantKey, {
        sourceDateKey,
        sourceKind: 'wrong'
      });
    } else if (ev.outcome === OUTCOMES.GUESSED_CORRECT) {
      addCandidate(ev.subjectId, ev.itemId, ev.itemType, 92, `${sourceDateLabel}蒙对验证`, variantKey, {
        sourceDateKey,
        sourceKind: 'guessed'
      });
    } else if (ev.outcome === OUTCOMES.REVEALED_ONLY || ev.outcome === OUTCOMES.HINT_CORRECT || ev.usedHint) {
      addCandidate(ev.subjectId, ev.itemId, ev.itemType, 86, `${sourceDateLabel}看答案/提示复测`, variantKey, {
        sourceDateKey,
        sourceKind: 'assisted'
      });
    } else if (
      ev.outcome === OUTCOMES.INDEPENDENT_CORRECT ||
      ev.outcome === OUTCOMES.SUBJECTIVE_CORRECT ||
      ev.outcome === OUTCOMES.PAPER_SELF_CORRECT
    ) {
      addCandidate(ev.subjectId, ev.itemId, ev.itemType, 68, `${sourceDateLabel}答对抽测`, variantKey, {
        sourceDateKey,
        sourceKind: 'correct_check'
      });
    }
  }

  // Tier 5: Repeatedly missed items across subjectDBs (errors >= 2 and not mastered, active subjects only)
  for (const [sid, db] of Object.entries(subjectDBs || {})) {
    if (subjectFilter && sid !== subjectFilter) continue;
    if (excludedSubSet.has(sid)) continue;
    for (const [id, st] of Object.entries(db?.stats || {})) {
      if (isCardId(id)) continue;
      if ((st.errors || 0) >= 2 && !isMasteredStat(st)) {
        const variantKey = hasVariantGenerator(sid, id) ? id : null;
        addCandidate(sid, id, 'question', 76 + Math.min(10, st.errors), `历史反复出错（累计错 ${st.errors} 次）`, variantKey, {
          sourceDateKey: st.lastStudyDateKey || null,
          sourceKind: 'repeated_wrong'
        });
      }
    }
  }

  const fullCandidatePool = [...scored.values()].sort((a, b) => b.priority - a.priority);
  const allCandidates = fullCandidatePool.slice(0, maxItems);
  const pending = allCandidates.filter((c) => !c.completedToday);
  const completedCount = allCandidates.length - pending.length;

  const summarizeKinds = (list) => {
    const out = { wrong: 0, guessed: 0, assisted: 0, correct_check: 0, repeated_wrong: 0, other_due: 0 };
    for (const c of list) {
      const k = c.sourceKind in out ? c.sourceKind : 'other_due';
      out[k]++;
    }
    return out;
  };

  return {
    sourceDateKey,
    isYesterday: sourceDateKey === yesterdayKey,
    totalDue: allCandidates.length,
    fullPoolCount: fullCandidatePool.length,
    completedCount,
    pending,
    allCandidates,
    fullCandidatePool,
    breakdown: summarizeKinds(allCandidates),
    fullBreakdown: summarizeKinds(fullCandidatePool),
    reservedKeySet: new Set(allCandidates.map((c) => c.key))
  };
}

/**
 * Unified, strict Next-Day Retention Cohort Metrics (T08 & Section V.2).
 *
 * Formulas (strictly deduplicated by subjectId + itemType + itemId on targetDateKey):
 * - 隔日复测覆盖率 = independentFirstCount / expectedCount
 * - 隔日独立首答正确率 = independentFirstCorrect / independentFirstCount
 *
 * Anti-inflation guarantees:
 * 1. Denominator (`expectedItems`) is frozen per cohort and NEVER shrinks after wrong/skip/reveal/absence.
 * 2. Only the FIRST non-skipped, non-variant, non-remediation attempt on `targetDateKey` defines the item's status.
 * 3. Instant same-day redo after independent_wrong does NOT overwrite the first-attempt wrong result.
 * 4. If first action was revealed_only / hint_correct / guessed_correct, same-day redo CANNOT upgrade it to independent first attempt.
 * 5. Cross-subject same itemId (e.g. two subjects both having `q1`) NEVER merges; multi-source same subject+itemId deduplicates cleanly.
 * 6. Zero denominator -> coverageRate = null ("暂无样本"); non-zero denominator with 0 independent attempts -> coverageRate = 0, accuracy = null ("尚未验证").
 */
export function computeRetentionCohortMetrics({
  expectedItems = null, // [{ subjectId, itemId, itemType? }] | null (missing snapshot)
  events = loadStudyEvents(),
  targetDateKey = getLocalDateKey(),
  scopeId = null
} = {}) {
  if (!Array.isArray(expectedItems)) {
    return {
      hasSnapshot: false,
      snapshotMissing: true,
      targetDateKey,
      expectedCount: 0,
      independentFirstCount: 0,
      independentFirstCorrect: 0,
      independentFirstWrong: 0,
      assistedCount: 0,
      selfGradedCount: 0,
      unattemptedCount: 0,
      pendingVerifyCount: 0,
      coverageRate: null,
      coverageDisplay: '暂无样本（缺分母快照）',
      independentAccuracyRate: null,
      accuracyDisplay: '尚未验证',
      groups: {
        independentCorrect: [],
        independentWrong: [],
        assisted: [],
        selfGraded: [],
        pending: []
      }
    };
  }

  // Deduplicate expected cohort strictly by (subjectId, itemType, itemId)
  const expectedMap = new Map();
  for (const item of expectedItems) {
    if (!item || !item.subjectId || !item.itemId) continue;
    const itemType = item.itemType || (isCardId(item.itemId) ? 'card' : 'question');
    const key = `${item.subjectId}::${itemType}::${item.itemId}`;
    if (!expectedMap.has(key)) {
      expectedMap.set(key, { ...item, itemType, key });
    }
  }

  const dedupExpected = [...expectedMap.values()];
  const expectedCount = dedupExpected.length;

  // Deduplicate synced events by id and collect chronologically sorted non-variant, non-remediation, non-skipped events on targetDateKey
  const dedupEventMap = new Map();
  let anonIdx = 0;
  for (const e of events || []) {
    if (
      !e ||
      e.type !== 'attempt' ||
      e.dateKey !== targetDateKey ||
      e.isVariant ||
      e.isRemediation ||
      e.outcome === OUTCOMES.SKIPPED ||
      !e.subjectId ||
      !e.itemId
    ) {
      continue;
    }
    if (scopeId && e.scopeId && e.scopeId !== scopeId) continue;
    const ek = e.id || `anon:${anonIdx++}`;
    dedupEventMap.set(ek, e);
  }
  const sortedDayEvents = [...dedupEventMap.values()].sort((a, b) => (a.ts || 0) - (b.ts || 0));

  const dayEventsByKey = new Map();
  for (const ev of sortedDayEvents) {
    const itemType = ev.itemType || (isCardId(ev.itemId) ? 'card' : 'question');
    const key = `${ev.subjectId}::${itemType}::${ev.itemId}`;
    if (!dayEventsByKey.has(key)) dayEventsByKey.set(key, []);
    dayEventsByKey.get(key).push(ev);
  }

  const groups = {
    independentCorrect: [],
    independentWrong: [],
    assisted: [],
    selfGraded: [],
    pending: []
  };

  for (const exp of dedupExpected) {
    const list = dayEventsByKey.get(exp.key) || [];
    const ev = evaluateDayFirstAttemptEvidence(list);
    if (ev.status === 'independent_correct') {
      groups.independentCorrect.push({ ...exp, status: 'independent_correct', firstOutcome: ev.firstOutcome, eventId: ev.eventId });
    } else if (ev.status === 'independent_wrong') {
      groups.independentWrong.push({
        ...exp,
        status: 'independent_wrong',
        firstOutcome: ev.firstOutcome,
        laterCorrected: ev.laterCorrected,
        eventId: ev.eventId
      });
    } else if (ev.status === 'assisted') {
      groups.assisted.push({ ...exp, status: 'assisted', firstOutcome: ev.firstOutcome, eventId: ev.eventId });
    } else if (ev.status === 'self_graded') {
      groups.selfGraded.push({ ...exp, status: 'self_graded', firstOutcome: ev.firstOutcome, ok: ev.ok, eventId: ev.eventId });
    } else {
      groups.pending.push({ ...exp, status: 'unattempted', firstOutcome: ev.firstOutcome });
    }
  }

  const independentFirstCorrect = groups.independentCorrect.length;
  const independentFirstWrong = groups.independentWrong.length;
  const independentFirstCount = independentFirstCorrect + independentFirstWrong;
  const assistedCount = groups.assisted.length;
  const selfGradedCount = groups.selfGraded.length;
  const unattemptedCount = groups.pending.length;
  const pendingVerifyCount = expectedCount - independentFirstCount;

  const coverageRate = expectedCount > 0 ? Math.round((independentFirstCount / expectedCount) * 100) : null;
  const independentAccuracyRate =
    independentFirstCount > 0 ? Math.round((independentFirstCorrect / independentFirstCount) * 100) : null;

  return {
    hasSnapshot: true,
    snapshotMissing: false,
    targetDateKey,
    expectedCount,
    independentFirstCount,
    independentFirstCorrect,
    independentFirstWrong,
    assistedCount,
    selfGradedCount,
    unattemptedCount,
    pendingVerifyCount,
    coverageRate,
    coverageDisplay: expectedCount === 0 ? '暂无样本' : `${coverageRate}%（${independentFirstCount}/${expectedCount}）`,
    independentAccuracyRate,
    accuracyDisplay:
      independentFirstCount === 0
        ? '尚未验证'
        : `${independentAccuracyRate}%（${independentFirstCorrect}/${independentFirstCount}）`,
    groups
  };
}

/**
 * Compute authentic 1-day, 3-day, and 7-day knowledge retention metrics from real events.
 * Returns null (displayed as "暂无数据") whenever insufficient history exists.
 */
export function computeRetentionStats(events = loadStudyEvents(), todayKey = getLocalDateKey(), opts = {}) {
  const attempts = events.filter((e) => e.type === 'attempt' && e.outcome !== OUTCOMES.SKIPPED && e.itemId);
  const byItem = new Map();
  for (const ev of attempts) {
    const k = `${ev.subjectId}:${ev.itemId}`;
    if (!byItem.has(k)) byItem.set(k, []);
    byItem.get(k).push(ev);
  }

  const buckets = {
    d1: { hits: 0, total: 0 },
    d3: { hits: 0, total: 0 },
    d7: { hits: 0, total: 0 }
  };

  for (const list of byItem.values()) {
    list.sort((a, b) => (a.ts || 0) - (b.ts || 0));
    for (let i = 1; i < list.length; i++) {
      const prev = list[i - 1];
      const cur = list[i];
      if (cur.outcome === OUTCOMES.REVEALED_ONLY) continue;
      const gapDays = diffDateKeys(prev.dateKey, cur.dateKey);
      if (gapDays == null || gapDays < 1) continue;

      const retained =
        cur.outcome === OUTCOMES.INDEPENDENT_CORRECT ||
        cur.outcome === OUTCOMES.SUBJECTIVE_CORRECT ||
        cur.outcome === OUTCOMES.PAPER_SELF_CORRECT;

      if (gapDays === 1) {
        buckets.d1.total++;
        if (retained) buckets.d1.hits++;
      } else if (gapDays >= 2 && gapDays <= 4) {
        buckets.d3.total++;
        if (retained) buckets.d3.hits++;
      } else if (gapDays >= 5 && gapDays <= 10) {
        buckets.d7.total++;
        if (retained) buckets.d7.hits++;
      }
    }
  }

  const retentionAttempts = attempts.filter((e) => e.isRetention && e.outcome !== OUTCOMES.REVEALED_ONLY);
  const retentionCorrect = retentionAttempts.filter(
    (e) => e.outcome === OUTCOMES.INDEPENDENT_CORRECT || e.outcome === OUTCOMES.SUBJECTIVE_CORRECT
  ).length;

  const variantAttempts = attempts.filter((e) => e.isVariant && e.outcome !== OUTCOMES.REVEALED_ONLY);
  const variantCorrect = variantAttempts.filter((e) => e.ok === true).length;

  const todayRetention = buildRetentionQueue({
    events,
    todayKey,
    subjectDBs: opts.subjectDBs || {},
    excludeSubjectIds: opts.excludeSubjectIds || []
  });
  const rate = (b) => (b.total > 0 ? Math.round((b.hits / b.total) * 100) : null);

  return {
    day1Rate: rate(buckets.d1),
    day1Sample: buckets.d1.total,
    day3Rate: rate(buckets.d3),
    day3Sample: buckets.d3.total,
    day7Rate: rate(buckets.d7),
    day7Sample: buckets.d7.total,
    independentRetentionRate: retentionAttempts.length ? Math.round((retentionCorrect / retentionAttempts.length) * 100) : null,
    independentRetentionSample: retentionAttempts.length,
    variantAccuracyRate: variantAttempts.length ? Math.round((variantCorrect / variantAttempts.length) * 100) : null,
    variantSample: variantAttempts.length,
    todayCompleted: todayRetention.completedCount,
    todayExpected: todayRetention.totalDue
  };
}
