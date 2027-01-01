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
import { pickPlatformAssets } from '../workers/comments-api/src/downloads.js';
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
});
