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
 */
export const COMMENTS_CONFIG = {
  provider: 'rest',
  endpoint: 'https://final-exam-hub-comments.1563811800-d71.workers.dev',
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
    tagline: '大二上 7 科已上线：通用课（毛概、大学英语翻译、概率论）+ 电信科（模电）+ 光电信息（概统 48学时、模电）+ 集成电路（信号与系统）',
    majors: [
      { id: 'general', name: '通用课程（全专业适用）', shortName: '通用课', isGeneral: true },
      { id: 'electronic-info', name: '电子信息科学与技术', shortName: '电信科', isGeneral: false },
      { id: 'optoelectronic-info', name: '光电信息科学与工程', shortName: '光电信息', isGeneral: false },
      { id: 'artificial-intelligence', name: '人工智能', shortName: '人工智能', isGeneral: false },
      { id: 'integrated-circuit', name: '集成电路设计与集成系统', shortName: '集成电路', isGeneral: false }
    ],
    theme: {
      brand: '#17594a',
      brandDark: '#0f3f34',
      brandSoft: '#ebf5f1',
      brandBorder: '#97c7b7'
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
      brand: '#254e8c',
      brandDark: '#163462',
      brandSoft: '#ecf3fc',
      brandBorder: '#95b4e2'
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
      bg: '#f7f4ef',
      bgGlow: '#f0e7df',
      ink: '#261b1c',
      muted: '#6d5b5d',
      brand: '#851d27',
      brandDark: '#5f131b',
      brandSoft: '#f9ecec',
      brandBorder: '#c98f94',
      heroGrad: 'linear-gradient(115deg,#5a131a 0%,#8a212b 62%,#a03038 100%)',
      accent: '#f5d98e',
      accentInk: '#4a1016',
      ringBg: '#691720',
      line: '#e6ddd5',
      shadowBadge: '#cca69a'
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
      bg: '#f3f6fa',
      bgGlow: '#e3ecf7',
      ink: '#17283b',
      muted: '#576b80',
      brand: '#1d4e89',
      brandDark: '#12355e',
      brandSoft: '#e9f1fb',
      brandBorder: '#8db0d9',
      heroGrad: 'linear-gradient(115deg,#122d52 0%,#1d4e89 60%,#2a68ad 100%)',
      accent: '#f6d57a',
      accentInk: '#172e4d',
      ringBg: '#163d6b',
      line: '#d7e2ee',
      shadowBadge: '#9bb5d4'
    }
  },
  {
    id: 'probability',
    collegeId: 'ai-low-altitude',
    gradeId: 'sophomore-fall',
    majorId: 'general',
    majorLabel: '通用课',
    name: '概率论',
    shortName: '概率',
    badge: 'P(A)',
    tagline: '2021–2026 六套真题 + 第 1–4 章课后作业全 205 题（电信科 / 光信 / 人工智能 / 集成电路通用）· 原生 KaTeX 公式与 40 张速记卡',
    status: 'ready',
    statusLabel: '完整题库已上线',
    hasSpecial: true,
    dataUrl: './data/subjects/probability.json',
    storageKey: 'feh-subject-probability-v1',
    commentIssue: 7,
    defaultExamDate: '',
    statsHint: { questions: 205, chapters: 5, cards: 40 },
    wikiPreview: {
      teacher: '',
      major: '大二上 · 通用课（电信科 / 光电信息 / 人工智能 / 集成电路）',
      studyDuration: '',
      examTag: '闭卷 120 分钟 · 6 套历年原卷模考'
    },
    theme: {
      bg: '#f4f6f2',
      bgGlow: '#e6f0e8',
      ink: '#173631',
      muted: '#567069',
      brand: '#116553',
      brandDark: '#0b4a3d',
      brandSoft: '#e7f4ee',
      brandBorder: '#82bfa9',
      heroGrad: 'linear-gradient(115deg,#0f3c37 0%,#146150 62%,#1e7b66 100%)',
      accent: '#cbef92',
      accentInk: '#123d32',
      ringBg: '#10493e',
      line: '#dae5dd',
      shadowBadge: '#99bda4'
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
      bg: '#f2f6f8',
      bgGlow: '#e1eef4',
      ink: '#132a38',
      muted: '#4e6878',
      brand: '#0f5c7a',
      brandDark: '#0a4157',
      brandSoft: '#e5f3f9',
      brandBorder: '#7dbad1',
      heroGrad: 'linear-gradient(115deg,#0b354a 0%,#0f5c7a 62%,#187899 100%)',
      accent: '#a9eeff',
      accentInk: '#0a3345',
      ringBg: '#0d4760',
      line: '#d4e2ea',
      shadowBadge: '#8cb8cc'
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
      bg: '#f7f5f0',
      bgGlow: '#efe7d8',
      ink: '#2d2318',
      muted: '#72604d',
      brand: '#9a5412',
      brandDark: '#6e3a0a',
      brandSoft: '#fbf0e3',
      brandBorder: '#d6a472',
      heroGrad: 'linear-gradient(115deg,#4f2a0c 0%,#8c4b11 60%,#b0651d 100%)',
      accent: '#fde293',
      accentInk: '#4a2608',
      ringBg: '#6c390c',
      line: '#e6dccf',
      shadowBadge: '#d1b08a'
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
    commentIssue: 15,
    defaultExamDate: '',
    statsHint: { questions: 203, chapters: 7, cards: 36 },
    wikiPreview: {
      teacher: '',
      major: '大二上 · 光电信息科学与工程',
      studyDuration: '',
      examTag: '闭卷 120 分钟 · 1–7 章 19 份课件精讲 + 73 张电路图'
    },
    theme: {
      bg: '#f4f5fa',
      bgGlow: '#e6e9f7',
      ink: '#1a203b',
      muted: '#575f7d',
      brand: '#3b4b99',
      brandDark: '#26326e',
      brandSoft: '#eceffd',
      brandBorder: '#9ba7e0',
      heroGrad: 'linear-gradient(115deg,#1d2659 0%,#35448f 60%,#4b5ec0 100%)',
      accent: '#fde08d',
      accentInk: '#1e2554',
      ringBg: '#293573',
      line: '#dce0f2',
      shadowBadge: '#9ea8d9'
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
    commentIssue: 16,
    defaultExamDate: '',
    statsHint: { questions: 98, chapters: 8, cards: 42 },
    wikiPreview: {
      teacher: '',
      major: '大二上 · 集成电路设计与集成系统',
      studyDuration: '',
      examTag: '闭卷 120 分钟 · 第 1–4 & 6–9 章全课件精讲与作业全解'
    },
    theme: {
      bg: '#f7f3f9',
      bgGlow: '#eee3f5',
      ink: '#291730',
      muted: '#6b5375',
      brand: '#6d2875',
      brandDark: '#4c1a52',
      brandSoft: '#f5e8f8',
      brandBorder: '#c292ca',
      heroGrad: 'linear-gradient(115deg,#3a1240 0%,#682370 62%,#863490 100%)',
      accent: '#f7d98c',
      accentInk: '#36113b',
      ringBg: '#511c58',
      line: '#e5d8eb',
      shadowBadge: '#c09bc7'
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
      bg: '#f8f4f4',
      bgGlow: '#f2e6e6',
      ink: '#271819',
      muted: '#6e585a',
      brand: '#a3262a',
      brandDark: '#75181b',
      brandSoft: '#fceeef',
      brandBorder: '#dba1a3',
      heroGrad: 'linear-gradient(115deg,#631518 0%,#9e2428 60%,#bc393e 100%)',
      accent: '#fde68a',
      accentInk: '#4a1214',
      ringBg: '#7a1a1d',
      line: '#e8dcdc',
      shadowBadge: '#d4a3a5'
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
      bg: '#f3f6fb',
      bgGlow: '#e3ecfa',
      ink: '#152338',
      muted: '#526580',
      brand: '#205295',
      brandDark: '#143869',
      brandSoft: '#eaf2fe',
      brandBorder: '#8fb4e6',
      heroGrad: 'linear-gradient(115deg,#0f294d 0%,#1f4f91 60%,#2d6ec2 100%)',
      accent: '#bae6fd',
      accentInk: '#0f294d',
      ringBg: '#173e73',
      line: '#d8e3f2',
      shadowBadge: '#99b8e0'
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
      bg: '#f2f7f7',
      bgGlow: '#e1f0ef',
      ink: '#132d2d',
      muted: '#4e6e6d',
      brand: '#0f766e',
      brandDark: '#0a524c',
      brandSoft: '#e6f7f5',
      brandBorder: '#7cc7bf',
      heroGrad: 'linear-gradient(115deg,#093d39 0%,#0f7068 60%,#199187 100%)',
      accent: '#a7f3d0',
      accentInk: '#093d39',
      ringBg: '#0c5751',
      line: '#d4e8e6',
      shadowBadge: '#8ec7c1'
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
      bg: '#f5f4fa',
      bgGlow: '#eae6f7',
      ink: '#201a36',
      muted: '#5f567a',
      brand: '#5b3ea8',
      brandDark: '#3f287a',
      brandSoft: '#f1edfc',
      brandBorder: '#b6a3e6',
      heroGrad: 'linear-gradient(115deg,#2e1c5e 0%,#54389e 60%,#7050c2 100%)',
      accent: '#ddd6fe',
      accentInk: '#2e1c5e',
      ringBg: '#442b82',
      line: '#e1dcf0',
      shadowBadge: '#b4a3db'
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
      bg: '#faf6f2',
      bgGlow: '#f5eadf',
      ink: '#2e1f14',
      muted: '#755c4a',
      brand: '#c2541a',
      brandDark: '#8c390e',
      brandSoft: '#fef1e8',
      brandBorder: '#e6ae8c',
      heroGrad: 'linear-gradient(115deg,#692909 0%,#b54b14 60%,#d66224 100%)',
      accent: '#fed7aa',
      accentInk: '#5c2206',
      ringBg: '#8c390e',
      line: '#ebd9cc',
      shadowBadge: '#dba98c'
    }
  }
];

export const HUB_THEME = {
  bg: '#f5f6f9',
  bgGlow: '#eef2f7',
  ink: '#151b26',
  muted: '#5c667a',
  brand: '#17594a',
  brandDark: '#0f3f34',
  brandSoft: '#ebf5f1',
  brandBorder: '#97c7b7',
  heroGrad: 'linear-gradient(120deg,#12352f 0%,#17594a 62%,#22715f 100%)',
  accent: '#d6f2a3',
  accentInk: '#12382e',
  ringBg: '#124237',
  line: '#e4e8f0',
  shadowBadge: '#a5c5b8'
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

export function applyTheme(theme = HUB_THEME) {
  const root = document.documentElement.style;
  root.setProperty('--bg', theme.bg);
  root.setProperty('--bg-glow', theme.bgGlow);
  root.setProperty('--ink', theme.ink);
  root.setProperty('--muted', theme.muted);
  root.setProperty('--brand', theme.brand);
  root.setProperty('--brand-dark', theme.brandDark);
  root.setProperty('--brand-soft', theme.brandSoft);
  root.setProperty('--brand-border', theme.brandBorder);
  root.setProperty('--hero-grad', theme.heroGrad);
  root.setProperty('--accent', theme.accent);
  root.setProperty('--accent-ink', theme.accentInk);
  root.setProperty('--ring-bg', theme.ringBg);
  root.setProperty('--line', theme.line);
  root.setProperty('--shadow-badge', theme.shadowBadge);
  const meta = document.getElementById('themeColorMeta');
  if (meta) meta.setAttribute('content', theme.brandDark || theme.brand);
}
