import { SUBJECTS } from '../subjects/registry.js';

export const OFFLINE_CACHE_NAME = 'final-exam-hub-v2';

/**
 * Collect and cache all subject JSON packs and every referenced local image
 * so the entire hub works reliably without internet in libraries/dorms/subways.
 */
export async function precacheAllResources(onProgress = () => {}) {
  if (!('caches' in window)) {
    throw new Error('当前浏览器不支持 Cache Storage 离线缓存');
  }
  const cache = await caches.open(OFFLINE_CACHE_NAME);
  const urls = new Set(['./', './index.html', './manifest.webmanifest', './icon.svg']);

  // 1. Fetch & cache all subject JSONs and harvest image URLs
  for (const s of SUBJECTS) {
    urls.add(s.dataUrl);
  }

  const subjectUrls = SUBJECTS.map((s) => s.dataUrl);
  for (const dataUrl of subjectUrls) {
    try {
      const res = await fetch(dataUrl, { cache: 'no-cache' });
      if (res.ok) {
        const clone = res.clone();
        await cache.put(dataUrl, clone);
        const json = await res.json();
        if (typeof json.meta?.handbookUrl === 'string' && json.meta.handbookUrl.startsWith('./')) {
          urls.add(json.meta.handbookUrl);
        }
        for (const q of json.questions || []) {
          for (const img of q.img || []) {
            if (typeof img === 'string' && img.startsWith('./')) {
              urls.add(img);
            }
          }
        }
      }
    } catch {
      // ignore individual fetch error; reported in failed count
    }
  }

  const list = [...urls];
  let done = 0;
  let failed = 0;

  // Cache remaining assets in small batches of 6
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

  return { total: list.length, cached: list.length - failed, failed };
}

export async function getOfflineCacheStatus() {
  if (!('caches' in window)) return { supported: false, count: 0 };
  try {
    const cache = await caches.open(OFFLINE_CACHE_NAME);
    const keys = await cache.keys();
    return { supported: true, count: keys.length };
  } catch {
    return { supported: false, count: 0 };
  }
}
