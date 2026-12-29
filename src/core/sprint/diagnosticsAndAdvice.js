/**
 * Live subject diagnostics, ROI priority tiers, and personalized sprint advice.
 */
import { isSubjective } from '../judge.js';
import { isMasteredStat, isWeakStat } from '../mastery.js';
import { isDueStat } from '../reviewScheduler.js';
import { formatCountdown } from './timeAndConfig.js';

/**
 * Compute live subject progress diagnostics for ROI table & suggestions.
 */
export function buildSubjectDiagnostics({ subjectMeta, subjectData, subjectDb }) {
  const chapters = Array.isArray(subjectData?.chapters) ? subjectData.chapters : [];
  const questions = Array.isArray(subjectData?.questions) ? subjectData.questions : [];
  const cards = Array.isArray(subjectData?.cards) ? subjectData.cards : [];
  const examples = Array.isArray(subjectData?.examples) ? subjectData.examples : [];
  const cfg = subjectData?.meta || {};
  const stats = subjectDb?.stats || {};
  const starred = subjectDb?.starred || {};

  const isDone = (id) => (stats[id]?.tries || 0) > 0;
  const isMast = (id) => isMasteredStat(stats[id]);
  const isWrg = (id) => isWeakStat(stats[id]);
  const isDue = (id) => isDueStat(stats[id]);

  const objQs = questions.filter((q) => !isSubjective(q));
  const subQs = questions.filter((q) => isSubjective(q));
  const wrongQs = questions.filter((q) => isWrg(q.id));
  const dueQs = questions.filter((q) => isDue(q.id));
  const starredQs = questions.filter((q) => Boolean(starred[q.id]));

  const objMastered = objQs.filter((q) => isMast(q.id)).length;
  const subMastered = subQs.filter((q) => isMast(q.id)).length;
  const totalMastered = objMastered + subMastered;
  const totalDone = questions.filter((q) => isDone(q.id)).length;
  const cardsMastered = cards.filter((c) => isMast(c.id)).length;

  const objTypes = [...new Set(objQs.map((q) => q.t))];
  const subTypes = [...new Set(subQs.map((q) => q.t))];

  const chapterStats = chapters.map((c) => {
    const chQs = questions.filter((q) => q.ch === c.ch);
    const chObj = chQs.filter((q) => !isSubjective(q));
    const chSub = chQs.filter((q) => isSubjective(q));
    const done = chQs.filter((q) => isDone(q.id)).length;
    const mastered = chQs.filter((q) => isMast(q.id)).length;
    const wrong = chQs.filter((q) => isWrg(q.id)).length;
    const unmastered = chQs.length - mastered;
    const tries = chQs.reduce((s, q) => s + (stats[q.id]?.tries || 0), 0);
    const errs = chQs.reduce((s, q) => s + (stats[q.id]?.errors || 0), 0);
    const acc = tries > 0 ? Math.round(((tries - errs) / tries) * 100) : null;
    // Priority score: more unmastered + more wrong + lower accuracy = higher priority
    const priorityScore = unmastered * 1.2 + wrong * 4 + (acc !== null && acc < 70 ? (70 - acc) * 0.4 : 0);
    return {
      ch: c.ch,
      code: c.code || `第${c.ch + 1}章`,
      title: c.title || `章节 ${c.ch + 1}`,
      summary: c.summary || '',
      focus: Array.isArray(c.focus) ? c.focus : [],
      difficult: Array.isArray(c.difficult) ? c.difficult : [],
      total: chQs.length,
      objCount: chObj.length,
      subCount: chSub.length,
      done,
      mastered,
      wrong,
      unmastered,
      acc,
      priorityScore
    };
  });

  const sortedByWeight = [...chapterStats].sort((a, b) => b.total - a.total);
  const weakChapters = [...chapterStats]
    .filter((c) => c.total > 0 && (c.wrong > 0 || (c.acc !== null && c.acc < 75) || c.unmastered > 0))
    .sort((a, b) => b.priorityScore - a.priorityScore);

  return {
    subjectId: subjectMeta?.id || subjectData?.id || '',
    subjectName: subjectMeta?.name || cfg.title || '当前课程',
    totalQ: questions.length,
    totalDone,
    totalMastered,
    masteryPct: questions.length ? Math.round((totalMastered / questions.length) * 100) : 0,
    objTotal: objQs.length,
    objMastered,
    objRemaining: objQs.length - objMastered,
    objTypes,
    subTotal: subQs.length,
    subMastered,
    subRemaining: subQs.length - subMastered,
    subTypes,
    cardsTotal: cards.length,
    cardsMastered,
    cardsRemaining: cards.length - cardsMastered,
    examplesTotal: examples.length,
    wrongCount: wrongQs.length,
    dueCount: dueQs.length,
    starredCount: starredQs.length,
    examTemplates: Array.isArray(cfg.examTemplates) ? cfg.examTemplates : [],
    examOverview: Array.isArray(cfg.examOverview) ? cfg.examOverview : [],
    examStrategyHtml: cfg.examStrategyHtml || '',
    wiki: subjectData?.wiki || {},
    chapterStats,
    sortedByWeight,
    weakChapters
  };
}

/**
 * Build ROI priority matrix ("按分值性价比倒排复习顺序").
 */
export function buildRoiTiers({ diagnostics, config }) {
  const tierId = config?.targetTier || 'solid75';
  const rows = [];

  if (diagnostics.objTotal > 0) {
    const typeLabel = diagnostics.objTypes.slice(0, 3).join(' + ') || '客观题';
    const pct = Math.round((diagnostics.objMastered / diagnostics.objTotal) * 100);
    rows.push({
      id: 'roi-obj',
      tierBadge: '🔥 T0 保命盘',
      tierSub: '稳 60 分基石',
      tone: 't0',
      module: `全库 ${diagnostics.objTotal} 道客观题（${typeLabel}）`,
      weightText: diagnostics.subTotal > 0 ? '约 40%–55% 基础分' : '核心主力分值',
      progressText: `已掌握 ${diagnostics.objMastered}/${diagnostics.objTotal}（${pct}%）`,
      why:
        diagnostics.objRemaining > 0
          ? `性价比最高！还剩 ${diagnostics.objRemaining} 道未掌握，速刷一轮 + 扫清错题最稳保底 60 分。`
          : '客观题已基本稳住！考前抽 15 分钟回看易错点即可守住底线。',
      link: { label: '去刷客观题', kind: 'practice-objective' }
    });
  }

  if (diagnostics.subTotal > 0 || diagnostics.examplesTotal > 0) {
    const subLabel = diagnostics.subTypes.slice(0, 2).join(' / ') || '综合大题';
    const pct = diagnostics.subTotal ? Math.round((diagnostics.subMastered / diagnostics.subTotal) * 100) : 0;
    rows.push({
      id: 'roi-sub',
      tierBadge: '🔥 T0 保命盘',
      tierSub: '必拿套路大题',
      tone: 't0',
      module:
        diagnostics.examplesTotal > 0
          ? `${diagnostics.examplesTotal} 道高频母题 + ${diagnostics.subTotal} 道${subLabel}`
          : `${diagnostics.subTotal} 道核心${subLabel}`,
      weightText: '约 30%–45% 过程分',
      progressText: diagnostics.subTotal
        ? `已掌握 ${diagnostics.subMastered}/${diagnostics.subTotal}（${pct}%）`
        : `${diagnostics.examplesTotal} 道例题`,
      why: '套路固定、按步给分！考前务必动手在草稿纸默写公式和完整步骤，写清公式与过程即可稳拿大半分数。',
      link:
        diagnostics.examplesTotal > 0
          ? { label: '看高频母题', kind: 'tab', tab: 'examples' }
          : { label: '练大题拆解', kind: 'tab', tab: 'subjective' }
    });
  }

  rows.push({
    id: 'roi-t1',
    tierBadge: '⭐ T1 稳 75+',
    tierSub: '提分关键盘',
    tone: 't1',
    module:
      diagnostics.cardsTotal > 0
        ? `${diagnostics.cardsTotal} 张公式/概念速记卡 + ${diagnostics.wrongCount} 道待清零错题`
        : `待清零错题（${diagnostics.wrongCount} 题）+ 收藏高频点（${diagnostics.starredCount} 题）`,
    weightText: '稳拿 15–20 关键分',
    progressText:
      diagnostics.cardsTotal > 0
        ? `闪卡 ${diagnostics.cardsMastered}/${diagnostics.cardsTotal} · 错题 ${diagnostics.wrongCount}`
        : `待巩固错题 ${diagnostics.wrongCount} 题`,
    why:
      diagnostics.wrongCount > 0
        ? `你目前有 ${diagnostics.wrongCount} 道待巩固错题，把做错的题变成必拿分比盲目刷生题效率高 3 倍。`
        : '错题库干净！趁热用速记闪卡巩固定义、公式和关键字，防止考场提笔忘词。',
    link:
      diagnostics.wrongCount > 0
        ? { label: `清零错题 (${diagnostics.wrongCount})`, kind: 'practice-wrong' }
        : { label: '背速记闪卡', kind: 'tab', tab: 'cards' }
  });

  const heavyCh = diagnostics.weakChapters[0];
  rows.push({
    id: 'roi-t2',
    tierBadge: '💎 T2 冲 85+',
    tierSub: tierId === 'pass60' ? '时间充裕再看' : '拉开高分差距',
    tone: 't2',
    module:
      diagnostics.examTemplates.length > 0
        ? `${diagnostics.examTemplates.length} 套仿真模考卷${heavyCh ? ` + ${heavyCh.code} 难点拔高` : ''}`
        : `整卷限时自测${heavyCh ? ` + ${heavyCh.code} 难点突破` : ''}`,
    weightText: '拉开 80→90+ 差距',
    progressText: heavyCh ? `当前最薄弱：${heavyCh.code}（剩 ${heavyCh.unmastered} 题）` : '全章已基本掌握',
    why:
      tierId === 'pass60'
        ? '当前目标是保 60 分过线：务必等前两梯队稳扎稳打后，有富余时间再冲刺本梯队！'
        : '考前至少完整做 1 套限时闭卷模考校准做题节奏，并把最薄弱章节的压轴/综合题吃透。',
    link: { label: '进入仿真模考', kind: 'tab', tab: 'exams' }
  });

  return rows;
}

/**
 * Generate real-time, personalized, actionable suggestions based on current progress & countdown.
 */
export function generateSprintAdvice({ diagnostics, config, nowMs = Date.now() }) {
  const cd = formatCountdown(config?.examDateTime, nowMs);
  const hoursLeft = cd.valid ? cd.hoursLeft : 48;
  const dailyHours = Math.max(1, Math.min(16, Number(config?.dailyHours) || 6));
  const daysLeft = Math.max(0.2, hoursLeft / 24);
  // Effective study hours: bounded by wall-clock usable hours (~65% of remaining hours for sleep/meals) & dailyHours
  const effectiveHours = cd.expired
    ? dailyHours
    : Math.max(1, Math.round(Math.min(hoursLeft * 0.65, daysLeft * dailyHours) * 10) / 10);

  let urgencyLevel = 'steady';
  let urgencyLabel = '稳步冲刺期';
  let headline = `预计还可利用约 ${effectiveHours} 小时有效复习时间，建议按「客观题保底 → 核心大题 → 错题与模考」稳步推进。`;

  if (cd.expired) {
    urgencyLevel = 'post';
    urgencyLabel = '自由复盘模式';
    headline = '所设开考时间已过，你可以更新为新的考试时间，或按需勾选自定义复习清单。';
  } else if (hoursLeft <= 12) {
    urgencyLevel = 'critical';
    urgencyLabel = '极速急救（≤12h）';
    headline = `距离开考仅剩约 ${Math.max(1, Math.round(hoursLeft))} 小时！立刻停刷生偏题，集中火力清错题 + 过「60 分保命清单」+ 稳住考场心态。`;
  } else if (hoursLeft <= 48) {
    urgencyLevel = 'urgent';
    urgencyLabel = '黄金 48h 冲刺';
    headline = `距离开考约 ${Math.round(hoursLeft)} 小时（有效复习约 ${effectiveHours}h），严格按 ROI 优先级倒排，先保 60 分再冲高分！`;
  } else if (hoursLeft <= 120) {
    urgencyLevel = 'focus';
    urgencyLabel = '考前 3–5 天攻坚';
    headline = `距离开考约 ${Math.ceil(hoursLeft / 24)} 天（预计有效学习 ${effectiveHours}h），足够完整过 1 轮全章 + 1 轮错题清零 + 1 套闭卷模考。`;
  }

  const tips = [];

  // Suggestion 1: Wrong questions alert
  if (diagnostics.wrongCount > 0) {
    const batch = Math.min(diagnostics.wrongCount, 25);
    tips.push({
      id: 'adv-wrong',
      badge: '高优先建议',
      tone: 'warn',
      title: `优先清零 ${diagnostics.wrongCount} 道待巩固错题`,
      reason: '错题直接暴露你的失分点，考前重做一遍直到独立做对，提分效率最高。',
      actionLabel: '加入清单',
      suggestedItem: {
        time: '45 min',
        title: `错题本清零专项（${batch} 题）`,
        detail: `逐题重做当前待巩固的 ${diagnostics.wrongCount} 道错题，遮住答案独立演算并复盘错因。`,
        links: [{ label: '去清错题', kind: 'practice-wrong' }]
      }
    });
  }

  // Suggestion 2: Weakest chapter targeting
  const weakCh = diagnostics.weakChapters[0];
  if (weakCh && weakCh.unmastered > 0) {
    const accStr = weakCh.acc !== null ? `当前正确率 ${weakCh.acc}%，` : '';
    tips.push({
      id: `adv-ch-${weakCh.ch}`,
      badge: '薄弱章诊断',
      tone: 'blue',
      title: `重点攻坚 ${weakCh.code}《${weakCh.title}》`,
      reason: `${accStr}本章共有 ${weakCh.total} 题、还有 ${weakCh.unmastered} 题未掌握${weakCh.wrong ? `（含 ${weakCh.wrong} 道错题）` : ''}，是当前最值得投入时间的章节。`,
      actionLabel: '加入清单',
      suggestedItem: {
        time: '60 min',
        title: `${weakCh.code}《${weakCh.title}》专项攻坚`,
        detail: `先速览本章要点，再集中攻克剩余 ${weakCh.unmastered} 道未掌握题目。`,
        links: [
          { label: `看${weakCh.code}要点`, kind: 'chapter-read', ch: weakCh.ch },
          { label: `刷${weakCh.code}`, kind: 'chapter-practice', ch: weakCh.ch }
        ]
      }
    });
  }

  // Suggestion 3: Objective vs Subjective pacing
  if (diagnostics.objRemaining > 0 && diagnostics.objMastered / Math.max(1, diagnostics.objTotal) < 0.7) {
    tips.push({
      id: 'adv-obj',
      badge: '保底策略',
      tone: 'ok',
      title: `先抢客观题保底（剩余 ${diagnostics.objRemaining} 题）`,
      reason: `客观题（${diagnostics.objTypes.join('/')}）目前掌握率 ${Math.round((diagnostics.objMastered / diagnostics.objTotal) * 100)}%，刷题反馈最快，建议优先刷到 75%+ 稳住及格线。`,
      actionLabel: '加入清单',
      suggestedItem: {
        time: '50 min',
        title: `高频客观题速刷（目标 30 题）`,
        detail: '集中刷未掌握的客观题，做错立刻看解析并顺手收藏易混概念。',
        links: [{ label: '刷客观题', kind: 'practice-objective' }]
      }
    });
  } else if (diagnostics.subRemaining > 0) {
    tips.push({
      id: 'adv-sub',
      badge: '大题提分',
      tone: 'ok',
      title: `动手默写 ${Math.min(5, diagnostics.subRemaining)} 道核心大题步骤`,
      reason: `大题剩余 ${diagnostics.subRemaining} 道未掌握。不要“眼睛看懂”，考前必须在草稿纸完整推演一遍公式与步骤。`,
      actionLabel: '加入清单',
      suggestedItem: {
        time: '60 min',
        title: `核心大题纸笔默写演练（5 题）`,
        detail: '遮住答案在草稿纸上完整写出公式、过程与最终结论，再对照标准解析自评。',
        links: [{ label: '去练大题', kind: 'tab', tab: 'subjective' }]
      }
    });
  }

  // Suggestion 4: Mock exam or flashcards
  if (hoursLeft > 8 && diagnostics.examTemplates.length > 0 && config?.targetTier !== 'pass60') {
    tips.push({
      id: 'adv-mock',
      badge: '节奏校准',
      tone: 'gold',
      title: '考前安排 1 次闭卷仿真模考',
      reason: `本课内置 ${diagnostics.examTemplates.length} 套仿真卷，按真实考场时间练一次能提前暴露时间分配和计算失误。`,
      actionLabel: '加入清单',
      suggestedItem: {
        time: '90–120 min',
        title: '闭卷仿真模考 + 逐题复盘',
        detail: '严格计时完成 1 套仿真卷，交卷后把所有错题与卡壳步骤整理到保命清单。',
        links: [{ label: '去仿真模考', kind: 'tab', tab: 'exams' }]
      }
    });
  } else if (diagnostics.cardsRemaining > 0) {
    tips.push({
      id: 'adv-cards',
      badge: '碎片速记',
      tone: 'gold',
      title: `睡前 / 考前速过 ${Math.min(20, diagnostics.cardsRemaining)} 张速记闪卡`,
      reason: `还剩 ${diagnostics.cardsRemaining} 张公式/概念闪卡未掌握，用碎片 15 分钟快速过一遍最适合考前记忆巩固。`,
      actionLabel: '加入清单',
      suggestedItem: {
        time: '20 min',
        title: `速记闪卡快刷（${Math.min(20, diagnostics.cardsRemaining)} 张）`,
        detail: '利用碎片时间快速翻卡，卡壳的卡片点“没记住”留在考前最后复看。',
        links: [{ label: '背速记卡', kind: 'tab', tab: 'cards' }]
      }
    });
  }

  return {
    urgencyLevel,
    urgencyLabel,
    hoursLeft,
    effectiveHours,
    headline,
    tips: tips.slice(0, 4)
  };
}
