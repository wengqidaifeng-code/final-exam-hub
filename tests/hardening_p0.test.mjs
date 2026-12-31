import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { webcrypto } from 'node:crypto';

if (!globalThis.crypto) globalThis.crypto = webcrypto;

test('P0/P1 Offline Hardening: SW cache aligns with offlineCache, manifest includes lazy chunks, and precacheAllResources caches them', async () => {
  const { OFFLINE_CACHE_NAME, OFFLINE_MANIFEST_URL, precacheAllResources } = await import(
    '../src/core/offlineCache.js'
  );
  const { offlineManifestPlugin } = await import('../vite.config.js');

  const swSource = fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
  assert.ok(
    swSource.includes(`const CACHE_NAME = '${OFFLINE_CACHE_NAME}'`),
    `sw.js CACHE_NAME must match OFFLINE_CACHE_NAME (${OFFLINE_CACHE_NAME})`
  );
  assert.ok(
    swSource.includes("req.mode === 'navigate'"),
    'sw.js should only fall back to ./index.html for navigate requests'
  );
  assert.ok(
    swSource.includes("cache: 'no-cache'"),
    'sw.js should bypass browser max-age cache on navigations and data fetches'
  );
  assert.ok(
    swSource.includes("url.pathname.includes('/assets/')"),
    'sw.js should serve immutable hashed /assets/* chunks cache-first'
  );
  assert.ok(
    swSource.includes("ct.includes('text/html')"),
    'sw.js must refuse to cache HTML fallback responses under .js/.css URLs'
  );

  // 1. Vite plugin emits offline-manifest.json containing lazy chunks and excluding sourcemaps
  const emitted = [];
  const plugin = offlineManifestPlugin();
  plugin.generateBundle.call(
    { emitFile: (f) => emitted.push(f) },
    {},
    {
      'index.html': {},
      'assets/index-abc.js': {},
      'assets/subjectApp-def.js': {},
      'assets/subjectApp-def.js.map': {},
      'assets/adminDashboard-ghi.js': {},
      'assets/katex-jkl.js': {}
    }
  );
  assert.equal(emitted.length, 1);
  assert.equal(emitted[0].fileName, 'offline-manifest.json');
  const manifestJson = JSON.parse(emitted[0].source);
  assert.deepEqual(manifestJson.assets, [
    './assets/adminDashboard-ghi.js',
    './assets/index-abc.js',
    './assets/katex-jkl.js',
    './assets/subjectApp-def.js',
    './index.html'
  ]);

  // 2. precacheAllResources fetches offline-manifest.json, caches lazy chunks, and prunes stale hashed assets
  const cachedMap = new Map([['./assets/subjectApp-OLDSTALE.js', new Response('old', { status: 200 })]]);
  const prevCaches = globalThis.caches;
  const prevFetch = globalThis.fetch;
  try {
    globalThis.caches = {
      async open(name) {
        assert.equal(name, OFFLINE_CACHE_NAME);
        return {
          async put(url, res) {
            cachedMap.set(url, res);
          },
          async keys() {
            return [...cachedMap.keys()];
          },
          async delete(key) {
            return cachedMap.delete(key);
          }
        };
      }
    };
    globalThis.fetch = async (url) => {
      if (url === OFFLINE_MANIFEST_URL) {
        return new Response(
          JSON.stringify({
            assets: ['./assets/index-abc.js', './assets/subjectApp-def.js', './assets/settingsHub-xyz.js']
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (String(url).endsWith('.json')) {
        return new Response(JSON.stringify({ questions: [{ img: ['./images/demo.png'] }] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      if (url === './') return new Response('<script type="module" src="./assets/index-abc.js"></script>');
      return new Response('ok', { status: 200 });
    };

    const result = await precacheAllResources();
    assert.equal(result.failed, 0);
    assert.ok(cachedMap.has(OFFLINE_MANIFEST_URL), 'offline-manifest.json itself should be cached');
    assert.ok(cachedMap.has('./assets/subjectApp-def.js'), 'subjectApp lazy chunk must be precached');
    assert.ok(cachedMap.has('./assets/settingsHub-xyz.js'), 'settingsHub lazy chunk must be precached');
    assert.ok(cachedMap.has('./images/demo.png'), 'subject question images must still be precached');
    assert.equal(
      cachedMap.has('./assets/subjectApp-OLDSTALE.js'),
      false,
      'precacheAllResources must prune obsolete hashed /assets/* chunks'
    );
  } finally {
    if (prevCaches === undefined) delete globalThis.caches;
    else globalThis.caches = prevCaches;
    globalThis.fetch = prevFetch;
  }

  // 3. Verify src/main.js wraps EVERY dynamic import with loadLazyModule, registers SW with updateViaCache: 'none',
  //    triggers background autoSyncOfflineResources, and guards subject route catch with seq !== routeSeq (no inline onclick)
  const mainSource = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.ok(mainSource.includes('function renderRouteLoadError'), 'main.js should provide lazy route error fallback');
  assert.ok(mainSource.includes("import('./views/subjectApp.js')"));
  assert.ok(mainSource.includes("updateViaCache: 'none'"), 'SW registration must disable HTTP cache for sw.js');
  assert.ok(mainSource.includes('autoSyncOfflineResources'), 'main.js must trigger background autoSyncOfflineResources when online');
  const rawImports = mainSource.match(/\bimport\(['"][^'"]+['"]\)/g) || [];
  const wrappedImports = mainSource.match(/loadLazyModule\(\(\) => import\(['"][^'"]+['"]\)\)/g) || [];
  assert.ok(rawImports.length >= 8, `Expected at least 8 lazy dynamic imports, got ${rawImports.length}`);
  assert.equal(
    wrappedImports.length,
    rawImports.length,
    'Every dynamic import() in src/main.js must be wrapped in loadLazyModule()'
  );
  assert.equal(mainSource.includes('onclick='), false, 'main.js error fallback must not use inline onclick handlers');

  // 4. Verify sw.js handles mobile offline reliably: precaches manifest on install, accepts cors responses, cache-first for /assets/*
  assert.ok(swSource.includes('syncAppShellFromManifest'), 'sw.js must precache offline-manifest.json assets on install & navigation');
  assert.ok(
    swSource.includes("res.type === 'basic' || res.type === 'cors'"),
    'sw.js must accept same-origin cors responses for crossorigin module/stylesheet tags'
  );
  assert.ok(swSource.includes('isHashedAssetPath'), 'sw.js must serve hashed /assets/* cache-first');
  assert.ok(swSource.includes('pruneStaleSubjectData'), 'sw.js must prune cached subject JSON when manifest version changes');
  assert.ok(swSource.includes('notifyClientsAppUpdated'), 'sw.js must notify active clients on cache upgrade or manifest change');
  assert.ok(typeof manifestJson.version === 'string' && manifestJson.version.length >= 8, 'offline-manifest.json must include a deterministic version hash');
});

test('P0 Stale-Deploy Chunk Recovery: detects dynamic import failures, reloads once with cache-bust preserving hash, and strips _v on boot', async () => {
  const {
    CHUNK_RELOAD_STORAGE_KEY,
    isChunkLoadError,
    buildCacheBustUrl,
    stripCacheBustParam,
    tryAutoReloadForChunkError,
    loadLazyModule,
    installVitePreloadErrorHandler
  } = await import('../src/core/chunkRecovery.js');

  assert.equal(
    isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: https://example.com/assets/subjectApp-BU83BbGH.js')),
    true
  );
  assert.equal(isChunkLoadError(new Error('Importing a module script failed.')), true);
  assert.equal(isChunkLoadError(new Error('Unable to preload CSS for assets/index-abc.css')), true);
  assert.equal(isChunkLoadError(new Error('加载科目数据失败（HTTP 500）')), false);

  const busted = buildCacheBustUrl('https://wengqidaifeng-code.github.io/final-exam-hub/#/subject/maogai', 1700000000000);
  assert.equal(busted, 'https://wengqidaifeng-code.github.io/final-exam-hub/?_v=1700000000000#/subject/maogai');

  // stripCacheBustParam removes _v while preserving other params and hash
  let replacedTo = null;
  const stripped = stripCacheBustParam({
    location: { href: 'https://wengqidaifeng-code.github.io/final-exam-hub/?_v=1700000000000&foo=1#/subject/maogai' },
    history: {
      state: { ok: true },
      replaceState(_st, _t, url) {
        replacedTo = url;
      }
    }
  });
  assert.equal(stripped, true);
  assert.equal(replacedTo, '/final-exam-hub/?foo=1#/subject/maogai');

  // Guarded auto-reload: first chunk error reloads once with cache-bust; second within cooldown does NOT loop
  const store = new Map();
  const mockStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };
  const reloads = [];
  const opts = {
    navigator: { onLine: true },
    sessionStorage: mockStorage,
    href: 'https://wengqidaifeng-code.github.io/final-exam-hub/#/subject/maogai',
    reload: (url) => reloads.push(url),
    now: 100_000
  };
  const chunkErr = new TypeError('Failed to fetch dynamically imported module: https://example.com/assets/subjectApp-BU83BbGH.js');
  assert.equal(tryAutoReloadForChunkError(chunkErr, opts), true);
  assert.equal(reloads.length, 1);
  assert.equal(reloads[0], 'https://wengqidaifeng-code.github.io/final-exam-hub/?_v=100000#/subject/maogai');
  assert.equal(store.get(CHUNK_RELOAD_STORAGE_KEY), '100000');

  // Within cooldown (5s later): must NOT auto-reload again
  assert.equal(tryAutoReloadForChunkError(chunkErr, { ...opts, now: 105_000 }), false);
  assert.equal(reloads.length, 1);

  // Offline: must NOT auto-reload
  store.clear();
  assert.equal(tryAutoReloadForChunkError(chunkErr, { ...opts, navigator: { onLine: false }, now: 200_000 }), false);
  assert.equal(reloads.length, 1);

  // Non-chunk error in loadLazyModule rethrows immediately without reloading
  await assert.rejects(
    () => loadLazyModule(() => Promise.reject(new Error('HTTP 500')), { ...opts, now: 200_000 }),
    /HTTP 500/
  );
  assert.equal(reloads.length, 1);

  // Vite preloadError listener invokes reload and prevents default
  let prevented = false;
  const listeners = new Map();
  const off = installVitePreloadErrorHandler(
    {
      addEventListener: (ev, fn) => listeners.set(ev, fn),
      removeEventListener: (ev) => listeners.delete(ev)
    },
    { ...opts, now: 250_000 }
  );
  listeners.get('vite:preloadError')({
    payload: chunkErr,
    preventDefault: () => {
      prevented = true;
    }
  });
  assert.equal(prevented, true);
  assert.equal(reloads.length, 2);
  off();
  assert.equal(listeners.size, 0);
});

test('Mobile Offline Auto-Sync: skips already-cached hashed assets, prunes stale bundles, and guards atomic index.html commit', async () => {
  const { OFFLINE_CACHE_NAME, OFFLINE_MANIFEST_URL, autoSyncOfflineResources } = await import(
    '../src/core/offlineCache.js'
  );

  const cachedMap = new Map([
    ['./assets/index-new.js', new Response('cached-js', { status: 200 })],
    ['./assets/old-stale-123.js', new Response('stale-js', { status: 200 })]
  ]);
  const fetchedUrls = [];
  const prevCaches = globalThis.caches;
  const prevFetch = globalThis.fetch;
  const prevStorage = globalThis.localStorage;
  const memStorage = new Map();

  try {
    globalThis.localStorage = {
      getItem: (k) => (memStorage.has(k) ? memStorage.get(k) : null),
      setItem: (k, v) => memStorage.set(k, String(v)),
      removeItem: (k) => memStorage.delete(k)
    };
    globalThis.caches = {
      async open(name) {
        assert.equal(name, OFFLINE_CACHE_NAME);
        return {
          async match(url) {
            return cachedMap.get(url) || null;
          },
          async put(url, res) {
            cachedMap.set(url, res);
          },
          async keys() {
            return [...cachedMap.keys()];
          },
          async delete(url) {
            return cachedMap.delete(url);
          }
        };
      }
    };
    globalThis.fetch = async (url) => {
      fetchedUrls.push(String(url));
      if (url === OFFLINE_MANIFEST_URL) {
        return new Response(
          JSON.stringify({
            version: 'v-sync-001',
            assets: ['./assets/index-new.js', './assets/index-new.css', './assets/subjectApp-new.js', './index.html']
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (String(url).endsWith('.json')) {
        return new Response(JSON.stringify({ questions: [] }), { status: 200 });
      }
      if (url === './') return new Response('<script type="module" src="./assets/index-new.js"></script>');
      return new Response('ok', { status: 200 });
    };

    const res = await autoSyncOfflineResources({ force: false });
    assert.equal(res.skipped, false);
    assert.equal(res.failed, 0);
    assert.equal(res.version, 'v-sync-001');
    // Already-cached hashed bundle was NOT re-fetched
    assert.ok(!fetchedUrls.includes('./assets/index-new.js'), 'already-cached hashed asset should not be re-fetched');
    // Missing hashed CSS & lazy chunk WERE fetched & cached
    assert.ok(cachedMap.has('./assets/index-new.css'));
    assert.ok(cachedMap.has('./assets/subjectApp-new.js'));
    // Stale asset from previous build was pruned
    assert.ok(!cachedMap.has('./assets/old-stale-123.js'), 'stale hashed asset should be pruned');
    // Second immediate call with same version skips redundant network work
    const res2 = await autoSyncOfflineResources({ force: false });
    assert.equal(res2.skipped, true);
  } finally {
    if (prevCaches === undefined) delete globalThis.caches;
    else globalThis.caches = prevCaches;
    globalThis.fetch = prevFetch;
    if (prevStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prevStorage;
  }
});

test('P0 Worker Hardening: wiki idempotency, pre-auth admin lockout, campus-friendly presence limits, and like throttling', async () => {
  const worker = (await import('../workers/comments-api/src/index.js')).default;
  const rateStore = new Map();
  const activePresence = new Map();
  const wikiSubs = new Map([
    [
      'sub-1',
      {
        id: 'sub-1',
        subject_id: 'probability',
        author: 'Tester',
        payload_json: JSON.stringify({
          newTip: {
            title: 'T1',
            content: 'C1',
            tag: '经验',
            author: 'Tester',
            date: '2026-12-28'
          }
        }),
        status: 'pending'
      }
    ]
  ]);
  const wikiOverrides = new Map();

  const mockDB = {
    prepare(sql) {
      let args = [];
      return {
        bind(...b) {
          args = b;
          return this;
        },
        async first() {
          if (sql.includes('FROM rate_limits')) {
            return rateStore.get(args[0]) || null;
          }
          if (sql.includes('FROM wiki_submissions WHERE id = ?')) {
            const row = wikiSubs.get(args[0]);
            return row ? { ...row } : null;
          }
          if (sql.includes('FROM wiki_overrides WHERE subject_id = ?')) {
            const w = wikiOverrides.get(args[0]);
            return w ? { wiki_json: w } : null;
          }
          if (sql.includes('COUNT(*) AS cnt FROM active_presence')) {
            return { cnt: activePresence.size };
          }
          if (sql.includes('FROM course_comments') || sql.includes('FROM wiki_submissions') || sql.includes('FROM question_reports')) {
            return { total: 0, pending: 0, hidden: 0, open_cnt: 0 };
          }
          return null;
        },
        async all() {
          return { results: [] };
        },
        async run() {
          if (sql.includes('INSERT INTO rate_limits')) {
            rateStore.set(args[0], { window_start: args[1], count: 1 });
          } else if (sql.includes('UPDATE rate_limits SET count = count + 1')) {
            const cur = rateStore.get(args[0]);
            if (cur) cur.count += 1;
          } else if (sql.includes('INSERT INTO active_presence')) {
            activePresence.set(args[0], { subject_id: args[1], last_seen: args[4] });
          } else if (sql.includes('INSERT INTO wiki_overrides')) {
            wikiOverrides.set(args[0], args[1]);
          } else if (sql.includes('UPDATE wiki_submissions SET status = ?')) {
            const row = wikiSubs.get(args[3]);
            if (row) row.status = args[0];
          }
          return { success: true };
        }
      };
    }
  };

  const env = { ADMIN_TOKEN: 'secret-token-xyz', DB: mockDB };

  // 1. Wiki review is idempotent: first approve succeeds (200), second returns 409 without duplicating tips
  const approveReq = () =>
    new Request('https://api.example/admin/wiki-submissions/sub-1/review', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer secret-token-xyz',
        'CF-Connecting-IP': '1.2.3.4'
      },
      body: JSON.stringify({ action: 'approve', review_note: 'ok' })
    });

  const firstApprove = await worker.fetch(approveReq(), env);
  assert.equal(firstApprove.status, 200);
  const secondApprove = await worker.fetch(approveReq(), env);
  assert.equal(secondApprove.status, 409);
  const savedWiki = JSON.parse(wikiOverrides.get('probability'));
  assert.equal(savedWiki.tips.length, 1);

  // 2. Admin brute-force lockout runs BEFORE credential validation:
  //    after 15 failed attempts, even the CORRECT token from that IP is rejected with 429
  for (let i = 0; i < 15; i++) {
    const r = await worker.fetch(
      new Request('https://api.example/admin/overview', {
        method: 'GET',
        headers: { Authorization: 'Bearer wrong', 'CF-Connecting-IP': '9.9.9.9' }
      }),
      env
    );
    assert.equal(r.status, 401);
  }
  const blockedWrong = await worker.fetch(
    new Request('https://api.example/admin/overview', {
      method: 'GET',
      headers: { Authorization: 'Bearer wrong', 'CF-Connecting-IP': '9.9.9.9' }
    }),
    env
  );
  assert.equal(blockedWrong.status, 429);

  const blockedEvenIfCorrect = await worker.fetch(
    new Request('https://api.example/admin/overview', {
      method: 'GET',
      headers: { Authorization: 'Bearer secret-token-xyz', 'CF-Connecting-IP': '9.9.9.9' }
    }),
    env
  );
  assert.equal(blockedEvenIfCorrect.status, 429);

  // Different IP with valid token still succeeds
  const otherIpOk = await worker.fetch(
    new Request('https://api.example/admin/overview', {
      method: 'GET',
      headers: { Authorization: 'Bearer secret-token-xyz', 'CF-Connecting-IP': '2.2.2.2' }
    }),
    env
  );
  assert.equal(otherIpOk.status, 200);

  // 3. Presence heartbeat supports campus shared NAT (e.g. 15 students x 8 pings = 120 pings on one IP)
  //    while still throttling a single abusive client_id after 40 pings
  const ping = (ip, clientId) =>
    worker.fetch(
      new Request('https://api.example/presence/ping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip },
        body: JSON.stringify({ client_id: clientId, subject_id: 'probability', page: 'home' })
      }),
      env
    );

  for (let student = 1; student <= 15; student++) {
    for (let tick = 0; tick < 8; tick++) {
      const r = await ping('10.20.30.40', `campus_student_${student}`);
      assert.equal(r.status, 200, `Shared campus IP ping should succeed (student=${student}, tick=${tick})`);
    }
  }

  for (let i = 0; i < 40; i++) {
    const r = await ping('10.20.30.40', 'abusive_client_001');
    assert.equal(r.status, 200);
  }
  const throttledClient = await ping('10.20.30.40', 'abusive_client_001');
  assert.equal(throttledClient.status, 429);

  // Another student behind the same campus IP is unaffected by the abusive client
  const unaffectedStudent = await ping('10.20.30.40', 'campus_student_99');
  assert.equal(unaffectedStudent.status, 200);

  // 4. Like endpoint enforces rate limiting after 40 requests
  for (let i = 0; i < 40; i++) {
    await worker.fetch(
      new Request('https://api.example/comments/nonexistent/like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '8.8.8.8' },
        body: JSON.stringify({ delta: 1 })
      }),
      env
    );
  }
  const blockedLike = await worker.fetch(
    new Request('https://api.example/comments/nonexistent/like', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '8.8.8.8' },
      body: JSON.stringify({ delta: 1 })
    }),
    env
  );
  assert.equal(blockedLike.status, 429);
});
