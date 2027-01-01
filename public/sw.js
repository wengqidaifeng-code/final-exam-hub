const CACHE_NAME = 'final-exam-hub-v8';
const OFFLINE_MANIFEST_PATH = './offline-manifest.json';
const SHELL_EXTRAS = [
  './manifest.webmanifest',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];
const NETWORK_TIMEOUT_MS = 5000;

function isCacheableResponse(url, res) {
  if (!res || res.status !== 200 || !(res.type === 'basic' || res.type === 'cors')) return false;
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  const pathname = typeof url === 'string' ? new URL(url, self.location.href).pathname : url?.pathname || '';
  // Never poison JS/CSS cache entries with an HTML fallback/404 response
  if (/\.(?:m?js|css|json)$/i.test(pathname) && ct.includes('text/html')) {
    return false;
  }
  return true;
}

function isHashedAssetPath(pathname) {
  return /\/assets\/.+\.(js|css|woff2?|ttf|svg|png|webp|jpe?g)$/i.test(pathname);
}

function isImagePath(pathname) {
  return /\/images\/.+\.(png|webp|jpe?g|gif|svg)$/i.test(pathname);
}

function isSubjectDataPath(pathname) {
  return /\/data\/(?:subjects\/.+|subjects-meta|english-lexicon)\.json$/i.test(pathname);
}

function isEssentialManifestAsset(asset) {
  return (
    typeof asset === 'string' &&
    asset.startsWith('./') &&
    (asset === './index.html' ||
      asset.endsWith('.js') ||
      asset.endsWith('.css') ||
      asset.endsWith('.woff2'))
  );
}

function isCriticalBundleAsset(asset) {
  return typeof asset === 'string' && (asset.endsWith('.js') || asset.endsWith('.css'));
}

function resolveScopeUrl(relPath) {
  try {
    const base = self.registration?.scope || self.location.href;
    return new URL(relPath, base).href;
  } catch {
    return relPath;
  }
}

async function fetchWithTimeout(request, timeoutMs = NETWORK_TIMEOUT_MS, init = undefined) {
  if (typeof AbortController === 'undefined' || !timeoutMs) {
    return fetch(request, init);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(request, { ...(init || {}), signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function pruneStaleHashedAssets(cache, manifestAssets) {
  try {
    const validSet = new Set((manifestAssets || []).map((a) => resolveScopeUrl(a)));
    if (validSet.size === 0) return;
    const keys = await cache.keys();
    await Promise.all(
      keys.map((req) => {
        try {
          const url = new URL(req.url);
          if (isHashedAssetPath(url.pathname) && !validSet.has(url.href)) {
            return cache.delete(req);
          }
        } catch {
          // ignore
        }
        return Promise.resolve();
      })
    );
  } catch {
    // ignore cleanup failures
  }
}

async function pruneStaleSubjectData(cache) {
  try {
    const keys = await cache.keys();
    await Promise.all(
      keys.map((req) => {
        try {
          const url = new URL(req.url);
          if (isSubjectDataPath(url.pathname)) {
            return cache.delete(req);
          }
        } catch {
          // ignore
        }
        return Promise.resolve();
      })
    );
  } catch {
    // ignore cleanup failures
  }
}

async function notifyClientsAppUpdated(version) {
  try {
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clients) {
      client.postMessage({ type: 'FEH_APP_UPDATED', version });
    }
  } catch {
    // ignore client broadcast errors
  }
}

/**
 * Fetch offline-manifest.json and ensure every JS/CSS/woff2 bundle chunk is cached.
 * If freshHtmlRes is provided, only commit it to ./index.html and ./ after all critical
 * JS/CSS chunks are confirmed in Cache Storage so an interrupted online visit never
 * leaves index.html pointing to uncached hashed assets.
 */
async function syncAppShellFromManifest(cache, freshHtmlRes = null) {
  let criticalFailures = 0;
  let manifestAssets = null;
  let manifestCopy = null;
  let prevManifestVersion = '';
  let nextManifestVersion = '';

  try {
    const manifestUrl = resolveScopeUrl(OFFLINE_MANIFEST_PATH);
    try {
      const prevRes = await cache.match(manifestUrl);
      if (prevRes) {
        const prevJson = await prevRes.clone().json();
        prevManifestVersion = String(prevJson?.version || '');
      }
    } catch {
      // ignore previous manifest read errors
    }

    const manifestRes = await fetch(manifestUrl, { cache: 'no-cache' });
    if (isCacheableResponse(manifestUrl, manifestRes)) {
      const manifest = await manifestRes.clone().json();
      nextManifestVersion = String(manifest?.version || '');
      manifestAssets = Array.isArray(manifest?.assets) ? manifest.assets : null;

      if (manifestAssets?.some((a) => typeof a === 'string' && a.endsWith('.js'))) {
        manifestCopy = manifestRes;
        const essential = manifestAssets.filter((a) => isEssentialManifestAsset(a) && a !== './index.html');
        for (let i = 0; i < essential.length; i += 6) {
          const batch = essential.slice(i, i + 6);
          await Promise.all(
            batch.map(async (asset) => {
              const absUrl = resolveScopeUrl(asset);
              try {
                const existing = await cache.match(absUrl);
                if (isCacheableResponse(absUrl, existing)) return;
                const res = await fetch(absUrl, { cache: 'no-cache' });
                if (isCacheableResponse(absUrl, res)) {
                  await cache.put(absUrl, res);
                } else if (isCriticalBundleAsset(asset)) {
                  criticalFailures++;
                }
              } catch {
                if (isCriticalBundleAsset(asset)) criticalFailures++;
              }
            })
          );
        }
      }
    }
  } catch {
    // Dev server or offline environment without offline-manifest.json
  }

  if (criticalFailures === 0 && manifestCopy) {
    // An edge may serve HTML and the manifest from different releases.
    // Never retire the cached entry bundle until its replacement HTML also matches.
    if (!freshHtmlRes) freshHtmlRes = await fetch(resolveScopeUrl('./'), { cache: 'no-cache' });
    if (freshHtmlRes.redirected || !isCacheableResponse(resolveScopeUrl('./'), freshHtmlRes)) return;
    const html = await freshHtmlRes.clone().text();
    const refs = [...html.matchAll(/(?:src|href)=["'](\.\/assets\/[^"'?]+\.(?:js|css))["']/g)].map((m) => m[1]);
    if (!refs.some((ref) => ref.endsWith('.js')) || !refs.every((ref) => manifestAssets.includes(ref))) return;
    await Promise.all([
      cache.put(resolveScopeUrl('./index.html'), freshHtmlRes.clone()),
      cache.put(resolveScopeUrl('./'), freshHtmlRes.clone())
    ]);
    await cache.put(resolveScopeUrl(OFFLINE_MANIFEST_PATH), manifestCopy);
    await pruneStaleHashedAssets(cache, manifestAssets);
    if (nextManifestVersion && prevManifestVersion && nextManifestVersion !== prevManifestVersion) {
      await pruneStaleSubjectData(cache);
      await notifyClientsAppUpdated(nextManifestVersion);
    }
  }
}

async function precacheInitialShell() {
  const cache = await caches.open(CACHE_NAME);
  await Promise.all(
    SHELL_EXTRAS.map(async (rel) => {
      const absUrl = resolveScopeUrl(rel);
      try {
        const res = await fetch(absUrl, { cache: 'no-cache' });
        if (isCacheableResponse(absUrl, res)) {
          await cache.put(absUrl, res);
        }
      } catch {
        // ignore individual shell fetch failure during install
      }
    })
  );
  await syncAppShellFromManifest(cache);
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(precacheInitialShell().catch(() => {}));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => {
        const staleKeys = keys.filter((k) => k !== CACHE_NAME);
        return Promise.all(staleKeys.map((k) => caches.delete(k))).then(() => staleKeys.length > 0);
      })
      .then(async (deletedOldCache) => {
        await self.clients.claim();
        if (deletedOldCache) {
          await notifyClientsAppUpdated(CACHE_NAME);
        }
      })
  );
});

self.addEventListener('message', (event) => {
  if (event?.data?.type === 'SYNC_OFFLINE_SHELL') {
    event.waitUntil(
      caches
        .open(CACHE_NAME)
        .then((cache) => syncAppShellFromManifest(cache))
        .catch(() => {})
    );
  }
});

async function matchNavigateFallback(cache, req) {
  const cached = (
    (await cache.match(req)) ||
    (await cache.match(req, { ignoreSearch: true })) ||
    (await cache.match(resolveScopeUrl('./'))) ||
    (await cache.match(resolveScopeUrl('./index.html')))
  );
  // v7 could cache the followed /index.html -> / response under both keys.
  // A navigation uses redirect: manual. Chrome rejects that response with
  // ERR_FAILED even when its final status is 200. Reuse only the local HTML.
  if (!cached?.redirected) return cached;
  if (cached.status !== 200 || new URL(cached.url).origin !== self.location.origin ||
      !cached.headers.get('content-type')?.includes('text/html')) return undefined;
  return new Response(cached.body, { status: cached.status, headers: cached.headers });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Background offline sync validates these together. Do not cache its individual
  // fetches in the generic GET handler before it has checked the full release.
  if (req.mode !== 'navigate' && (url.href === resolveScopeUrl('./') ||
      url.href === resolveScopeUrl('./index.html') || url.href === resolveScopeUrl(OFFLINE_MANIFEST_PATH))) return;

  // 1. Hashed immutable Vite build assets (/assets/*): Cache-First for instant offline/online loads
  if (isHashedAssetPath(url.pathname) || url.pathname.includes('/assets/')) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = (await cache.match(req)) || (await cache.match(url.href));
        if (isCacheableResponse(url, cached)) return cached;
        try {
          const res = await fetch(req);
          if (isCacheableResponse(url, res)) {
            cache.put(url.href, res.clone()).catch(() => {});
          }
          return res;
        } catch {
          return new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
        }
      })
    );
    return;
  }

  // 2. Navigation requests (HTML): Stale-While-Revalidate for instant cold start even on slow campus networks
  //    (Falls back to Network-First when cache-busting `?_v=` is present so chunk recovery always gets latest HTML)
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const forceNetwork = url.searchParams.has('_v');
        const cached = await matchNavigateFallback(cache, req).catch(() => undefined);

        const revalidate = async () => {
          const res = await fetchWithTimeout(req, cached ? NETWORK_TIMEOUT_MS : 0, { cache: 'no-cache' });
          if (isCacheableResponse(url, res)) {
            const copy = res.clone();
            event.waitUntil(syncAppShellFromManifest(cache, copy).catch(() => {}));
            return res;
          }
          return res;
        };

        if (cached && !forceNetwork) {
          event.waitUntil(revalidate().catch(() => {}));
          return cached;
        }

        try {
          const res = await revalidate();
          if (isCacheableResponse(url, res)) return res;
          if (cached) return cached;
          return res;
        } catch {
          if (cached) return cached;
          return new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
        }
      })
    );
    return;
  }

  // 3. Images (/images/*): Stale-While-Revalidate so offline works instantly and online updates silently
  if (isImagePath(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = (await cache.match(req)) || (await cache.match(url.href));
        const networkPromise = fetch(req)
          .then((res) => {
            if (isCacheableResponse(url, res)) {
              cache.put(url.href, res.clone()).catch(() => {});
            }
            return res;
          })
          .catch(() => null);
        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        const fresh = await networkPromise;
        return fresh || new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
      })
    );
    return;
  }

  // 3.5 Subject JSON banks (/data/subjects/*.json): Stale-While-Revalidate with `no-cache` revalidation
  //     so repeat & weak-campus-network visits render in <15ms instead of blocking up to 5s on timeout
  if (isSubjectDataPath(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = (await cache.match(req)) || (await cache.match(url.href));
        const networkPromise = fetchWithTimeout(req, cached ? NETWORK_TIMEOUT_MS : 0, { cache: 'no-cache' })
          .then((res) => {
            if (isCacheableResponse(url, res)) {
              cache.put(url.href, res.clone()).catch(() => {});
              return res;
            }
            return cached ? null : res;
          })
          .catch(() => null);
        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        const fresh = await networkPromise;
        return fresh || new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
      })
    );
    return;
  }

  // 4. Manifest & other same-origin GETs: Network-First (`no-cache`) with cache fallback offline
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = (await cache.match(req)) || (await cache.match(url.href));
      try {
        const res = await fetchWithTimeout(req, cached ? NETWORK_TIMEOUT_MS : 0, { cache: 'no-cache' });
        if (isCacheableResponse(url, res)) {
          cache.put(url.href, res.clone()).catch(() => {});
          return res;
        }
        if (cached) return cached;
        return res;
      } catch {
        if (cached) return cached;
        return new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
      }
    })
  );
});
