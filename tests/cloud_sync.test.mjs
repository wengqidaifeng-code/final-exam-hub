import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';

if (!globalThis.crypto) globalThis.crypto = webcrypto;

function createLocalStorageMock() {
  const store = new Map();
  return {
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
    },
    key(i) {
      return [...store.keys()][i] ?? null;
    },
    get length() {
      return store.size;
    }
  };
}

function createSyncD1Mock() {
  const rateLimits = new Map();
  const vaults = new Map();
  const relays = new Map();

  return {
    vaults,
    relays,
    prepare(sql) {
      const s = sql.replace(/\s+/g, ' ').trim();
      let params = [];
      const stmt = {
        bind(...args) {
          params = args;
          return stmt;
        },
        async first() {
          if (s.startsWith('SELECT window_start, count FROM rate_limits WHERE ip_hash = ?')) {
            return rateLimits.get(params[0]) || null;
          }
          if (s.startsWith('SELECT payload, revision, updated_at, byte_size FROM sync_vaults WHERE vault_hash = ?')) {
            return vaults.get(params[0]) || null;
          }
          if (s.startsWith('SELECT payload, revision, updated_at FROM sync_vaults WHERE vault_hash = ?')) {
            return vaults.get(params[0]) || null;
          }
          if (s.startsWith('SELECT code FROM sync_relays WHERE code = ? AND expires_at > ?')) {
            const row = relays.get(params[0]);
            return row && row.expires_at > params[1] ? { code: row.code } : null;
          }
          if (s.startsWith('SELECT code, payload, created_at, expires_at, remaining_uses FROM sync_relays WHERE code = ?')) {
            return relays.get(params[0]) || null;
          }
          return null;
        },
        async run() {
          if (s.startsWith('INSERT INTO rate_limits')) {
            rateLimits.set(params[0], { window_start: params[1], count: 1 });
            return { success: true };
          }
          if (s.startsWith('UPDATE rate_limits SET count = count + 1')) {
            const row = rateLimits.get(params[0]);
            if (row) row.count += 1;
            return { success: true };
          }
          if (s.startsWith('DELETE FROM rate_limits WHERE window_start < ?')) {
            for (const [k, v] of rateLimits.entries()) {
              if (v.window_start < params[0]) rateLimits.delete(k);
            }
            return { success: true };
          }
          if (s.startsWith('INSERT INTO sync_vaults')) {
            const [vault_hash, payload, revision, byte_size, updated_at, created_at] = params;
            const prev = vaults.get(vault_hash);
            vaults.set(vault_hash, {
              vault_hash,
              payload,
              revision,
              byte_size,
              updated_at,
              created_at: prev ? prev.created_at : created_at
            });
            return { success: true };
          }
          if (s.startsWith('DELETE FROM sync_vaults WHERE vault_hash = ?')) {
            vaults.delete(params[0]);
            return { success: true };
          }
          if (s.startsWith('DELETE FROM sync_relays WHERE expires_at <= ?')) {
            for (const [k, v] of relays.entries()) {
              if (v.expires_at <= params[0]) relays.delete(k);
            }
            return { success: true };
          }
          if (s.startsWith('INSERT INTO sync_relays')) {
            const [code, payload, byte_size, created_at, expires_at, remaining_uses] = params;
            relays.set(code, { code, payload, byte_size, created_at, expires_at, remaining_uses });
            return { success: true };
          }
          if (s.startsWith('DELETE FROM sync_relays WHERE code = ?')) {
            relays.delete(params[0]);
            return { success: true };
          }
          if (s.startsWith('UPDATE sync_relays SET remaining_uses = ? WHERE code = ?')) {
            const row = relays.get(params[1]);
            if (row) row.remaining_uses = params[0];
            return { success: true };
          }
          return { success: true };
        }
      };
      return stmt;
    }
  };
}

test('Cloud Sync Crypto & QR: passphrase normalization, AES-256-GCM round-trip, wrong-key rejection & QR SVG', async () => {
  const {
    generateSyncPassphrase,
    normalizeSyncPassphrase,
    formatRelayCode,
    deriveVaultSecrets,
    encryptBundlePayload,
    decryptBundlePayload
  } = await import('../src/core/cloudSync.js');
  const { renderQrSvg } = await import('../src/core/qrSvg.js');

  const key = generateSyncPassphrase();
  assert.match(key, /^FEH-[23456789A-HJ-NP-Z]{4}-[23456789A-HJ-NP-Z]{4}-[23456789A-HJ-NP-Z]{4}$/);
  assert.equal(normalizeSyncPassphrase(`  ${key.toLowerCase().replace(/-/g, ' ')}  `), key);
  assert.equal(normalizeSyncPassphrase('short'), '');
  assert.equal(formatRelayCode('482917'), '482 917');

  const sec1 = await deriveVaultSecrets(key);
  const sec2 = await deriveVaultSecrets(key.toLowerCase());
  assert.equal(sec1.vaultId, sec2.vaultId);
  assert.match(sec1.vaultId, /^[a-f0-9]{64}$/);

  const sampleBundle = {
    hubVersion: 3,
    exportedAt: Date.now(),
    subjects: {
      maogai: {
        stats: { 'mg-01': { tries: 2, errors: 0, streak: 2, lastAt: 1700000000000 } }
      }
    }
  };
  const encrypted = await encryptBundlePayload(sampleBundle, key);
  assert.ok(encrypted.startsWith('ENC1.'), 'encrypted vault payload should use ENC1 prefix');
  assert.ok(!encrypted.includes('mg-01'), 'ciphertext must not expose plaintext question IDs');

  const decrypted = await decryptBundlePayload(encrypted, key);
  assert.deepEqual(decrypted.subjects.maogai.stats['mg-01'], sampleBundle.subjects.maogai.stats['mg-01']);

  await assert.rejects(
    () => decryptBundlePayload(encrypted, generateSyncPassphrase()),
    /解密失败/
  );

  const vaultUrl = `https://wengqidaifeng-code.github.io/final-exam-hub/#/sync?key=${key}`;
  const relayUrl = 'https://wengqidaifeng-code.github.io/final-exam-hub/#/sync?relay=482917';
  const qr1 = renderQrSvg(vaultUrl, { sizePx: 164, label: 'Vault QR' });
  const qr2 = renderQrSvg(relayUrl, { sizePx: 168, label: 'Relay QR' });
  assert.ok(qr1.startsWith('<svg') && qr1.includes('viewBox=') && qr1.includes('<path d="M'));
  assert.ok(qr2.startsWith('<svg') && qr2.includes('aria-label="Relay QR"'));
  assert.throws(() => renderQrSvg('x'.repeat(250)), /QR 内容过长/);
});

test('Cloud Sync Worker + Client E2E: vault push/pull/conflict-retry/skip-push & 6-digit burn-after-read relay', async () => {
  const prevLS = globalThis.localStorage;
  const prevFetch = globalThis.fetch;
  globalThis.localStorage = createLocalStorageMock();

  const workerMod = await import('../workers/comments-api/src/index.js');
  const worker = workerMod.default;
  const db = createSyncD1Mock();
  const env = { DB: db };

  // Route client fetch calls straight into the Worker
  globalThis.fetch = async (url, init = {}) => {
    const req = new Request(url, {
      method: init.method || 'GET',
      headers: {
        Origin: 'https://wengqidaifeng-code.github.io',
        'CF-Connecting-IP': '203.0.113.42',
        ...(init.headers || {})
      },
      body: init.body
    });
    return worker.fetch(req, env);
  };

  try {
    const {
      generateSyncPassphrase,
      bindSyncPassphrase,
      syncVaultNow,
      unbindSyncPassphrase,
      createQuickRelay,
      claimQuickRelay,
      loadSyncConfig,
      encryptBundlePayload,
      deriveVaultSecrets
    } = await import('../src/core/cloudSync.js');
    const { loadSubjectDB, saveSubjectDB } = await import('../src/core/storage.js');

    // Seed Device A local progress
    const dbA = loadSubjectDB('maogai');
    dbA.stats['mg-q1'] = { tries: 1, errors: 0, streak: 1, lastAt: 1700000100000, lastOkAt: 1700000100000 };
    saveSubjectDB('maogai', dbA);

    // 1. Bind new passphrase on Device A -> creates vault v1
    const passphrase = generateSyncPassphrase();
    const bindRes = await bindSyncPassphrase(passphrase);
    assert.equal(bindRes.ok, true);
    assert.equal(bindRes.revision, 1);
    assert.equal(loadSyncConfig().enabled, true);
    assert.equal(db.vaults.size, 1);

    // 2. Immediate second sync with no local/remote change uses known_revision to skip ciphertext download & D1 write
    const noopRes = await syncVaultNow({ silent: true });
    assert.equal(noopRes.ok, true);
    assert.equal(noopRes.skippedPush, true);
    assert.equal(noopRes.unchangedPull, true);
    assert.equal(noopRes.revision, 1);

    // 2b. Verify Worker directly returns unchanged:true and null payload when known_revision matches
    const { vaultId } = await deriveVaultSecrets(passphrase);
    const condPull = await worker.fetch(
      new Request('https://example.workers.dev/sync/vault/pull', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.42' },
        body: JSON.stringify({ vault_id: vaultId, known_revision: 1 })
      }),
      env
    );
    assert.equal(condPull.status, 200);
    const condJson = await condPull.json();
    assert.equal(condJson.exists, true);
    assert.equal(condJson.unchanged, true);
    assert.equal(condJson.payload, null);
    assert.equal(condJson.revision, 1);

    // 3. Simulate Device B pushing v2 directly to the same vault
    const deviceBBundle = {
      format: 'final-exam-hub-bundle',
      version: 3,
      exportedAt: Date.now(),
      scope: 'all',
      subjects: {
        maogai: {
          version: 1,
          schemaVersion: 3,
          stats: {
            'mg-q2': { tries: 2, errors: 1, streak: 0, lastAt: 1700000200000, lastOkAt: 0 }
          }
        }
      }
    };
    const encB = await encryptBundlePayload(deviceBBundle, passphrase);
    const pushBRes = await worker.fetch(
      new Request('https://example.workers.dev/sync/vault/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.7' },
        body: JSON.stringify({ vault_id: vaultId, payload: encB, base_revision: 1 })
      }),
      env
    );
    assert.equal(pushBRes.status, 200);
    const pushBJson = await pushBRes.json();
    assert.equal(pushBJson.revision, 2);

    // Stale base_revision push returns 409 conflict with latest payload
    const stalePush = await worker.fetch(
      new Request('https://example.workers.dev/sync/vault/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.7' },
        body: JSON.stringify({ vault_id: vaultId, payload: encB, base_revision: 1 })
      }),
      env
    );
    assert.equal(stalePush.status, 409);
    const staleJson = await stalePush.json();
    assert.equal(staleJson.conflict, true);
    assert.equal(staleJson.revision, 2);

    // 4. Device A syncs -> pulls v2, merges mg-q2 into local alongside mg-q1, pushes v3
    const mergeRes = await syncVaultNow({ silent: false });
    assert.equal(mergeRes.ok, true);
    assert.equal(mergeRes.mergedFromRemote, true);
    assert.equal(mergeRes.revision, 3);
    const mergedDbA = loadSubjectDB('maogai');
    assert.ok(mergedDbA.stats['mg-q1'], 'Device A progress preserved');
    assert.ok(mergedDbA.stats['mg-q2'], 'Device B progress merged');

    // 5. Scheme 2: One-time 6-digit relay create -> claim -> burn-after-read
    const relayRes = await createQuickRelay({ scope: 'maogai', maxUses: 1 });
    assert.equal(relayRes.ok, true);
    assert.match(relayRes.code, /^\d{6}$/);
    assert.ok(relayRes.shareUrl.includes(`#/sync?relay=${relayRes.code}`));

    const claim1 = await claimQuickRelay(relayRes.code);
    assert.equal(claim1.ok, true);
    assert.equal(claim1.remainingUses, 0);
    assert.ok(claim1.bundle.subjects.maogai.stats['mg-q1']);
    assert.ok(claim1.bundle.subjects.maogai.stats['mg-q2']);

    // Second claim must fail (burned after read)
    const claim2 = await claimQuickRelay(relayRes.code);
    assert.equal(claim2.ok, false);
    assert.match(claim2.error, /不存在或已过期/);

    // 6. Unbind with deleteCloud removes vault from D1 and clears local config
    await unbindSyncPassphrase({ deleteCloud: true });
    assert.equal(loadSyncConfig().enabled, false);
    assert.equal(db.vaults.size, 0);
  } finally {
    globalThis.localStorage = prevLS;
    globalThis.fetch = prevFetch;
  }
});
