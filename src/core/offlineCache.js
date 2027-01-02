import { SUBJECTS, getSubjectsByCollege } from '../subjects/registry.js';
import { SKIN_ASSET_URLS } from './skinsAndTitles.js';
import { safeGetItem } from './dataMigration.js';
import {
  loadUserProfile,
  hasUserProfile,
  getScopedSubjectsForCollege,
  LAST_COLLEGE_KEY
} from './userProfile.js';

export const OFFLINE_CACHE_NAME = 'final-exam-hub-v8';
export const OFFLINE_MANIFEST_URL = './offline-manifest.json';

const SYNC_META_KEY = 'feh-offline-sync-meta-v1';
const AUTO_SYNC_TTL_MS = 15 * 60 * 1000;

let inflightAutoSync = null;

function readSyncMeta() {
  try {
    const raw = globalThis.localStorage?.getItem(SYNC_META_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function writeSyncMeta(meta) {
  try {
    globalThis.localStorage?.setItem(SYNC_META_KEY, JSON.stringify(meta));
  } catch {
    // ignore storage quota errors
  }
}

function isHashedAssetUrl(u) {
  return typeof u === 'string' && /^\.\/assets\/.+\.(js|css|woff2?|ttf|svg|png|webp|jpe?g)$/i.test(u);
}

function isEssentialManifestAsset(u) {
  return (
    typeof u === 'string' &&
    u.startsWith('./') &&
    (u === './index.html' || u.endsWith('.js') || u.endsWith('.css') || u.endsWith('.woff2'))
  );
}

function isCriticalBundleAsset(u) {
  return typeof u === 'string' && (u.endsWith('.js') || u.endsWith('.css'));
}

async function hasCachedEntry(cache, url) {
  if (typeof cache?.match !== 'function') return false;
  try {
    const res = await cache.match(url);
    return Boolean(res) && !/text\/html/i.test(res.headers.get('content-type') || '');
  } catch {
    return false;
  }
}

async function pruneObsoleteAssets(cache, manifestAssets) {
  if (typeof cache?.keys !== 'function' || typeof cache?.delete !== 'function') return;
  if (!Array.isArray(manifestAssets) || manifestAssets.length === 0) return;
  try {
    const baseHref = globalThis.location?.href;
    const valid = new Set(
      manifestAssets.map((a) => {
        try {
          return baseHref ? new URL(a, baseHref).href : a;
        } catch {
          return a;
        }
      })
    );
    const keys = await cache.keys();
    await Promise.all(
      keys.map((req) => {
        const keyUrl = typeof req === 'string' ? req : req?.url || '';
        if (!keyUrl) return Promise.resolve();
        if (/\/assets\/.+\.(js|css|woff2?|ttf|svg|png|webp|jpe?g)$/i.test(keyUrl) && !valid.has(keyUrl)) {
          return cache.delete(req).catch(() => {});
        }
        return Promise.resolve();
      })
    );
  } catch {
    // ignore cleanup errors
  }
}

/**
 * Determine which subject banks & images should be prefetched:
 * - `fullSite: true` (manual precache button): all 13 subjects + all question images.
 * - `fullSite: false` (automatic background sync):
 *   1) Bound student profile -> ONLY their exact college + major (+ applicable general) subjects & images.
 *   2) Visited college without bound major -> ONLY that college's subject JSONs (images cached on demand via SW).
 *   3) Brand-new portal visitor -> ONLY App Shell & lazy JS/CSS/font chunks (0 wasted cross-college downloads).
 */
export function resolveOfflineScope({ fullSite = false, collegeId = null, profile = null } = {}) {
  if (fullSite) {
    return { scopeKey: 'all', subjects: SUBJECTS, includeImages: true };
  }
  const effProfile = profile || loadUserProfile();
  if (hasUserProfile(effProfile)) {
    const subs = getScopedSubjectsForCollege(effProfile.collegeId, effProfile);
    return {
      scopeKey: `profile:${effProfile.collegeId}:${effProfile.gradeId}:${effProfile.majorId || 'all'}`,
      subjects: subs,
      includeImages: true
    };
  }
  const activeCol = collegeId || safeGetItem(LAST_COLLEGE_KEY) || '';
  if (activeCol) {
    const subs = getSubjectsByCollege(activeCol);
    if (subs.length) {
      return {
        scopeKey: `college:${activeCol}`,
        subjects: subs,
        includeImages: false
      };
    }
  }
  return { scopeKey: 'shell', subjects: [], includeImages: false };
}

async function runOfflineSync({
  force = false,
  includeLegacyFonts = false,
  fullSite = false,
  collegeId = null,
  profile = null,
  onProgress = () => {}
} = {}) {
  const cacheStorage = typeof globalThis !== 'undefined' ? globalThis.caches : undefined;
  if (!cacheStorage) {
    throw new Error('当前浏览器不支持 Cache Storage 离线缓存');
  }
  const cache = await cacheStorage.open(OFFLINE_CACHE_NAME);
  const prevMeta = readSyncMeta();
  const { scopeKey, subjects, includeImages } = resolveOfflineScope({ fullSite, collegeId, profile });

  let manifestVersion = '';
  let manifestAssets = [];
  let manifestCopy = null;

  // 0. Discover all built JS/CSS/font assets (including lazy-loaded route chunks)
  try {
    const manifestRes = await fetch(OFFLINE_MANIFEST_URL, { cache: 'no-cache' });
    if (manifestRes.ok) {
      const manifest = await manifestRes.clone().json();
      manifestVersion = typeof manifest?.version === 'string' ? manifest.version : '';
      manifestAssets = Array.isArray(manifest?.assets)
        ? manifest.assets.filter((a) => typeof a === 'string' && a.startsWith('./'))
        : [];
      if (manifestAssets.some((a) => a.endsWith('.js'))) manifestCopy = manifestRes;
    }
  } catch {
    // Dev server or offline environments without a build manifest can still cache shell + data
  }

  const targetAssets = includeLegacyFonts
    ? manifestAssets
    : manifestAssets.filter((a) => isEssentialManifestAsset(a));

  const versionChanged = Boolean(manifestVersion && prevMeta?.version && prevMeta.version !== manifestVersion);
  const scopeSatisfied = prevMeta?.scope === 'all' || prevMeta?.scope === scopeKey;

  // Fast skip for automatic background sync when same version + scope was synced recently AND all core assets exist
  if (
    !force &&
    manifestVersion &&
    prevMeta?.version === manifestVersion &&
    scopeSatisfied &&
    Date.now() - (prevMeta.syncedAt || 0) < AUTO_SYNC_TTL_MS
  ) {
    let allCorePresent = true;
    for (const asset of targetAssets) {
      if (isCriticalBundleAsset(asset) && !(await hasCachedEntry(cache, asset))) {
        allCorePresent = false;
        break;
      }
    }
    if (allCorePresent) {
      return {
        skipped: true,
        version: manifestVersion,
        scope: prevMeta.scope || scopeKey,
        syncedAt: prevMeta.syncedAt,
        total: 0,
        cached: 0,
        failed: 0
      };
    }
  }

  const urls = new Set(['./', './index.html', './manifest.webmanifest', './icon.svg', './data/subjects-meta.json']);
  for (const asset of targetAssets) {
    urls.add(asset);
  }

  // 1. Fetch & cache scoped subject JSONs and (when applicable) harvest image URLs
  const subjectUrls = subjects.map((s) => s.dataUrl);
  for (const dataUrl of subjectUrls) {
    urls.add(dataUrl);
  }

  let failed = 0;
  let criticalFailures = 0;
  const imageUrls = new Set();

  // Always cache museum-grade skin artwork (~570KB total) so equipped skins & wardrobe work seamlessly offline
  for (const skinAsset of SKIN_ASSET_URLS) {
    if (typeof skinAsset === 'string' && skinAsset.startsWith('./')) {
      urls.add(skinAsset);
      imageUrls.add(skinAsset);
    }
  }

  const harvestSubjectImages = (json) => {
    for (const q of json?.questions || []) {
      for (const img of q.img || []) {
        if (typeof img === 'string' && img.startsWith('./')) {
          urls.add(img);
          imageUrls.add(img);
        }
      }
    }
  };

  for (const dataUrl of subjectUrls) {
    try {
      // Skip re-downloading already-cached subject JSON during automatic background sync when build version hasn't changed
      if (!force && !versionChanged && typeof cache.match === 'function') {
        const cachedRes = await cache.match(dataUrl).catch(() => null);
        if (cachedRes) {
          if (includeImages) {
            try {
              harvestSubjectImages(await cachedRes.clone().json());
            } catch {
              // ignore malformed cache entry
            }
          }
          continue;
        }
      }
      const res = await fetch(dataUrl, { cache: 'no-cache' });
      if (res.ok) {
        const clone = res.clone();
        await cache.put(dataUrl, clone);
        if (includeImages) {
          harvestSubjectImages(await res.json());
        }
      } else {
        failed++;
      }
    } catch {
      failed++;
    }
  }

  const list = [...urls];
  const shellOnly = new Set(['./', './index.html']);
  const remaining = list.filter((u) => !subjectUrls.includes(u) && !shellOnly.has(u));
  const shellList = list.filter((u) => shellOnly.has(u));

  let done = subjectUrls.length;
  onProgress({ done, total: list.length, failed });

  // 2. Cache bundle assets & images FIRST (lower concurrency in background auto-sync so active views never starve)
  const batchSize = fullSite ? 6 : 2;
  for (let i = 0; i < remaining.length; i += batchSize) {
    const batch = remaining.slice(i, i + batchSize);
    await Promise.all(
      batch.map(async (u) => {
        try {
          const skipHashed = !force && isHashedAssetUrl(u) && (await hasCachedEntry(cache, u));
          const skipUnchangedImage =
            !force && !versionChanged && imageUrls.has(u) && (await hasCachedEntry(cache, u));
          if (skipHashed || skipUnchangedImage) return;

          const res = await fetch(u, { cache: 'no-cache' });
          if (res.ok && !(isCriticalBundleAsset(u) && /text\/html/i.test(res.headers.get('content-type') || ''))) {
            await cache.put(u, res);
          } else {
            failed++;
            if (isCriticalBundleAsset(u)) criticalFailures++;
          }
        } catch {
          failed++;
          if (isCriticalBundleAsset(u)) criticalFailures++;
        } finally {
          done++;
          onProgress({ done, total: list.length, failed });
        }
      })
    );
  }

  // 3. Commit index.html, ./, offline-manifest.json & prune stale assets ONLY when all critical JS/CSS succeeded
  try {
    if (!manifestCopy || criticalFailures) throw new Error('Incomplete app bundle');
    // Fetch the HTML once. Both navigation keys must refer to the same release.
    const res = await fetch('./', { cache: 'no-cache' });
    const html = await res.clone().text();
    const refs = [...html.matchAll(/(?:src|href)=["'](\.\/assets\/[^"'?]+\.(?:js|css))["']/g)].map((m) => m[1]);
    if (res.redirected || !res.ok || !refs.some((ref) => ref.endsWith('.js')) || !refs.every((ref) => manifestAssets.includes(ref))) {
      throw new Error('HTML and asset manifest do not match');
    }
    await Promise.all(shellList.map((url) => cache.put(url, res.clone())));
  } catch {
    criticalFailures++;
    failed += shellList.length;
  }
  done += shellList.length;
  onProgress({ done, total: list.length, failed });

  if (manifestCopy && criticalFailures === 0) {
    await cache.put(OFFLINE_MANIFEST_URL, manifestCopy);
  }

  if (criticalFailures === 0 && manifestAssets.length > 0) {
    await pruneObsoleteAssets(cache, manifestAssets);
  }

  const syncedAt = Date.now();
  const effectiveScope =
    fullSite || (!versionChanged && prevMeta?.scope === 'all') ? 'all' : scopeKey;
  if (criticalFailures === 0) {
    writeSyncMeta({
      version: manifestVersion || prevMeta?.version || '',
      scope: effectiveScope,
      syncedAt,
      cachedCount: list.length - failed
    });
  }

  return {
    skipped: false,
    version: manifestVersion,
    scope: effectiveScope,
    syncedAt,
    total: list.length,
    cached: list.length - failed,
    failed
  };
}

/**
 * Manual full precache (includes all 13 subjects, all images, and legacy font formats).
 */
export async function precacheAllResources(onProgress = () => {}) {
  return runOfflineSync({ force: true, includeLegacyFonts: true, fullSite: true, onProgress });
}

/**
 * Smart scoped background sync called when online: always keeps App Shell & lazy route
 * chunks ready offline, and caches only the student's matched major/college banks.
 */
export async function autoSyncOfflineResources({
  force = false,
  collegeId = null,
  profile = null,
  onProgress = () => {}
} = {}) {
  if (typeof globalThis === 'undefined') return null;
  if (globalThis.navigator && globalThis.navigator.onLine === false) return null;
  if (globalThis.location?.protocol === 'file:') return null;
  if (!globalThis.caches) return null;

  if (inflightAutoSync) return inflightAutoSync;
  inflightAutoSync = runOfflineSync({
    force,
    includeLegacyFonts: false,
    fullSite: false,
    collegeId,
    profile,
    onProgress
  })
    .catch(() => null)
    .finally(() => {
      inflightAutoSync = null;
    });
  return inflightAutoSync;
}

export async function getOfflineCacheStatus() {
  const cacheStorage = typeof globalThis !== 'undefined' ? globalThis.caches : undefined;
  if (!cacheStorage) return { supported: false, count: 0, syncedAt: null, version: '', scope: '' };
  try {
    const cache = await cacheStorage.open(OFFLINE_CACHE_NAME);
    const keys = await cache.keys();
    const meta = readSyncMeta();
    return {
      supported: true,
      count: keys.length,
      syncedAt: meta?.syncedAt || null,
      version: meta?.version || '',
      scope: meta?.scope || ''
    };
  } catch {
    return { supported: false, count: 0, syncedAt: null, version: '', scope: '' };
  }
}
