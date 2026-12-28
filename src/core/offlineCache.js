import { SUBJECTS } from '../subjects/registry.js';

export const OFFLINE_CACHE_NAME = 'final-exam-hub-v4';
export const OFFLINE_MANIFEST_URL = './offline-manifest.json';

/**
 * Collect and cache the app shell, all built JS/CSS/font chunks (including lazy routes),
 * all subject JSON packs, and every referenced local image so the entire hub works reliably
 * without internet in libraries/dorms/subways.
 */
export async function precacheAllResources(onProgress = () => {}) {
  const cacheStorage = typeof globalThis !== 'undefined' ? globalThis.caches : undefined;
  if (!cacheStorage) {
    throw new Error('当前浏览器不支持 Cache Storage 离线缓存');
  }
  const cache = await cacheStorage.open(OFFLINE_CACHE_NAME);
  const urls = new Set(['./', './index.html', './manifest.webmanifest', './icon.svg']);

  // 0. Discover all built JS/CSS/font assets (including lazy-loaded route chunks)
  let activeAssetSet = null;
  try {
    const manifestRes = await fetch(OFFLINE_MANIFEST_URL, { cache: 'no-cache' });
    if (manifestRes.ok) {
      const clone = manifestRes.clone();
      await cache.put(OFFLINE_MANIFEST_URL, clone);
      const manifest = await manifestRes.json();
      activeAssetSet = new Set();
      for (const asset of manifest?.assets || []) {
        if (typeof asset === 'string' && asset.startsWith('./')) {
          urls.add(asset);
          activeAssetSet.add(asset.slice(1)); // e.g. "/assets/subjectApp-abc.js"
        }
      }
    }
  } catch {
    // Dev server or offline environments without a build manifest can still cache shell + data
  }

  // 1. Fetch & cache all subject JSONs and harvest image URLs
  for (const s of SUBJECTS) {
    urls.add(s.dataUrl);
  }

  const subjectUrls = SUBJECTS.map((s) => s.dataUrl);
  let failed = 0;
  for (const dataUrl of subjectUrls) {
    try {
      const res = await fetch(dataUrl, { cache: 'no-cache' });
      if (res.ok) {
        const clone = res.clone();
        await cache.put(dataUrl, clone);
        const json = await res.json();
        for (const q of json.questions || []) {
          for (const img of q.img || []) {
            if (typeof img === 'string' && img.startsWith('./')) {
              urls.add(img);
            }
          }
        }
      } else {
        failed++;
      }
    } catch {
      failed++;
    }
  }

  const list = [...urls];
  let done = 0;

  // Cache remaining assets (shell, lazy chunks, CSS, fonts, images) in small batches of 6
  const remaining = list.filter((u) => !subjectUrls.includes(u));
  done = subjectUrls.length;
  onProgress({ done, total: list.length, failed });

  for (let i = 0; i < remaining.length; i += 6) {
    const batch = remaining.slice(i, i + 6);
    await Promise.all(
      batch.map(async (u) => {
        try {
          const res = await fetch(u, { cache: 'no-cache' });
          if (res.ok) await cache.put(u, res);
          else failed++;
        } catch {
          failed++;
        } finally {
          done++;
          onProgress({ done, total: list.length, failed });
        }
      })
    );
  }

  // Prune obsolete hashed `/assets/*` entries from previous deployments
  if (activeAssetSet && activeAssetSet.size > 0 && typeof cache.keys === 'function' && typeof cache.delete === 'function') {
    try {
      const cachedKeys = await cache.keys();
      for (const key of cachedKeys) {
        const keyUrl = typeof key === 'string' ? key : key?.url || '';
        const match = keyUrl.match(/(\/assets\/[^?#]+)/);
        if (match && !activeAssetSet.has(match[1])) {
          await cache.delete(key);
        }
      }
    } catch {
      // ignore pruning errors
    }
  }

  return { total: list.length, cached: list.length - failed, failed };
}

export async function getOfflineCacheStatus() {
  const cacheStorage = typeof globalThis !== 'undefined' ? globalThis.caches : undefined;
  if (!cacheStorage) return { supported: false, count: 0 };
  try {
    const cache = await cacheStorage.open(OFFLINE_CACHE_NAME);
    const keys = await cache.keys();
    return { supported: true, count: keys.length };
  } catch {
    return { supported: false, count: 0 };
  }
}
