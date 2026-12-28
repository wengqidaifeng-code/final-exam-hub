const CACHE_NAME = 'final-exam-hub-v4';
const SHELL_URLS = ['./', './index.html', './manifest.webmanifest', './icon.svg'];

function isCacheableResponse(url, res) {
  if (!res || res.status !== 200 || res.type !== 'basic') return false;
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  // Never poison JS/CSS cache entries with an HTML fallback/404 response
  if (/\.(?:m?js|css)$/i.test(url.pathname) && ct.includes('text/html')) {
    return false;
  }
  return true;
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        SHELL_URLS.map((u) =>
          fetch(u, { cache: 'no-cache' })
            .then((res) => (res && res.ok ? cache.put(u, res) : null))
            .catch(() => {})
        )
      )
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 1. HTML navigations: always revalidate against GitHub Pages (`no-cache`) to bypass
  //    the 10-minute browser HTTP cache (`max-age=600`) and avoid stale index.html -> dead chunk hash.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          if (isCacheableResponse(url, res)) {
            const copy1 = res.clone();
            const copy2 = res.clone();
            caches
              .open(CACHE_NAME)
              .then((cache) => Promise.all([cache.put(req, copy1), cache.put('./index.html', copy2)]))
              .catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches
            .match('./index.html')
            .then((hit) => hit || caches.match(req))
            .then((hit) => hit || new Response('Offline', { status: 503, statusText: 'Service Unavailable' }))
        )
    );
    return;
  }

  // 2. Content-hashed build assets (`/assets/*`): cache-first so an open tab with precached
  //    chunks keeps working across mid-session deploys; on cache miss fetch from network.
  if (url.pathname.includes('/assets/')) {
    event.respondWith(
      caches.match(req).then((hit) => {
        if (hit) return hit;
        return fetch(req)
          .then((res) => {
            if (isCacheableResponse(url, res)) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
            }
            return res;
          })
          .catch(() => new Response('Offline', { status: 503, statusText: 'Service Unavailable' }));
      })
    );
    return;
  }

  // 3. Subject JSONs, offline-manifest.json & other same-origin resources: network-first with
  //    conditional revalidation (`no-cache`) so data updates arrive immediately when online,
  //    falling back to cache when offline.
  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (isCacheableResponse(url, res)) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches
          .match(req)
          .then((hit) => hit || new Response('Offline', { status: 503, statusText: 'Service Unavailable' }))
      )
  );
});
