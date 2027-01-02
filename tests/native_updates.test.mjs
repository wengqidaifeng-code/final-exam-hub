import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { runUpdate } from '../src/core/nativeUpdates.js';
import { versionCode, manifests } from '../scripts/native/release.mjs';

test('native update only installs the version explicitly accepted, never on web', async () => {
  const calls = [];
  const options = {
    call: async (...args) => { calls.push(args); return { version: '5.0.1' }; },
    notify: () => {}, confirmUpdate: () => false
  };
  await runUpdate({ ...options, kind: 'web' });
  assert.equal(calls.length, 0);
  await runUpdate({ ...options, kind: 'tauri' });
  assert.equal(calls.length, 1);
  for (const kind of ['tauri', 'capacitor']) {
    await runUpdate({ ...options, kind, confirmUpdate: () => true });
    assert.deepEqual(calls.at(-1), [kind, 'install', { version: '5.0.1' }]);
  }
});

test('offline startup is quiet, manual checks report errors, signature mismatch blocks installation', async () => {
  const notes = [];
  const opts = { kind: 'capacitor', call: async () => { throw Error('offline'); }, notify: n => notes.push(n) };
  await runUpdate(opts);
  assert.equal(notes.length, 0);
  await runUpdate({ ...opts, manual: true });
  assert.match(notes.pop(), /网络/);
  await runUpdate({ ...opts, manual: true, call: async () => ({}) });
  assert.match(notes.pop(), /最新版/);
  await runUpdate({ ...opts, confirmUpdate: () => true, call: async (_, method) => {
    if (method === 'install') throw Error('SIGNER_MISMATCH');
    return { version: '5.0.0' };
  } });
  assert.match(notes.pop(), /签名/);
});

test('stable release artifacts cover Windows, both Mac architectures and Android', t => {
  assert.ok(versionCode('4.9.999') < versionCode('4.10.0'));
  assert.throws(() => versionCode('4.8.1000'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'feh-manifest-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const generate = () => manifests('4.8.0', dir, 'wengqidaifeng-code/final-exam-hub');
  assert.throws(generate);
  for (const suffix of ['macos_universal.app.tar.gz','windows_x64-setup.exe','android.apk']) {
    const file = path.join(dir, 'Final-Exam-Hub_v4.8.0_' + suffix);
    fs.writeFileSync(file, 'test');
    if (!suffix.endsWith('.apk')) fs.writeFileSync(file + '.sig', 'signature\n');
  }
  generate();
  const read = name => JSON.parse(fs.readFileSync(path.join(dir, name + '.json')));
  const { platforms } = read('latest');
  assert.deepEqual(platforms['darwin-aarch64'], platforms['darwin-x86_64']);
  assert.match(platforms['darwin-aarch64'].url, /\.app\.tar\.gz$/);
  assert.equal(platforms['windows-x86_64'].signature, 'signature');
  assert.equal(read('android').versionCode, 4008000);
  assert.equal(read('android').sha256.length, 64);
});
