import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  detectInstallPlatform,
  getPlatformInstallGuide,
  getRecommendedClientPlatform
} from '../src/core/pwaInstall.js';
import {
  isTauriApp,
  isCapacitorApp,
  isNativeClient,
  formatBytes
} from '../src/core/nativeApp.js';
import {
  pickPlatformAssets,
  parseExpandedAssetsHtml,
  handleDownloadRoutes,
  resetDownloadCacheForTest
} from '../workers/comments-api/src/downloads.js';
import { evaluateReleaseReadiness } from '../scripts/check_release_readiness.mjs';
import {
  RELEASE_ANNOUNCEMENTS,
  VALID_ACTION_TYPES,
  getLatestAnnouncement,
  hasUnreadAnnouncement,
  markAnnouncementRead,
  shouldAutoOpenAnnouncementModal
} from '../src/core/announcements.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

test('detectInstallPlatform identifies major desktop, mobile, and in-app browsers', () => {
  const winEdge = detectInstallPlatform(
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0'
  );
  assert.equal(winEdge.os, 'windows');
  assert.equal(winEdge.browser, 'edge');
  assert.equal(winEdge.canNativePrompt, true);

  const iosSafari = detectInstallPlatform(
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
  );
  assert.equal(iosSafari.os, 'ios');
  assert.equal(iosSafari.browser, 'safari');
  assert.equal(iosSafari.canNativePrompt, false);

  const androidChrome = detectInstallPlatform(
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
  );
  assert.equal(androidChrome.os, 'android');
  assert.equal(androidChrome.browser, 'chrome');
  assert.equal(androidChrome.canNativePrompt, true);

  const wechat = detectInstallPlatform(
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 MicroMessenger/8.0.50'
  );
  assert.equal(wechat.isInAppBrowser, true);
  assert.equal(wechat.browser, 'wechat');

  for (const p of [winEdge, iosSafari, androidChrome, wechat]) {
    const guide = getPlatformInstallGuide(p);
    assert.ok(guide.headline.length > 0);
    assert.ok(Array.isArray(guide.steps) && guide.steps.length >= 2);
  }
});

test('announcements state tracks unread status and respects exam/dialog guardrails', () => {
  const storage = createMemoryStorage();
  const latest = getLatestAnnouncement();
  assert.ok(latest, 'latest announcement must exist');
  assert.ok(latest.actions.length >= 1, 'latest announcement must include actionable buttons');

  for (const rel of RELEASE_ANNOUNCEMENTS) {
    assert.ok(rel.actions.length >= 1);
    for (const act of rel.actions) {
      assert.ok(VALID_ACTION_TYPES.includes(act.type));
      assert.ok(typeof act.label === 'string' && act.label.length > 0);
    }
  }

  assert.equal(hasUnreadAnnouncement(storage), true);
  assert.equal(shouldAutoOpenAnnouncementModal({ routeView: 'portal', storage }), true);
  assert.equal(shouldAutoOpenAnnouncementModal({ routeView: 'portal', inExamView: true, storage }), false);
  assert.equal(shouldAutoOpenAnnouncementModal({ routeView: 'portal', hasOpenDialog: true, storage }), false);
  assert.equal(shouldAutoOpenAnnouncementModal({ routeView: 'sync', storage }), false);

  markAnnouncementRead(latest.id, storage);
  assert.equal(hasUnreadAnnouncement(storage), false);
  assert.equal(shouldAutoOpenAnnouncementModal({ routeView: 'portal', storage }), false);
});

test('PWA manifest and package.json version stay aligned with latest announcement', () => {
  const root = process.cwd();
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const latest = getLatestAnnouncement();
  assert.equal(latest.version, `v${pkg.version}`);

  const manifest = JSON.parse(
    fs.readFileSync(path.join(root, 'public', 'manifest.webmanifest'), 'utf8')
  );
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.icons.some((i) => i.src === './icon-192.png' && i.type === 'image/png'));
  assert.ok(manifest.icons.some((i) => i.src === './icon-512.png' && i.type === 'image/png'));
  assert.ok(manifest.icons.some((i) => i.src === './icon-maskable-512.png' && i.purpose === 'maskable'));
});

test('nativeApp runtime detection, download asset matching, and Tauri/Capacitor configs stay valid', () => {
  assert.equal(isNativeClient({}), false);
  assert.equal(isTauriApp({ __TAURI_INTERNALS__: {} }), true);
  assert.equal(isCapacitorApp({ Capacitor: { isNativePlatform: () => true } }), true);
  assert.equal(formatBytes(5.6 * 1024 * 1024), '5.6 MB');
  assert.equal(getRecommendedClientPlatform({ os: 'android' }), 'android');
  assert.equal(getRecommendedClientPlatform({ os: 'windows' }), 'windows');
  assert.equal(getRecommendedClientPlatform({ os: 'ios' }), 'ios');

  const picked = pickPlatformAssets([
    { name: 'Final-Exam-Hub_v4.6.0_windows_x64-setup.exe', browser_download_url: 'https://example.com/win.exe', size: 6000000 },
    { name: 'Final-Exam-Hub_v4.6.0_macos_aarch64.dmg', browser_download_url: 'https://example.com/mac.dmg', size: 7000000 },
    { name: 'Final-Exam-Hub_v4.6.0_android.apk', browser_download_url: 'https://example.com/app.apk', size: 8000000 }
  ]);
  assert.equal(picked.windows?.name, 'Final-Exam-Hub_v4.6.0_windows_x64-setup.exe');
  assert.equal(picked.macos?.name, 'Final-Exam-Hub_v4.6.0_macos_aarch64.dmg');
  assert.equal(picked.android?.name, 'Final-Exam-Hub_v4.6.0_android.apk');

  const root = process.cwd();
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const tauriConf = JSON.parse(fs.readFileSync(path.join(root, 'src-tauri', 'tauri.conf.json'), 'utf8'));
  const capConf = JSON.parse(fs.readFileSync(path.join(root, 'capacitor.config.json'), 'utf8'));
  assert.equal(tauriConf.version, pkg.version);
  assert.equal(capConf.webDir, 'dist');
  assert.ok(fs.existsSync(path.join(root, 'src-tauri', 'icons', 'icon.ico')));
  assert.equal(tauriConf.plugins?.updater?.endpoints?.[0], 'https://api.20268686.xyz/downloads/manifest/latest.json');
});

test('download proxy falls back to GitHub web expanded_assets when GitHub API is rate-limited (403)', async () => {
  const sampleHtml = `
    <a href="/wengqidaifeng-code/final-exam-hub/releases/download/v4.8.1/Final-Exam-Hub_v4.8.1_windows_x64-setup.exe">win</a>
    <a href="/wengqidaifeng-code/final-exam-hub/releases/download/v4.8.1/Final-Exam-Hub_v4.8.1_macos_universal.dmg">mac</a>
    <a href="/wengqidaifeng-code/final-exam-hub/releases/download/v4.8.1/Final-Exam-Hub_v4.8.1_android.apk">apk</a>
  `;
  const parsedAssets = parseExpandedAssetsHtml(sampleHtml);
  assert.equal(parsedAssets.length, 3);
  const picked = pickPlatformAssets(parsedAssets);
  assert.equal(picked.windows?.name, 'Final-Exam-Hub_v4.8.1_windows_x64-setup.exe');

  resetDownloadCacheForTest();
  const origFetch = globalThis.fetch;
  try {
    globalThis.fetch = async (input) => {
      const target = String(input);
      if (target.includes('api.github.com/repos/')) {
        return new Response('rate limit exceeded', { status: 403 });
      }
      if (target.endsWith('/releases/latest')) {
        return new Response(null, {
          status: 302,
          headers: { location: 'https://github.com/wengqidaifeng-code/final-exam-hub/releases/tag/v4.8.1' }
        });
      }
      if (target.includes('/releases/expanded_assets/v4.8.1')) {
        return new Response(sampleHtml, { status: 200 });
      }
      if (target.endsWith('Final-Exam-Hub_v4.8.1_windows_x64-setup.exe')) {
        return new Response('EXE-BINARY', {
          status: 200,
          headers: { 'content-length': '10' }
        });
      }
      throw new Error(`unexpected fetch: ${target}`);
    };

    const req = new Request('https://api.20268686.xyz/downloads/file/windows', { method: 'GET' });
    const res = await handleDownloadRoutes(
      req,
      {},
      new URL(req.url),
      '/downloads/file/windows',
      {
        jsonResponse: (_r, body, status = 200) =>
          new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
        corsHeaders: () => ({ 'Access-Control-Allow-Origin': '*' })
      }
    );
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-disposition') || '', /Final-Exam-Hub_v4\.8\.1_windows_x64-setup\.exe/);
    assert.equal(await res.text(), 'EXE-BINARY');
  } finally {
    globalThis.fetch = origFetch;
    resetDownloadCacheForTest();
  }
});

test('download proxy serves updater manifests, versioned release binaries, and Range requests', async () => {
  resetDownloadCacheForTest();
  const origFetch = globalThis.fetch;
  try {
    globalThis.fetch = async (input, init = {}) => {
      const target = String(input);
      if (target.includes('api.github.com/repos/')) {
        return new Response(
          JSON.stringify({
            tag_name: 'v4.8.1',
            published_at: '2027-01-02T00:00:00Z',
            html_url: 'https://github.com/wengqidaifeng-code/final-exam-hub/releases/tag/v4.8.1',
            assets: [
              {
                name: 'Final-Exam-Hub_v4.8.1_windows_x64-setup.exe',
                size: 100,
                browser_download_url: 'https://github.com/downloads/win.exe'
              }
            ]
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (target.endsWith('/releases/download/v4.8.1/latest.json')) {
        return new Response(JSON.stringify({ version: '4.8.1' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      if (target.endsWith('/releases/download/v4.8.1/Final-Exam-Hub_v4.8.1_android.apk')) {
        return new Response('APK-BYTES', { status: 200, headers: { 'Content-Length': '9' } });
      }
      if (target === 'https://github.com/downloads/win.exe' && init?.headers?.Range === 'bytes=9999-10000') {
        return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */100' } });
      }
      return new Response('Not found', { status: 404 });
    };

    const jsonResponse = (_req, body, status = 200, extra = {}) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json', ...extra }
      });
    const corsHeaders = () => ({ 'Access-Control-Allow-Origin': '*' });

    const manifestUrl = new URL('https://api.20268686.xyz/downloads/manifest/latest.json');
    const manifestRes = await handleDownloadRoutes(
      new Request(manifestUrl),
      {},
      manifestUrl,
      '/downloads/manifest/latest.json',
      { jsonResponse, corsHeaders }
    );
    assert.equal(manifestRes.status, 200);
    assert.deepEqual(await manifestRes.json(), { version: '4.8.1' });

    const relAssetUrl = new URL('https://api.20268686.xyz/downloads/release/v4.8.1/Final-Exam-Hub_v4.8.1_android.apk');
    const relAssetRes = await handleDownloadRoutes(
      new Request(relAssetUrl),
      {},
      relAssetUrl,
      '/downloads/release/v4.8.1/Final-Exam-Hub_v4.8.1_android.apk',
      { jsonResponse, corsHeaders }
    );
    assert.equal(relAssetRes.status, 200);
    assert.equal(await relAssetRes.text(), 'APK-BYTES');

    const badRangeUrl = new URL('https://api.20268686.xyz/downloads/file/windows');
    const badRangeRes = await handleDownloadRoutes(
      new Request(badRangeUrl, { headers: { Range: 'bytes=9999-10000' } }),
      {},
      badRangeUrl,
      '/downloads/file/windows',
      { jsonResponse, corsHeaders }
    );
    assert.equal(badRangeRes.status, 416);
    assert.equal(badRangeRes.headers.get('Content-Range'), 'bytes */100');
  } finally {
    globalThis.fetch = origFetch;
    resetDownloadCacheForTest();
  }
});

test('release readiness evaluator prevents noisy bumps on minor fixes and triggers on milestones', () => {
  const minorOnly = evaluateReleaseReadiness({
    currentVersion: '4.9.0',
    commits: ['aaa111 fix(worker): harden download proxy', 'bbb222 docs(rules): update AGENTS.md']
  });
  assert.equal(minorOnly.shouldRelease, false);
  assert.equal(minorOnly.suggestedBump, 'none');

  const threeFixes = evaluateReleaseReadiness({
    currentVersion: '4.9.0',
    commits: [
      'aaa111 fix(scicalc): fix root precision',
      'bbb222 fix(pk): fix timer stop',
      'ccc333 fix(practice): fix blank answer'
    ]
  });
  assert.equal(threeFixes.shouldRelease, true);
  assert.equal(threeFixes.suggestedBump, 'patch');
  assert.equal(threeFixes.suggestedNextVersion, 'v4.9.1');
});
