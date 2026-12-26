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
 * Pluggable Subject Registry
 * To add a new subject module later:
 * 1. Place its data file at `public/data/subjects/<id>.json`
 * 2. Append one metadata object to `SUBJECTS` below.
 */
export const SUBJECTS = [
  {
    id: 'maogai',
    name: '毛概（2023版）',
    shortName: '毛概',
    badge: '毛概',
    tagline: '2023 版学习指导全书 355 题 · 闭卷 50 分钟涂卡仿真模考',
    status: 'ready',
    statusLabel: '完整题库已上线',
    dataUrl: './data/subjects/maogai.json',
    storageKey: 'maogai-2023-final-v1',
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
    name: '大学英语（翻译）',
    shortName: '英译',
    badge: '英译',
    tagline: 'Unit 1–5 & 10–15 全考纲 120 题 · 含课堂原例与第 56 题必考 5 篇热身原文',
    status: 'ready',
    statusLabel: '完整题库已上线',
    dataUrl: './data/subjects/english-translation.json',
    storageKey: 'feh-subject-english-translation-v1',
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
    name: '概率论',
    shortName: '概率',
    badge: 'P(A)',
    tagline: '2021–2026 六套历年真题 + 精讲 114 题 · 原生 KaTeX 公式与 40 张速记卡',
    status: 'ready',
    statusLabel: '完整题库已上线',
    dataUrl: './data/subjects/probability.json',
    storageKey: 'feh-subject-probability-v1',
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
    name: '模拟电子技术',
    shortName: '模电',
    badge: '模电',
    tagline: '1–8 章课件与历年真题 · 支持公式推导与电路图缩放题解',
    status: 'building',
    statusLabel: '考纲框架 + 电路题解',
    dataUrl: './data/subjects/analog-electronics.json',
    storageKey: 'feh-subject-analog-electronics-v1',
    defaultExamDate: '',
    statsHint: { questions: 8, chapters: 8, cards: 10 },
    wikiPreview: {
      teacher: '',
      major: '',
      studyDuration: '',
      examTag: '电路分析 + 放大/运放计算'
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
  bg: '#f5f6f1',
  bgGlow: '#e9f2e9',
  ink: '#173b37',
  muted: '#58716a',
  brand: '#116553',
  brandDark: '#0d4c3e',
  brandSoft: '#e8f4ee',
  brandBorder: '#84bfa9',
  heroGrad: 'linear-gradient(115deg,#103b35 0%,#175b4d 62%,#227563 100%)',
  accent: '#cbef92',
  accentInk: '#163d32',
  ringBg: '#10443b',
  line: '#dce6df',
  shadowBadge: '#99bda4'
};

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
