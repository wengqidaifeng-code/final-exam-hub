/**
 * Museum-Grade Skins, Unlockable Titles, Compliant Display Preferences & Weekly Discipline Contract.
 *
 * - 6 art-directed exclusive skins backed by curated museum/public-domain/CC photography & fine art
 *   in `public/images/skins/`, layered with bespoke CSS design tokens & tactile micro-textures.
 * - 15 non-cheatable titles spanning all 6 motivation tracks (Beacon Crown, Subject Pilot,
 *   Collective Energy Pool, Ambient Cheer, Knowledge Contributor, Long-Term Discipline),
 *   tiered across 4 visual rarities with exact near-miss progress tracking.
 * - Full `safeSetItem` persistence + conflict-free cross-device cloud sync merge.
 * - Live 15-second skin try-on preview with ticking countdown so every student can inspect any locked skin immediately.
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
    curatorNote: '克制留白与高可读排版，适应全天候沉浸刷题。',
    craftTags: ['三色自适应', '清朗纸面', '零干扰'],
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
    curatorNote: '古铜拉丝与曜黑绒纸交映，献给深夜仍在书桌前领跑的守灯人。',
    craftTags: ['曜黑绒纸', '拉丝古金', '衬线题头'],
    tone: 'dark',
    tier: '榜首典藏',
    badge: '灯塔限定',
    cardArt: './images/skins/gilded-library-card.webp',
    bgArt: './images/skins/gilded-library-bg.webp',
    credit: '实景素材：Strahov Theological Hall, Prague (CC BY-SA 3.0)',
    swatches: ['#100e14', '#191620', '#cca96e', '#f3ece0'],
    unlockDesc: '登顶全站「今日灯塔」或进入全站日榜 Top 3，或单日有效专注满 150 分钟',
    unlockHint: '在位榜首期间自动激活；达成条件即永久收藏',
    isUnlocked: (ctx) =>
      Boolean(ctx.isCrown || ctx.isTop3 || ctx.crownCount >= 1 || ctx.todayEffectiveMin >= 150),
    progress: (ctx) => ({
      current: ctx.isCrown || ctx.isTop3 || ctx.crownCount >= 1 ? 150 : Math.min(150, ctx.todayEffectiveMin),
      target: 150,
      unit: '分钟'
    })
  },
  {
    id: 'song-celadon',
    name: '宋瓷青韵',
    subtitle: '北宋王希孟《千里江山图》真迹青绿 · 宣纸朱砂',
    curatorNote: '汝窑天青釉色配微粒宣纸肌理，答对时落一枚朱砂方印。',
    craftTags: ['宣纸肌理', '朱砂方印', '青绿山水'],
    tone: 'light',
    tier: '人文典藏',
    badge: '传世画卷',
    cardArt: './images/skins/song-celadon-card.webp',
    bgArt: './images/skins/song-celadon-bg.webp',
    credit: '藏品素材：北宋·王希孟《千里江山图》（故宫博物院，Public Domain）',
    swatches: ['#edf2ee', '#fafaf4', '#2d6f65', '#b33a31'],
    unlockDesc: '累计攻克 10 道历史错题，或有 1 条勘误/百科过审，或口诀获赞 ≥ 5',
    unlockHint: '把错题磨透或帮助同窗，即可收藏传世青绿画卷',
    isUnlocked: (ctx) =>
      Boolean(
        ctx.conqueredWrongs >= 10 ||
          ctx.honors.resolvedReports >= 1 ||
          ctx.honors.approvedWikis >= 1 ||
          ctx.honors.maxCommentLikes >= 5
      ),
    progress: (ctx) => {
      const candidates = [
        { current: Math.min(10, ctx.conqueredWrongs), target: 10, unit: '道错题' },
        { current: Math.min(5, ctx.honors.maxCommentLikes || 0), target: 5, unit: '个赞' }
      ];
      return candidates.sort((a, b) => b.current / b.target - a.current / a.target)[0];
    }
  },
  {
    id: 'oscilloscope',
    name: '示波器绿磷',
    subtitle: '实验室 CRT 李萨如荧光波形 · 精密工科仪表台',
    curatorNote: '低眩光哑黑面板配荧光校准刻度与等宽读数，专为硬核理工打造。',
    craftTags: ['CRT 绿磷', '校准刻度', '等宽读数'],
    tone: 'dark',
    tier: '工科精装',
    badge: '荧光校准',
    cardArt: './images/skins/oscilloscope-card.webp',
    bgArt: './images/skins/oscilloscope-bg.webp',
    credit: '实拍素材：CRT Lissajous 1:3 Oscilloscope (CC BY-SA 3.0)',
    swatches: ['#0b100f', '#111817', '#32c98d', '#e4a846'],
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
    curatorNote: '古典天体星图与工程硫酸纸双层网格，让每次推导都像手稿制图。',
    craftTags: ['铁氰蓝晒', '工程网格', '四角标尺'],
    tone: 'light',
    tier: '数理手稿',
    badge: '蓝晒图纸',
    cardArt: './images/skins/gauss-blueprint-card.webp',
    bgArt: './images/skins/gauss-blueprint-bg.webp',
    credit: '馆藏素材：Andreas Cellarius《Harmonia Macrocosmica》1660 (Public Domain)',
    swatches: ['#e9f1fa', '#f9fbff', '#1c53ad', '#b57e27'],
    unlockDesc: '独立算对 3 道改数变式题，或完成 5 题闭卷隔日复测，或完成 1 场模拟考试',
    unlockHint: '靠真理解题和记忆留存解锁的数理蓝晒图纸',
    isUnlocked: (ctx) =>
      Boolean(ctx.variantCorrect >= 3 || ctx.retentionSample >= 5 || ctx.totalExams >= 1),
    progress: (ctx) => {
      if (ctx.totalExams >= 1) return { current: 1, target: 1, unit: '场模考' };
      const candidates = [
        { current: Math.min(3, ctx.variantCorrect), target: 3, unit: '道变式题' },
        { current: Math.min(5, ctx.retentionSample), target: 5, unit: '题复测' }
      ];
      return candidates.sort((a, b) => b.current / b.target - a.current / a.target)[0];
    }
  },
  {
    id: 'aurora-observatory',
    name: '极光星台',
    subtitle: '罗弗敦极夜雪峰极光倒影 · 冰蓝星穹毛玻璃',
    curatorNote: '极夜雪峰之上冰蓝与极光紫缓缓呼吸，致敬所有并肩熬夜的同窗。',
    craftTags: ['星穹毛玻璃', '极光折射', '呼吸高光'],
    tone: 'dark',
    tier: '共学纪念',
    badge: '极光共学',
    cardArt: './images/skins/aurora-observatory-card.webp',
    bgArt: './images/skins/aurora-observatory-bg.webp',
    credit: '摄影素材：Lofoten Aurora Borealis (CC BY 3.0)',
    swatches: ['#080d1a', '#141e38', '#63d5f5', '#a88bfa'],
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
    curatorNote: '一盏琥珀吊灯倾洒在米白书页上，陪你安稳开启第一轮复习。',
    craftTags: ['琥珀光晕', '米白亚麻', '柔和护眼'],
    tone: 'light',
    tier: '伴学微光',
    badge: '暖灯初遇',
    cardArt: './images/skins/warm-lamp-study-card.webp',
    bgArt: './images/skins/warm-lamp-study-bg.webp',
    credit: '实景素材：Rose Main Reading Room, NYPL (CC BY-SA 4.0)',
    swatches: ['#f4ede0', '#fdf9f0', '#a95c2a', '#3f6f57'],
    unlockDesc: '累计有效学习满 15 分钟，或完成 5 道有效刷题，或送出 1 束伴学微光',
    unlockHint: '极易解锁的第一套精装伴学皮肤，陪你开启复习节奏',
    isUnlocked: (ctx) =>
      Boolean(ctx.totalEffectiveMin >= 15 || ctx.totalAnswered >= 5 || ctx.cheersSent >= 1 || ctx.currentStreak >= 1),
    progress: (ctx) => {
      const candidates = [
        { current: Math.min(15, ctx.totalEffectiveMin), target: 15, unit: '分钟' },
        { current: Math.min(5, ctx.totalAnswered), target: 5, unit: '题' }
      ];
      return candidates.sort((a, b) => b.current / b.target - a.current / a.target)[0];
    }
  },
  {
    id: 'chalkboard-hall',
    name: '阶梯黑板',
    subtitle: '老教学楼墨绿磨砂黑板 · 粉笔灰与暖黄板书',
    curatorNote: '深夜阶梯教室的最后一排，板书粉笔灰与柔和暖黄批注陪你啃下整套真题。',
    craftTags: ['墨绿磨砂', '粉笔肌理', '夜间护眼'],
    tone: 'dark',
    tier: '考场沉浸',
    badge: '粉笔板书',
    cardArt: '',
    bgArt: '',
    credit: '原创程序化黑板肌理与粉笔手写风格体系',
    swatches: ['#10211a', '#172d24', '#f3d58d', '#f1f5ef'],
    unlockDesc: '完成 2 场模拟考试，或累计有效答题满 60 题',
    unlockHint: '模拟实战与高频刷题解锁的经典黑板护眼空间',
    isUnlocked: (ctx) => Boolean(ctx.totalExams >= 2 || ctx.totalAnswered >= 60),
    progress: (ctx) => {
      const candidates = [
        { current: Math.min(2, ctx.totalExams || 0), target: 2, unit: '场模考' },
        { current: Math.min(60, ctx.totalAnswered || 0), target: 60, unit: '题' }
      ];
      return candidates.sort((a, b) => b.current / b.target - a.current / a.target)[0];
    }
  },
  {
    id: 'amber-terminal',
    name: '1983 琥珀终端',
    subtitle: '经典单色琥珀 CRT · 极淡扫描线与硬核等宽命令行',
    curatorNote: '致敬 1983 计算机黄金年代的琥珀单色终端，每一道题都是一次精确编译。',
    craftTags: ['琥珀磷光', 'CRT 扫描线', '等宽终端'],
    tone: 'dark',
    tier: '极客典藏',
    badge: '琥珀终端',
    cardArt: '',
    bgArt: '',
    credit: '原创复古 1983 琥珀磷光终端视觉体系',
    swatches: ['#120c05', '#1b1208', '#f5a623', '#ffe4b5'],
    unlockDesc: '单科累计答满 50 题，或累计攻克 15 道历史错题',
    unlockHint: '献给硬核工科与计算机同学的极客终端皮肤',
    isUnlocked: (ctx) => Boolean(ctx.maxSingleSubjectAnswered >= 50 || ctx.conqueredWrongs >= 15),
    progress: (ctx) => {
      const candidates = [
        { current: Math.min(50, ctx.maxSingleSubjectAnswered || 0), target: 50, unit: '题' },
        { current: Math.min(15, ctx.conqueredWrongs || 0), target: 15, unit: '道错题' }
      ];
      return candidates.sort((a, b) => b.current / b.target - a.current / a.target)[0];
    }
  },
  {
    id: 'dunhuang-star',
    name: '敦煌星图',
    subtitle: '莫高窟唐代星图藻井 · 石青朱砂泥金矿物壁画',
    curatorNote: '取色自敦煌藻井石青、赭红与泥金，千年星象见证今夜的万卷书声。',
    craftTags: ['藻井金碧', '石青朱砂', '东方星象'],
    tone: 'dark',
    tier: '华彩典藏',
    badge: '藻井星象',
    cardArt: '',
    bgArt: '',
    credit: '灵感取自敦煌莫高窟唐代星图与矿物壁画色谱（Public Domain）',
    swatches: ['#111726', '#182236', '#e6b25c', '#58b8a6'],
    unlockDesc: '累计有效专注满 180 分钟，或在同一天有效复习 ≥ 2 门科目',
    unlockHint: '统筹多科推进或深度沉淀三小时即可点亮唐代星图',
    isUnlocked: (ctx) => Boolean(ctx.totalEffectiveMin >= 180 || ctx.multiSubjectDay),
    progress: (ctx) => ({
      current: ctx.multiSubjectDay ? 180 : Math.min(180, ctx.totalEffectiveMin || 0),
      target: 180,
      unit: '分钟'
    })
  },
  {
    id: 'swiss-bauhaus',
    name: '瑞士网格',
    subtitle: '国际主义包豪斯印刷 · 铜版米白与红蓝几何秩序',
    curatorNote: '极致克制的包豪斯网格与高对比印刷排版，让混乱考纲回归清晰秩序。',
    craftTags: ['包豪斯网格', '朱红普鲁士蓝', '极简印刷'],
    tone: 'light',
    tier: '设计典藏',
    badge: '包豪斯',
    cardArt: '',
    bgArt: '',
    credit: '致敬瑞士国际主义平面设计与包豪斯网格排版体系',
    swatches: ['#f3f0e8', '#fbf9f3', '#d63b2f', '#1c4a9c'],
    unlockDesc: '连续打卡 ≥ 5 天，或达成 1 份「7 天期末自律契约」',
    unlockHint: '用稳定自律解锁秩序感拉满的瑞士极简印刷皮肤',
    isUnlocked: (ctx) => Boolean(ctx.longestStreak >= 5 || ctx.completedContracts >= 1),
    progress: (ctx) => ({
      current: ctx.completedContracts >= 1 ? 5 : Math.min(5, ctx.longestStreak || 0),
      target: 5,
      unit: '天连胜'
    })
  }
];

export const SKIN_ASSET_URLS = SKIN_CATALOG.flatMap((s) => [s.cardArt, s.bgArt]).filter(Boolean);

export const TITLE_RARITY_META = {
  common: { label: '启程', order: 1 },
  rare: { label: '精进', order: 2 },
  epic: { label: '典藏', order: 3 },
  legendary: { label: '传说', order: 4 }
};

export const SKIN_TITLE_RESONANCES = [
  {
    id: 'gilded_beacon',
    skinId: 'gilded-library',
    titleIds: ['beacon_crown', 'crown_legend'],
    label: '藏书阁守灯人',
    sealText: '守灯',
    desc: '鎏金书斋 × 灯塔称号共鸣：战报卡将镌刻典藏守灯徽记'
  },
  {
    id: 'celadon_scholar',
    skinId: 'song-celadon',
    titleIds: ['errata_detective', 'mnemonic_master', 'wiki_editor'],
    label: '青绿修书客',
    sealText: '修书',
    desc: '宋瓷青韵 × 共建称号共鸣：战报卡将加盖专属朱砂藏书印'
  },
  {
    id: 'scope_engineer',
    skinId: 'oscilloscope',
    titleIds: ['subject_pilot', 'chapter_healer', 'error_reaper'],
    label: '精密校准官',
    sealText: 'CAL-OK',
    desc: '示波器绿磷 × 攻坚称号共鸣：战报卡解锁实验室校准编号'
  },
  {
    id: 'blueprint_architect',
    skinId: 'gauss-blueprint',
    titleIds: ['variant_breaker', 'true_master'],
    label: '星图推演师',
    sealText: 'Q.E.D.',
    desc: '高斯蓝图 × 深度理解共鸣：战报卡镌刻数理证毕印记'
  },
  {
    id: 'aurora_voyager',
    skinId: 'aurora-observatory',
    titleIds: ['pool_luminary', 'steady_streak'],
    label: '极夜同航者',
    sealText: 'AURORA',
    desc: '极光星台 × 共学自律共鸣：战报卡点亮双色极光星轨印记'
  },
  {
    id: 'lamp_companion',
    skinId: 'warm-lamp-study',
    titleIds: ['warm_lantern', 'dawn_reader', 'contract_keeper'],
    label: '阅览室长明灯',
    sealText: '长明',
    desc: '暖灯书桌 × 伴学自律共鸣：战报卡落款温暖阅览室藏书票'
  },
  {
    id: 'chalkboard_master',
    skinId: 'chalkboard-hall',
    titleIds: ['true_master', 'chapter_healer', 'subject_pilot'],
    label: '讲台板书手',
    sealText: '板书',
    desc: '阶梯黑板 × 精通称号共鸣：战报卡加印粉笔板书讲义章'
  },
  {
    id: 'terminal_hacker',
    skinId: 'amber-terminal',
    titleIds: ['error_reaper', 'variant_breaker', 'errata_detective'],
    label: '零错编译官',
    sealText: '0-ERR',
    desc: '1983 琥珀终端 × 攻坚称号共鸣：战报卡输出零错误编译印记'
  },
  {
    id: 'dunhuang_sage',
    skinId: 'dunhuang-star',
    titleIds: ['beacon_crown', 'crown_legend', 'wiki_editor', 'mnemonic_master'],
    label: '观星藏经客',
    sealText: '观星',
    desc: '敦煌星图 × 典藏称号共鸣：战报卡点亮唐代星图藻井泥金印'
  },
  {
    id: 'bauhaus_order',
    skinId: 'swiss-bauhaus',
    titleIds: ['steady_streak', 'contract_keeper', 'dawn_reader'],
    label: '秩序构建师',
    sealText: 'GRID',
    desc: '瑞士网格 × 自律称号共鸣：战报卡落款包豪斯编号印刷印'
  }
];

export const TITLE_FORGE_PREFIXES = [
  { id: 'dawn', text: '晨光', requiresTitle: 'dawn_reader' },
  { id: 'beacon', text: '灯塔', requiresTitle: 'beacon_crown' },
  { id: 'evergreen', text: '常青', requiresTitle: 'crown_legend' },
  { id: 'pilot', text: '领航', requiresTitle: 'subject_pilot' },
  { id: 'reaper', text: '破局', requiresTitle: 'error_reaper' },
  { id: 'breaker', text: '推演', requiresTitle: 'variant_breaker' },
  { id: 'starlight', text: '星夜', requiresTitle: 'pool_luminary' },
  { id: 'lantern', text: '暖灯', requiresTitle: 'warm_lantern' },
  { id: 'steady', text: '稳态', requiresTitle: 'steady_streak' },
  { id: 'master', text: '全卷', requiresTitle: 'true_master' }
];

export const TITLE_FORGE_SUFFIXES = [
  { id: 'scholar', text: '抄书人', requiresTitle: 'pool_luminary' },
  { id: 'watcher', text: '守望者', requiresTitle: 'beacon_crown' },
  { id: 'terminator', text: '终结者', requiresTitle: 'error_reaper' },
  { id: 'architect', text: '修补匠', requiresTitle: 'chapter_healer' },
  { id: 'detective', text: '侦探', requiresTitle: 'errata_detective' },
  { id: 'editor', text: '编委', requiresTitle: 'wiki_editor' },
  { id: 'keeper', text: '履约者', requiresTitle: 'contract_keeper' },
  { id: 'alchemist', text: '破壁者', requiresTitle: 'variant_breaker' },
  { id: 'sovereign', text: '通晓者', requiresTitle: 'true_master' }
];

export function getCurrentSeasonStamp(now = new Date()) {
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  if (m >= 11 || m <= 2) {
    const termYear = m <= 2 ? y - 1 : y;
    return `${termYear}秋·期末季`;
  }
  if (m >= 5 && m <= 7) return `${y}春·期末季`;
  return `${y}·自习季`;
}

export function resolveForgedTitleText(state = {}) {
  const ft = state?.forgedTitle;
  if (!ft || !ft.prefixId || !ft.suffixId) return '';
  const p = TITLE_FORGE_PREFIXES.find((x) => x.id === ft.prefixId);
  const s = TITLE_FORGE_SUFFIXES.find((x) => x.id === ft.suffixId);
  if (!p || !s) return '';
  if (!state.unlockedTitles?.[p.requiresTitle] || !state.unlockedTitles?.[s.requiresTitle]) return '';
  return `${p.text}·${s.text}`;
}

export function getEffectiveDisplayTitle(state = loadCosmeticsState()) {
  const forged = resolveForgedTitleText(state);
  const meta = getTitleMeta(state.equippedTitle);
  if (forged) {
    return {
      id: meta?.id || 'forged',
      name: forged,
      icon: meta?.icon || '✦',
      rarity: meta?.rarity || 'epic',
      isForged: true
    };
  }
  if (!meta) return null;
  return { ...meta, isForged: false };
}

export function getActiveResonance(skinId, titleId) {
  if (!skinId || !titleId) return null;
  return SKIN_TITLE_RESONANCES.find((r) => r.skinId === skinId && r.titleIds.includes(titleId)) || null;
}

export const TITLE_CATALOG = [
  // Track 1: Beacon / Crown
  {
    id: 'beacon_crown',
    name: '今日自习灯塔',
    icon: '👑',
    track: '全站灯塔',
    tone: 'gold',
    rarity: 'epic',
    desc: '登顶全站今日有效专注榜首（或进入日榜 Top 3）',
    isUnlocked: (ctx) => Boolean(ctx.isCrown || ctx.isTop3 || ctx.crownCount >= 1),
    progress: (ctx) => ({
      current: ctx.isCrown || ctx.isTop3 || ctx.crownCount >= 1 ? 1 : 0,
      target: 1,
      unit: '次上榜'
    })
  },
  {
    id: 'crown_legend',
    name: '常青灯塔守望者',
    icon: '🏆',
    track: '全站灯塔',
    tone: 'gold',
    rarity: 'legendary',
    desc: '累计登顶全站灯塔 ≥ 3 次，或累计霸榜 ≥ 60 分钟',
    isUnlocked: (ctx) => Boolean(ctx.crownCount >= 3 || ctx.crownTotalSec >= 3600),
    tiers: [
      { roman: 'I', target: 3 },
      { roman: 'II', target: 7 },
      { roman: 'III', target: 15 }
    ],
    tierValue: (ctx) => Math.max(ctx.crownCount || 0, Math.floor((ctx.crownTotalSec || 0) / 1200)),
    progress: (ctx) => {
      const byCount = { current: Math.min(3, ctx.crownCount || 0), target: 3, unit: '次登顶' };
      const byMin = { current: Math.min(60, Math.floor((ctx.crownTotalSec || 0) / 60)), target: 60, unit: '分钟霸榜' };
      return byMin.current / byMin.target > byCount.current / byCount.target ? byMin : byCount;
    }
  },
  // Track 2: Subject & Healthy Micro-tracks
  {
    id: 'subject_pilot',
    name: '单科领航员',
    icon: '🧭',
    track: '单科赛道',
    tone: 'blue',
    rarity: 'rare',
    desc: '在任意单科的今日有效专注中领跑，或单科累计答满 50 题',
    isUnlocked: (ctx) => Boolean(ctx.isSubjectLeader || ctx.maxSingleSubjectAnswered >= 50),
    tiers: [
      { roman: 'I', target: 50 },
      { roman: 'II', target: 120 },
      { roman: 'III', target: 240 }
    ],
    tierValue: (ctx) => Math.max(ctx.isSubjectLeader ? 50 : 0, ctx.maxSingleSubjectAnswered || 0),
    progress: (ctx) => ({
      current: ctx.isSubjectLeader ? 50 : Math.min(50, ctx.maxSingleSubjectAnswered || 0),
      target: 50,
      unit: '题'
    })
  },
  {
    id: 'dawn_reader',
    name: '晨读先锋',
    icon: '🌅',
    track: '健康作息',
    tone: 'ok',
    rarity: 'common',
    desc: '在清晨 06:00–09:00 时段完成有效专注或刷题（早睡早起不熬夜）',
    isUnlocked: (ctx) => Boolean(ctx.hasMorningStudy),
    progress: (ctx) => ({ current: ctx.hasMorningStudy ? 1 : 0, target: 1, unit: '次晨读' })
  },
  {
    id: 'error_reaper',
    name: '错题收割机',
    icon: '⚔️',
    track: '精准攻坚',
    tone: 'warn',
    rarity: 'rare',
    desc: '通过跨时段检验真正攻克 ≥ 10 道历史错题',
    isUnlocked: (ctx) => ctx.conqueredWrongs >= 10,
    tiers: [
      { roman: 'I', target: 10 },
      { roman: 'II', target: 30 },
      { roman: 'III', target: 60 },
      { roman: 'MAX', target: 100 }
    ],
    tierValue: (ctx) => ctx.conqueredWrongs || 0,
    progress: (ctx) => ({ current: Math.min(10, ctx.conqueredWrongs || 0), target: 10, unit: '道错题' })
  },
  {
    id: 'variant_breaker',
    name: '变式破壁者',
    icon: '🧠',
    track: '深度理解',
    tone: 'blue',
    rarity: 'rare',
    desc: '独立算对 ≥ 5 道改数变式重算题',
    isUnlocked: (ctx) => ctx.variantCorrect >= 5,
    progress: (ctx) => ({ current: Math.min(5, ctx.variantCorrect || 0), target: 5, unit: '道变式题' })
  },
  {
    id: 'chapter_healer',
    name: '章节修补匠',
    icon: '🛠️',
    track: '精准攻坚',
    tone: 'ok',
    rarity: 'rare',
    desc: '将一个完整章节的掌握度提升至 ≥ 75%',
    isUnlocked: (ctx) => ctx.healedChapters >= 1,
    progress: (ctx) => ({ current: Math.min(1, ctx.healedChapters || 0), target: 1, unit: '章' })
  },
  // Track 3: Collective Pool
  {
    id: 'pool_luminary',
    name: '星夜同窗',
    icon: '🌌',
    track: '集体共学',
    tone: 'blue',
    rarity: 'common',
    desc: '当日贡献 ≥ 15 分钟有效学习参与全站共学能量池',
    isUnlocked: (ctx) => Boolean(ctx.qualifiedForPool || ctx.todayEffectiveMin >= 15),
    progress: (ctx) => ({
      current: ctx.qualifiedForPool ? 15 : Math.min(15, ctx.todayEffectiveMin || 0),
      target: 15,
      unit: '分钟'
    })
  },
  // Track 4: Ambient Cheers
  {
    id: 'warm_lantern',
    name: '自习室暖灯',
    icon: '🕯️',
    track: '微光陪伴',
    tone: 'gold',
    rarity: 'common',
    desc: '向同科学习伙伴送出 ≥ 3 次加油微光',
    isUnlocked: (ctx) => ctx.cheersSent >= 3,
    tiers: [
      { roman: 'I', target: 3 },
      { roman: 'II', target: 10 },
      { roman: 'III', target: 25 }
    ],
    tierValue: (ctx) => ctx.cheersSent || 0,
    progress: (ctx) => ({ current: Math.min(3, ctx.cheersSent || 0), target: 3, unit: '次微光' })
  },
  // Track 5: Knowledge Contributors
  {
    id: 'errata_detective',
    name: '题库侦探',
    icon: '🔍',
    track: '知识共建',
    tone: 'ok',
    rarity: 'epic',
    desc: '提交的题库勘误被管理员核实采纳 ≥ 1 次',
    isUnlocked: (ctx) => ctx.honors.resolvedReports >= 1,
    progress: (ctx) => ({ current: Math.min(1, ctx.honors.resolvedReports || 0), target: 1, unit: '次采纳' })
  },
  {
    id: 'mnemonic_master',
    name: '口诀大王',
    icon: '💡',
    track: '知识共建',
    tone: 'gold',
    rarity: 'epic',
    desc: '在课程/单题讨论区分享的经验或口诀单条获赞 ≥ 5',
    isUnlocked: (ctx) => ctx.honors.maxCommentLikes >= 5,
    progress: (ctx) => ({ current: Math.min(5, ctx.honors.maxCommentLikes || 0), target: 5, unit: '个赞' })
  },
  {
    id: 'wiki_editor',
    name: '学科编委',
    icon: '📖',
    track: '知识共建',
    tone: 'gold',
    rarity: 'epic',
    desc: '提交的课程百科 / 经验指南通过审核上线',
    isUnlocked: (ctx) => ctx.honors.approvedWikis >= 1,
    progress: (ctx) => ({ current: Math.min(1, ctx.honors.approvedWikis || 0), target: 1, unit: '篇过审' })
  },
  // Track 6: Long-term Discipline & Mastery
  {
    id: 'steady_streak',
    name: '稳态连胜王',
    icon: '🔥',
    track: '长期自律',
    tone: 'warn',
    rarity: 'rare',
    desc: '连续 5 天完成真实有效学习打卡',
    isUnlocked: (ctx) => ctx.longestStreak >= 5,
    tiers: [
      { roman: 'I', target: 5 },
      { roman: 'II', target: 10 },
      { roman: 'III', target: 21 }
    ],
    tierValue: (ctx) => ctx.longestStreak || 0,
    progress: (ctx) => ({ current: Math.min(5, ctx.longestStreak || 0), target: 5, unit: '天' })
  },
  {
    id: 'contract_keeper',
    name: '契约履行者',
    icon: '🔖',
    track: '长期自律',
    tone: 'gold',
    rarity: 'epic',
    desc: '签署并达成一份「7 天期末自律契约」',
    isUnlocked: (ctx) => ctx.completedContracts >= 1,
    progress: (ctx) => ({ current: Math.min(1, ctx.completedContracts || 0), target: 1, unit: '份契约' })
  },
  {
    id: 'true_master',
    name: '全卷通晓者',
    icon: '🎓',
    track: '长期自律',
    tone: 'ok',
    rarity: 'epic',
    desc: '累计达到严格掌握（streak ≥ 3）的题目满 30 道',
    isUnlocked: (ctx) => ctx.totalMastered >= 30,
    tiers: [
      { roman: 'I', target: 30 },
      { roman: 'II', target: 80 },
      { roman: 'III', target: 160 }
    ],
    tierValue: (ctx) => ctx.totalMastered || 0,
    progress: (ctx) => ({ current: Math.min(30, ctx.totalMastered || 0), target: 30, unit: '题' })
  }
];

import {
  validateNicknameLocal,
  validateMottoLocal,
  parseStoredMotto
} from './contentFilter.js';

export { validateNicknameLocal, validateMottoLocal };

export function resolveCosmeticsMotto(state = {}) {
  const rawId = state?.mottoMode === 'custom' && state?.customMotto ? `custom:${state.customMotto}` : state?.mottoId;
  return parseStoredMotto(rawId, PRESET_MOTTOS, 'steady');
}

export function defaultCosmeticsState() {
  return {
    version: 1,
    equippedSkin: 'default',
    equippedTitle: '',
    forgedTitle: null, // { prefixId, suffixId }
    unlockedSkins: { default: 1 },
    unlockedTitles: {},
    seasonStamps: {}, // { [seasonLabel]: unlockedAt }
    displayMode: 'anon', // 'anon' | 'nickname'
    anonAlias: '',
    nickname: '',
    mottoMode: 'preset', // 'preset' | 'custom'
    mottoId: 'steady',
    customMotto: '',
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
  const seasonStamps = {};
  for (const [k, v] of Object.entries(raw.seasonStamps || {})) {
    if (typeof k === 'string' && k.trim() && Number(v) > 0) {
      seasonStamps[k.trim().slice(0, 20)] = Number(v);
    }
  }
  const equippedSkin = skinIds.has(raw.equippedSkin) ? raw.equippedSkin : 'default';
  const equippedTitle = titleIds.has(raw.equippedTitle) ? raw.equippedTitle : '';
  let forgedTitle = null;
  if (raw.forgedTitle && typeof raw.forgedTitle === 'object') {
    const pid = String(raw.forgedTitle.prefixId || '');
    const sid = String(raw.forgedTitle.suffixId || '');
    const p = TITLE_FORGE_PREFIXES.find((x) => x.id === pid);
    const s = TITLE_FORGE_SUFFIXES.find((x) => x.id === sid);
    if (p && s && unlockedTitles[p.requiresTitle] && unlockedTitles[s.requiresTitle]) {
      forgedTitle = { prefixId: pid, suffixId: sid };
    }
  }
  const rawCustomMotto = typeof raw.customMotto === 'string' ? raw.customMotto.trim().slice(0, 24) : '';
  const customMottoOk = rawCustomMotto ? validateMottoLocal(rawCustomMotto).ok : false;
  const mottoMode = raw.mottoMode === 'custom' && customMottoOk ? 'custom' : 'preset';
  return {
    version: 1,
    equippedSkin,
    equippedTitle,
    forgedTitle,
    unlockedSkins,
    unlockedTitles,
    seasonStamps,
    displayMode: raw.displayMode === 'nickname' ? 'nickname' : 'anon',
    anonAlias: PRESET_ANON_ALIASES.includes(raw.anonAlias) ? raw.anonAlias : '',
    nickname: typeof raw.nickname === 'string' ? raw.nickname.trim().slice(0, 12) : '',
    mottoMode,
    mottoId: PRESET_MOTTOS.some((m) => m.id === raw.mottoId) ? raw.mottoId : 'steady',
    customMotto: customMottoOk ? rawCustomMotto : '',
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
  const seasonStamps = { ...local.seasonStamps };
  for (const [k, ts] of Object.entries(remote.seasonStamps || {})) {
    if (!seasonStamps[k] || ts < seasonStamps[k]) seasonStamps[k] = ts;
  }
  const pick = remote.updatedAt > local.updatedAt ? remote : local;
  const validForged =
    pick.forgedTitle &&
    TITLE_FORGE_PREFIXES.some(
      (p) => p.id === pick.forgedTitle.prefixId && unlockedTitles[p.requiresTitle]
    ) &&
    TITLE_FORGE_SUFFIXES.some(
      (s) => s.id === pick.forgedTitle.suffixId && unlockedTitles[s.requiresTitle]
    )
      ? pick.forgedTitle
      : null;
  return {
    version: 1,
    equippedSkin: unlockedSkins[pick.equippedSkin] ? pick.equippedSkin : 'default',
    equippedTitle: pick.equippedTitle && unlockedTitles[pick.equippedTitle] ? pick.equippedTitle : '',
    forgedTitle: validForged,
    unlockedSkins,
    unlockedTitles,
    seasonStamps,
    displayMode: pick.displayMode,
    anonAlias: pick.anonAlias || local.anonAlias || remote.anonAlias,
    nickname: pick.nickname,
    mottoMode: pick.mottoMode,
    mottoId: pick.mottoId,
    customMotto: pick.customMotto,
    localCheersSent: Math.max(local.localCheersSent, remote.localCheersSent),
    weeklyContracts,
    updatedAt: Math.max(local.updatedAt, remote.updatedAt)
  };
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
    multiSubjectDay: Boolean(m.multiSubjectDay),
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
    const prog = title.progress ? title.progress(ctx) : { current: passed ? 1 : 0, target: 1, unit: '' };
    const pct = passed ? 100 : Math.min(99, Math.round(((prog.current || 0) / Math.max(1, prog.target || 1)) * 100));
    const rarityMeta = TITLE_RARITY_META[title.rarity] || TITLE_RARITY_META.common;

    // Evolving Tier calculation (Tier I -> II -> III -> MAX)
    let tierLevel = passed ? 1 : 0;
    let tierRoman = '';
    let nextTierTarget = null;
    let nextTierPct = 0;
    if (passed && Array.isArray(title.tiers) && title.tiers.length) {
      const val = Number(title.tierValue ? title.tierValue(ctx) : prog.current || 0);
      let idx = 0;
      for (let i = 0; i < title.tiers.length; i++) {
        if (val >= title.tiers[i].target) idx = i;
      }
      tierLevel = idx + 1;
      tierRoman = title.tiers[idx].roman;
      const next = title.tiers[idx + 1];
      if (next) {
        nextTierTarget = next.target;
        nextTierPct = Math.min(99, Math.round((val / Math.max(1, next.target)) * 100));
      } else {
        nextTierPct = 100;
      }
    }

    return {
      ...title,
      rarityLabel: rarityMeta.label,
      rarityOrder: rarityMeta.order,
      tierLevel,
      tierRoman,
      nextTierTarget,
      nextTierPct,
      unlocked: passed,
      unlockedAt: state.unlockedTitles[title.id] || null,
      equipped: state.equippedTitle === title.id,
      progress: prog,
      progressPct: pct
    };
  });

  // Season Limited Stamp: permanently engrave current exam season on Crown or Weekly Contract completion
  const currentSeason = getCurrentSeasonStamp(new Date(now));
  if ((ctx.isCrown || ctx.isTop3 || ctx.completedContracts >= 1) && !state.seasonStamps[currentSeason]) {
    state.seasonStamps[currentSeason] = now;
    dirty = true;
  }

  if (dirty) {
    saveCosmeticsState(state, { updatedAt: now });
  }

  const nearMissTargets = [
    ...skins
      .filter((s) => !s.unlocked && s.id !== 'default' && s.progressPct > 0)
      .map((s) => ({
        kind: 'skin',
        id: s.id,
        name: s.name,
        progress: s.progress,
        progressPct: s.progressPct
      })),
    ...titles
      .filter((t) => !t.unlocked && t.progressPct > 0)
      .map((t) => ({
        kind: 'title',
        id: t.id,
        name: t.name,
        rarity: t.rarity,
        rarityLabel: t.rarityLabel,
        progress: t.progress,
        progressPct: t.progressPct
      }))
  ]
    .sort((a, b) => b.progressPct - a.progressPct)
    .slice(0, 3);

  return {
    state,
    ctx,
    skins,
    titles,
    newlyUnlockedSkins,
    newlyUnlockedTitles,
    nearMissTargets,
    seasonStamps: Object.keys(state.seasonStamps || {}),
    currentSeason,
    forgedTitleText: resolveForgedTitleText(state),
    resonance: getActiveResonance(state.equippedSkin, state.equippedTitle),
    unlockedSkinsCount: skins.filter((s) => s.unlocked && s.id !== 'default').length,
    totalExclusiveSkins: skins.length - 1,
    unlockedTitlesCount: titles.filter((t) => t.unlocked).length,
    totalTitlesCount: titles.length
  };
}

// ==================== Live Skin Application & Try-On Preview ====================
let previewTimer = null;
let previewSkinId = null;
let previewEndsAt = 0;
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
    if (meta.bgArt || meta.cardArt) {
      try {
        const baseUri = document.baseURI || window.location?.href || 'https://20268686.xyz/';
        const bgHref = meta.bgArt ? new URL(meta.bgArt, baseUri).href : '';
        const cardHref = meta.cardArt ? new URL(meta.cardArt, baseUri).href : '';
        if (bgHref) rootEl.style.setProperty('--skin-bg-img', `url("${escapeCssUrl(bgHref)}")`);
        else rootEl.style.removeProperty('--skin-bg-img');
        if (cardHref) rootEl.style.setProperty('--skin-card-img', `url("${escapeCssUrl(cardHref)}")`);
        else rootEl.style.removeProperty('--skin-card-img');
      } catch {
        if (meta.bgArt) rootEl.style.setProperty('--skin-bg-img', `url("${escapeCssUrl(meta.bgArt)}")`);
        else rootEl.style.removeProperty('--skin-bg-img');
        if (meta.cardArt) rootEl.style.setProperty('--skin-card-img', `url("${escapeCssUrl(meta.cardArt)}")`);
        else rootEl.style.removeProperty('--skin-card-img');
      }
    } else {
      rootEl.style.removeProperty('--skin-bg-img');
      rootEl.style.removeProperty('--skin-card-img');
    }
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', meta.swatches[0]);
    }
  }
  updateLivingSkinAtmosphere();
  return effective;
}

/**
 * Living Skins Atmosphere Controller:
 * Drives subtle real-time visual evolution via CSS custom properties (0 layout thrash):
 * - Warm Lamp Study: shifts from daytime reading light to cozy amber desk cone after 19:00.
 * - Song Celadon: gradually blooms from faint ink-wash into full mineral blue-green as today's study grows.
 * - Aurora Observatory: intensifies aurora ribbons with the collective study pool progress.
 * - Oscilloscope: tightens phosphor lock glow as correct-answer streak climbs.
 */
export function updateLivingSkinAtmosphere({
  todayEffectiveMin = null,
  dailyGoalMin = 45,
  poolPct = 0,
  comboCount = 0,
  now = new Date()
} = {}) {
  if (typeof document === 'undefined') return;
  const rootEl = document.documentElement;
  let effMin = todayEffectiveMin;
  if (effMin === null) {
    const todaySum = loadDailySummaries()[getLocalDateKey(now)] || {};
    effMin = Math.round((todaySum.effectiveSec || 0) / 60);
  }
  const hour = now.getHours() + now.getMinutes() / 60;
  // Lamp warmth peaks at night (20:00 - 05:30), softest at midday
  const lampWarmth = hour >= 20 || hour < 5.5 ? 1 : hour >= 17 ? (hour - 17) / 3 : 0.25;
  // Celadon ink-to-mineral bloom (0.35 -> 1.0 saturation as daily progress approaches goal)
  const studyRatio = Math.max(0, Math.min(1, effMin / Math.max(15, dailyGoalMin)));
  const celadonSat = (0.45 + studyRatio * 0.65).toFixed(2);
  // Aurora intensity (0.55 -> 1.0 with collective pool)
  const auroraBoost = (0.55 + (Math.max(0, Math.min(100, Number(poolPct) || 0)) / 100) * 0.45).toFixed(2);
  // Oscilloscope phase lock (0 -> 1 with combo)
  const scopeLock = Math.max(0, Math.min(1, (Number(comboCount) || 0) / 8)).toFixed(2);

  rootEl.style.setProperty('--skin-lamp-warmth', lampWarmth.toFixed(2));
  rootEl.style.setProperty('--skin-celadon-sat', celadonSat);
  rootEl.style.setProperty('--skin-aurora-boost', auroraBoost);
  rootEl.style.setProperty('--skin-scope-lock', scopeLock);
}

export function equipForgedTitle(prefixId, suffixId) {
  const state = loadCosmeticsState();
  if (!prefixId || !suffixId) {
    state.forgedTitle = null;
    saveCosmeticsState(state);
    notifySkinListeners();
    return { ok: true, forgedText: '' };
  }
  const p = TITLE_FORGE_PREFIXES.find((x) => x.id === prefixId);
  const s = TITLE_FORGE_SUFFIXES.find((x) => x.id === suffixId);
  if (!p || !s) return { ok: false, error: '无效的称号词缀组合' };
  if (!state.unlockedTitles[p.requiresTitle] || !state.unlockedTitles[s.requiresTitle]) {
    return { ok: false, error: '需先解锁对应前缀与后缀来源称号' };
  }
  state.forgedTitle = { prefixId, suffixId };
  saveCosmeticsState(state);
  notifySkinListeners();
  return { ok: true, forgedText: `${p.text}·${s.text}` };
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
    state.forgedTitle = null;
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
  // Switching to a standard title clears any active forged title override so the chosen title displays immediately
  state.forgedTitle = null;
  saveCosmeticsState(state);
  notifySkinListeners();
  return { ok: true, title: meta };
}

export function startSkinPreview(skinId, { durationMs = 15000, onEnd } = {}) {
  cancelSkinPreview({ restore: false });
  const meta = getSkinMeta(skinId);
  if (!meta || meta.id === 'default') return null;
  previewSkinId = meta.id;
  previewEndsAt = Date.now() + durationMs;
  applySkinToDocument(meta.id);
  notifySkinListeners();
  previewTimer = setTimeout(() => {
    previewSkinId = null;
    previewEndsAt = 0;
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
  previewEndsAt = 0;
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

export function getSkinPreviewRemainingSec() {
  if (!previewSkinId || !previewEndsAt) return 0;
  return Math.max(0, Math.ceil((previewEndsAt - Date.now()) / 1000));
}
