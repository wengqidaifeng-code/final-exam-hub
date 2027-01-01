/**
 * Native Client Runtime Detection (Tauri v2 Desktop / Capacitor Android)
 * & Direct Website Installer Download Metadata Client
 */
import { getApiBase } from './cloudApi.js';

const FALLBACK_RELEASES_URL = 'https://github.com/wengqidaifeng-code/final-exam-hub/releases';
const DOWNLOAD_CACHE_TTL_MS = 5 * 60 * 1000;

let downloadMetaCache = { fetchedAt: 0, data: null };

export function isTauriApp(win = typeof window !== 'undefined' ? window : null) {
  if (!win) return false;
  return Boolean(win.__TAURI_INTERNALS__ || win.__TAURI__);
}

export function isCapacitorApp(win = typeof window !== 'undefined' ? window : null) {
  if (!win) return false;
  try {
    if (typeof win.Capacitor?.isNativePlatform === 'function') {
      return Boolean(win.Capacitor.isNativePlatform());
    }
    return Boolean(win.Capacitor?.isNative);
  } catch {
    return false;
  }
}

export function isNativeClient(win = typeof window !== 'undefined' ? window : null) {
  return isTauriApp(win) || isCapacitorApp(win);
}

export function getNativeRuntimeKind(win = typeof window !== 'undefined' ? window : null) {
  if (isTauriApp(win)) return 'tauri';
  if (isCapacitorApp(win)) return 'capacitor';
  return 'web';
}

export function formatBytes(bytes) {
  const n = Number(bytes || 0);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function initNativeAppRuntime() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const kind = getNativeRuntimeKind();
  if (kind === 'web') return;

  document.documentElement.dataset.nativeRuntime = kind;
  document.body?.classList?.add('is-native-app', `is-${kind}-app`);

  // Android hardware / gesture back button support inside Capacitor
  if (kind === 'capacitor') {
    try {
      const appPlugin = window.Capacitor?.Plugins?.App;
      if (typeof appPlugin?.addListener === 'function') {
        appPlugin.addListener('backButton', ({ canGoBack }) => {
          const openDialog = document.querySelector('dialog[open]');
          if (openDialog) {
            openDialog.close();
            return;
          }
          const hash = location.hash || '#/';
          if (hash !== '#/' && hash !== '' && (canGoBack || history.length > 1)) {
            history.back();
          } else if (typeof appPlugin.exitApp === 'function') {
            appPlugin.exitApp();
          }
        });
      }
    } catch {
      // ignore if App plugin not present
    }
  }
}

export async function fetchClientDownloads({ force = false, apiBase = getApiBase() } = {}) {
  const now = Date.now();
  if (!force && downloadMetaCache.data && now - downloadMetaCache.fetchedAt < DOWNLOAD_CACHE_TTL_MS) {
    return downloadMetaCache.data;
  }

  const base = String(apiBase || '').replace(/\/+$/, '');
  if (!base) {
    return { available: false, version: null, releaseUrl: FALLBACK_RELEASES_URL, downloads: {} };
  }

  try {
    const endpoint = `${base}/downloads/latest${force ? '?force=1' : ''}`;
    const res = await fetch(endpoint, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const normalized = {
      available: Boolean(data?.available),
      version: data?.version || null,
      publishedAt: data?.publishedAt || null,
      releaseUrl: data?.releaseUrl || FALLBACK_RELEASES_URL,
      downloads: data?.downloads && typeof data.downloads === 'object' ? data.downloads : {}
    };
    downloadMetaCache = { fetchedAt: now, data: normalized };
    return normalized;
  } catch {
    return {
      available: false,
      version: null,
      releaseUrl: FALLBACK_RELEASES_URL,
      downloads: {}
    };
  }
}
