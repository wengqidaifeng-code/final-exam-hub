/**
 * PWA Installation State & Platform Detection Engine
 *
 * Captures `beforeinstallprompt` for 1-click native installation on Desktop (Windows/macOS
 * Chrome & Edge) and Android browsers, detects already-installed standalone mode,
 * and provides accurate platform-specific installation instructions for iOS Safari,
 * in-app browsers (WeChat/QQ), and other browsers.
 */

import { isNativeClient } from './nativeApp.js';

let deferredPrompt = null;
let initialized = false;
const listeners = new Set();

function emitChange() {
  const snap = getPwaInstallState();
  for (const fn of listeners) {
    try {
      fn(snap);
    } catch {
      // ignore listener errors
    }
  }
}

export function detectInstallPlatform(uaInput, { maxTouchPoints = 0, platform = '' } = {}) {
  const ua = String(
    uaInput ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '')
  );
  const touchPoints =
    typeof maxTouchPoints === 'number' && maxTouchPoints > 0
      ? maxTouchPoints
      : typeof navigator !== 'undefined'
        ? Number(navigator.maxTouchPoints || 0)
        : 0;
  const plat = String(
    platform || (typeof navigator !== 'undefined' ? navigator.platform || '' : '')
  );

  const isInAppWeChat = /MicroMessenger/i.test(ua);
  const isInAppQQ = /\bQQ\/|\bMQQBrowser\b.*QQ\b/i.test(ua) && !/MicroMessenger/i.test(ua);
  const isInAppBrowser = isInAppWeChat || isInAppQQ || /DingTalk|Weibo|ByteLocale|Aweme/i.test(ua);

  const isIOSDevice =
    /iPhone|iPad|iPod/i.test(ua) ||
    (/Macintosh/i.test(ua) && (touchPoints > 1 || /MacIntel/i.test(plat) && touchPoints > 1));
  const isAndroid = /Android/i.test(ua);
  const isEdge = /\bEdgA?\/|\bEdgiOS\//i.test(ua);
  const isChrome = /\bChrome\/|\bCriOS\//i.test(ua) && !isEdge && !/OPR\//i.test(ua);
  const isSafari = /Safari\//i.test(ua) && !/Chrome\/|CriOS\/|FxiOS\/|EdgiOS\/|Edg\//i.test(ua);
  const isMac = /Macintosh|Mac OS X/i.test(ua) && !isIOSDevice;
  const isWindows = /Windows/i.test(ua);

  if (isInAppBrowser) {
    return {
      os: isIOSDevice ? 'ios' : isAndroid ? 'android' : 'desktop',
      browser: isInAppWeChat ? 'wechat' : isInAppQQ ? 'qq' : 'inapp',
      isInAppBrowser: true,
      canNativePrompt: false,
      label: isInAppWeChat ? '微信内置浏览器' : isInAppQQ ? 'QQ 内置浏览器' : '内置浏览器'
    };
  }

  if (isIOSDevice) {
    return {
      os: 'ios',
      browser: isSafari ? 'safari' : isChrome ? 'chrome' : isEdge ? 'edge' : 'other',
      isInAppBrowser: false,
      canNativePrompt: false,
      label: isSafari ? 'iPhone / iPad Safari' : 'iOS 浏览器'
    };
  }

  if (isAndroid) {
    return {
      os: 'android',
      browser: isEdge ? 'edge' : isChrome ? 'chrome' : 'other',
      isInAppBrowser: false,
      canNativePrompt: isChrome || isEdge,
      label: isEdge ? 'Android Edge' : isChrome ? 'Android Chrome' : 'Android 浏览器'
    };
  }

  return {
    os: isWindows ? 'windows' : isMac ? 'macos' : 'desktop',
    browser: isEdge ? 'edge' : isChrome ? 'chrome' : isSafari ? 'safari' : 'other',
    isInAppBrowser: false,
    canNativePrompt: isChrome || isEdge,
    label: isEdge
      ? `${isWindows ? 'Windows' : isMac ? 'macOS' : '电脑'} Edge`
      : isChrome
        ? `${isWindows ? 'Windows' : isMac ? 'macOS' : '电脑'} Chrome`
        : isSafari
          ? 'macOS Safari'
          : '电脑浏览器'
  };
}

export function isRunningStandalone() {
  if (typeof window === 'undefined') return false;
  if (isNativeClient(window)) return true;
  try {
    if (window.matchMedia?.('(display-mode: standalone)')?.matches) return true;
    if (window.matchMedia?.('(display-mode: window-controls-overlay)')?.matches) return true;
    if (window.navigator?.standalone === true) return true;
    if (document.referrer?.startsWith('android-app://')) return true;
  } catch {
    // ignore
  }
  return false;
}

export function initPwaInstallCapture() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    emitChange();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    emitChange();
  });

  try {
    const mq = window.matchMedia?.('(display-mode: standalone)');
    if (mq?.addEventListener) {
      mq.addEventListener('change', emitChange);
    }
  } catch {
    // ignore
  }
}

export function onPwaInstallStateChange(listener) {
  if (typeof listener !== 'function') return () => {};
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getPwaInstallState() {
  const standalone = isRunningStandalone();
  const platform = detectInstallPlatform();
  return {
    standalone,
    hasNativePrompt: Boolean(deferredPrompt) && !standalone,
    platform
  };
}

export async function triggerNativePwaInstall() {
  if (!deferredPrompt) {
    return { ok: false, outcome: 'unavailable' };
  }
  const promptEvent = deferredPrompt;
  deferredPrompt = null;
  emitChange();
  try {
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    const accepted = choice?.outcome === 'accepted';
    emitChange();
    return { ok: accepted, outcome: choice?.outcome || 'dismissed' };
  } catch {
    emitChange();
    return { ok: false, outcome: 'error' };
  }
}

export function getRecommendedClientPlatform(platformInput = detectInstallPlatform()) {
  const os = platformInput?.os || 'windows';
  if (os === 'windows' || os === 'macos' || os === 'android' || os === 'ios') return os;
  return 'windows';
}

export function getPlatformInstallGuide(platformInput = detectInstallPlatform()) {
  const p = platformInput || detectInstallPlatform();

  if (p.isInAppBrowser) {
    return {
      headline: `当前在${p.label}中，需先用系统浏览器打开`,
      badge: '微信 / QQ 内置浏览器',
      steps: [
        '点击右上角「···」菜单，选择「在默认浏览器中打开」（iPhone 选「在 Safari 中打开」）。',
        '打开后再次点击页面顶栏的「安装到桌面」按钮，或使用浏览器自带的「添加到主屏幕」功能。',
        '添加完成后，桌面/主屏幕会出现「期末自习室」图标，以后直接点击即可像 App 一样独立全屏打开！'
      ]
    };
  }

  if (p.os === 'ios') {
    if (p.browser !== 'safari') {
      return {
        headline: 'iPhone / iPad 推荐使用 Safari 添加到主屏幕',
        badge: 'iOS / iPadOS',
        steps: [
          '点击下方「复制当前网址」，然后打开系统自带的 Safari 浏览器粘贴访问。',
          '点击 Safari 底部工具栏中间的「分享」图标（方框带向上箭头）。',
          '向上滑动菜单，点击「添加到主屏幕」，再点右上角「添加」即可生成桌面图标。'
        ]
      };
    }
    return {
      headline: 'iPhone / iPad（Safari）3 步添加到主屏幕',
      badge: 'iOS Safari',
      steps: [
        '点击屏幕底部工具栏中间的「分享」按钮（方框带向上箭头）。',
        '在弹出菜单中向上滑动，找到并点击「添加到主屏幕」。',
        '点击右上角「添加」，手机桌面上就会出现「期末自习室」图标，点击即可全屏独立打开！'
      ]
    };
  }

  if (p.os === 'android') {
    return {
      headline: 'Android 手机添加到桌面（独立 App 体验）',
      badge: p.label,
      steps: [
        '优先点击上方「一键安装到桌面」按钮（如浏览器支持会直接弹出安装确认框）。',
        '若未弹出：点击浏览器右上角「⋮」或底部菜单「≡」。',
        '选择「安装应用」或「添加到主屏幕」，确认后手机桌面即会生成独立图标。'
      ]
    };
  }

  if (p.os === 'macos' && p.browser === 'safari') {
    return {
      headline: 'macOS Safari 添加到程序坞（Dock）',
      badge: 'macOS Safari',
      steps: [
        '在 Safari 顶部菜单栏点击「文件」→「添加到程序坞…」（或点击地址栏右侧分享按钮）。',
        '点击「添加」，期末自习室就会作为独立软件图标常驻在程序坞与启动台中。'
      ]
    };
  }

  return {
    headline: `${p.os === 'windows' ? 'Windows' : p.os === 'macos' ? 'macOS' : '电脑'}桌面安装为独立软件`,
    badge: p.label,
    steps: [
      '优先点击上方「一键安装到桌面」按钮，直接创建桌面图标与独立应用窗口。',
      '也可点击浏览器地址栏最右侧的「安装（电脑/加号）」图标，或点击右上角菜单「⋮ / …」→「应用」→「将此站点安装为应用」。',
      '安装后桌面与开始菜单/任务栏都会出现「期末自习室」图标，直接双击即可打开，支持离线刷题！'
    ]
  };
}
