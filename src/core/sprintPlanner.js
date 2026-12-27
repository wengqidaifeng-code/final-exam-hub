/**
 * Per-Subject Interactive Sprint Planner & Smart Advice Engine.
 *
 * Lets students author and customize their own pre-exam sprint plan
 * (exam countdown, ROI priority ordering, phased checklist with one-click jumps,
 * 60-point survival checklist, and strategic skip / exam time allocation),
 * while continuously generating concrete, data-driven suggestions from the
 * subject's real chapters, question types, mastery stats, and remaining hours.
 */
import { isSubjective } from './judge.js';
import { isMasteredStat, isWeakStat } from './mastery.js';
import { isDueStat } from './reviewScheduler.js';

export const TARGET_TIERS = {
  pass60: {
    id: 'pass60',
    label: '保 60 分过线',
    badge: '保底 60 分',
    strategy: '优先吃透客观题与高频基础模板，守住 60 分及格红线，果断战略性放弃偏难题。'
  },
  solid75: {
    id: 'solid75',
    label: '先稳 60 · 冲 75+',
    badge: '先稳 60 · 再冲 75+',
    strategy: '按分值性价比倒排顺序：先清高频客观题与套路大题，再背速记卡并清零错题。'
  },
  high85: {
    id: 'high85',
    label: '先稳 60 · 冲 85+ 高分',
    badge: '先稳 60 · 再冲 85+',
    strategy: '全章覆盖 + 错题清零 + 闭卷限时模考 + 难点/综合变式拔高，稳冲 85+ 高分。'
  }
};

export const BASELINE_LEVELS = {
  zero: { id: 'zero', label: '零基础 / 刚开坑', desc: '先看章要点与核心公式，再刷高频客观题建立手感' },
  review: { id: 'review', label: '学过一遍 · 查漏补缺', desc: '边刷边查薄弱章，重点攻克核心大题与易错点' },
  sprint: { id: 'sprint', label: '有基础 · 冲刺提分', desc: '直接主攻未掌握题、错题清零与 1:1 限时模考' }
};

function uid(prefix = 'sp') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function formatLocalDateTime(ms) {
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function parseLocalDateTime(str) {
  if (!str || typeof str !== 'string') return null;
  const m = str.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?$/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const da = Number(m[3]);
  const hh = m[4] != null ? Number(m[4]) : 14;
  const mm = m[5] != null ? Number(m[5]) : 0;
  const d = new Date(y, mo, da, hh, mm, 0, 0);
  if (Number.isNaN(d.getTime())) return null;
  return d.getTime();
}

export function formatShortDateTime(ms) {
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function formatMonthDay(ms) {
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

export function formatCountdown(examDateTime, nowMs = Date.now()) {
  const targetMs = parseLocalDateTime(examDateTime);
  if (targetMs === null) {
    return { valid: false, expired: false, hoursLeft: null, text: '尚未设定开考时间', short: '未设时间' };
  }
  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) {
    return { valid: true, expired: true, hoursLeft: 0, text: '已到开考时间 / 自主复盘中', short: '已开考' };
  }
  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const hoursLeft = Math.round((diffMs / 3600000) * 10) / 10;
  const text =
    days > 0
      ? `${days} 天 ${pad2(hours)} 小时 ${pad2(mins)} 分 ${pad2(secs)} 秒`
      : `${pad2(hours)} 小时 ${pad2(mins)} 分 ${pad2(secs)} 秒`;
  const short = days > 0 ? `${days}天${hours}小时` : `${Math.max(1, Math.round(hoursLeft))}小时`;
  return { valid: true, expired: false, hoursLeft, days, hours, mins, secs, text, short };
}

export function defaultSprintConfig({ examDate = '', nowMs = Date.now() } = {}) {
  const roundedStart = new Date(nowMs);
  roundedStart.setSeconds(0, 0);
  const mins = roundedStart.getMinutes();
  roundedStart.setMinutes(mins < 30 ? 0 : 30);

  const hasExplicitDate = Boolean(examDate && /^\d{4}-\d{2}-\d{2}$/.test(examDate));
  let examDateTime = '';
  if (hasExplicitDate) {
    examDateTime = `${examDate}T14:00`;
  } else {
    const defExam = new Date(roundedStart.getTime() + 48 * 3600 * 1000);
    defExam.setHours(14, 0, 0, 0);
    examDateTime = formatLocalDateTime(defExam.getTime());
  }

  return {
    examDateTime,
    examDateIsDefault: !hasExplicitDate,
    examDateUpdatedAt: hasExplicitDate ? nowMs : 0,
    startDateTime: formatLocalDateTime(roundedStart.getTime()),
    dailyHours: 6,
    targetTier: 'solid75',
    baseline: 'review',
    focusChapters: [],
    title: '',
    strategyNote: ''
  };
}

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

function buildSurvivalDefaults(diagnostics) {
  const items = [];
  // Extract concise focus highlights across chapters
  const chList = diagnostics.chapterStats.filter((c) => c.focus.length > 0);
  if (chList.length) {
    chList.slice(0, 6).forEach((c, idx) => {
      const topPts = c.focus.slice(0, 2).join('；');
      items.push({
        id: `surv-ch-${idx}`,
        title: `${c.code}《${c.title}》核心必背`,
        detail: topPts,
        custom: false
      });
    });
  }
  if (diagnostics.cardsTotal > 0) {
    items.push({
      id: 'surv-cards',
      title: `考前 10 分钟过一遍高频速记卡（共 ${diagnostics.cardsTotal} 张）`,
      detail: '重点看公式符号、单位换算、关键定义与自己标星/易忘的卡片。',
      custom: false
    });
  }
  items.push({
    id: 'surv-discipline',
    title: '进场硬纪律（杜绝低级丢分）',
    detail: '大题先写公式再代数据，写清单位与正负号；客观题涂卡/填表逐题核对题号，交卷前留 10 分钟复查。',
    custom: false
  });
  return items;
}

function buildSkipDefaults(diagnostics, config, hoursLeft) {
  const tier = config?.targetTier || 'solid75';
  const items = [];

  if (hoursLeft <= 24 || tier === 'pass60') {
    items.push({
      id: 'skip-deep',
      title: '果断放弃陌生冷门题库与超纲拓展推导',
      detail: '时间紧迫时绝不去到处找新资料堆焦虑，死磕站内核心题库、高频母题和自己的错题本就够稳过！',
      custom: false
    });
  } else {
    items.push({
      id: 'skip-perfection',
      title: '不要在单一冷门难题上死磕超过 15 分钟',
      detail: '卡壳超过 15 分钟立刻标记收藏并看思路拆解，优先保证高性价比板块全部通关，回头再补难点。',
      custom: false
    });
  }

  const hardChs = diagnostics.chapterStats.filter((c) => c.difficult.length > 0).slice(0, 3);
  if (hardChs.length) {
    items.push({
      id: 'skip-traps',
      title: '高频易错雷区提醒（考场切忌踩坑）',
      detail: hardChs.map((c) => `${c.code}：${c.difficult[0]}`).join('；'),
      custom: false
    });
  }

  if (config?.baseline === 'zero') {
    items.push({
      id: 'skip-zero',
      title: '零基础急救原则：先拿过程分与基础客观题',
      detail: '不要从头逐字啃厚教材！直接「看章要点 → 刷本章客观题 → 背核心模板」，每小时都要有可验收的得分产出。',
      custom: false
    });
  } else {
    items.push({
      id: 'skip-passive',
      title: '拒绝纯“看书/看答案”的假努力',
      detail: '计算题和简答题必须关掉答案自己动笔写一遍关键词或算一遍数字，否则考场极易眼熟手生。',
      custom: false
    });
  }

  return items;
}

function buildExamTimeAllocation(diagnostics) {
  const tpl = diagnostics.examTemplates[0];
  const mins = tpl?.cardMin || 120;
  if (diagnostics.objTotal > 0 && diagnostics.subTotal > 0) {
    const objMin = Math.round(mins * 0.28);
    const subMin = Math.round(mins * 0.58);
    const revMin = Math.max(10, mins - objMin - subMin);
    return `考场时间分配建议（${mins} 分钟）：客观题约 ${objMin} 分钟速战速决并立即核对题号；核心大题/计算约 ${subMin} 分钟（先写公式再代入数值，不省步骤）；最后 ${revMin} 分钟专门检查单位、正负号与漏填项。`;
  }
  return `考场时间分配建议（${mins} 分钟）：前 ${Math.round(mins * 0.75)} 分钟按先易后难稳步作答，卡壳题先做标记跳过；最后 ${Math.round(mins * 0.25)} 分钟集中攻克标记题并复查关键步骤与答题卡。`;
}

function pickStageSlots(startMs, examMs, count) {
  const spanMs = Math.max(4 * 3600 * 1000, examMs - startMs);
  const effectiveEnd = examMs - 90 * 60 * 1000;
  const usableStart = startMs;
  const usableSpan = Math.max(2 * 3600 * 1000, effectiveEnd - usableStart);
  const slots = [];
  for (let i = 0; i < count; i++) {
    const s = usableStart + (usableSpan * i) / count;
    const e = usableStart + (usableSpan * (i + 1)) / count;
    const sDate = new Date(s);
    const eDate = new Date(e);
    const sameDay =
      sDate.getFullYear() === eDate.getFullYear() &&
      sDate.getMonth() === eDate.getMonth() &&
      sDate.getDate() === eDate.getDate();
    const label = sameDay
      ? `${formatMonthDay(s)} ${pad2(sDate.getHours())}:${pad2(sDate.getMinutes())}–${pad2(eDate.getHours())}:${pad2(eDate.getMinutes())}`
      : `${formatShortDateTime(s)} — ${formatShortDateTime(e)}`;
    slots.push({ startMs: s, endMs: e, label });
  }
  return slots;
}

/**
 * Generate a complete, editable sprint plan tailored to the subject & student's config.
 */
export function generateSprintPlan({ subjectMeta, subjectData, subjectDb, config = {}, nowMs = Date.now() }) {
  const baseCfg = defaultSprintConfig({ examDate: '', nowMs });
  const mergedCfg = { ...baseCfg, ...config };
  const diagnostics = buildSubjectDiagnostics({ subjectMeta, subjectData, subjectDb });

  const startMs = parseLocalDateTime(mergedCfg.startDateTime) ?? nowMs;
  const examMs = parseLocalDateTime(mergedCfg.examDateTime) ?? startMs + 48 * 3600 * 1000;
  const hoursLeft = Math.max(1, Math.round((Math.max(0, examMs - startMs) / 3600000)));
  const tierMeta = TARGET_TIERS[mergedCfg.targetTier] || TARGET_TIERS.solid75;

  const autoTitle =
    mergedCfg.title?.trim() ||
    `${hoursLeft <= 120 ? `${hoursLeft} 小时` : `${Math.ceil(hoursLeft / 24)} 天`}期末冲刺规划（${formatShortDateTime(startMs)} — ${formatShortDateTime(examMs)}）`;
  const autoStrategy = mergedCfg.strategyNote?.trim() || tierMeta.strategy;

  // Order chapters: student's focusChapters first, then by chapter order or weakness
  const focusSet = new Set(Array.isArray(mergedCfg.focusChapters) ? mergedCfg.focusChapters.map(Number) : []);
  const activeChapters = diagnostics.chapterStats.filter((c) => c.total > 0);
  const orderedChapters = [...activeChapters].sort((a, b) => {
    const af = focusSet.has(a.ch) ? 0 : 1;
    const bf = focusSet.has(b.ch) ? 0 : 1;
    if (af !== bf) return af - bf;
    if (mergedCfg.baseline === 'sprint') return b.priorityScore - a.priorityScore;
    return a.ch - b.ch;
  });

  // Group chapters into 2–3 study phases depending on chapter count & urgency
  const phaseGroups = [];
  if (orderedChapters.length <= 3) {
    if (orderedChapters.length) phaseGroups.push(orderedChapters);
  } else if (hoursLeft <= 24) {
    // Tight crunch: top-half chapters in phase 1, remaining in phase 2
    const mid = Math.ceil(orderedChapters.length / 2);
    phaseGroups.push(orderedChapters.slice(0, mid));
    phaseGroups.push(orderedChapters.slice(mid));
  } else {
    const perGroup = Math.ceil(orderedChapters.length / Math.min(3, Math.ceil(orderedChapters.length / 2)));
    for (let i = 0; i < orderedChapters.length; i += perGroup) {
      phaseGroups.push(orderedChapters.slice(i, i + perGroup));
    }
  }

  // Total work phases = chapter groups + 1 consolidation phase (+ final pre-exam 90min phase)
  const workPhaseCount = phaseGroups.length + 1;
  const slots = pickStageSlots(startMs, examMs, workPhaseCount);
  const phases = [];

  const cnNums = ['一', '二', '三', '四', '五', '六', '七', '八'];

  phaseGroups.forEach((group, gIdx) => {
    const slot = slots[gIdx];
    const items = group.map((c) => {
      const focusSnippet = c.focus.length ? `核心：${c.focus.slice(0, 2).join('、')}。` : '';
      const workload =
        c.unmastered < c.total
          ? `共 ${c.total} 题（还剩 ${c.unmastered} 题未掌握${c.wrong ? `，含 ${c.wrong} 错题` : ''}）。`
          : `共 ${c.total} 题（客观 ${c.objCount} + 大题 ${c.subCount}）。`;
      const estMins = Math.max(25, Math.min(90, Math.round(c.unmastered * 2.2 + 15)));
      const links = [
        { label: `看${c.code}`, kind: 'chapter-read', ch: c.ch },
        { label: `刷${c.code}`, kind: 'chapter-practice', ch: c.ch }
      ];
      if (c.subCount > 0 && mergedCfg.targetTier !== 'pass60') {
        links.push({ label: `${c.code}大题`, kind: 'subjective-chapter', ch: c.ch });
      }
      return {
        id: uid('item'),
        time: `约 ${estMins} min`,
        title: `${c.code}《${c.title}》速通 + 刷题`,
        detail: `${focusSnippet}${workload}`,
        done: false,
        custom: false,
        links
      };
    });

    // Add a mini big-question / card drill at the end of the first phase if subject has examples or subjective Qs
    if (gIdx === 0 && (diagnostics.examplesTotal > 0 || diagnostics.subTotal > 0)) {
      items.push({
        id: uid('item'),
        time: '约 45 min',
        title: `本阶段核心大题 / 母题纸笔过关`,
        detail: '不用看答案，先在草稿纸完整列式推导 3–5 道高频大题，核对每一步得分点。',
        done: false,
        custom: false,
        links:
          diagnostics.examplesTotal > 0
            ? [{ label: '看高频母题', kind: 'tab', tab: 'examples' }]
            : [{ label: '练大题拆解', kind: 'tab', tab: 'subjective' }]
      });
    }

    const chCodes = group.map((c) => c.code).join('、');
    phases.push({
      id: uid('phase'),
      badge: `阶段${cnNums[gIdx] || gIdx + 1}`,
      title: `${slot.label}`,
      timeRange: slot.label,
      goal: `目标：拿下 ${chCodes} 核心考点与高频题`,
      items
    });
  });

  // Consolidation Phase: wrong book + flashcards + mock exam
  const consSlot = slots[workPhaseCount - 1];
  const consItems = [
    {
      id: uid('item'),
      time: '约 45 min',
      title: `错题本清零专项${diagnostics.wrongCount ? `（当前 ${diagnostics.wrongCount} 题）` : ''}`,
      detail: '逐题消灭所有错题与收藏题，用独立作答检验是否真正掌握，避免考场重踩旧坑。',
      done: false,
      custom: false,
      links: [{ label: '打开错题本', kind: 'practice-wrong' }]
    }
  ];

  if (diagnostics.cardsTotal > 0) {
    consItems.push({
      id: uid('item'),
      time: '约 30 min',
      title: `高频公式与概念闪卡全量速过（${diagnostics.cardsTotal} 张）`,
      detail: '快速过一遍全库速记卡，把仍模糊的公式/术语加入下方「保命清单」。',
      done: false,
      custom: false,
      links: [{ label: '刷速记闪卡', kind: 'tab', tab: 'cards' }]
    });
  }

  if (mergedCfg.targetTier !== 'pass60' && diagnostics.examTemplates.length > 0) {
    consItems.push({
      id: uid('item'),
      time: '约 90–120 min',
      title: `仿真闭卷模考 1 套（校准考场节奏）`,
      detail: '严格限时完成 1 套仿真卷，训练时间分配与抗压手感，考后复盘全部失分点。',
      done: false,
      custom: false,
      links: [{ label: '去仿真模考', kind: 'tab', tab: 'exams' }]
    });
  }

  consItems.push({
    id: uid('item'),
    time: '约 30 min',
    title: '考场速查表全书 30 分钟扫描',
    detail: '通览全部核心公式、易错警示与对比总结，完成最后一次全局串讲。',
    done: false,
    custom: false,
    links: [{ label: '打开速查表', kind: 'cheatsheet' }]
  });

  phases.push({
    id: uid('phase'),
    badge: `阶段${cnNums[phases.length] || phases.length + 1}`,
    title: `${consSlot.label} · 错题清零与总复盘`,
    timeRange: consSlot.label,
    goal: '目标：错题清零 + 核心公式闭眼默写 + 考前总扫描',
    items: consItems
  });

  // Final Pre-Exam 90 Minutes Phase
  const preStart = examMs - 90 * 60 * 1000;
  const preMid = examMs - 50 * 60 * 1000;
  const preLabel = `${formatMonthDay(examMs)} ${pad2(new Date(preStart).getHours())}:${pad2(new Date(preStart).getMinutes())}–${pad2(new Date(examMs).getHours())}:${pad2(new Date(examMs).getMinutes())}`;
  phases.push({
    id: uid('phase'),
    badge: `阶段${cnNums[phases.length] || phases.length + 1}`,
    title: `考前 90 分钟（${preLabel}）`,
    timeRange: preLabel,
    goal: '目标：养足精力 · 过保命清单 · 严守考场答题红线',
    items: [
      {
        id: uid('item'),
        time: `${pad2(new Date(preStart).getHours())}:${pad2(new Date(preStart).getMinutes())}–${pad2(new Date(preMid).getHours())}:${pad2(new Date(preMid).getMinutes())}`,
        title: '休整回血：正常吃饭、小憩 20–30 分钟',
        detail: '保持考试两小时头脑清醒，不要再碰偏题怪题制造焦虑！',
        done: false,
        custom: false,
        links: []
      },
      {
        id: uid('item'),
        time: `${pad2(new Date(preMid).getHours())}:${pad2(new Date(preMid).getMinutes())}–${pad2(new Date(examMs - 10 * 60 * 1000).getHours())}:${pad2(new Date(examMs - 10 * 60 * 1000).getMinutes())}`,
        title: '考前最后速览「60 分保命清单」+ 检查文具证件',
        detail: '默念高频口诀与必背公式，带齐准考证/学生证/计算器/黑笔，进考场稳拿每一分！',
        done: false,
        custom: false,
        links: [{ label: '考前急救打印', kind: 'cram-print' }]
      }
    ]
  });

  return {
    version: 1,
    mode: 'suggested',
    updatedAt: nowMs,
    config: {
      ...mergedCfg,
      title: autoTitle,
      strategyNote: autoStrategy
    },
    phases,
    survivalItems: buildSurvivalDefaults(diagnostics),
    skipItems: buildSkipDefaults(diagnostics, mergedCfg, hoursLeft),
    examTimeNote: buildExamTimeAllocation(diagnostics)
  };
}

/**
 * Create a clean blank custom plan for students who want to write everything themselves.
 */
export function createBlankSprintPlan({ subjectMeta, subjectData, subjectDb, config = {}, nowMs = Date.now() }) {
  const baseCfg = defaultSprintConfig({ examDate: '', nowMs });
  const mergedCfg = { ...baseCfg, ...config };
  const diagnostics = buildSubjectDiagnostics({ subjectMeta, subjectData, subjectDb });
  const tierMeta = TARGET_TIERS[mergedCfg.targetTier] || TARGET_TIERS.solid75;

  return {
    version: 1,
    mode: 'custom',
    updatedAt: nowMs,
    config: {
      ...mergedCfg,
      title: mergedCfg.title?.trim() || `${diagnostics.subjectName} · 我的自定义冲刺规划`,
      strategyNote: mergedCfg.strategyNote?.trim() || tierMeta.strategy
    },
    phases: [
      {
        id: uid('phase'),
        badge: '阶段一',
        title: '今日冲刺任务',
        timeRange: '自定义时段',
        goal: '点击下方「+ 添加任务」自由编排你的复习节奏，也可点击上方智能建议一键加入清单',
        items: [
          {
            id: uid('item'),
            time: '19:00–20:30',
            title: '我的第一项冲刺任务（点右侧编辑按钮可修改）',
            detail: '写下你要攻克的章节、题量或公式目标，完成后打勾打卡。',
            done: false,
            custom: true,
            links: [{ label: '去刷题', kind: 'tab', tab: 'types' }]
          }
        ]
      }
    ],
    survivalItems: buildSurvivalDefaults(diagnostics).slice(0, 2),
    skipItems: buildSkipDefaults(diagnostics, mergedCfg, 48).slice(0, 2),
    examTimeNote: buildExamTimeAllocation(diagnostics)
  };
}

export function normalizeSprintPlan(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.phases)) return null;
  return {
    version: 1,
    mode: raw.mode === 'custom' ? 'custom' : 'suggested',
    updatedAt: Math.max(0, Number(raw.updatedAt) || 0),
    config: {
      examDateTime: String(raw.config?.examDateTime || ''),
      examDateIsDefault: Boolean(raw.config?.examDateIsDefault),
      examDateUpdatedAt: Math.max(0, Number(raw.config?.examDateUpdatedAt) || 0),
      startDateTime: String(raw.config?.startDateTime || ''),
      dailyHours: Math.max(1, Math.min(16, Number(raw.config?.dailyHours) || 6)),
      targetTier: TARGET_TIERS[raw.config?.targetTier] ? raw.config.targetTier : 'solid75',
      baseline: BASELINE_LEVELS[raw.config?.baseline] ? raw.config.baseline : 'review',
      focusChapters: Array.isArray(raw.config?.focusChapters)
        ? raw.config.focusChapters.map(Number).filter(Number.isFinite)
        : [],
      title: String(raw.config?.title || ''),
      strategyNote: String(raw.config?.strategyNote || '')
    },
    phases: raw.phases
      .filter((p) => p && typeof p === 'object')
      .map((p, idx) => ({
        id: String(p.id || `phase-${idx + 1}`),
        badge: String(p.badge || `阶段${idx + 1}`),
        title: String(p.title || '复习阶段'),
        timeRange: String(p.timeRange || ''),
        goal: String(p.goal || ''),
        items: Array.isArray(p.items)
          ? p.items
              .filter((it) => it && typeof it === 'object')
              .map((it, j) => ({
                id: String(it.id || `item-${idx}-${j}`),
                time: String(it.time || ''),
                title: String(it.title || '复习任务'),
                detail: String(it.detail || ''),
                done: Boolean(it.done),
                custom: Boolean(it.custom),
                links: Array.isArray(it.links) ? it.links.filter((l) => l && l.label && l.kind) : []
              }))
          : []
      })),
    survivalItems: Array.isArray(raw.survivalItems)
      ? raw.survivalItems
          .filter((x) => x && typeof x === 'object')
          .map((x, i) => ({
            id: String(x.id || `surv-${i}`),
            title: String(x.title || ''),
            detail: String(x.detail || ''),
            custom: Boolean(x.custom)
          }))
      : [],
    skipItems: Array.isArray(raw.skipItems)
      ? raw.skipItems
          .filter((x) => x && typeof x === 'object')
          .map((x, i) => ({
            id: String(x.id || `skip-${i}`),
            title: String(x.title || ''),
            detail: String(x.detail || ''),
            custom: Boolean(x.custom)
          }))
      : [],
    examTimeNote: String(raw.examTimeNote || '')
  };
}

export function computeSprintProgress(plan) {
  const items = (plan?.phases || []).flatMap((p) => p.items || []);
  const total = items.length;
  const done = items.filter((it) => it.done).length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  return { done, total, pct };
}

export function toggleSprintItem(plan, phaseId, itemId) {
  if (!plan) return plan;
  return {
    ...plan,
    updatedAt: Date.now(),
    phases: plan.phases.map((p) =>
      p.id !== phaseId
        ? p
        : {
            ...p,
            items: p.items.map((it) => (it.id === itemId ? { ...it, done: !it.done } : it))
          }
    )
  };
}

export function resetSprintProgress(plan) {
  if (!plan) return plan;
  return {
    ...plan,
    updatedAt: Date.now(),
    phases: plan.phases.map((p) => ({
      ...p,
      items: p.items.map((it) => ({ ...it, done: false }))
    }))
  };
}

export function addSprintPhase(plan, { badge, title, goal = '' }) {
  const nextIdx = (plan?.phases?.length || 0) + 1;
  const nextPhase = {
    id: uid('phase'),
    badge: String(badge || `阶段${nextIdx}`).trim() || `阶段${nextIdx}`,
    title: String(title || '自定义复习阶段').trim() || '自定义复习阶段',
    timeRange: '',
    goal: String(goal || '').trim(),
    items: []
  };
  return {
    ...plan,
    mode: 'custom',
    updatedAt: Date.now(),
    phases: [...(plan?.phases || []), nextPhase]
  };
}

export function updateSprintPhase(plan, phaseId, patch) {
  return {
    ...plan,
    mode: 'custom',
    updatedAt: Date.now(),
    phases: plan.phases.map((p) =>
      p.id !== phaseId
        ? p
        : {
            ...p,
            badge: patch.badge != null ? String(patch.badge).trim() || p.badge : p.badge,
            title: patch.title != null ? String(patch.title).trim() || p.title : p.title,
            goal: patch.goal != null ? String(patch.goal).trim() : p.goal
          }
    )
  };
}

export function deleteSprintPhase(plan, phaseId) {
  return {
    ...plan,
    mode: 'custom',
    updatedAt: Date.now(),
    phases: plan.phases.filter((p) => p.id !== phaseId)
  };
}

export function addSprintItem(plan, phaseId, { time = '', title, detail = '', links = [] }) {
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) return plan;
  const newItem = {
    id: uid('item'),
    time: String(time || '').trim(),
    title: cleanTitle,
    detail: String(detail || '').trim(),
    done: false,
    custom: true,
    links: Array.isArray(links) ? links : []
  };
  return {
    ...plan,
    mode: 'custom',
    updatedAt: Date.now(),
    phases: plan.phases.map((p) => (p.id === phaseId ? { ...p, items: [...p.items, newItem] } : p))
  };
}

export function updateSprintItem(plan, phaseId, itemId, patch) {
  return {
    ...plan,
    mode: 'custom',
    updatedAt: Date.now(),
    phases: plan.phases.map((p) =>
      p.id !== phaseId
        ? p
        : {
            ...p,
            items: p.items.map((it) =>
              it.id !== itemId
                ? it
                : {
                    ...it,
                    time: patch.time != null ? String(patch.time).trim() : it.time,
                    title: patch.title != null ? String(patch.title).trim() || it.title : it.title,
                    detail: patch.detail != null ? String(patch.detail).trim() : it.detail,
                    links: Array.isArray(patch.links) ? patch.links : it.links,
                    custom: true
                  }
            )
          }
    )
  };
}

export function deleteSprintItem(plan, phaseId, itemId) {
  return {
    ...plan,
    mode: 'custom',
    updatedAt: Date.now(),
    phases: plan.phases.map((p) =>
      p.id === phaseId ? { ...p, items: p.items.filter((it) => it.id !== itemId) } : p
    )
  };
}

export function moveSprintItem(plan, phaseId, itemId, delta) {
  return {
    ...plan,
    mode: 'custom',
    updatedAt: Date.now(),
    phases: plan.phases.map((p) => {
      if (p.id !== phaseId) return p;
      const idx = p.items.findIndex((it) => it.id === itemId);
      const next = idx + delta;
      if (idx < 0 || next < 0 || next >= p.items.length) return p;
      const arr = [...p.items];
      const [moved] = arr.splice(idx, 1);
      arr.splice(next, 0, moved);
      return { ...p, items: arr };
    })
  };
}

export function appendSuggestedTaskToPlan(plan, suggestedItem) {
  if (!plan || !suggestedItem?.title) return plan;
  let targetPhase = plan.phases.find((p) => p.items.some((it) => !it.done)) || plan.phases[0];
  let nextPlan = plan;
  if (!targetPhase) {
    nextPlan = addSprintPhase(plan, { badge: '阶段一', title: '智能建议任务', goal: '按建议逐项打卡' });
    targetPhase = nextPlan.phases[0];
  }
  return addSprintItem(nextPlan, targetPhase.id, {
    time: suggestedItem.time || '约 45 min',
    title: suggestedItem.title,
    detail: suggestedItem.detail || '',
    links: suggestedItem.links || []
  });
}

export function addNoteListItem(plan, field, { title, detail = '' }) {
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle || !['survivalItems', 'skipItems'].includes(field)) return plan;
  return {
    ...plan,
    mode: 'custom',
    updatedAt: Date.now(),
    [field]: [
      ...(plan[field] || []),
      { id: uid(field === 'survivalItems' ? 'surv' : 'skip'), title: cleanTitle, detail: String(detail || '').trim(), custom: true }
    ]
  };
}

export function deleteNoteListItem(plan, field, itemId) {
  if (!['survivalItems', 'skipItems'].includes(field)) return plan;
  return {
    ...plan,
    mode: 'custom',
    updatedAt: Date.now(),
    [field]: (plan[field] || []).filter((x) => x.id !== itemId)
  };
}
