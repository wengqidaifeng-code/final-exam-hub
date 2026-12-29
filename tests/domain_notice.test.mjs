import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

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

test('Dual-domain setup: public/CNAME is removed so GitHub Pages stays accessible alongside 20268686.xyz', () => {
  const cnamePath = path.resolve(process.cwd(), 'public/CNAME');
  assert.equal(fs.existsSync(cnamePath), false, 'public/CNAME must not exist when GitHub Pages serves the legacy domain');
  const wranglerPath = path.resolve(process.cwd(), 'wrangler.jsonc');
  assert.equal(fs.existsSync(wranglerPath), true, 'wrangler.jsonc must remain for Cloudflare 20268686.xyz hosting');
  const wranglerText = fs.readFileSync(wranglerPath, 'utf8');
  assert.match(wranglerText, /20268686\.xyz/);
});

test('Domain detection, URL builders, and notice modal/banner state machine', async () => {
  const prevLS = globalThis.localStorage;
  globalThis.localStorage = createLocalStorageMock();
  try {
    const mod = await import('../src/core/domainNotice.js');

    assert.equal(mod.detectDomainMode({ hostname: 'wengqidaifeng-code.github.io', search: '', hash: '#/' }), 'legacy');
    assert.equal(mod.detectDomainMode({ hostname: '20268686.xyz', search: '', hash: '#/' }), 'new');
    assert.equal(mod.detectDomainMode({ hostname: 'www.20268686.xyz', search: '', hash: '#/' }), 'new');
    assert.equal(mod.detectDomainMode({ hostname: 'localhost', search: '', hash: '#/' }), 'local');
    assert.equal(mod.detectDomainMode({ hostname: '127.0.0.1', search: '?notice_env=legacy', hash: '#/' }), 'legacy');
    assert.equal(mod.detectDomainMode({ hostname: '127.0.0.1', search: '', hash: '#/?notice_env=new' }), 'new');

    assert.equal(
      mod.buildMigrationTargetUrl({ relay: '482 917', from: 'legacy' }),
      'https://20268686.xyz/#/sync?relay=482917&from=legacy'
    );
    assert.equal(
      mod.buildMigrationTargetUrl({ key: 'feh abcd efgh jklm', from: 'legacy' }),
      'https://20268686.xyz/#/sync?key=FEH-ABCD-EFGH-JKLM&from=legacy'
    );
    assert.equal(
      mod.buildMigrationTargetUrl({ from: 'legacy' }),
      'https://20268686.xyz/#/sync?from=legacy'
    );

    // First-visit auto modal behavior
    assert.equal(mod.shouldAutoOpenNoticeModal({ mode: 'legacy', routeView: 'portal' }), true);
    assert.equal(mod.shouldAutoOpenNoticeModal({ mode: 'new', routeView: 'college' }), true);
    assert.equal(mod.shouldAutoOpenNoticeModal({ mode: 'local', routeView: 'portal' }), false);
    assert.equal(mod.shouldAutoOpenNoticeModal({ mode: 'legacy', routeView: 'admin' }), false);
    assert.equal(mod.shouldAutoOpenNoticeModal({ mode: 'new', routeView: 'sync' }), false);
    assert.equal(mod.shouldAutoOpenNoticeModal({ mode: 'new', routeView: 'portal', hasIncomingSyncParam: true }), false);

    // Acking legacy modal does not silence new-domain modal and vice versa
    mod.markNoticeModalAcked('legacy');
    assert.equal(mod.shouldAutoOpenNoticeModal({ mode: 'legacy', routeView: 'portal' }), false);
    assert.equal(mod.shouldAutoOpenNoticeModal({ mode: 'new', routeView: 'portal' }), true);
    mod.markNoticeModalAcked('new');
    assert.equal(mod.shouldAutoOpenNoticeModal({ mode: 'new', routeView: 'portal' }), false);

    // Banner state: legacy can collapse to compact bar (still visible), new can dismiss completely
    assert.equal(mod.getBannerDisplayState('legacy'), 'expanded');
    assert.equal(mod.shouldShowNoticeBanner({ mode: 'legacy', routeView: 'portal' }), true);
    assert.equal(mod.shouldShowNoticeBanner({ mode: 'legacy', routeView: 'admin' }), false);
    mod.setLegacyBannerCollapsed(true);
    assert.equal(mod.getBannerDisplayState('legacy'), 'collapsed');
    assert.equal(mod.shouldShowNoticeBanner({ mode: 'legacy', routeView: 'portal' }), true);
    mod.setLegacyBannerCollapsed(false);
    assert.equal(mod.getBannerDisplayState('legacy'), 'expanded');

    assert.equal(mod.getBannerDisplayState('new'), 'expanded');
    mod.dismissNewDomainBanner();
    assert.equal(mod.getBannerDisplayState('new'), 'hidden');
    assert.equal(mod.shouldShowNoticeBanner({ mode: 'new', routeView: 'portal' }), false);
  } finally {
    globalThis.localStorage = prevLS;
  }
});

test('prepareLegacyMigration handles empty state, cloud vault sync, 6-digit relay, and offline fallback', async () => {
  const prevLS = globalThis.localStorage;
  globalThis.localStorage = createLocalStorageMock();
  try {
    const mod = await import('../src/core/domainNotice.js');

    // 1. No local data -> direct jump to new domain
    const emptySummary = mod.getLocalMigrationDataSummary();
    assert.equal(emptySummary.hasAnyData, false);
    const directRes = await mod.prepareLegacyMigration({
      loadConfigFn: () => ({ enabled: false, passphrase: '' }),
      hasApiFn: () => true
    });
    assert.equal(directRes.ok, true);
    assert.equal(directRes.method, 'direct');
    assert.equal(directRes.url, 'https://20268686.xyz/');

    // 2. Seed local subject stats & study group -> relay migration with maxUses = 2
    globalThis.localStorage.setItem(
      'maogai-2023-final-v1',
      JSON.stringify({ stats: { q1: { tries: 2, errors: 1 }, q2: { tries: 1, errors: 0 } } })
    );
    globalThis.localStorage.setItem(
      'feh-study-groups-v1',
      JSON.stringify([{ roomId: 'room-1', memberToken: 'tok-abc1234567890', name: '冲刺群' }])
    );
    const dataSummary = mod.getLocalMigrationDataSummary();
    assert.equal(dataSummary.hasAnyData, true);
    assert.equal(dataSummary.answeredQuestions, 2);
    assert.equal(dataSummary.joinedGroups, 1);

    let capturedRelayOpts = null;
    const relayRes = await mod.prepareLegacyMigration({
      loadConfigFn: () => ({ enabled: false, passphrase: '' }),
      hasApiFn: () => true,
      createRelayFn: async (opts) => {
        capturedRelayOpts = opts;
        return { ok: true, code: '654321', formattedCode: '654 321', expiresAt: Date.now() + 600_000, ttlSec: 600 };
      }
    });
    assert.deepEqual(capturedRelayOpts, { scope: null, maxUses: 2 });
    assert.equal(relayRes.ok, true);
    assert.equal(relayRes.method, 'relay');
    assert.equal(relayRes.code, '654321');
    assert.equal(relayRes.url, 'https://20268686.xyz/#/sync?relay=654321&from=legacy');

    // 3. Already bound cloud vault -> pushes latest vault & carries key to new domain
    let vaultPushed = false;
    const vaultRes = await mod.prepareLegacyMigration({
      loadConfigFn: () => ({ enabled: true, passphrase: 'FEH-2345-6789-ABCD', revision: 3 }),
      hasApiFn: () => true,
      syncVaultFn: async () => {
        vaultPushed = true;
        return { ok: true, revision: 4 };
      }
    });
    assert.equal(vaultPushed, true);
    assert.equal(vaultRes.ok, true);
    assert.equal(vaultRes.method, 'vault');
    assert.equal(vaultRes.revision, 4);
    assert.equal(vaultRes.url, 'https://20268686.xyz/#/sync?key=FEH-2345-6789-ABCD&from=legacy');

    // 4. Offline / API unavailable -> graceful fallback to offline export
    const offlineRes = await mod.prepareLegacyMigration({
      loadConfigFn: () => ({ enabled: false, passphrase: '' }),
      hasApiFn: () => false
    });
    assert.equal(offlineRes.ok, false);
    assert.equal(offlineRes.fallbackOffline, true);
    assert.equal(offlineRes.method, 'offline');
  } finally {
    globalThis.localStorage = prevLS;
  }
});
