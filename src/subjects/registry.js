/**
 * Repository & Community Configuration (Discussions / Giscus / Admin Review)
 */
export const REPO_CONFIG = {
  owner: 'wengqidaifeng-code',
  name: 'final-exam-hub',
  url: 'https://github.com/wengqidaifeng-code/final-exam-hub',
  giscus: {
    repo: 'wengqidaifeng-code/final-exam-hub',
    repoId: 'R_kgDOWighDw',
    category: 'General',
    categoryId: 'DIC_kwDOWighD84DObH0'
  }
};

/**
 * Zero-GitHub In-Page Comments Configuration
 * Backed by Cloudflare Workers + D1 (free tier, APAC region, zero GitHub login).
 *
 * Domestic China direct-access tip:
 * `*.workers.dev` is frequently blocked/DNS-polluted without a proxy.
 * Bind a Custom Domain (e.g. `https://api.your-domain.com`) to the Worker in Cloudflare
 * and either update `DEFAULT_COMMENTS_ENDPOINT` below or set `VITE_COMMENTS_ENDPOINT` at build time.
 */
const DEFAULT_COMMENTS_ENDPOINT = 'https://api.20268686.xyz';
const ENV_COMMENTS_ENDPOINT =
  typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_COMMENTS_ENDPOINT
    ? String(import.meta.env.VITE_COMMENTS_ENDPOINT).trim()
    : '';

export const COMMENTS_CONFIG = {
  provider: 'rest',
  endpoint: ENV_COMMENTS_ENDPOINT || DEFAULT_COMMENTS_ENDPOINT,
  anonKey: ''
};

/**
 * Pluggable Grade / Semester Registry
 * Extensible as more grades/semesters are added (e.g., freshman-fall, sophomore-spring).
 */
export const GRADES = [
  {
    id: 'sophomore-fall',
    name: '大二上',
    shortName: '大二上'
  }
];

/**
 * Pluggable College Registry
 * Top-level entry groups subjects by college/school and optional majors.
 */
export const COLLEGES = [
  {
    id: 'ai-low-altitude',
    name: '人工智能与低空技术学院',
    shortName: '人工智能与低空技术',
    badge: '智空',
    tagline: '大二上 8 科已上线：通用课（毛概、大学英语翻译、大英阅读、概率论）+ 电信科（模电）+ 光电信息（概统 48学时、模电）+ 集成电路（信号与系统）',
    majors: [
      { id: 'general', name: '通用课程（全专业适用）', shortName: '通用课', isGeneral: true },
      { id: 'electronic-info', name: '电子信息科学与技术', shortName: '电信科', isGeneral: false },
      { id: 'optoelectronic-info', name: '光电信息科学与工程', shortName: '光电信息', isGeneral: false },
      { id: 'artificial-intelligence', name: '人工智能', shortName: '人工智能', isGeneral: false },
      { id: 'integrated-circuit', name: '集成电路设计与集成系统', shortName: '集成电路', isGeneral: false }
    ],
    theme: {
      brand: '#514ed6',
      brandDark: '#423cc3',
      brandSoft: '#eff0ff',
      brandBorder: '#c5c7f7'
    }
  },
  {
    id: 'math-info',
    name: '数学与信息学院',
    shortName: '数学与信息',
    badge: '数信',
    tagline: '大二上核心 5 科已上线：数据库原理、Linux、计算机网络、CSAPP 与面向对象程序设计（Java）',
    majors: [],
    theme: {
      brand: '#417dc4',
      brandDark: '#2c5ca3',
      brandSoft: '#eef4fc',
      brandBorder: '#b7cfee'
    }
  }
];

/**
 * Pluggable Subject Registry
 * To add a new subject module later:
 * 1. Place its data file at `public/data/subjects/<id>.json`
 * 2. Append one metadata object to `SUBJECTS` below (with its `collegeId`).
 */
export const SUBJECTS = [
  {
    id: 'maogai',
    collegeId: 'ai-low-altitude',
    gradeId: 'sophomore-fall',
    majorId: 'general',
    majorLabel: '通用课',
    name: '毛概（2023版）',
    shortName: '毛概',
    badge: '毛概',
    tagline: '2023 版学习指导全书 355 题 · 闭卷 50 分钟涂卡仿真模考',
    status: 'ready',
    statusLabel: '完整题库已上线',
    hasSpecial: true,
    dataUrl: './data/subjects/maogai.json',
    storageKey: 'maogai-2023-final-v1',
    commentIssue: 5,
    defaultExamDate: '',
    statsHint: { questions: 355, chapters: 10, cards: 48 },
    wikiPreview: {
      teacher: '',
      major: '大二上 · 通用课',
      studyDuration: '',
      examTag: '闭卷 · 客观题全出自学习指导'
    },
    theme: {
      bg: '#f7f8fc',
      bgGlow: '#eff0ff',
      ink: '#1b2240',
      muted: '#616a86',
      brand: '#b05272',
      brandDark: '#8c405a',
      brandSoft: '#fbf0f4',
      brandBorder: '#e2b5c4',
      heroGrad: 'linear-gradient(100deg,#eeedff,#e4e9ff 53%,#dce4ff)',
      accent: '#ffab72',
      accentInk: '#1b2240',
      ringBg: '#eff0ff',
      line: '#e4e7f0',
      shadowBadge: '#d9aec0'
    }
  },
  {
    id: 'english-translation',
    collegeId: 'ai-low-altitude',
    gradeId: 'sophomore-fall',
    majorId: 'general',
    majorLabel: '通用课',
    name: '大学英语（翻译）',
    shortName: '英译',
    badge: '英译',
    tagline: 'Unit 1–5 & 10–15 全考纲 120 题 · 含课堂原例与第 56 题必考 5 篇热身原文',
    status: 'ready',
    statusLabel: '完整题库已上线',
    hasSpecial: true,
    dataUrl: './data/subjects/english-translation.json',
    storageKey: 'feh-subject-english-translation-v1',
    commentIssue: 6,
    defaultExamDate: '',
    statsHint: { questions: 120, chapters: 11, cards: 34 },
    wikiPreview: {
      teacher: '',
      major: '大二上 · 通用课',
      studyDuration: '',
      examTag: '闭卷无词典 · 60% 课内原题'
    },
    theme: {
      bg: '#f7f8fc',
      bgGlow: '#eff0ff',
      ink: '#1b2240',
      muted: '#616a86',
      brand: '#417dc4',
      brandDark: '#2c5ca3',
      brandSoft: '#edf4fc',
      brandBorder: '#b5cde8',
      heroGrad: 'linear-gradient(100deg,#eeedff,#e4e9ff 53%,#dce4ff)',
      accent: '#ffab72',
      accentInk: '#1b2240',
      ringBg: '#eff0ff',
      line: '#e4e7f0',
      shadowBadge: '#adc7e6'
    }
  },
  {
    id: 'english-iv',
    collegeId: 'ai-low-altitude',
    gradeId: 'sophomore-fall',
    majorId: 'general',
    majorLabel: '通用课',
    name: '大英阅读',
    shortName: '英阅',
    badge: '英阅',
    tagline: '报刊 U3/8/10 + Into the Wild 全库 162 题 · 95 道雨课堂原题 + 10 段英译中 + 简答与 10 大话题讨论',
    status: 'ready',
    statusLabel: '完整题库已上线',
    dataUrl: './data/subjects/english-iv.json',
    storageKey: 'feh-subject-english-iv-v1',
    commentIssue: 15,
    defaultExamDate: '',
    statsHint: { questions: 162, chapters: 9, cards: 44 },
    wikiPreview: {
      teacher: '',
      major: '大二上 · 通用课',
      studyDuration: '',
      examTag: '闭卷 · 词汇/ITW原题/报刊阅读/10选3英译中/简答讨论'
    },
    theme: {
      bg: '#f7f8fc',
      bgGlow: '#eff0ff',
      ink: '#1b2240',
      muted: '#616a86',
      brand: '#4b78b8',
      brandDark: '#33588f',
      brandSoft: '#eef3fb',
      brandBorder: '#b5cae6',
      heroGrad: 'linear-gradient(100deg,#eeedff,#e4e9ff 53%,#dce4ff)',
      accent: '#ffab72',
      accentInk: '#1b2240',
      ringBg: '#eff0ff',
      line: '#e4e7f0',
      shadowBadge: '#b2c6e2'
    }
  },
  {
    id: 'probability',
    collegeId: 'ai-low-altitude',
    gradeId: 'sophomore-fall',
    majorId: 'general',
    excludeMajors: ['optoelectronic-info'],
    majorLabel: '通用课',
    name: '概率论',
    shortName: '概率',
    badge: 'P(A)',
    tagline: '2026 课件、历年真题与作业共 309 题（电信科 / 人工智能 / 集成电路通用，光信主考 48 学时概统）· 6 套原卷模考与 40 张公式速记卡',
    status: 'ready',
    statusLabel: '完整题库已上线',
    hasSpecial: true,
    dataUrl: './data/subjects/probability.json',
    storageKey: 'feh-subject-probability-v1',
    commentIssue: 7,
    defaultExamDate: '',
    statsHint: { questions: 309, chapters: 5, cards: 40 },
    wikiPreview: {
      teacher: '',
      major: '大二上 · 通用课（电信科 / 人工智能 / 集成电路；光信考 48 学时概统）',
      studyDuration: '',
      examTag: '闭卷 120 分钟 · 6 套历年原卷模考'
    },
    theme: {
      bg: '#f7f8fc',
      bgGlow: '#eff0ff',
      ink: '#1b2240',
      muted: '#616a86',
      brand: '#6564d7',
      brandDark: '#4749a5',
      brandSoft: '#eff0ff',
      brandBorder: '#c5c7f7',
      heroGrad: 'linear-gradient(100deg,#eeedff,#e4e9ff 53%,#dce4ff)',
      accent: '#ffab72',
      accentInk: '#1b2240',
      ringBg: '#eff0ff',
      line: '#e4e7f0',
      shadowBadge: '#bfc1f2'
    }
  },
  {
    id: 'probability-statistics',
    collegeId: 'ai-low-altitude',
    gradeId: 'sophomore-fall',
    majorId: 'optoelectronic-info',
    majorLabel: '光电信息科学与工程',
    name: '概率论与数理统计（48学时）',
    shortName: '概统48',
    badge: '概统',
    tagline: '第 1–4 章概率 + 第 6–8 章数理统计 169 题 · 2 套 48 学时原卷 + 习题 6–8 全解与 67 张速记卡',
    status: 'ready',
    statusLabel: '完整题库已上线',
    hasSpecial: true,
    dataUrl: './data/subjects/probability-statistics.json',
    storageKey: 'feh-subject-probability-statistics-v1',
    commentIssue: 14,
    defaultExamDate: '',
    statsHint: { questions: 169, chapters: 7, cards: 67 },
    wikiPreview: {
      teacher: '',
      major: '大二上 · 光电信息科学与工程',
      studyDuration: '48 学时',
      examTag: '闭卷 120 分钟 · 含抽样分布/参数估计/假设检验'
    },
    theme: {
      bg: '#f7f8fc',
      bgGlow: '#eff0ff',
      ink: '#1b2240',
      muted: '#616a86',
      brand: '#4d6fd0',
      brandDark: '#364fa3',
      brandSoft: '#eef2fc',
      brandBorder: '#bac7ef',
      heroGrad: 'linear-gradient(100deg,#eeedff,#e4e9ff 53%,#dce4ff)',
      accent: '#ffab72',
      accentInk: '#1b2240',
      ringBg: '#eff0ff',
      line: '#e4e7f0',
      shadowBadge: '#b5c3eb'
    }
  },
  {
    id: 'analog-electronics',
    collegeId: 'ai-low-altitude',
    gradeId: 'sophomore-fall',
    majorId: 'electronic-info',
    majorLabel: '电子信息科学与技术',
    name: '模拟电子技术',
    shortName: '模电',
    badge: '模电',
    tagline: '蓝圈与补充作业、小测及历年试题 200 题 · 69 张纯电路图与 42 张口诀卡',
    status: 'ready',
    statusLabel: '完整题库已上线',
    hasSpecial: true,
    dataUrl: './data/subjects/analog-electronics.json',
    storageKey: 'feh-subject-analog-electronics-v1',
    commentIssue: 8,
    defaultExamDate: '',
    statsHint: { questions: 200, chapters: 8, cards: 42 },
    wikiPreview: {
      teacher: '',
      major: '大二上 · 电子信息科学与技术',
      studyDuration: '',
      examTag: '闭卷 120 分钟 · 66 蓝圈作业与重点 + 69 张电路图'
    },
    theme: {
      bg: '#f7f8fc',
      bgGlow: '#eff0ff',
      ink: '#1b2240',
      muted: '#616a86',
      brand: '#ce7241',
      brandDark: '#a74b29',
      brandSoft: '#fdf2eb',
      brandBorder: '#ebc3ab',
      heroGrad: 'linear-gradient(100deg,#eeedff,#e4e9ff 53%,#dce4ff)',
      accent: '#ffab72',
      accentInk: '#1b2240',
      ringBg: '#eff0ff',
      line: '#e4e7f0',
      shadowBadge: '#e6bea6'
    }
  },
  {
    id: 'analog-electronics-opto',
    collegeId: 'ai-low-altitude',
    gradeId: 'sophomore-fall',
    majorId: 'optoelectronic-info',
    majorLabel: '光电信息科学与工程',
    name: '模拟电子技术（光信）',
    shortName: '光信模电',
    badge: '模电',
    tagline: '光信 1–7 章全 19 份课件精讲 + 203 题（73 张纯电路图）· 36 张口诀卡与 15 组改数变式',
    status: 'ready',
    statusLabel: '完整题库已上线',
    dataUrl: './data/subjects/analog-electronics-opto.json',
    storageKey: 'feh-subject-analog-electronics-opto-v1',
    commentIssue: 16,
    defaultExamDate: '',
    statsHint: { questions: 203, chapters: 7, cards: 36 },
    wikiPreview: {
      teacher: '',
      major: '大二上 · 光电信息科学与工程',
      studyDuration: '',
      examTag: '闭卷 120 分钟 · 1–7 章 19 份课件精讲 + 73 张电路图'
    },
    theme: {
      bg: '#f7f8fc',
      bgGlow: '#eff0ff',
      ink: '#1b2240',
      muted: '#616a86',
      brand: '#c46a49',
      brandDark: '#96472c',
      brandSoft: '#fdf1ec',
      brandBorder: '#e8bfb0',
      heroGrad: 'linear-gradient(100deg,#eeedff,#e4e9ff 53%,#dce4ff)',
      accent: '#ffab72',
      accentInk: '#1b2240',
      ringBg: '#eff0ff',
      line: '#e4e7f0',
      shadowBadge: '#e3baaa'
    }
  },
  {
    id: 'signals-and-systems',
    collegeId: 'ai-low-altitude',
    gradeId: 'sophomore-fall',
    majorId: 'integrated-circuit',
    majorLabel: '集成电路设计与集成系统',
    name: '信号与系统',
    shortName: '信号',
    badge: 'LTI',
    tagline: '奥本海姆第 2 版（兼容郑君里）全 8 章课件精讲 + 31 道课后作业原题与 98 题自习库 · 42 张公式闪卡与 8 组改数变式',
    status: 'ready',
    statusLabel: '完整题库已上线',
    dataUrl: './data/subjects/signals-and-systems.json',
    storageKey: 'feh-subject-signals-and-systems-v1',
    commentIssue: 17,
    defaultExamDate: '',
    statsHint: { questions: 98, chapters: 8, cards: 42 },
    wikiPreview: {
      teacher: '',
      major: '大二上 · 集成电路设计与集成系统',
      studyDuration: '',
      examTag: '闭卷 120 分钟 · 第 1–4 & 6–9 章全课件精讲与作业全解'
    },
    theme: {
      bg: '#f7f8fc',
      bgGlow: '#eff0ff',
      ink: '#1b2240',
      muted: '#616a86',
      brand: '#7c4da8',
      brandDark: '#5b3382',
      brandSoft: '#f5effc',
      brandBorder: '#d1bce8',
      heroGrad: 'linear-gradient(100deg,#eeedff,#e4e9ff 53%,#dce4ff)',
      accent: '#ffab72',
      accentInk: '#1b2240',
      ringBg: '#eff0ff',
      line: '#e4e7f0',
      shadowBadge: '#ccb6e3'
    }
  },
  {
    id: 'database-principles',
    collegeId: 'math-info',
    gradeId: 'sophomore-fall',
    majorId: '',
    majorLabel: '',
    name: '数据库原理',
    shortName: '数据库',
    badge: 'SQL',
    tagline: '第 1–8、11 章真题 + 课后习题全集 108 题 · SQL / E-R / 规范化 / 事务恢复 + 全书知识点手册',
    status: 'ready',
    statusLabel: '完整题库已上线',
    dataUrl: './data/subjects/database-principles.json',
    storageKey: 'feh-subject-database-principles-v1',
    commentIssue: 9,
    defaultExamDate: '',
    statsHint: { questions: 108, chapters: 9, cards: 18 },
    wikiPreview: {
      teacher: '',
      major: '数学与信息学院 · 大二上',
      studyDuration: '',
      examTag: '闭卷 · 第 1–8、11 章全考点精读 + 题库'
    },
    theme: {
      bg: '#f7f8fc',
      bgGlow: '#eff0ff',
      ink: '#1b2240',
      muted: '#616a86',
      brand: '#a85468',
      brandDark: '#823b4c',
      brandSoft: '#fbf0f2',
      brandBorder: '#e2b6c0',
      heroGrad: 'linear-gradient(100deg,#eeedff,#e4e9ff 53%,#dce4ff)',
      accent: '#ffab72',
      accentInk: '#1b2240',
      ringBg: '#eff0ff',
      line: '#e4e7f0',
      shadowBadge: '#dbb1bc'
    }
  },
  {
    id: 'linux-os',
    collegeId: 'math-info',
    gradeId: 'sophomore-fall',
    majorId: '',
    majorLabel: '',
    name: 'Linux 操作系统',
    shortName: 'Linux',
    badge: 'Linux',
    tagline: '华南农大三套完整期末真题 97 题 · 第 1–10 章核心命令、Shell、Makefile、crontab + 复习总手册',
    status: 'ready',
    statusLabel: '完整题库已上线',
    dataUrl: './data/subjects/linux-os.json',
    storageKey: 'feh-subject-linux-os-v1',
    commentIssue: 10,
    defaultExamDate: '',
    statsHint: { questions: 97, chapters: 10, cards: 24 },
    wikiPreview: {
      teacher: '',
      major: '数学与信息学院 · 大二上',
      studyDuration: '',
      examTag: '闭卷 120 分钟 · 三套华农真题全解析'
    },
    theme: {
      bg: '#f7f8fc',
      bgGlow: '#eff0ff',
      ink: '#1b2240',
      muted: '#616a86',
      brand: '#3d6fb3',
      brandDark: '#2a5087',
      brandSoft: '#eef3fb',
      brandBorder: '#b2c8e8',
      heroGrad: 'linear-gradient(100deg,#eeedff,#e4e9ff 53%,#dce4ff)',
      accent: '#ffab72',
      accentInk: '#1b2240',
      ringBg: '#eff0ff',
      line: '#e4e7f0',
      shadowBadge: '#acc3e3'
    }
  },
  {
    id: 'computer-networks',
    collegeId: 'math-info',
    gradeId: 'sophomore-fall',
    majorId: '',
    majorLabel: '',
    name: '计算机网络',
    shortName: '计网',
    badge: '计网',
    tagline: '谢希仁第 8 版全 7 章考点 245 题（单选/判断/简答/计算）· 30 张协议卡 + SVG 交互式复习手册',
    status: 'ready',
    statusLabel: '完整题库已上线',
    dataUrl: './data/subjects/computer-networks.json',
    storageKey: 'feh-subject-computer-networks-v1',
    commentIssue: 11,
    defaultExamDate: '',
    statsHint: { questions: 245, chapters: 7, cards: 30 },
    wikiPreview: {
      teacher: '',
      major: '数学与信息学院 · 大二上',
      studyDuration: '',
      examTag: '闭卷 · 全 7 章考点精读 + 245 题'
    },
    theme: {
      bg: '#f7f8fc',
      bgGlow: '#eff0ff',
      ink: '#1b2240',
      muted: '#616a86',
      brand: '#5572c4',
      brandDark: '#3b5299',
      brandSoft: '#eef2fc',
      brandBorder: '#bcc8ec',
      heroGrad: 'linear-gradient(100deg,#eeedff,#e4e9ff 53%,#dce4ff)',
      accent: '#ffab72',
      accentInk: '#1b2240',
      ringBg: '#eff0ff',
      line: '#e4e7f0',
      shadowBadge: '#b6c3e8'
    }
  },
  {
    id: 'csapp',
    collegeId: 'math-info',
    gradeId: 'sophomore-fall',
    majorId: '',
    majorLabel: '',
    name: '计算机系统基础（CSAPP）',
    shortName: 'CSAPP',
    badge: 'SYS',
    tagline: '华南农大 2021–2024 四年真题 65 题 · 汇编填空自动判分、Cache 抖动与虚拟内存 TLB 压轴翻译',
    status: 'ready',
    statusLabel: '完整题库已上线',
    dataUrl: './data/subjects/csapp.json',
    storageKey: 'feh-subject-csapp-v1',
    commentIssue: 12,
    defaultExamDate: '',
    statsHint: { questions: 65, chapters: 7, cards: 13 },
    wikiPreview: {
      teacher: '',
      major: '数学与信息学院 · 大二上',
      studyDuration: '',
      examTag: '闭卷禁计算器 · 2021–2024 四年真题全解'
    },
    theme: {
      bg: '#f7f8fc',
      bgGlow: '#eff0ff',
      ink: '#1b2240',
      muted: '#616a86',
      brand: '#6e57bd',
      brandDark: '#503d94',
      brandSoft: '#f2effc',
      brandBorder: '#c8bcea',
      heroGrad: 'linear-gradient(100deg,#eeedff,#e4e9ff 53%,#dce4ff)',
      accent: '#ffab72',
      accentInk: '#1b2240',
      ringBg: '#eff0ff',
      line: '#e4e7f0',
      shadowBadge: '#c2b6e6'
    }
  },
  {
    id: 'oop-java',
    collegeId: 'math-info',
    gradeId: 'sophomore-fall',
    majorId: '',
    majorLabel: '',
    name: '面向对象程序设计（Java）',
    shortName: 'Java',
    badge: 'Java',
    tagline: '2023 & 2024 两年华农期末 A 卷完整真题 + 考纲精选 58 题 · 程序填空逐空判分 + 官方评分标准',
    status: 'ready',
    statusLabel: '完整题库已上线',
    dataUrl: './data/subjects/oop-java.json',
    storageKey: 'feh-subject-oop-java-v1',
    commentIssue: 13,
    defaultExamDate: '',
    statsHint: { questions: 58, chapters: 9, cards: 15 },
    wikiPreview: {
      teacher: '',
      major: '数学与信息学院 · 大二上',
      studyDuration: '',
      examTag: '闭卷 120 分钟 · 2023 & 2024 A 卷全题'
    },
    theme: {
      bg: '#f7f8fc',
      bgGlow: '#eff0ff',
      ink: '#1b2240',
      muted: '#616a86',
      brand: '#c96f3e',
      brandDark: '#9c4e24',
      brandSoft: '#fdf2eb',
      brandBorder: '#e9c1aa',
      heroGrad: 'linear-gradient(100deg,#eeedff,#e4e9ff 53%,#dce4ff)',
      accent: '#ffab72',
      accentInk: '#1b2240',
      ringBg: '#eff0ff',
      line: '#e4e7f0',
      shadowBadge: '#e3bca5'
    }
  }
];

export const HUB_THEME = {
  bg: '#f7f8fc',
  bgGlow: '#eff0ff',
  ink: '#1b2240',
  muted: '#616a86',
  brand: '#514ed6',
  brandDark: '#423cc3',
  brandSoft: '#eff0ff',
  brandBorder: '#c5c7f7',
  heroGrad: 'linear-gradient(100deg,#eeedff,#e4e9ff 53%,#dce4ff)',
  accent: '#ffab72',
  accentInk: '#1b2240',
  ringBg: '#eff0ff',
  line: '#e4e7f0',
  shadowBadge: '#c5c7f7'
};

export function getGradeMeta(id) {
  return GRADES.find((g) => g.id === id) || null;
}

export function getCollegeMeta(id) {
  return COLLEGES.find((c) => c.id === id) || null;
}

export function getMajorMeta(collegeId, majorId) {
  if (!majorId) return null;
  const col = getCollegeMeta(collegeId);
  return col?.majors?.find((m) => m.id === majorId) || null;
}

export function getSubjectsByCollege(collegeId) {
  return SUBJECTS.filter((s) => s.collegeId === collegeId);
}

export function getSubjectMeta(id) {
  return SUBJECTS.find((s) => s.id === id) || null;
}

/**
 * Check whether a subject belongs to a concrete student major's exam curriculum.
 * General subjects (`majorId === 'general'`) apply to all majors EXCEPT those listed
 * in `subjectMeta.excludeMajors` (e.g., Optoelectronic Info takes 48h `probability-statistics`
 * instead of general `probability`).
 */
export function isSubjectApplicableToMajor(subjectMeta, majorId) {
  if (!subjectMeta) return false;
  if (!majorId) return true;
  if (Array.isArray(subjectMeta.excludeMajors) && subjectMeta.excludeMajors.includes(majorId)) {
    return false;
  }
  return subjectMeta.majorId === majorId || subjectMeta.majorId === 'general';
}

/**
 * Unified theme applier:
 * Base surfaces, text, borders, and primary indigo actions stay strictly unified across the whole site
 * (governed by CSS tokens and `data-color-mode`: light / warm / dark).
 * College and subject themes ONLY set scoped accent tokens (`--ctx-*`) for course badges, book covers,
 * and subtle highlights so legacy full-page color skins can never bleed back on route transitions.
 */
export function applyTheme(theme = HUB_THEME) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement.style;
  const legacyVars = [
    '--bg',
    '--bg-glow',
    '--ink',
    '--muted',
    '--brand',
    '--brand-dark',
    '--brand-soft',
    '--brand-border',
    '--hero-grad',
    '--accent',
    '--accent-ink',
    '--ring-bg',
    '--line',
    '--shadow-badge'
  ];
  for (const v of legacyVars) root.removeProperty(v);

  const safe = theme || HUB_THEME;
  root.setProperty('--ctx-brand', safe.brand || HUB_THEME.brand);
  root.setProperty('--ctx-dark', safe.brandDark || HUB_THEME.brandDark);
  root.setProperty('--ctx-soft', safe.brandSoft || HUB_THEME.brandSoft);
  root.setProperty('--ctx-border', safe.brandBorder || HUB_THEME.brandBorder);

  if (!document.documentElement.dataset.skin) {
    const mode = document.documentElement.dataset.colorMode || 'light';
    const themeColor = mode === 'dark' ? '#151829' : mode === 'warm' ? '#f7f4ec' : '#f7f8fc';
    const meta = document.getElementById('themeColorMeta');
    if (meta) meta.setAttribute('content', themeColor);
  }
}
