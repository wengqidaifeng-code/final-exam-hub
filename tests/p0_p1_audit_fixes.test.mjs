import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { webcrypto } from 'node:crypto';

if (!globalThis.crypto) globalThis.crypto = webcrypto;

function createStorageMock() {
  const store = new Map();
  return {
    get length() {
      return store.size;
    },
    key(i) {
      return [...store.keys()][i] ?? null;
    },
    getItem(k) {
      return store.has(k) ? store.get(k) : null;
    },
    setItem(k, v) {
      store.set(String(k), String(v));
    },
    removeItem(k) {
      store.delete(k);
    },
    clear() {
      store.clear();
    }
  };
}

test('P0-1 & P0-2: Student identity profile syncs across devices so major-scoped daily plans never go invisible, and Opto excludes general Probability', async () => {
  const prevLS = globalThis.localStorage;
  globalThis.localStorage = createStorageMock();

  try {
    const {
      LAST_COLLEGE_KEY,
      saveUserProfile,
      loadUserProfile,
      getScopedSubjectsForCollege,
      getPlanScopeId
    } = await import('../src/core/userProfile.js');
    const {
      buildTransferBundle,
      previewAndMergeBundle,
      commitMergedBundle
    } = await import('../src/core/storage.js');
    const { getOrCreateTodayPlan, loadSavedDailyPlan } = await import('../src/core/studyPlanner.js');

    const probStatData = JSON.parse(
      fs.readFileSync(new URL('../public/data/subjects/probability-statistics.json', import.meta.url), 'utf8')
    );
    const maogaiData = JSON.parse(
      fs.readFileSync(new URL('../public/data/subjects/maogai.json', import.meta.url), 'utf8')
    );

    // 1. Device A: Optoelectronic Info student binds profile -> excludes general `probability`
    const optoProfile = saveUserProfile(
      {
        gradeId: 'sophomore-fall',
        collegeId: 'ai-low-altitude',
        majorId: 'optoelectronic-info'
      },
      { updatedAt: 1700000500000 }
    );
    const scopedSubs = getScopedSubjectsForCollege('ai-low-altitude', optoProfile).map((s) => s.id);
    assert.equal(scopedSubs.includes('probability'), false, 'Opto major must exclude general probability');
    assert.equal(scopedSubs.includes('probability-statistics'), true, 'Opto major must include 48h probability-statistics');

    const scopeA = getPlanScopeId('ai-low-altitude', optoProfile);
    assert.equal(scopeA, 'ai-low-altitude:sophomore-fall:optoelectronic-info');

    const now = new Date('2026-12-28T10:00:00+08:00');
    const planA = getOrCreateTodayPlan({
      subjectDataMap: { maogai: maogaiData, 'probability-statistics': probStatData },
      scopeId: scopeA,
      scopedSubjectIds: scopedSubs,
      now
    });
    assert.ok(planA.tasks.length > 0);

    // Single-subject partial export must NOT leak userProfile
    const partialBundle = buildTransferBundle('maogai');
    assert.equal(partialBundle.v3.userProfile, null);

    // Full-site sync bundle carries userProfile + lastCollegeId + scoped dailyPlans
    const fullBundle = buildTransferBundle(null);
    assert.equal(fullBundle.v3.userProfile.majorId, 'optoelectronic-info');
    assert.equal(fullBundle.v3.lastCollegeId, 'ai-low-altitude');

    // 2. Device B: brand-new phone (empty localStorage) merges Device A's bundle
    globalThis.localStorage = createStorageMock();
    assert.equal(loadUserProfile().majorId, '');
    const previewB = previewAndMergeBundle(fullBundle);
    assert.equal(previewB.eventsChanged, true, 'Profile/plan diff must flag eventsChanged for auto cloud sync');
    const commitB = commitMergedBundle(fullBundle, previewB.mergedMap, previewB.mergedV3);
    assert.equal(commitB.ok, true);

    const syncedProfileB = loadUserProfile();
    assert.deepEqual(syncedProfileB, {
      gradeId: 'sophomore-fall',
      collegeId: 'ai-low-altitude',
      majorId: 'optoelectronic-info'
    });
    assert.equal(globalThis.localStorage.getItem(LAST_COLLEGE_KEY), 'ai-low-altitude');

    const scopeB = getPlanScopeId('ai-low-altitude', syncedProfileB);
    assert.equal(scopeB, scopeA, 'Device B must resolve to the exact same major plan scope');
    const restoredPlanB = loadSavedDailyPlan(scopeB);
    assert.ok(restoredPlanB && restoredPlanB.tasks.length === planA.tasks.length, 'Scoped daily plan is visible on Device B');

    // 3. Newer profile edit wins; older bundle cannot overwrite newer local profile
    saveUserProfile(
      { gradeId: 'sophomore-fall', collegeId: 'ai-low-altitude', majorId: 'integrated-circuit' },
      { updatedAt: 1700000900000 }
    );
    const previewOlder = previewAndMergeBundle(fullBundle);
    commitMergedBundle(fullBundle, previewOlder.mergedMap, previewOlder.mergedV3);
    assert.equal(loadUserProfile().majorId, 'integrated-circuit', 'Older remote profile must not overwrite newer local profile');
  } finally {
    globalThis.localStorage = prevLS;
  }
});

test('P0-4: Probability (81 Qs) & 48h Prob-Stat (55 Qs + 9 workbench cards) connect directly to variant generators without leaking CLT into 48h Stat', async () => {
  const { hasVariantGenerator, generateVariant, resolveVariantKey } = await import('../src/core/variantEngine.js');
  const prob = JSON.parse(fs.readFileSync(new URL('../public/data/subjects/probability.json', import.meta.url), 'utf8'));
  const pstat = JSON.parse(
    fs.readFileSync(new URL('../public/data/subjects/probability-statistics.json', import.meta.url), 'utf8')
  );

  const probWithVariants = prob.questions.filter((q) => hasVariantGenerator('probability', q.id));
  assert.ok(probWithVariants.length >= 80, `Expected >=80 probability questions with variants, got ${probWithVariants.length}`);
  const sampleProbVar = generateVariant('probability', 'prob-p2526a-15');
  assert.ok(sampleProbVar && sampleProbVar.blanks.length >= 2);

  const pstatWithVariants = pstat.questions.filter((q) => hasVariantGenerator('probability-statistics', q.id));
  assert.ok(pstatWithVariants.length >= 50, `Expected >=50 prob-stat questions with variants, got ${pstatWithVariants.length}`);
  for (const q of pstatWithVariants) {
    assert.notEqual(
      resolveVariantKey('probability-statistics', q.id),
      'clt',
      `48h probability-statistics must never map ${q.id} to excluded CLT motif`
    );
    const gen = generateVariant('probability-statistics', q.id);
    assert.ok(gen && Array.isArray(gen.blanks) && gen.blanks.length >= 1, `Variant generation failed for ${q.id}`);
  }

  // Verify all 9 specialProbStat workbench card keys (including aliases) generate valid variants
  const workbenchKeys = [
    'mle-param',
    'ci-mean-t',
    'hyp-test-t',
    'bayes',
    'piecewise-pdf',
    'func-dist',
    'joint-uniform',
    'exp-var',
    'poisson-param'
  ];
  for (const k of workbenchKeys) {
    assert.equal(hasVariantGenerator('probability-statistics', k), true, `Workbench key "${k}" must resolve`);
    const v = generateVariant('probability-statistics', k);
    assert.ok(v && v.blanks.length >= 1, `Workbench key "${k}" must generate blanks`);
  }
});

test('P0-5: Worker presence heartbeat coalesces D1 writes (>=90% write reduction) while preserving client/IP rate limits & instant subject-switch updates', async () => {
  const worker = (await import('../workers/comments-api/src/index.js')).default;
  let rateLimitWrites = 0;
  let presenceWrites = 0;
  let settingsReads = 0;
  let countReads = 0;
  const activePresence = new Map();
  const settingsMap = new Map([['show_public_online', 'true']]);

  const mockDB = {
    prepare(sql) {
      let args = [];
      return {
        bind(...b) {
          args = b;
          return this;
        },
        async first() {
          if (sql.includes('COUNT(*) AS cnt FROM active_presence')) {
            countReads++;
            return { cnt: activePresence.size };
          }
          return null;
        },
        async all() {
          if (sql.includes('FROM site_settings')) {
            settingsReads++;
            return {
              results: [...settingsMap.entries()].map(([key, value]) => ({ key, value }))
            };
          }
          return { results: [] };
        },
        async run() {
          if (sql.includes('rate_limits')) {
            rateLimitWrites++;
          } else if (sql.includes('INSERT INTO active_presence')) {
            presenceWrites++;
            activePresence.set(args[0], { subject_id: args[1], page: args[2], last_seen: args[4] });
          } else if (sql.includes('INSERT INTO site_settings')) {
            settingsMap.set(args[0], args[1]);
          }
          return { success: true };
        }
      };
    }
  };

  const env = { ADMIN_TOKEN: 'admin-test-secret', DB: mockDB };
  const ping = (clientId, subjectId = 'probability') =>
    worker.fetch(
      new Request('https://api.example/presence/ping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.10.10.10' },
        body: JSON.stringify({ client_id: clientId, subject_id: subjectId, page: 'home' })
      }),
      env
    );

  // 20 concurrent students each send 6 heartbeats on same subject (120 pings total)
  for (let round = 0; round < 6; round++) {
    for (let s = 1; s <= 20; s++) {
      const res = await ping(`stu_client_${String(s).padStart(3, '0')}`, 'probability');
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.showPublicOnline, true);
      assert.ok(body.onlineCount >= s);
    }
  }

  assert.equal(rateLimitWrites, 0, 'Presence rate limiting must run in isolate memory with 0 D1 writes');
  assert.equal(presenceWrites, 20, `Expected coalesced 20 D1 presence writes instead of 120, got ${presenceWrites}`);
  assert.equal(settingsReads, 1, `Expected cached site_settings (1 D1 read instead of 120), got ${settingsReads}`);
  assert.ok(countReads <= 21, `Expected cached online count queries (<=21 instead of 120), got ${countReads}`);

  // Switching subject immediately writes the new subject_id to D1 even within the 90s throttle window
  await ping('stu_client_001', 'csapp');
  assert.equal(presenceWrites, 21);
  assert.equal(activePresence.get('stu_client_001').subject_id, 'csapp');

  // Admin toggling show_public_online immediately invalidates isolate settings cache
  const patchRes = await worker.fetch(
    new Request('https://api.example/admin/settings', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer admin-test-secret',
        'CF-Connecting-IP': '10.10.10.11'
      },
      body: JSON.stringify({ show_public_online: false })
    }),
    env
  );
  assert.equal(patchRes.status, 200);
  const afterToggle = await (await ping('stu_client_001', 'csapp')).json();
  assert.equal(afterToggle.showPublicOnline, false);
  assert.equal(afterToggle.onlineCount, null);
});

test('P1 Hardening: PBKDF2 ENC1.v2 + legacy v1 decrypt, scoped auto-offline sync, KaTeX chunk decoupling & deploy.yml gate', async () => {
  const { webcrypto: wc } = await import('node:crypto');
  const {
    PBKDF2_ITERATIONS,
    generateSyncPassphrase,
    deriveVaultSecrets,
    encryptBundlePayload,
    decryptBundlePayload
  } = await import('../src/core/cloudSync.js');
  const { encodeProgressCode } = await import('../src/core/storage.js');
  const { resolveOfflineScope } = await import('../src/core/offlineCache.js');

  // 1. PBKDF2 v2 encryption + legacy 3-segment ENC1 v1 backward compatibility
  assert.ok(PBKDF2_ITERATIONS >= 100_000);
  const pass = generateSyncPassphrase();
  const sample = { format: 'final-exam-hub-bundle', version: 3, subjects: { csapp: { stats: { 'cs-1': { tries: 3 } } } } };
  const encV2 = await encryptBundlePayload(sample, pass);
  assert.ok(encV2.startsWith('ENC1.v2.'), `Expected ENC1.v2. prefix, got ${encV2.slice(0, 16)}`);
  const decV2 = await decryptBundlePayload(encV2, pass);
  assert.deepEqual(decV2.subjects.csapp.stats['cs-1'], { tries: 3 });

  // Build a legacy v1 3-part payload using sec.aesKey and verify seamless decryption
  const sec = await deriveVaultSecrets(pass);
  const plainCode = await encodeProgressCode(sample);
  const iv = new Uint8Array(12);
  wc.getRandomValues(iv);
  const legacyCipher = new Uint8Array(
    await wc.subtle.encrypt({ name: 'AES-GCM', iv }, sec.aesKey, new TextEncoder().encode(plainCode))
  );
  const toB64 = (u8) => Buffer.from(u8).toString('base64');
  const legacyPayload = `ENC1.${toB64(iv)}.${toB64(legacyCipher)}`;
  const decLegacy = await decryptBundlePayload(legacyPayload, pass);
  assert.deepEqual(decLegacy.subjects.csapp.stats['cs-1'], { tries: 3 });

  // 2. Scoped automatic offline sync avoids downloading all 13 subjects & images on first landing
  const prevLS = globalThis.localStorage;
  globalThis.localStorage = createStorageMock();
  try {
    const portalScope = resolveOfflineScope({ fullSite: false });
    assert.equal(portalScope.scopeKey, 'shell');
    assert.equal(portalScope.subjects.length, 0);
    assert.equal(portalScope.includeImages, false);

    const colScope = resolveOfflineScope({ fullSite: false, collegeId: 'math-info' });
    assert.equal(colScope.scopeKey, 'college:math-info');
    assert.equal(colScope.subjects.length, 5);
    assert.equal(colScope.includeImages, false);

    const optoScope = resolveOfflineScope({
      fullSite: false,
      profile: { gradeId: 'sophomore-fall', collegeId: 'ai-low-altitude', majorId: 'optoelectronic-info' }
    });
    assert.equal(optoScope.subjects.length, 5);
    assert.equal(optoScope.includeImages, true);

    const fullScope = resolveOfflineScope({ fullSite: true });
    assert.equal(fullScope.scopeKey, 'all');
    assert.equal(fullScope.subjects.length, 13);
    assert.equal(fullScope.includeImages, true);
  } finally {
    globalThis.localStorage = prevLS;
  }

  // 3. deploy.yml runs validate & test before build
  const deployYml = fs.readFileSync(new URL('../.github/workflows/deploy.yml', import.meta.url), 'utf8');
  const valIdx = deployYml.indexOf('npm run validate');
  const testIdx = deployYml.indexOf('npm test');
  const buildIdx = deployYml.indexOf('npm run build');
  assert.ok(valIdx > 0 && testIdx > valIdx && buildIdx > testIdx, 'deploy.yml must run validate -> test -> build in order');

  // 4. Built dist chunks (when dist/assets exists): index.html & non-math route chunks must NOT statically import/preload katex chunk
  const distAssetsDir = path.resolve(process.cwd(), 'dist/assets');
  const distIndexHtml = path.resolve(process.cwd(), 'dist/index.html');
  if (fs.existsSync(distAssetsDir) && fs.existsSync(distIndexHtml)) {
    const files = fs.readdirSync(distAssetsDir);
    const katexChunk = files.find((f) => /^katex-.+\.js$/.test(f));
    assert.ok(katexChunk, 'Expected dedicated katex-*.js chunk in dist/assets');
    const html = fs.readFileSync(distIndexHtml, 'utf8');
    assert.equal(html.includes(katexChunk), false, `dist/index.html must NOT preload or load ${katexChunk}`);

    const escapedChunk = katexChunk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const staticImportRe = new RegExp(`(?:from\\s*|import\\s*)["']\\.\\/${escapedChunk}["']`);
    for (const prefix of ['index-', 'collegeHome-', 'lobby-', 'dashboard-']) {
      const target = files.find((f) => f.startsWith(prefix) && f.endsWith('.js'));
      assert.ok(target, `Expected ${prefix}*.js chunk in dist/assets`);
      const code = fs.readFileSync(path.join(distAssetsDir, target), 'utf8');
      assert.equal(
        staticImportRe.test(code),
        false,
        `${target} must NOT statically import ${katexChunk} before entering math views`
      );
    }
  }
});
