/**
 * Mistake Reason Taxonomy, Reason-Driven Remediation & Weak Knowledge-Point Map (P2).
 *
 * - 10 fast-pick mistake reasons + optional one-line reflection.
 * - Maps each mistake reason to a concrete remediation action (flashcard / variant / contrast / chapter notes).
 * - Builds an authentic knowledge-point mastery map strictly from real subject chapters,
 *   verified probability motifs, and real user stats (never fabricates fake relationships).
 */
import { SUBJECTS } from '../subjects/registry.js';
import { loadSubjectDB, saveSubjectDB } from './storage/subjectStore.js';
import { computeMasteryScore, computeIndependentAccuracy, isMasteredStat, isWeakStat } from './mastery.js';
import { hasVariantGenerator } from './variantEngine.js';
import { analyzeProbabilityMotifs } from './probabilityMotifs.js';
import { estimateQuestionMinutes } from './studyPlanner.js';

export const MISTAKE_REASONS = [
  { id: 'concept', label: '概念不理解', actionType: 'chapters', actionLabel: '回看章节核心要点', tip: '建议先重读对应章节要点与辨析，再重做同类概念题。' },
  { id: 'forgot', label: '知识点遗忘', actionType: 'cards', actionLabel: '刷对应速记闪卡', tip: '安排高频闪卡主动回忆，结合隔日复测固化长期记忆。' },
  { id: 'formula', label: '公式记错', actionType: 'cards', actionLabel: '背诵公式速记卡', tip: '优先过一遍速查表与公式闪卡，默写后再代入数值。' },
  { id: 'method', label: '解题方法错误', actionType: 'motif', actionLabel: '同类母题拆解训练', tip: '不要急着算，先练「读题判断解法与套路」再动笔。' },
  { id: 'calculation', label: '计算错误', actionType: 'variant', actionLabel: '改数变式重算', tip: '同类题换一组数亲手算一遍，彻底消除代数/单位/积分限失误。' },
  { id: 'misread', label: '审题错误', actionType: 'similar', actionLabel: '题干条件辨析重刷', tip: '做题前先圈出限定词（独立/互斥/不相关/有效值/峰值/反问）。' },
  { id: 'careless', label: '粗心', actionType: 'similar', actionLabel: '限时复检同类题', tip: '记录具体粗心点到避坑笔记，避免考场重犯。' },
  { id: 'confusion', label: '知识点混淆', actionType: 'contrast', actionLabel: '相似知识点对比', tip: '把易混概念/分布/电路结构放一起对比核心差异。' },
  { id: 'clueless', label: '完全不会', actionType: 'examples', actionLabel: '看基础要点与重点例题', tip: '先从本章重点例题和基础要点入手，再回头啃这道题。' },
  { id: 'other', label: '其他', actionType: 'similar', actionLabel: '加入错题巩固', tip: '可写一句避坑提示，方便考前快速复盘。' }
];

export function getMistakeReasonMeta(id) {
  return MISTAKE_REASONS.find((r) => r.id === id) || null;
}

export function saveQuestionMistake(subjectId, itemId, reasonId, reflection = '') {
  const db = loadSubjectDB(subjectId);
  db.mistakes = db.mistakes || {};
  const prev = db.mistakes[itemId] || { history: [] };
  const cleanRef = String(reflection || '').trim().slice(0, 160);
  const entry = {
    reason: reasonId,
    reflection: cleanRef || prev.reflection || '',
    updatedAt: Date.now(),
    history: [...(prev.history || []).slice(-9), { reason: reasonId, reflection: cleanRef, at: Date.now() }]
  };
  db.mistakes[itemId] = entry;
  saveSubjectDB(subjectId, db);
  return entry;
}

export function getQuestionMistake(subjectId, itemId) {
  const db = loadSubjectDB(subjectId);
  const entry = db.mistakes?.[itemId];
  if (!entry) return null;
  const reasonLabel = entry.reasonLabel || getMistakeReasonMeta(entry.reason)?.label || '';
  return reasonLabel ? { ...entry, reasonLabel } : entry;
}

/**
 * Recommend a concrete next action based on the user's selected mistake reason.
 */
export function getMistakeRecommendation(subjectId, question, reasonId) {
  const meta = getMistakeReasonMeta(reasonId) || MISTAKE_REASONS[0];
  const hasVar = question && hasVariantGenerator(subjectId, question.id);

  if (reasonId === 'calculation' && hasVar) {
    return {
      ...meta,
      targetAction: 'variant',
      cta: '🎲 立即改数变式重算',
      detail: '本题已配备参数变式生成器，换一组数重新手算最能根治计算失误。'
    };
  }
  if (reasonId === 'formula' || reasonId === 'forgot') {
    return {
      ...meta,
      targetAction: 'cards',
      cta: '🃏 去刷本章公式/速记闪卡',
      detail: meta.tip
    };
  }
  if (reasonId === 'clueless' || reasonId === 'concept') {
    return {
      ...meta,
      targetAction: 'chapters',
      cta: '📖 回看本章核心要点与例题',
      detail: meta.tip
    };
  }
  if (reasonId === 'method' || reasonId === 'confusion') {
    return {
      ...meta,
      targetAction: 'special',
      cta: '🎯 进入本科专项母题/对比工作台',
      detail: meta.tip
    };
  }
  return {
    ...meta,
    targetAction: 'chapter_drill',
    cta: '⚡ 抽取本章同类题巩固',
    detail: meta.tip
  };
}

/**
 * Build interactive Weak Knowledge-Point Map across loaded subjects.
 * Strictly grounded in real chapters and verified probability motifs (marks untagged explicitly).
 */
export function buildKnowledgeMap(subjectDataMap = {}, filters = {}) {
  const nodes = [];
  const { subjectId = 'all', masteryFilter = 'all', questionType = 'all' } = filters;

  for (const s of SUBJECTS) {
    if (subjectId !== 'all' && s.id !== subjectId) continue;
    const data = subjectDataMap[s.id];
    if (!data) continue;
    const db = loadSubjectDB(s.id);
    const allQs = (data.questions || []).filter((q) => questionType === 'all' || q.t === questionType);
    if (!allQs.length) continue;

    // 1. Real Chapter-based knowledge points
    for (const ch of data.chapters || []) {
      const chQs = allQs.filter((q) => q.ch === ch.ch);
      if (!chQs.length) continue;
      nodes.push(aggregateKnowledgeNode({
        id: `${s.id}:ch:${ch.ch}`,
        kind: 'chapter',
        subjectId: s.id,
        subjectName: s.shortName,
        chapterIndex: ch.ch,
        code: ch.code,
        title: ch.title,
        questions: chQs,
        db
      }));
    }

    // Check any questions without valid chapter tag and surface explicitly (never hide or invent)
    const validChSet = new Set((data.chapters || []).map((c) => c.ch));
    const untagged = allQs.filter((q) => !validChSet.has(q.ch));
    if (untagged.length) {
      nodes.push(aggregateKnowledgeNode({
        id: `${s.id}:untagged`,
        kind: 'untagged',
        subjectId: s.id,
        subjectName: s.shortName,
        chapterIndex: -1,
        code: '未分类',
        title: '暂无精确章节标记的题目',
        questions: untagged,
        db
      }));
    }

    // 2. Verified Probability Motifs as finer-grained topic nodes
    if (s.id === 'probability') {
      const analysis = analyzeProbabilityMotifs(allQs);
      for (const m of analysis.motifs) {
        if (!m.items.length) continue;
        nodes.push(aggregateKnowledgeNode({
          id: `probability:motif:${m.id}`,
          kind: 'motif',
          subjectId: 'probability',
          subjectName: s.shortName,
          chapterIndex: -1,
          code: m.code,
          title: m.topicTag,
          questions: m.items,
          db
        }));
      }
    }
  }

  let filtered = nodes;
  if (masteryFilter === 'weak') {
    filtered = nodes.filter((n) => n.status === 'weak' || n.errorCount > 0 || (n.accuracy !== null && n.accuracy < 70));
  } else if (masteryFilter === 'learning') {
    filtered = nodes.filter((n) => n.status === 'learning');
  } else if (masteryFilter === 'mastered') {
    filtered = nodes.filter((n) => n.status === 'mastered');
  } else if (masteryFilter === 'unseen') {
    filtered = nodes.filter((n) => n.status === 'unseen');
  }

  // Sort weakest / highest error priority first
  filtered.sort((a, b) => a.masteryPct - b.masteryPct || b.errorCount - a.errorCount || b.weakCount - a.weakCount);
  return filtered;
}

function aggregateKnowledgeNode({ id, kind, subjectId, subjectName, chapterIndex, code, title, questions, db }) {
  const statsList = [];
  let practiced = 0;
  let masteredCount = 0;
  let weakCount = 0;
  let errorCount = 0;
  let lastAt = 0;
  let nextDue = Infinity;
  let scoreSum = 0;
  let estReviewMin = 0;
  const reasonCounts = {};

  for (const q of questions) {
    const st = db.stats?.[q.id];
    const mk = db.mistakes?.[q.id];
    if (mk?.reason) {
      reasonCounts[mk.reason] = (reasonCounts[mk.reason] || 0) + 1;
    }
    if (st) {
      statsList.push(st);
      if ((st.tries || 0) > 0 || (st.revealed || 0) > 0) practiced++;
      if (isMasteredStat(st)) masteredCount++;
      if (isWeakStat(st)) {
        weakCount++;
        estReviewMin += estimateQuestionMinutes(subjectId, q);
      }
      errorCount += st.errors || 0;
      if ((st.lastAt || 0) > lastAt) lastAt = st.lastAt;
      if ((st.due || 0) > 0 && st.due < nextDue) nextDue = st.due;
      scoreSum += computeMasteryScore(st);
    }
  }

  const indAcc = computeIndependentAccuracy(statsList);
  const masteryPct = questions.length ? Math.round(scoreSum / questions.length) : 0;
  const topReasonEntry = Object.entries(reasonCounts).sort((a, b) => b[1] - a[1])[0];
  const topReason = topReasonEntry ? getMistakeReasonMeta(topReasonEntry[0]) : null;

  let status = 'unseen';
  if (practiced === 0) status = 'unseen';
  else if (masteryPct >= 80 && weakCount === 0) status = 'mastered';
  else if (weakCount > 0 || (indAcc.rate !== null && indAcc.rate < 65)) status = 'weak';
  else status = 'learning';

  // Target drill queue: weak items first, then unseen, then oldest
  const drillQueueIds = [
    ...questions.filter((q) => isWeakStat(db.stats?.[q.id])).map((q) => q.id),
    ...questions.filter((q) => !db.stats?.[q.id]?.tries).map((q) => q.id),
    ...questions.filter((q) => db.stats?.[q.id]?.tries && !isWeakStat(db.stats?.[q.id])).map((q) => q.id)
  ].slice(0, 20);

  return {
    id,
    kind,
    subjectId,
    subjectName,
    chapterIndex,
    code,
    title,
    questionCount: questions.length,
    practiced,
    masteredCount,
    weakCount,
    errorCount,
    masteryPct,
    accuracy: indAcc.rate,
    lastAt: lastAt || null,
    nextDue: nextDue === Infinity ? null : nextDue,
    topReason,
    estReviewMinutes: Math.max(estReviewMin > 0 ? 3 : 0, Math.round(estReviewMin)),
    status,
    drillQueueIds
  };
}
