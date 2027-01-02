/**
 * Release Announcements & Actionable Changelog Registry
 *
 * MANDATORY REPO RULE:
 * Every user-facing release (feature, fix, or major data update) MUST prepend a new
 * entry at index 0 of RELEASE_ANNOUNCEMENTS, match `package.json` version (`v<semver>`),
 * and include at least one executable `actions` item so users can directly act on the update.
 */
import { safeGetItem, safeSetItem } from './dataMigration.js';

export const ANNOUNCEMENT_READ_KEY = 'feh-announcement-read-v1';

export const VALID_ACTION_TYPES = [
  'install_pwa',
  'reload_latest',
  'navigate',
  'open_scicalc',
  'precache_offline',
  'open_sync',
  'open_domain_notice'
];

/**
 * Ordered newest-first. Index 0 is the current release.
 */
export const RELEASE_ANNOUNCEMENTS = [
  {
    id: '2027-01-02-v4.6.1-maogai-explanation-layout',
    version: 'v4.6.1',
    date: '2027-01-02',
    tag: '体验优化',
    title: '毛概解析分层升级：参考答案与教材依据分离、大题逐点分段排版',
    summary:
      '根据同学真实刷题反馈，修复折叠解析提示与实际展开内容不符的问题，将毛概大题的「参考答案」与「教材依据」清晰拆分，并把全部 78 道毛概主观大题及例题升级为逐点分段排版，告别整块密密麻麻的文字墙。',
    highlights: [
      {
        title: '折叠区文案按实际内容动态生成',
        desc: '不再对非选择题或无错项排雷的题目误标「逐项错因、教材原文」，展开栏精准提示实际包含的模块（如「展开教材依据与顺口溜」），单句短顺口溜直接展示无需多余点击。'
      },
      {
        title: '毛概大题「参考答案」与「教材依据（含原文摘录）」分离',
        desc: '全部 78 道毛概简答、材料分析与论述题将按设问整理的「参考答案」与 2023 版教材页码、对应章节及校对后的原书核心「教材原文」独立分区呈现，复习核对一目了然。'
      },
      {
        title: '大题逐点分段 + 层级缩进排版',
        desc: '修复解析正文换行被合并的问题，按 (1)/(2) 大点与 ①/② 子点独立分段并拉开行距与段距，刷题、背诵、主观题专练与模考复盘全面生效。'
      }
    ],
    actions: [
      {
        type: 'navigate',
        target: '#/subject/maogai/subjective',
        label: '📖 体验毛概大题新排版',
        primary: true
      },
      {
        type: 'navigate',
        target: '#/subject/maogai/practice',
        label: '⚡ 去毛概刷题查看新解析'
      }
    ]
  },
  {
    id: '2027-01-01-v4.6.0-native-clients-direct-download',
    version: 'v4.6.0',
    date: '2027-01-01',
    tag: '重磅升级',
    title: '原生桌面与安卓客户端上线：支持直接从官网高速下载 .exe / .dmg / .apk',
    summary:
      '彻底告别“浏览器快捷方式”的种种不便！现已推出基于 Tauri v2 的 Windows/macOS 轻量桌面客户端与 Capacitor 安卓独立 App，直接在「期末自习室」官网即可一键下载安装。',
    highlights: [
      {
        title: '真正独立的桌面软件（Windows .exe / macOS .dmg）',
        desc: '仅约 5–8 MB，独立桌面图标与开始菜单，无浏览器地址栏和菜单干扰，支持离线刷题与云同步口令互通。'
      },
      {
        title: '真正独立的安卓 App（.apk）',
        desc: '彻底绕过国产手机拦截浏览器快捷方式与浏览器角标问题，支持原生返回键导航，下载即装。'
      },
      {
        title: '官网直连高速下载（无需跳转 GitHub）',
        desc: '通过本站边缘代理通道直出安装包，打开顶栏「下载客户端」自动识别当前设备并一键下载；iPhone/iPad 继续提供 Safari 添加引导。'
      }
    ],
    actions: [
      {
        type: 'install_pwa',
        label: '⬇️ 立即下载客户端 (.exe / .apk / .dmg)',
        primary: true
      },
      {
        type: 'open_sync',
        label: '☁️ 绑定云同步口令（多端互通）'
      }
    ]
  },
  {
    id: '2027-01-01-v4.5.0-pwa-and-announcements',
    version: 'v4.5.0',
    date: '2027-01-01',
    tag: '重磅更新',
    title: '支持安装到桌面 / 手机图标，并上线可操作更新公告中心',
    summary:
      '现在可以把「期末自习室」像原生软件一样安装到电脑桌面或手机主屏幕，点击图标直接打开；同时每次版本更新都会在站内推送可操作的更新公告，一眼看懂新功能并一键直达体验。',
    highlights: [
      {
        title: '桌面 / 手机一键安装（PWA 独立应用）',
        desc: '补齐 192px / 512px / Apple Touch / Android Maskable 全套高清图标，Windows / macOS / Android 支持一键安装到桌面，iPhone Safari 提供 3 步图文引导。'
      },
      {
        title: '每次更新可操作公告中心',
        desc: '顶栏新增「更新公告」入口（有新版本自动红点提醒并首次弹出），公告内嵌直接可点的操作按钮，新功能不用到处找。'
      },
      {
        title: '自动检测新版并支持一键刷新',
        desc: 'Service Worker 升级至 v8，离线也能缓存全套应用图标；检测到新版本就绪时，可直接在公告或提示条一键刷新升级。'
      }
    ],
    actions: [
      {
        type: 'install_pwa',
        label: '📲 安装到桌面 / 手机图标',
        primary: true
      },
      {
        type: 'precache_offline',
        label: '📥 一键更新全站离线包'
      },
      {
        type: 'open_sync',
        label: '☁️ 开启跨设备云同步'
      }
    ]
  },
  {
    id: '2026-12-31-v4.4.0-english-word-lookup',
    version: 'v4.4.0',
    date: '2026-12-31',
    tag: '功能上新',
    title: '大学英语双语对齐勘误 + 出答案后点词查义与语境讲解',
    summary:
      '全面修复大学英语（翻译）与大英阅读双语对齐和文本勘误，并在提交答案后支持点击英文单词即时查词义与结合当前题干的语境讲解。',
    highlights: [
      {
        title: '出答案后点词查义',
        desc: '做完英语题查看解析时，轻点任意英文单词即可弹出释义、音标与语境用法。'
      },
      {
        title: '翻译与大英阅读题库勘误',
        desc: '校对中英双语段落对齐与细节文本，提升模考与复习体验。'
      }
    ],
    actions: [
      {
        type: 'navigate',
        target: '#/subject/english-translation/practice',
        label: '📖 去大学英语（翻译）体验',
        primary: true
      },
      {
        type: 'navigate',
        target: '#/subject/english-iv/practice',
        label: '📰 去大英阅读体验'
      }
    ]
  },
  {
    id: '2026-12-30-v4.3.0-casio-scicalc',
    version: 'v4.3.0',
    date: '2026-12-30',
    tag: '效率神器',
    title: '全局侧边栏整合卡西欧 fx-991CN X 科学计算器',
    summary:
      '刷概率论、模电、信号与系统、计网计算题不用再切出找计算器！随时按 Shift+K 或点击侧边「计算器」标签呼出仿真科学计算器。',
    highlights: [
      {
        title: '全局随时呼出（Shift+K）',
        desc: '支持分数、矩阵、复数、统计分布与公式预览，刷题与模考无缝衔接。'
      },
      {
        title: '学习群 PK 与多科目专项修复',
        desc: '修复学习群限时 PK 多空判分/打印/实时广播，补齐计网与模电电路缺图。'
      }
    ],
    actions: [
      {
        type: 'open_scicalc',
        label: '🧮 立即打开科学计算器',
        primary: true
      },
      {
        type: 'navigate',
        target: '#/groups',
        label: '👥 前往私密学习群'
      }
    ]
  },
  {
    id: '2026-12-28-v4.2.0-recite-and-scratchpad',
    version: 'v4.2.0',
    date: '2026-12-28',
    tag: '体验升级',
    title: '新增刷题背诵模式 + 自由答题纸全面优化',
    summary:
      '支持逐题背诵与全览通背模式，考前快速过考点更高效；同步优化大题自由答题纸的触控笔体验、深色模式适配与快捷键。',
    highlights: [
      {
        title: '逐题背诵与全览通背',
        desc: '无需逐题提交即可直接展开标准答案与速记口诀，适合考前高频速刷。'
      },
      {
        title: '自由答题纸触控与深色修复',
        desc: '隔离各题草稿存储，优化手写笔响应与夜间模式下的笔迹对比度。'
      }
    ],
    actions: [
      {
        type: 'navigate',
        target: '#/subject/maogai/practice',
        label: '⚡ 去毛概体验背诵模式',
        primary: true
      }
    ]
  }
];

export function getLatestAnnouncement() {
  return RELEASE_ANNOUNCEMENTS[0] || null;
}

export function getAllAnnouncements() {
  return RELEASE_ANNOUNCEMENTS;
}

export function getLastReadAnnouncementId(storage = null) {
  try {
    if (storage?.getItem) return storage.getItem(ANNOUNCEMENT_READ_KEY) || '';
    return safeGetItem(ANNOUNCEMENT_READ_KEY) || '';
  } catch {
    return '';
  }
}

export function markAnnouncementRead(id = getLatestAnnouncement()?.id, storage = null) {
  if (!id) return;
  try {
    if (storage?.setItem) {
      storage.setItem(ANNOUNCEMENT_READ_KEY, id);
      return;
    }
    safeSetItem(ANNOUNCEMENT_READ_KEY, id);
  } catch {
    // ignore
  }
}

export function hasUnreadAnnouncement(storage = null) {
  const latest = getLatestAnnouncement();
  if (!latest) return false;
  return getLastReadAnnouncementId(storage) !== latest.id;
}

export function shouldAutoOpenAnnouncementModal({
  routeView = 'portal',
  inExamView = false,
  hasOpenDialog = false,
  hasIncomingSyncParam = false,
  storage = null
} = {}) {
  if (inExamView || hasOpenDialog || hasIncomingSyncParam) return false;
  if (routeView === 'sync' || routeView === 'admin') return false;
  return hasUnreadAnnouncement(storage);
}
