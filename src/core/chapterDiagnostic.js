/**
 * Closed-Book Chapter Diagnostic Quiz Engine (章节闭卷诊断测试).
 *
 * Pedagogical guarantees:
 * 1. Hides chapter codes, topic/motif tags, highlights & keyword hints during testing.
 * 2. Mixes distinct question types & solving methods (interleaved retrieval) rather than
 *    drilling one formula repeatedly.
 * 3. Injects live parametric variant questions (Analog Electronics, Probability, Prob-Stat)
 *    to detect rote-memorization vs genuine transfer.
 * 4. Records authentic first-attempt independent answers only (never inflates mastery on blanks/skips).
 * 5. Produces an actionable Weakness Remediation Checklist without fabricating predicted exam scores.
 */
import { isSubjective, getMode, judgeObjective, evaluateFill, isAnswered } from './judge.js';
import { OUTCOMES, isMasteredStat } from './mastery.js';
import { hasVariantGenerator, generateVariant } from './variantEngine.js';

const PROB_CHAPTER_VARIANTS = {
  0: ['bayes'],
  1: ['func-dist', 'poisson-normal'],
  2: ['2d-joint'],
  3: ['cov-corr'],
  4: ['clt']
};

const PROB_STAT_CHAPTER_VARIANTS = {
  0: ['bayes'],
  1: ['func-dist', 'poisson-normal'],
  2: ['2d-joint'],
  3: ['cov-corr'],
  5: ['mle-moment'],
  6: ['ci-mean-t'],
  7: ['hyp-test-t']
};

function shuffleArr(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Resolve all parametric variant keys relevant to a given chapter.
 */
export function getChapterVariantKeys(subjectId, chapter, chapterQuestions = []) {
  const keys = [];
  const chNum = Number(chapter?.ch ?? 0);

  if (
    subjectId === 'analog-electronics' ||
    subjectId === 'analog-electronics-opto' ||
    subjectId === 'signals-and-systems'
  ) {
    for (const q of chapterQuestions) {
      if (q?.id && hasVariantGenerator(subjectId, q.id) && !keys.includes(q.id)) {
        keys.push(q.id);
      }
    }
  } else if (subjectId === 'probability') {
    for (const k of PROB_CHAPTER_VARIANTS[chNum] || []) {
      if (hasVariantGenerator(subjectId, k)) keys.push(k);
    }
  } else if (subjectId === 'probability-statistics') {
    for (const k of PROB_STAT_CHAPTER_VARIANTS[chNum] || []) {
      if (hasVariantGenerator(subjectId, k)) keys.push(k);
    }
  }
  return keys;
}

/**
 * Determine whether a chapter is ready for an automatic post-chapter closed-book diagnostic prompt.
 */
export function isChapterReadyForDiagnostic(chapter, chapterQuestions = [], db = {}) {
  const chNum = Number(chapter?.ch ?? 0);
  const totalQ = chapterQuestions.length;
  const stats = db?.stats || {};
  const doneQ = chapterQuestions.filter((q) => (stats[q.id]?.tries || 0) > 0).length;
  const donePct = totalQ > 0 ? Math.round((doneQ / totalQ) * 100) : 0;

  const sections = Array.isArray(chapter?.studySections) ? chapter.studySections : [];
  const kpMarks = db?.kpMarks || {};
  const kpDone = sections.filter((s) => kpMarks[s.id] === 'done').length;
  const kpPct = sections.length > 0 ? Math.round((kpDone / sections.length) * 100) : 0;

  const chMarkedDone = db?.chMarks?.[chNum] === 'done';
  const diagnostics = Array.isArray(db?.diagnostics) ? db.diagnostics : [];
  const chRecords = diagnostics.filter((d) => Number(d.ch) === chNum).sort((a, b) => (b.finishedAt || 0) - (a.finishedAt || 0));
  const latestRecord = chRecords[0] || null;

  const learnedEnough = chMarkedDone || (totalQ > 0 && donePct >= 60) || (sections.length > 0 && kpPct >= 80);
  const needsDiagnostic = learnedEnough && (!latestRecord || (latestRecord.independentRate !== null && latestRecord.independentRate < 80));

  return {
    ready: learnedEnough,
    recommended: needsDiagnostic,
    doneQ,
    totalQ,
    donePct,
    kpPct,
    latestRecord
  };
}

/**
 * Derive a method-bucket key for a question so the diagnostic mixes diverse solving approaches.
 */
function methodBucketKey(q) {
  const mode = getMode(q);
  const typeTag = String(q.t || mode);
  const subTag = String(q.cat || q.origType || '').slice(0, 12);
  return subTag ? `${typeTag}::${subTag}` : `${typeTag}::${mode}`;
}

/**
 * Round-robin pick from method buckets so consecutive questions use different methods.
 */
function pickInterleavedByMethod(pool, count, stats = {}) {
  if (!pool.length || count <= 0) return [];
  const bucketMap = new Map();
  for (const q of pool) {
    const key = methodBucketKey(q);
    if (!bucketMap.has(key)) bucketMap.set(key, []);
    bucketMap.get(key).push(q);
  }

  // Within each method bucket, prioritize non-mastered & previously wrong items with mild randomization
  const buckets = [...bucketMap.values()].map((arr) => {
    const weak = shuffleArr(arr.filter((q) => (stats[q.id]?.errors || 0) > 0 && !isMasteredStat(stats[q.id])));
    const mid = shuffleArr(arr.filter((q) => !weak.includes(q) && !isMasteredStat(stats[q.id])));
    const mastered = shuffleArr(arr.filter((q) => isMasteredStat(stats[q.id])));
    return [...weak, ...mid, ...mastered];
  });

  const orderedBuckets = shuffleArr(buckets);
  const picked = [];
  const seen = new Set();

  let round = 0;
  while (picked.length < count) {
    let addedInRound = false;
    for (const b of orderedBuckets) {
      if (picked.length >= count) break;
      if (round < b.length) {
        const q = b[round];
        if (!seen.has(q.id)) {
          seen.add(q.id);
          picked.push(q);
          addedInRound = true;
        }
      }
    }
    if (!addedInRound) break;
    round++;
  }
  return picked;
}

/**
 * Build a true closed-book diagnostic quiz for a chapter:
 * - Interleaves different solving methods
 * - Injects up to 2 fresh parametric variants when available (e.g., Analog / Probability / Prob-Stat)
 * - Optionally mixes 1 contrast question from another chapter when current chapter has only 1 method
 * - Strips visible chapter/motif hints from the closed-book presentation payload
 */
export function buildChapterDiagnosticQuiz({
  subjectId,
  chapter,
  allQuestions = [],
  db = {},
  size = 6,
  includeVariants = true,
  now = Date.now()
}) {
  const chNum = Number(chapter?.ch ?? 0);
  const chapterQs = allQuestions.filter((q) => q.ch === chNum);
  const otherQs = allQuestions.filter((q) => q.ch !== chNum);
  const stats = db?.stats || {};

  // 1. Generate 1–2 fresh parametric variants for this chapter if supported
  const variantItems = [];
  if (includeVariants) {
    const varKeys = shuffleArr(getChapterVariantKeys(subjectId, chapter, chapterQs));
    const maxVars = varKeys.length >= 2 && size >= 5 ? 2 : varKeys.length >= 1 ? 1 : 0;
    for (const key of varKeys.slice(0, maxVars)) {
      const gen = generateVariant(subjectId, key);
      if (!gen) continue;
      const srcQ = chapterQs.find((q) => q.id === key) || null;
      variantItems.push({
        slotId: `var-${key}-${Math.random().toString(36).slice(2, 6)}`,
        kind: 'variant',
        variantKey: key,
        ch: chNum,
        sourceQId: srcQ?.id || null,
        img: srcQ?.img || [],
        methodLabel: '换数变式重算',
        blindLabel: '闭卷变式计算题（参数已随机更换）',
        realTitle: gen.title,
        prompt: gen.prompt,
        blanks: gen.blanks,
        solution: gen.solution
      });
    }
  }

  // 2. Pick interleaved original questions from this chapter (plus optional 1 cross-chapter method contrast)
  const remainingSlots = Math.max(1, size - variantItems.length);
  const chapterMethods = new Set(chapterQs.map(methodBucketKey));
  const wantContrast = chapterMethods.size <= 1 && otherQs.length > 0 && remainingSlots >= 4 ? 1 : 0;
  const mainCount = Math.max(1, remainingSlots - wantContrast);

  const pickedMain = pickInterleavedByMethod(chapterQs, mainCount, stats);
  const pickedContrast = wantContrast ? pickInterleavedByMethod(otherQs, wantContrast, stats) : [];

  const questionItems = [...pickedMain, ...pickedContrast].map((q) => ({
    slotId: `q-${q.id}`,
    kind: 'question',
    questionId: q.id,
    ch: q.ch,
    isContrast: q.ch !== chNum,
    mode: getMode(q),
    isSubjective: isSubjective(q),
    methodLabel: q.t || getMode(q),
    blindLabel: isSubjective(q) ? '闭卷综合解答题' : getMode(q) === 'multi' ? '闭卷多选题' : getMode(q) === 'fill' ? '闭卷填空题' : getMode(q) === 'judge' ? '闭卷判断题' : '闭卷单选题',
    question: q
  }));

  // 3. Interleave variants among original questions so variants don't all clump at the end
  const items = [];
  const qCopy = [...questionItems];
  const vCopy = [...variantItems];
  let step = 0;
  while (qCopy.length || vCopy.length) {
    if (vCopy.length && (step % 3 === 1 || !qCopy.length)) {
      items.push(vCopy.shift());
    } else if (qCopy.length) {
      items.push(qCopy.shift());
    }
    step++;
  }

  return {
    id: `diag-${subjectId}-ch${chNum}-${now.toString(36)}`,
    subjectId,
    ch: chNum,
    chCode: chapter?.code || `第${chNum + 1}章`,
    chTitle: chapter?.title || '',
    createdAt: now,
    closedBook: true,
    hideHints: true,
    variantCount: variantItems.length,
    methodCount: new Set(items.map((it) => it.methodLabel)).size,
    items
  };
}

/**
 * Grade a completed closed-book diagnostic quiz strictly on first-attempt independent answers.
 * `answers`: map of `slotId -> string[]`
 * `subjectiveMarks`: map of `slotId -> boolean | null` (student honest self-check after submission)
 */
export function gradeDiagnosticQuiz(quiz, answers = {}, subjectiveMarks = {}) {
  const itemResults = [];
  let independentTries = 0;
  let independentCorrect = 0;
  let variantTries = 0;
  let variantCorrect = 0;
  let originalTries = 0;
  let originalCorrect = 0;
  let subjectiveTries = 0;
  let subjectiveCorrect = 0;
  let skipped = 0;

  for (const item of quiz.items || []) {
    const ans = Array.isArray(answers[item.slotId]) ? answers[item.slotId] : [];

    if (item.kind === 'variant') {
      const hasInput = ans.some((v) => String(v || '').trim().length > 0);
      const fakeQ = {
        t: '填空题',
        a: item.blanks.map((b) => b.answer),
        aliases: Object.fromEntries(item.blanks.map((b) => [b.answer, b.aliases || []]))
      };
      const grades = hasInput ? evaluateFill(fakeQ, ans) : item.blanks.map(() => 'miss');
      const ok = hasInput && !grades.includes('miss');
      const outcome = !hasInput
        ? OUTCOMES.SKIPPED
        : ok
          ? OUTCOMES.INDEPENDENT_CORRECT
          : OUTCOMES.INDEPENDENT_WRONG;

      if (!hasInput) {
        skipped++;
      } else {
        variantTries++;
        independentTries++;
        if (ok) {
          variantCorrect++;
          independentCorrect++;
        }
      }

      itemResults.push({
        slotId: item.slotId,
        kind: 'variant',
        variantKey: item.variantKey,
        sourceQId: item.sourceQId,
        methodLabel: item.methodLabel,
        realTitle: item.realTitle,
        answered: hasInput,
        ok: hasInput ? ok : null,
        outcome,
        grades,
        userAnswer: ans
      });
      continue;
    }

    const q = item.question;
    if (item.isSubjective) {
      const mark = subjectiveMarks[item.slotId];
      const hasMark = typeof mark === 'boolean';
      const outcome = !hasMark
        ? OUTCOMES.SKIPPED
        : mark
          ? OUTCOMES.SUBJECTIVE_CORRECT
          : OUTCOMES.SUBJECTIVE_WRONG;
      if (!hasMark) {
        skipped++;
      } else {
        subjectiveTries++;
        if (mark) subjectiveCorrect++;
      }
      itemResults.push({
        slotId: item.slotId,
        kind: 'question',
        questionId: item.questionId,
        ch: item.ch,
        isContrast: item.isContrast,
        isSubjective: true,
        methodLabel: item.methodLabel,
        answered: hasMark,
        ok: hasMark ? mark : null,
        outcome,
        userAnswer: ans
      });
      continue;
    }

    const didAnswer = isAnswered(q, ans);
    const ok = didAnswer ? judgeObjective(q, ans) : false;
    const outcome = !didAnswer
      ? OUTCOMES.SKIPPED
      : ok
        ? OUTCOMES.INDEPENDENT_CORRECT
        : OUTCOMES.INDEPENDENT_WRONG;

    if (!didAnswer) {
      skipped++;
    } else {
      originalTries++;
      independentTries++;
      if (ok) {
        originalCorrect++;
        independentCorrect++;
      }
    }

    itemResults.push({
      slotId: item.slotId,
      kind: 'question',
      questionId: item.questionId,
      ch: item.ch,
      isContrast: item.isContrast,
      isSubjective: false,
      methodLabel: item.methodLabel,
      answered: didAnswer,
      ok: didAnswer ? ok : null,
      outcome,
      userAnswer: ans
    });
  }

  const totalItems = itemResults.length;
  const answeredCount = totalItems - skipped;
  const independentRate = independentTries > 0 ? Math.round((independentCorrect / independentTries) * 100) : null;
  const variantRate = variantTries > 0 ? Math.round((variantCorrect / variantTries) * 100) : null;
  const originalRate = originalTries > 0 ? Math.round((originalCorrect / originalTries) * 100) : null;

  // Detect rote-memorization gap: original questions mostly right, but parametric variants failed
  const roteGapDetected =
    variantTries > 0 &&
    variantCorrect < variantTries &&
    (originalTries === 0 || (originalRate !== null && originalRate >= 70));

  const weakQuestionIds = itemResults
    .filter((r) => r.kind === 'question' && r.ok !== true)
    .map((r) => r.questionId);
  const weakVariantKeys = itemResults
    .filter((r) => r.kind === 'variant' && r.ok !== true)
    .map((r) => r.variantKey);

  return {
    id: quiz.id,
    subjectId: quiz.subjectId,
    ch: quiz.ch,
    chCode: quiz.chCode,
    chTitle: quiz.chTitle,
    finishedAt: Date.now(),
    totalItems,
    answeredCount,
    skipped,
    independentTries,
    independentCorrect,
    independentRate,
    originalTries,
    originalCorrect,
    originalRate,
    variantTries,
    variantCorrect,
    variantRate,
    subjectiveTries,
    subjectiveCorrect,
    roteGapDetected,
    weakQuestionIds,
    weakVariantKeys,
    itemResults
  };
}

/**
 * Build an actionable, truthful Weakness Remediation Checklist from graded diagnostic results.
 */
export function buildDiagnosticRemediation(graded) {
  const actions = [];

  if (graded.roteGapDetected) {
    actions.push({
      priority: 'high',
      kind: 'rote_gap',
      title: '检测到「记原题答案、换数失手」现象',
      detail: `原题独立正确率 ${graded.originalRate !== null ? `${graded.originalRate}%` : '—'}，但同类变式仅答对 ${graded.variantCorrect}/${graded.variantTries} 题。说明对核心公式或步骤的迁移还不稳，建议先用换数变式闭卷重算 2 轮。`,
      variantKeys: graded.weakVariantKeys
    });
  } else if (graded.weakVariantKeys.length > 0) {
    actions.push({
      priority: 'high',
      kind: 'variant_drill',
      title: `攻克 ${graded.weakVariantKeys.length} 道薄弱变式母题`,
      detail: '闭卷换数计算出现错误或未作答，建议重新核对推导公式与单位换算后再换数重算。',
      variantKeys: graded.weakVariantKeys
    });
  }

  // Group weak original questions by method/type
  const weakByMethod = new Map();
  for (const r of graded.itemResults || []) {
    if (r.kind !== 'question' || r.ok === true) continue;
    const key = r.methodLabel || '原题巩固';
    if (!weakByMethod.has(key)) weakByMethod.set(key, []);
    weakByMethod.get(key).push(r);
  }

  for (const [method, list] of weakByMethod.entries()) {
    const blankCnt = list.filter((x) => !x.answered).length;
    const wrongCnt = list.length - blankCnt;
    const parts = [];
    if (wrongCnt > 0) parts.push(`答错 ${wrongCnt} 题`);
    if (blankCnt > 0) parts.push(`闭卷卡壳跳过 ${blankCnt} 题`);
    actions.push({
      priority: wrongCnt > 0 ? 'high' : 'medium',
      kind: 'question_drill',
      title: `补弱题型：${method}（${list.length} 题）`,
      detail: `${parts.join('，')}。建议脱离章节提示重做一遍并记录错因。`,
      questionIds: list.map((x) => x.questionId)
    });
  }

  if (!actions.length) {
    actions.push({
      priority: 'ok',
      kind: 'passed',
      title: `${graded.chCode} 闭卷诊断全部独立通过`,
      detail: '原题与变式均独立作答正确，已具备脱离提示的真实解题能力，可推进下一章并在明日做隔日复测巩固。'
    });
  }

  return actions;
}
