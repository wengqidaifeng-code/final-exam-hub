/**
 * Suggested & blank sprint plan builders, survival/skip defaults, and time-slot allocation.
 */
import {
  TARGET_TIERS,
  uid,
  pad2,
  parseLocalDateTime,
  formatShortDateTime,
  formatMonthDay,
  defaultSprintConfig
} from './timeAndConfig.js';
import { buildSubjectDiagnostics } from './diagnosticsAndAdvice.js';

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
