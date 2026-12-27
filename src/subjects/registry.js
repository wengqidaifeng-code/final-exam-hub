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
 * - provider: 'local' (default, pure in-page) | 'supabase' | 'rest'
 * - To enable cross-device shared comments without requiring GitHub login,
 *   point `endpoint` (and optional `anonKey` for Supabase) to a cloud API.
 */
export const COMMENTS_CONFIG = {
  provider: 'local',
  endpoint: '',
  anonKey: ''
};

/**
 * Pluggable College Registry
 * Top-level entry groups subjects by college/school.
 */
export const COLLEGES = [
  {
    id: 'ai-low-altitude',
    name: '人工智能与低空技术学院',
    shortName: '人工智能与低空技术',
    badge: '智空',
    tagline: '涵盖毛概、大学英语（翻译）、概率论与模拟电子技术 4 科完整题库、闪卡与仿真模考',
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
    tagline: '面向数学与信息学院各专业期末复习，题库框架已就绪，欢迎学长学姐提交科目与真题共建',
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
    name: '毛概（2023版）',
    shortName: '毛概',
    badge: '毛概',
    tagline: '2023 版学习指导全书 355 题 · 闭卷 50 分钟涂卡仿真模考',
    status: 'ready',
    statusLabel: '完整题库已上线',
    dataUrl: './data/subjects/maogai.json',
    storageKey: 'maogai-2023-final-v1',
    commentIssue: 5,
    defaultExamDate: '',
    statsHint: { questions: 355, chapters: 10, cards: 48 },
    wikiPreview: {
      teacher: '',
      major: '',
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
    name: '大学英语（翻译）',
    shortName: '英译',
    badge: '英译',
    tagline: 'Unit 1–5 & 10–15 全考纲 120 题 · 含课堂原例与第 56 题必考 5 篇热身原文',
    status: 'ready',
    statusLabel: '完整题库已上线',
    dataUrl: './data/subjects/english-translation.json',
    storageKey: 'feh-subject-english-translation-v1',
    commentIssue: 6,
    defaultExamDate: '',
    statsHint: { questions: 120, chapters: 11, cards: 34 },
    wikiPreview: {
      teacher: '',
      major: '',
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
    name: '概率论',
    shortName: '概率',
    badge: 'P(A)',
    tagline: '2021–2026 六套历年真题 + 精讲 114 题 · 原生 KaTeX 公式与 40 张速记卡',
    status: 'ready',
    statusLabel: '完整题库已上线',
    dataUrl: './data/subjects/probability.json',
    storageKey: 'feh-subject-probability-v1',
    commentIssue: 7,
    defaultExamDate: '',
    statsHint: { questions: 114, chapters: 5, cards: 40 },
    wikiPreview: {
      teacher: '',
      major: '',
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
    id: 'analog-electronics',
    collegeId: 'ai-low-altitude',
    name: '模拟电子技术',
    shortName: '模电',
    badge: '模电',
    tagline: '1–8 章蓝圈作业与历年真题 108 题 · 58 张高清纯电路图 + 36 张口诀卡',
    status: 'ready',
    statusLabel: '完整题库已上线',
    dataUrl: './data/subjects/analog-electronics.json',
    storageKey: 'feh-subject-analog-electronics-v1',
    commentIssue: 8,
    defaultExamDate: '',
    statsHint: { questions: 108, chapters: 8, cards: 36 },
    wikiPreview: {
      teacher: '',
      major: '',
      studyDuration: '',
      examTag: '闭卷 120 分钟 · 58 张电路图详解'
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

export function getCollegeMeta(id) {
  return COLLEGES.find((c) => c.id === id) || null;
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
