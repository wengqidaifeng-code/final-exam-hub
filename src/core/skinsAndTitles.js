/**
 * Museum-Grade Skins, Unlockable Titles, Compliant Display Preferences & Weekly Discipline Contract.
 *
 * - 6 art-directed exclusive skins backed by curated museum/public-domain/CC photography & fine art
 *   in `public/images/skins/`, layered with bespoke CSS design tokens & tactile micro-textures.
 * - 16 non-cheatable titles spanning all 6 motivation tracks (Beacon Crown, Subject Pilot,
 *   Collective Energy Pool, Ambient Cheer, Knowledge Contributor, Long-Term Discipline).
 * - Full `safeSetItem` persistence + conflict-free cross-device cloud sync merge.
 * - Live 15-second skin try-on preview so every student can inspect any locked skin immediately.
 */
import { safeGetItem, safeSetItem, safeParseJson } from './dataMigration.js';
import { getLocalDateKey, getWeekRangeKeys } from './dateUtils.js';
import { loadDailySummaries, loadStudyEvents } from './studyEvents.js';
import { loadDisciplineState, evaluateTodayMinimumStatus } from './disciplineChallenge.js';
import { evaluateAchievements } from './achievements.js';
import { loadSubjectDB, getColorMode } from './storage/subjectStore.js';
import { SUBJECTS } from '../subjects/registry.js';

export const COSMETICS_KEY = 'feh-motivation-cosmetics-v1';

export const PRESET_ANON_ALIASES = [
  '拉普拉斯小猫',
  '傅里叶漫游者',
  '高斯正态兔',
  '模电稳压器',
  '麦克斯韦旅人',
  '微积分松鼠',
  '线性代数狐',
  '深夜台灯君',
  '贝叶斯猫头鹰',
  '泰勒展开熊',
  '欧拉恒等鹿',
  '示波器守望者',
  '信号采样鲸',
  '香农信息鹤',
  '图灵机青鸟',
  '布尔逻辑喵',
  '马尔可夫雁',
  '电路闭环鹅',
  '宣纸抄书人',
  '自习室微光',
  '考前稳态侠',
  '错题终结喵',
  '图书馆窗边',
  '清晨背书鹿'
];

export const PRESET_MOTTOS = [
  { id: 'steady', text: '稳扎稳打，今天多攻克一章' },
  { id: 'errors', text: '错题清零，考场稳赢' },
  { id: 'focus', text: '放下手机，沉浸这一轮番茄钟' },
  { id: 'together', text: '同窗共学，谁都不掉队' },
  { id: 'pass', text: '基础题零失误，压轴题争高分' },
  { id: 'calm', text: '按部就班，保持自己的节奏' },
  { id: 'morning', text: '早睡早起，高效复习不熬夜' },
  { id: 'concept', text: '吃透原理，举一反三' },
  { id: 'sprint', text: '期末冲刺中，保持专注' },
  { id: 'spark', text: '点亮微光，照亮自习室' }
];

export const CHEER_KINDS = [
  { id: 'spark', icon: '✨', label: '送一束微光', toast: '给你送来一束自习微光，稳住节奏！' },
  { id: 'clap', icon: '👏', label: '隔空击掌', toast: '与你隔空击掌，继续冲刺！' },
  { id: 'pomodoro', icon: '🍅', label: '番茄钟打卡', toast: '刚完成一轮专注番茄钟，邀你一起进入心流！' },
  { id: 'exam_pass', icon: '🎯', label: '模考上岸', toast: '刚打完一场模考，把好运和手感传给你！' }
];

/**
 * 6 Handcrafted Exclusive Skins (3 deep nocturnal worlds + 3 luminous editorial day worlds)
 */
export const SKIN_CATALOG = [
  {
    id: 'default',
    name: '学院默认 · 清朗纸面',
    subtitle: '随明亮 / 暖纸 / 夜间基础模式自动切换',
    tone: 'adaptive',
    tier: '基础',
    badge: '默认',
    cardArt: '',
    bgArt: '',
    credit: 'Final Exam Hub 默认视觉体系',
    swatches: ['#f7f8fc', '#514ed6', '#ffab72', '#1b2240'],
    unlockDesc: '所有同学默认可用',
    unlockHint: '随时可恢复默认外观',
    isUnlocked: () => true,
    progress: () => ({ current: 1, target: 1, unit: '' })
  },
  {
    id: 'gilded-library',
    name: '鎏金书斋',
    subtitle: '布拉格斯特拉霍夫巴洛克藏书阁 · 曜黑古金典藏',
    tone: 'dark',
    tier: '榜首典藏',
    badge: '👑 灯塔限定',
    cardArt: './images/skins/gilded-library-card.webp',
    bgArt: './images/skins/gilded-library-bg.webp',
    credit: '实景素材：Strahov Theological Hall, Prague (CC BY-SA 3.0)',
    swatches: ['#121017', '#1d1824', '#e3b863', '#f6efe2'],
    unlockDesc: '登顶全站「今日灯塔」或进入全站日榜 Top 3，或单日有效专注满 150 分钟',
    unlockHint: '在位榜首期间自动激活；达成条件即永久收藏',
    isUnlocked: (ctx) =>
      Boolean(ctx.isCrown || ctx.isTop3 || ctx.crownCount >= 1 || ctx.todayEffectiveMin >= 150),
    progress: (ctx) => ({
      current: ctx.isCrown || ctx.isTop3 || ctx.crownCount >= 1 ? 150 : Math.min(150, ctx.todayEffectiveMin),
      target: 150,
      unit: '分钟/登顶'
    })
  },
  {
    id: 'song-celadon',
    name: '宋瓷青韵',
    subtitle: '北宋王希孟《千里江山图》真迹青绿 · 宣纸朱砂',
    tone: 'light',
    tier: '人文典藏',
    badge: '🖌 传世画卷',
    cardArt: './images/skins/song-celadon-card.webp',
    bgArt: './images/skins/song-celadon-bg.webp',
    credit: '藏品素材：北宋·王希孟《千里江山图》（故宫博物院，Public Domain）',
    swatches: ['#eef3f0', '#fbfbf7', '#2f7268', '#b83b32'],
    unlockDesc: '累计攻克 10 道历史错题，或有 1 条勘误/百科/口诀贡献被采纳',
    unlockHint: '把错题磨透或帮助同窗，即可收藏传世青绿画卷',
    isUnlocked: (ctx) =>
      Boolean(
        ctx.conqueredWrongs >= 10 ||
          ctx.honors.resolvedReports >= 1 ||
          ctx.honors.approvedWikis >= 1 ||
          ctx.honors.maxCommentLikes >= 5
      ),
    progress: (ctx) => ({
      current: Math.min(10, ctx.conqueredWrongs),
      target: 10,
      unit: '道错题'
    })
  },
  {
    id: 'oscilloscope',
    name: '示波器绿磷',
    subtitle: '实验室 CRT 李萨如荧光波形 · 精密工科仪表台',
    tone: 'dark',
    tier: '工科精装',
    badge: '⚡ 荧光校准',
    cardArt: './images/skins/oscilloscope-card.webp',
    bgArt: './images/skins/oscilloscope-bg.webp',
    credit: '实拍素材：CRT Lissajous 1:3 Oscilloscope (CC BY-SA 3.0)',
    swatches: ['#0c1110', '#121918', '#2ee59d', '#f5b749'],
    unlockDesc: '成为任意「单科领航员」，或将 1 个完整章节提升至 ≥75% 掌握，或累计答题 ≥ 40 题',
    unlockHint: '深耕任意一门课程即可点亮实验室荧光屏',
    isUnlocked: (ctx) =>
      Boolean(ctx.isSubjectLeader || ctx.healedChapters >= 1 || ctx.totalAnswered >= 40),
    progress: (ctx) => ({
      current: ctx.isSubjectLeader || ctx.healedChapters >= 1 ? 40 : Math.min(40, ctx.totalAnswered),
      target: 40,
      unit: '题'
    })
  },
  {
    id: 'gauss-blueprint',
    name: '高斯蓝图',
    subtitle: '1660《和谐大宇宙》星图铁氰蓝晒 · 数理手稿网格',
    tone: 'light',
    tier: '数理手稿',
    badge: '📐 蓝晒图纸',
    cardArt: './images/skins/gauss-blueprint-card.webp',
    bgArt: './images/skins/gauss-blueprint-bg.webp',
    credit: '馆藏素材：Andreas Cellarius《Harmonia Macrocosmica》1660 (Public Domain)',
    swatches: ['#ebf2fa', '#fafcff', '#1d56b8', '#c48a2c'],
    unlockDesc: '独立算对 3 道改数变式题，或完成 5 题闭卷隔日复测，或完成 1 场模拟考试',
    unlockHint: '靠真理解题和记忆留存解锁的数理蓝晒图纸',
    isUnlocked: (ctx) =>
      Boolean(ctx.variantCorrect >= 3 || ctx.retentionSample >= 5 || ctx.totalExams >= 1),
    progress: (ctx) => ({
      current: Math.min(5, Math.max(ctx.retentionSample, ctx.variantCorrect * 2)),
      target: 5,
      unit: '次验证'
    })
  },
  {
    id: 'aurora-observatory',
    name: '极光星台',
    subtitle: '罗弗敦极夜雪峰极光倒影 · 冰蓝星穹毛玻璃',
    tone: 'dark',
    tier: '共学纪念',
    badge: '🌌 极光共学',
    cardArt: './images/skins/aurora-observatory-card.webp',
    bgArt: './images/skins/aurora-observatory-bg.webp',
    credit: '摄影素材：Lofoten Aurora Borealis (CC BY 3.0)',
    swatches: ['#0c1222', '#141d35', '#5cd6f5', '#a78bfa'],
    unlockDesc: '参与达成一次「全站共学能量池」目标，或累计有效专注满 120 分钟',
    unlockHint: '与全站同学共同点亮目标，或累计两小时心流专注',
    isUnlocked: (ctx) =>
      Boolean((ctx.poolMilestoneReached && ctx.qualifiedForPool) || ctx.totalEffectiveMin >= 120),
    progress: (ctx) => ({
      current: Math.min(120, ctx.totalEffectiveMin),
      target: 120,
      unit: '分钟'
    })
  },
  {
    id: 'warm-lamp-study',
    name: '暖灯书桌',
    subtitle: '纽约公共图书馆玫瑰阅览室吊灯 · 琥珀暖光纸面',
    tone: 'light',
    tier: '伴学微光',
    badge: '🕯️ 暖灯初遇',
    cardArt: './images/skins/warm-lamp-study-card.webp',
    bgArt: './images/skins/warm-lamp-study-bg.webp',
    credit: '实景素材：Rose Main Reading Room, NYPL (CC BY-SA 4.0)',
    swatches: ['#f5efe4', '#fffbf2', '#b5652e', '#4e7a5b'],
    unlockDesc: '累计有效学习满 15 分钟，或完成 5 道有效刷题，或送出 1 束伴学微光',
    unlockHint: '极易解锁的第一套精装伴学皮肤，陪你开启复习节奏',
    isUnlocked: (ctx) =>
      Boolean(ctx.totalEffectiveMin >= 15 || ctx.totalAnswered >= 5 || ctx.cheersSent >= 1 || ctx.currentStreak >= 1),
    progress: (ctx) => ({
      current: Math.min(15, Math.max(ctx.totalEffectiveMin, ctx.totalAnswered * 3)),
      target: 15,
      unit: '分钟'
    })
  }
];

export const TITLE_CATALOG = [
  // Track 1: Beacon / Crown
  {
    id: 'beacon_crown',
    name: '今日自习灯塔',
    icon: '👑',
    track: '全站灯塔',
    tone: 'gold',
    desc: '登顶全站今日有效专注榜首（或进入日榜 Top 3）',
    isUnlocked: (ctx) => Boolean(ctx.isCrown || ctx.isTop3 || ctx.crownCount >= 1)
  },
  {
    id: 'crown_legend',
    name: '常青灯塔守望者',
    icon: '🏆',
    track: '全站灯塔',
    tone: 'gold',
    desc: '累计登顶全站灯塔 ≥ 3 次，或累计霸榜 ≥ 60 分钟',
    isUnlocked: (ctx) => Boolean(ctx.crownCount >= 3 || ctx.crownTotalSec >= 3600)
  },
  // Track 2: Subject & Healthy Micro-tracks
  {
    id: 'subject_pilot',
    name: '单科领航员',
    icon: '🧭',
    track: '单科赛道',
    tone: 'blue',
    desc: '在任意单科的今日有效专注中领跑，或单科累计答满 50 题',
    isUnlocked: (ctx) => Boolean(ctx.isSubjectLeader || ctx.maxSingleSubjectAnswered >= 50)
  },
  {
    id: 'dawn_reader',
    name: '晨读先锋',
    icon: '🌅',
    track: '健康作息',
    tone: 'ok',
    desc: '在清晨 06:00–09:00 时段完成有效专注或刷题（早睡早起不熬夜）',
    isUnlocked: (ctx) => Boolean(ctx.hasMorningStudy)
  },
  {
    id: 'error_reaper',
    name: '错题收割机',
    icon: '⚔️',
    track: '精准攻坚',
    tone: 'warn',
    desc: '通过跨时段检验真正攻克 ≥ 10 道历史错题',
    isUnlocked: (ctx) => ctx.conqueredWrongs >= 10
  },
  {
    id: 'variant_breaker',
    name: '变式破壁者',
    icon: '🧠',
    track: '深度理解',
    tone: 'blue',
    desc: '独立算对 ≥ 5 道改数变式重算题',
    isUnlocked: (ctx) => ctx.variantCorrect >= 5
  },
  {
    id: 'chapter_healer',
    name: '章节修补匠',
    icon: '🛠️',
    track: '精准攻坚',
    tone: 'ok',
    desc: '将一个完整章节的掌握度提升至 ≥ 75%',
    isUnlocked: (ctx) => ctx.healedChapters >= 1
  },
  // Track 3: Collective Pool
  {
    id: 'pool_luminary',
    name: '星夜同窗',
    icon: '🌌',
    track: '集体共学',
    tone: 'blue',
    desc: '当日贡献 ≥ 15 分钟有效学习参与全站共学能量池',
    isUnlocked: (ctx) => Boolean(ctx.qualifiedForPool || ctx.todayEffectiveMin >= 15)
  },
  // Track 4: Ambient Cheers
  {
    id: 'warm_lantern',
    name: '自习室暖灯',
    icon: '🕯️',
    track: '微光陪伴',
    tone: 'gold',
    desc: '向同科学习伙伴送出 ≥ 3 次加油微光',
    isUnlocked: (ctx) => ctx.cheersSent >= 3
  },
  // Track 5: Knowledge Contributors
  {
    id: 'errata_detective',
    name: '题库侦探',
    icon: '🔍',
    track: '知识共建',
    tone: 'ok',
    desc: '提交的题库勘误被管理员核实采纳 ≥ 1 次',
    isUnlocked: (ctx) => ctx.honors.resolvedReports >= 1
  },
  {
    id: 'mnemonic_master',
    name: '口诀大王',
    icon: '💡',
    track: '知识共建',
    tone: 'gold',
    desc: '在课程/单题讨论区分享的经验或口诀单条获赞 ≥ 5',
    isUnlocked: (ctx) => ctx.honors.maxCommentLikes >= 5
  },
  {
    id: 'wiki_editor',
    name: '学科编委',
    icon: '📖',
    track: '知识共建',
    tone: 'gold',
    desc: '提交的课程百科 / 经验指南通过审核上线',
    isUnlocked: (ctx) => ctx.honors.approvedWikis >= 1
  },
  // Track 6: Long-term Discipline & Mastery
  {
    id: 'steady_streak',
    name: '稳态连胜王',
    icon: '🔥',
    track: '长期自律',
    tone: 'warn',
    desc: '连续 5 天完成真实有效学习打卡',
    isUnlocked: (ctx) => ctx.longestStreak >= 5
  },
  {
    id: 'contract_keeper',
    name: '契约履行者',
    icon: '🔖',
    track: '长期自律',
    tone: 'gold',
    desc: '签署并达成一份「7 天期末自律契约」',
    isUnlocked: (ctx) => ctx.completedContracts >= 1
  },
  {
    id: 'true_master',
    name: '全卷通晓者',
    icon: '🎓',
    track: '长期自律',
    tone: 'ok',
    desc: '累计达到严格掌握（streak ≥ 3）的题目满 30 道',
    isUnlocked: (ctx) => ctx.totalMastered >= 30
  }
];

export function defaultCosmeticsState() {
  return {
    version: 1,
    equippedSkin: 'default',
    equippedTitle: '',
    unlockedSkins: { default: 1 },
    unlockedTitles: {},
    displayMode: 'anon', // 'anon' | 'nickname'
    anonAlias: '',
    nickname: '',
    mottoId: 'steady',
    localCheersSent: 0,
    weeklyContracts: {}, // { [weekKey]: { signedAt, targetDays, minDailyMin, completedAt } }
    updatedAt: 0
  };
}

export function normalizeCosmeticsState(raw) {
  const def = defaultCosmeticsState();
  if (!raw || typeof raw !== 'object') return def;
  const skinIds = new Set(SKIN_CATALOG.map((s) => s.id));
  const titleIds = new Set(TITLE_CATALOG.map((t) => t.id));
  const unlockedSkins = { default: 1 };
  for (const [k, v] of Object.entries(raw.unlockedSkins || {})) {
    if (skinIds.has(k) && Number(v) > 0) unlockedSkins[k] = Number(v);
  }
  const unlockedTitles = {};
  for (const [k, v] of Object.entries(raw.unlockedTitles || {})) {
    if (titleIds.has(k) && Number(v) > 0) unlockedTitles[k] = Number(v);
  }
  const equippedSkin = skinIds.has(raw.equippedSkin) ? raw.equippedSkin : 'default';
  const equippedTitle = titleIds.has(raw.equippedTitle) ? raw.equippedTitle : '';
  return {
    version: 1,
    equippedSkin,
    equippedTitle,
    unlockedSkins,
    unlockedTitles,
    displayMode: raw.displayMode === 'nickname' ? 'nickname' : 'anon',
    anonAlias: PRESET_ANON_ALIASES.includes(raw.anonAlias) ? raw.anonAlias : '',
    nickname: typeof raw.nickname === 'string' ? raw.nickname.trim().slice(0, 12) : '',
    mottoId: PRESET_MOTTOS.some((m) => m.id === raw.mottoId) ? raw.mottoId : 'steady',
    localCheersSent: Math.max(0, Number(raw.localCheersSent) || 0),
    weeklyContracts:
      raw.weeklyContracts && typeof raw.weeklyContracts === 'object' && !Array.isArray(raw.weeklyContracts)
        ? { ...raw.weeklyContracts }
        : {},
    updatedAt: Math.max(0, Number(raw.updatedAt) || 0)
  };
}

export function loadCosmeticsState() {
  return normalizeCosmeticsState(safeParseJson(safeGetItem(COSMETICS_KEY), null));
}

export function saveCosmeticsState(state, { updatedAt = Date.now() } = {}) {
  const norm = normalizeCosmeticsState(state);
  norm.updatedAt = Math.max(1, Number(updatedAt) || Date.now());
  safeSetItem(COSMETICS_KEY, norm);
  return norm;
}

export function mergeCosmeticsState(localRaw, remoteRaw) {
  const local = normalizeCosmeticsState(localRaw);
  if (!remoteRaw || typeof remoteRaw !== 'object') return local;
  const remote = normalizeCosmeticsState(remoteRaw);

  const unlockedSkins = { ...local.unlockedSkins };
  for (const [k, ts] of Object.entries(remote.unlockedSkins)) {
    if (!unlockedSkins[k] || ts < unlockedSkins[k]) unlockedSkins[k] = ts;
  }
  const unlockedTitles = { ...local.unlockedTitles };
  for (const [k, ts] of Object.entries(remote.unlockedTitles)) {
    if (!unlockedTitles[k] || ts < unlockedTitles[k]) unlockedTitles[k] = ts;
  }
  const weeklyContracts = { ...local.weeklyContracts };
  for (const [wk, rec] of Object.entries(remote.weeklyContracts || {})) {
    if (!weeklyContracts[wk] || (rec?.completedAt || 0) > (weeklyContracts[wk]?.completedAt || 0)) {
      weeklyContracts[wk] = rec;
    }
  }
  const pick = remote.updatedAt > local.updatedAt ? remote : local;
  return {
    version: 1,
    equippedSkin: unlockedSkins[pick.equippedSkin] ? pick.equippedSkin : 'default',
    equippedTitle: pick.equippedTitle && unlockedTitles[pick.equippedTitle] ? pick.equippedTitle : '',
    unlockedSkins,
    unlockedTitles,
    displayMode: pick.displayMode,
    anonAlias: pick.anonAlias || local.anonAlias || remote.anonAlias,
    nickname: pick.nickname,
    mottoId: pick.mottoId,
    localCheersSent: Math.max(local.localCheersSent, remote.localCheersSent),
    weeklyContracts,
    updatedAt: Math.max(local.updatedAt, remote.updatedAt)
  };
}

/**
 * Local mirror of server nickname validation for instant UI feedback before submitting.
 */
const LOCAL_NICK_ALLOWED_RE = /^[\p{Script=Han}a-zA-Z0-9·_\- ]+$/u;
const LOCAL_CONTACT_RE =
  /(https?:|www\.|\.(com|cn|net|org|xyz|top|cc|me|gg|io|tv|vip|app)\b|\d{7,}|(?:^|[^a-z])(?:v|vx|wx|qq|微|扣)\s*[:：_-]?\s*[a-z0-9_-]{4,})/i;
const LOCAL_BANNED = [
  '傻逼', '傻屄', '傻比', '沙比', '煞笔', '煞筆', '傻b', '操你', '草你', '草泥马', '草泥馬', '肏你',
  '妈的', '媽的', '尼玛', '尼瑪', '你妈', '你媽', '狗日', '去死', '弱智', '脑残', '腦殘', '智障',
  '死妈', '死媽', '司马', '贱人', '賤人', '婊子', '畜生', '杂种', '雜種', '滚蛋', '滾蛋', '傻叉',
  '母狗', '公狗', '臭逼', '装逼', '裝逼', '牛逼', '鸡巴', '雞巴', '逼崽', '龟儿子', '龜兒子',
  'nmsl', 'cnm', 'tmd', 'rnm', 'wdnmd', 'mlgb', 'nmb', 'ctmd', 'sabi', 'shabi',
  'fuck', 'shit', 'bitch', 'cunt', 'dick', 'cock', 'pussy', 'porn', 'nude', 'whore', 'slut',
  'asshole', 'bastard', 'faggot', 'nigger', 'nigga', 'nazi', 'hitler', 'rape', 'killself', 'suicide',
  '代考', '替考', '枪手', '槍手', '包过', '包過', '买答案', '買答案', '卖答案', '賣答案', '保分',
  '改成绩', '改成績', '刷单', '刷單', '兼职', '兼職', '加微', '加v', 'v信', '微信', '扣扣', '加q',
  '电报', '電報', '赌博', '賭博', '博彩', '色情', '约炮', '約炮', '裸聊', '招代理', '推广', '推廣',
  '广告', '廣告', '引流', '外挂', '外掛', '脚本代刷', '代刷',
  '管理员', '管理員', '官方', '站长', '站長', '系统通知', '系統通知', '系统公告', '系統公告', '客服',
  '法轮', '法輪', '藏独', '藏獨', '台独', '台獨', '港独', '港獨', '疆独', '疆獨', '六四', '天安门',
  '天安門', '反共', '共产党', '共產黨', '习近平', '習近平', '毛泽东', '毛澤東', '毒品', '冰毒', '大麻',
  '海洛因', '枪支', '槍支', '炸药', '炸藥', '自杀', '自殺', '暴恐', '邪教'
];
const LOCAL_EXACT_OR_TOKEN_BANNED = new Set([
  'sb', '2b', 'nb', 'ml', 'qq', 'wx', 'vx', 'tg', 'av', 'sm', 'jb', 'jj',
  'admin', 'administrator', 'moderator', 'system', 'official', 'root'
]);

export function validateNicknameLocal(raw) {
  const cleaned = String(raw || '')
    .normalize('NFKC')
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const chars = [...cleaned];
  if (chars.length < 2 || chars.length > 12) {
    return { ok: false, error: '昵称需为 2–12 个字符' };
  }
  if (!LOCAL_NICK_ALLOWED_RE.test(cleaned)) {
    return { ok: false, error: '仅支持中文、英文字母、数字及 · _ -' };
  }
  if (/^\d+$/.test(cleaned.replace(/\s+/g, ''))) {
    return { ok: false, error: '昵称不能是纯数字' };
  }
  const digitCount = (cleaned.match(/\d/g) || []).length;
  const folded = cleaned.toLowerCase().replace(/[\s·_\-]+/g, '');
  if (digitCount >= 7 || LOCAL_CONTACT_RE.test(cleaned) || LOCAL_CONTACT_RE.test(folded)) {
    return { ok: false, error: '禁止包含网址、联系方式或长数字' };
  }
  const tokens = cleaned.toLowerCase().split(/[\s·_\-]+/).filter(Boolean);
  if (LOCAL_EXACT_OR_TOKEN_BANNED.has(folded) || tokens.some((t) => LOCAL_EXACT_OR_TOKEN_BANNED.has(t))) {
    return { ok: false, error: '包含不合规或冒充官方词汇，请换一个阳光称呼' };
  }
  const digitStripped = folded.replace(/\d+/g, '');
  if (LOCAL_BANNED.some((w) => folded.includes(w) || (digitStripped.length >= 2 && digitStripped.includes(w)))) {
    return { ok: false, error: '包含不合规或敏感词汇，请换一个阳光称呼' };
  }
  if (/^(.)\1{4,}$/u.test(folded)) {
    return { ok: false, error: '重复字符过多，请更换昵称' };
  }
  return { ok: true, nickname: cleaned };
}

export function getSkinMeta(skinId) {
  return SKIN_CATALOG.find((s) => s.id === skinId) || SKIN_CATALOG[0];
}

export function getTitleMeta(titleId) {
  return TITLE_CATALOG.find((t) => t.id === titleId) || null;
}

/**
 * Weekly 7-Day Self-Discipline Contract (Mechanism 6)
 */
export function getCurrentWeekContractKey(now = new Date()) {
  const keys = getWeekRangeKeys(now);
  return keys[0] || getLocalDateKey(now);
}

export function evaluateWeeklyContract(now = new Date(), scopeId = null) {
  const state = loadCosmeticsState();
  const weekKeys = getWeekRangeKeys(now);
  const weekKey = weekKeys[0];
  const todayKey = getLocalDateKey(now);
  const contract = state.weeklyContracts[weekKey] || null;
  const summaries = loadDailySummaries();
  const discState = loadDisciplineState();

  const targetDays = contract?.targetDays || 5;
  const minDailyMin = contract?.minDailyMin || Math.max(15, discState.config?.minDailyMinutes || 20);

  let metDays = 0;
  const days = weekKeys.map((dk) => {
    const s = summaries[dk];
    const effMin = Math.round((s?.effectiveSec || 0) / 60);
    const ans = s?.answered || 0;
    const minCheck = evaluateTodayMinimumStatus(discState, s, dk, scopeId);
    const met = effMin >= minDailyMin || ans >= 10 || Boolean(minCheck?.met);
    if (met) metDays += 1;
    return {
      dateKey: dk,
      shortDate: dk.slice(5),
      isToday: dk === todayKey,
      isFuture: dk > todayKey,
      effMin,
      ans,
      met
    };
  });

  const completed = Boolean(contract && (contract.completedAt || metDays >= targetDays));
  if (contract && !contract.completedAt && metDays >= targetDays) {
    state.weeklyContracts[weekKey] = { ...contract, completedAt: Date.now() };
    saveCosmeticsState(state);
  }

  const completedContracts = Object.values(state.weeklyContracts || {}).filter((c) => Boolean(c?.completedAt)).length;
  return {
    weekKey,
    signed: Boolean(contract),
    contract,
    targetDays,
    minDailyMin,
    metDays,
    completed,
    completedContracts,
    days
  };
}

export function signWeeklyContract({ targetDays = 5, minDailyMin = 20 } = {}, now = new Date()) {
  const state = loadCosmeticsState();
  const weekKey = getCurrentWeekContractKey(now);
  state.weeklyContracts[weekKey] = {
    signedAt: Date.now(),
    targetDays: Math.max(3, Math.min(7, Number(targetDays) || 5)),
    minDailyMin: Math.max(10, Math.min(120, Number(minDailyMin) || 20)),
    completedAt: state.weeklyContracts[weekKey]?.completedAt || 0
  };
  saveCosmeticsState(state);
  return evaluateWeeklyContract(now);
}

/**
 * Compute full unlock status of all 6 Skins + 15 Titles from verified local + cloud signals.
 * Permanently records newly unlocked skins/titles so rewards are NEVER lost when surpassed.
 */
export function evaluateSkinsAndTitles({ subjectDataMap = {}, cloudSnapshot = null, now = Date.now() } = {}) {
  const state = loadCosmeticsState();
  const ach = evaluateAchievements(subjectDataMap, now);
  const m = ach.metrics || {};
  const summaries = loadDailySummaries();
  const todayKey = getLocalDateKey(now);
  const todaySum = summaries[todayKey] || {};
  const events = loadStudyEvents();

  // Morning study detection (06:00 - 09:00 local time)
  const hasMorningStudy = events.some((ev) => {
    if (!ev || !ev.ts) return false;
    if (ev.type !== 'focus_chunk' && ev.outcome === 'skipped') return false;
    if (ev.outcome === 'revealed_only') return false;
    const h = new Date(ev.ts).getHours();
    return h >= 6 && h < 9;
  });

  // Highest single-subject answered count
  let maxSingleSubjectAnswered = 0;
  for (const s of SUBJECTS) {
    const db = loadSubjectDB(s.id);
    const cnt = Object.values(db.stats || {}).filter((x) => (x?.tries || 0) > 0).length;
    if (cnt > maxSingleSubjectAnswered) maxSingleSubjectAnswered = cnt;
  }

  const contractEval = evaluateWeeklyContract(new Date(now));
  const cloudMe = cloudSnapshot?.me || null;
  const cloudProfile = cloudMe?.profile || {};
  const honors = cloudSnapshot?.contributorHonors || {
    resolvedReports: 0,
    approvedWikis: 0,
    maxCommentLikes: 0,
    totalCommentLikes: 0,
    mnemonicComments: 0
  };

  const ctx = {
    totalAnswered: m.totalAnswered || 0,
    totalEffectiveMin: m.totalEffectiveMin || 0,
    todayEffectiveMin: Math.max(
      Math.round((todaySum.effectiveSec || 0) / 60),
      Math.round((cloudMe?.effectiveSec || 0) / 60)
    ),
    conqueredWrongs: m.conqueredWrongs || 0,
    variantCorrect: m.variantCorrect || 0,
    retentionSample: m.retentionSample || 0,
    healedChapters: m.healedChapters || 0,
    totalMastered: m.totalMastered || 0,
    totalExams: m.totalExams || 0,
    longestStreak: m.longestStreak || 0,
    currentStreak: m.currentStreak || 0,
    maxSingleSubjectAnswered,
    hasMorningStudy,
    completedContracts: contractEval.completedContracts,
    isCrown: Boolean(cloudMe?.isCrown),
    isTop3: Boolean(cloudMe?.isTop3),
    isSubjectLeader: Boolean(cloudMe?.isSubjectLeader),
    crownCount: Number(cloudProfile.crownCount || 0),
    crownTotalSec: Number(cloudProfile.crownTotalSec || 0),
    cheersSent: Math.max(state.localCheersSent || 0, Number(cloudProfile.cheersSent || 0)),
    poolMilestoneReached: Boolean(cloudSnapshot?.pool?.milestoneReached),
    qualifiedForPool: Boolean(cloudMe?.qualifiedForPool),
    honors
  };

  let dirty = false;
  const newlyUnlockedSkins = [];
  const newlyUnlockedTitles = [];

  const skins = SKIN_CATALOG.map((skin) => {
    const already = Boolean(state.unlockedSkins[skin.id]);
    const passed = already || Boolean(skin.isUnlocked(ctx));
    if (passed && !already) {
      state.unlockedSkins[skin.id] = now;
      newlyUnlockedSkins.push(skin);
      dirty = true;
    }
    const prog = skin.progress ? skin.progress(ctx) : { current: passed ? 1 : 0, target: 1, unit: '' };
    const pct = passed ? 100 : Math.min(99, Math.round(((prog.current || 0) / Math.max(1, prog.target || 1)) * 100));
    return {
      ...skin,
      unlocked: passed,
      unlockedAt: state.unlockedSkins[skin.id] || null,
      equipped: state.equippedSkin === skin.id,
      progress: prog,
      progressPct: pct
    };
  });

  const titles = TITLE_CATALOG.map((title) => {
    const already = Boolean(state.unlockedTitles[title.id]);
    const passed = already || Boolean(title.isUnlocked(ctx));
    if (passed && !already) {
      state.unlockedTitles[title.id] = now;
      newlyUnlockedTitles.push(title);
      dirty = true;
    }
    return {
      ...title,
      unlocked: passed,
      unlockedAt: state.unlockedTitles[title.id] || null,
      equipped: state.equippedTitle === title.id
    };
  });

  if (dirty) {
    saveCosmeticsState(state, { updatedAt: now });
  }

  return {
    state,
    ctx,
    skins,
    titles,
    newlyUnlockedSkins,
    newlyUnlockedTitles,
    unlockedSkinsCount: skins.filter((s) => s.unlocked && s.id !== 'default').length,
    totalExclusiveSkins: skins.length - 1,
    unlockedTitlesCount: titles.filter((t) => t.unlocked).length,
    totalTitlesCount: titles.length
  };
}

// ==================== Live Skin Application & Try-On Preview ====================
let previewTimer = null;
let previewSkinId = null;
const skinListeners = new Set();

export function onSkinChange(fn) {
  skinListeners.add(fn);
  return () => skinListeners.delete(fn);
}

function notifySkinListeners() {
  const active = getActiveRenderedSkin();
  for (const fn of skinListeners) {
    try {
      fn(active, { isPreview: Boolean(previewSkinId) });
    } catch {
      // ignore
    }
  }
}

export function getActiveRenderedSkin() {
  if (previewSkinId) return previewSkinId;
  return loadCosmeticsState().equippedSkin || 'default';
}

function escapeCssUrl(url) {
  return String(url || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export function applySkinToDocument(skinId = getActiveRenderedSkin()) {
  if (typeof document === 'undefined') return 'default';
  const meta = getSkinMeta(skinId);
  const effective = meta ? meta.id : 'default';
  const rootEl = document.documentElement;
  const themeColorMeta = document.getElementById('themeColorMeta');

  if (effective === 'default') {
    delete rootEl.dataset.skin;
    delete rootEl.dataset.skinTone;
    rootEl.style.removeProperty('--skin-bg-img');
    rootEl.style.removeProperty('--skin-card-img');
    // Restore user's base light/warm/dark color mode cleanly
    const savedMode = getColorMode();
    rootEl.dataset.colorMode = savedMode;
    rootEl.dataset.theme = savedMode;
    if (themeColorMeta) {
      const baseColor = savedMode === 'dark' ? '#151829' : savedMode === 'warm' ? '#f7f4ec' : '#f7f8fc';
      themeColorMeta.setAttribute('content', baseColor);
    }
  } else {
    rootEl.dataset.skin = effective;
    rootEl.dataset.skinTone = meta.tone;
    // Coordinate data-color-mode with skin tone so all existing dark/light components harmonize with zero contrast clash
    const syncedMode = meta.tone === 'dark' ? 'dark' : 'light';
    rootEl.dataset.colorMode = syncedMode;
    rootEl.dataset.theme = syncedMode;
    try {
      const baseUri = document.baseURI || window.location?.href || 'https://20268686.xyz/';
      const bgHref = meta.bgArt ? new URL(meta.bgArt, baseUri).href : '';
      const cardHref = meta.cardArt ? new URL(meta.cardArt, baseUri).href : '';
      if (bgHref) rootEl.style.setProperty('--skin-bg-img', `url("${escapeCssUrl(bgHref)}")`);
      if (cardHref) rootEl.style.setProperty('--skin-card-img', `url("${escapeCssUrl(cardHref)}")`);
    } catch {
      if (meta.bgArt) rootEl.style.setProperty('--skin-bg-img', `url("${escapeCssUrl(meta.bgArt)}")`);
      if (meta.cardArt) rootEl.style.setProperty('--skin-card-img', `url("${escapeCssUrl(meta.cardArt)}")`);
    }
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', meta.swatches[0]);
    }
  }
  return effective;
}

export function equipSkin(skinId) {
  cancelSkinPreview({ restore: false });
  const meta = getSkinMeta(skinId);
  const state = loadCosmeticsState();
  if (meta.id !== 'default' && !state.unlockedSkins[meta.id]) {
    return { ok: false, error: '该皮肤尚未解锁，可先点击「实时试穿预览」体验效果' };
  }
  state.equippedSkin = meta.id;
  saveCosmeticsState(state);
  applySkinToDocument(meta.id);
  notifySkinListeners();
  return { ok: true, skin: meta };
}

export function equipTitle(titleId) {
  const state = loadCosmeticsState();
  if (!titleId) {
    state.equippedTitle = '';
    saveCosmeticsState(state);
    notifySkinListeners();
    return { ok: true, title: null };
  }
  const meta = getTitleMeta(titleId);
  if (!meta) return { ok: false, error: '未找到该称号' };
  if (!state.unlockedTitles[meta.id]) {
    return { ok: false, error: '该称号尚未解锁' };
  }
  state.equippedTitle = meta.id;
  saveCosmeticsState(state);
  notifySkinListeners();
  return { ok: true, title: meta };
}

export function startSkinPreview(skinId, { durationMs = 15000, onEnd } = {}) {
  cancelSkinPreview({ restore: false });
  const meta = getSkinMeta(skinId);
  if (!meta || meta.id === 'default') return null;
  previewSkinId = meta.id;
  applySkinToDocument(meta.id);
  notifySkinListeners();
  previewTimer = setTimeout(() => {
    previewSkinId = null;
    previewTimer = null;
    if (typeof document !== 'undefined') {
      document.getElementById('fehSkinPreviewBar')?.remove();
    }
    applySkinToDocument();
    notifySkinListeners();
    onEnd?.();
  }, durationMs);
  return meta;
}

export function cancelSkinPreview({ restore = true } = {}) {
  if (previewTimer) {
    clearTimeout(previewTimer);
    previewTimer = null;
  }
  if (typeof document !== 'undefined') {
    document.getElementById('fehSkinPreviewBar')?.remove();
  }
  if (previewSkinId) {
    previewSkinId = null;
    if (restore) {
      applySkinToDocument();
      notifySkinListeners();
    }
  }
}

export function isSkinPreviewActive() {
  return Boolean(previewSkinId);
}
