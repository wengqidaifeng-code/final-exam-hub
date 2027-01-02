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
    id: '2027-01-02-v4.10.0-skins-titles-polish',
    version: 'v4.10.0',
    date: '2027-01-02',
    tag: '馆藏皮肤与称号升级',
    title: '馆藏皮肤与荣誉称号全面升级：四阶稀有铭牌、套装共鸣与差异化战报海报',
    summary:
      '修复榜首自动穿戴、亮暗切换联动、离线皮肤缓存、战报兜底与服务端称号防伪造校验等核心问题；全新上线四阶稀有度称号铭牌、即将解锁提醒、交互式解锁仪式卡、一肤一材质微反馈及 6 套专属战报海报版式。',
    highlights: [
      {
        title: '四阶稀有称号铭牌与全站可见',
        desc: '15 个真实学习称号升级为启程/精进/典藏/传说四阶铭牌，全部配备精确进度条与差值提示，并在顶栏（1180px+）、灯塔 Top 5 榜与同频送微光中完整展示。'
      },
      {
        title: '典藏解锁仪式与套装共鸣海报',
        desc: '本地/云端达成里程碑即弹出可一键穿戴的典藏解锁卡；支持 6 组皮肤×称号套装共鸣、皮肤专属战报海报版式（朱砂方印/示波器刻度/蓝晒网格/双线金框）与隐私隐藏排名开关。'
      },
      {
        title: '核心体验与安全修复',
        desc: '修复榜首自动激活「鎏金书斋」、顶栏亮暗切换与限定皮肤联动、12 张皮肤图 PWA 离线缓存、Canvas 跨域兜底重绘及后端称号权限防越权校验。'
      }
    ],
    actions: [
      {
        type: 'navigate',
        target: '#/college/ai/achievements',
        label: '🎨 打开皮肤与称号衣柜',
        primary: true
      },
      {
        type: 'precache_offline',
        label: '📥 同步皮肤离线资源'
      }
    ]
  },
  {
    id: '2027-01-02-v4.9.0-maogai-layout-and-custom-motto',
    version: 'v4.9.0',
    date: '2027-01-02',
    tag: '体验与社区升级',
    title: '毛概大题解析分层排版升级，新增自定义灯塔宣言与全站违禁词防护',
    summary:
      '合并两项重点改进：毛概全部 78 道主观大题完成「参考答案」与「教材依据（含原文）」分离并逐点分段排版；同时上线自定义灯塔宣言（2–24 字）及覆盖昵称、宣言与评论区的前后端统一违禁词防护。',
    highlights: [
      {
        title: '毛概解析分层与折叠文案修正',
        desc: '折叠摘要按实际包含的模块动态生成，不再误标「逐项错因/教材原文」；全部 78 道主观大题分离参考答案与 2023 版教材页码及原文摘录，按大点与子点分段缩进。'
      },
      {
        title: '自定义灯塔宣言（2–24 字）',
        desc: '支持「精选预设 / 自定义宣言」双模式切换，实时合规校验与每日 3 次限额，同步至灯塔榜、本科领航、高清战报卡与跨设备同步，支持举报与管理员重置。'
      },
      {
        title: '前后端统一分级内容合规防护',
        desc: '昵称、宣言与课程/单题评论全部 4 条提交链路及 Worker 接口统一启用抗绕过检测，严格拦截违规内容且不误杀正常学术讨论。'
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
        target: '#/settings',
        label: '✨ 设置自定义灯塔宣言'
      }
    ]
  },
  {
    id: '2027-01-02-v4.8.1-signed-release',
    version: 'v4.8.1',
    date: '2027-01-02',
    tag: '安装提醒',
    title: '首次换用长期签名版，请先备份学习记录',
    summary: '旧版 Android v4.6.0 使用了临时签名。请先保存并核对备份，再卸载旧版安装新 APK。Windows 和 Mac 首次也需手动安装新版。',
    highlights: [
      { title: '旧版导出', desc: '在设置与同步导出全站完整 JSON，存到应用外。也可以复制进度码到其他设备，先验证能恢复。' },
      { title: '新版恢复', desc: '打开跨设备同步的「进度码 / JSON」，选择备份文件或粘贴进度码。以后可在应用内检查更新。' }
    ],
    actions: [{ type: 'navigate', target: '#/settings', label: '打开设置与同步', primary: true }]
  },
  {
    id: '2027-01-02-v4.8.0-native-updates',
    version: 'v4.8.0',
    date: '2027-01-02',
    tag: '客户端更新',
    title: 'Windows、macOS 和 Android 支持应用内更新',
    summary: '首次请手动安装支持更新的新版客户端。以后启动时会检查正式发行版，确认后下载并安装。',
    highlights: [
      { title: '保留作答时间', desc: '可选稍后再说，保存进度后在设置与同步中检查更新。' },
      { title: '安装前校验', desc: '桌面端验证更新签名，Android 核对安装包与原签名后交给系统确认。' }
    ],
    actions: [{ type: 'navigate', target: '#/settings', label: '打开设置与同步', primary: true }]
  },
  {
    id: '2027-01-02-v4.7.0-answer-layout',
    version: 'v4.7.0',
    date: '2027-01-02',
    tag: '刷题体验',
    title: '原题与解析可左右对照，模电答题纸默认收起',
    summary: '单题练习揭晓答案后，宽屏可切换左右对照。模电答题纸可自行设置是否默认打开。',
    highlights: [
      { title: '边看图边读解析', desc: '左侧原题和右侧解析可分别滚动，窄屏自动上下排列。' },
      { title: '记住答题纸偏好', desc: '在模电答题纸旁选择默认打开或默认不打开，切换到新题时生效。手动打开仍可查看已有草稿。' }
    ],
    actions: [{ type: 'navigate', target: '#/subject/analog-electronics/special', label: '去练模电', primary: true }]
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
