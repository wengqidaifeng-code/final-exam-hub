import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const read = path => readFileSync(path, 'utf8');
const writeJson = (path, data) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n');

export function versionCode(version) {
  if (!/^(0|[1-9]\d{0,3})\.(0|[1-9]\d{0,2})\.(0|[1-9]\d{0,2})$/.test(version)) throw Error('Expected stable x.y.z');
  const [major, minor, patch] = version.split('.').map(Number);
  const code = major * 1000000 + minor * 1000 + patch;
  if (code <= 1 || code > 2100000000) throw Error('Invalid Android version code');
  return code;
}

export function prepareAndroid(version, root = 'android/app') {
  const src = join(root, 'src/main');
  const dir = join(src, 'java/xyz/e20268686/finalexamhub');
  function replace(file, pattern, value) {
    const original = read(file);
    if (!pattern.test(original)) throw Error('Unexpected Capacitor template: ' + file);
    writeFileSync(file, original.replace(pattern, value));
  }
  replace(join(root, 'build.gradle'), /versionCode 1\s+versionName "1.0"/,
    `versionCode ${versionCode(version)}\n        versionName "${version}"`);
  replace(join(src, 'AndroidManifest.xml'), /<\/manifest>/,
    '    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n</manifest>');
  replace(join(dir, 'MainActivity.java'), /extends BridgeActivity \{\s*\}/, `extends BridgeActivity {
    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(ExamUpdater.class);
        super.onCreate(savedInstanceState);
    }
}`);
  copyFileSync(new URL('./ExamUpdater.java', import.meta.url), join(dir, 'ExamUpdater.java'));
}

export function manifests(version, dir, repository) {
  if (repository !== 'wengqidaifeng-code/final-exam-hub') throw Error('Unexpected update origin');
  const stem = `Final-Exam-Hub_v${version}_`;
  const entry = suffix => {
    const name = stem + suffix;
    const signature = read(join(dir, name + '.sig')).trim();
    if (!signature || !readFileSync(join(dir, name)).length) throw Error('Missing update or signature');
    return {
      signature,
      url: `https://api.20268686.xyz/downloads/release/v${version}/${name}`
    };
  };
  const mac = entry('macos_universal.app.tar.gz');
  const apk = readFileSync(join(dir, stem + 'android.apk'));
  if (!apk.length) throw Error('Empty APK');
  writeJson(join(dir, 'android.json'), {
    version, versionCode: versionCode(version), sha256: createHash('sha256').update(apk).digest('hex')
  });
  writeJson(join(dir, 'latest.json'), {
    version, pub_date: new Date().toISOString(),
    platforms: { 'windows-x86_64': entry('windows_x64-setup.exe'), 'darwin-aarch64': mac, 'darwin-x86_64': mac }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { version } = JSON.parse(read('package.json'));
  versionCode(version);
  switch (process.argv[2]) {
    case 'android': prepareAndroid(version); break;
    case 'desktop': {
      const file = 'src-tauri/tauri.conf.json';
      const config = JSON.parse(read(file));
      const key = process.env.TAURI_UPDATER_PUBLIC_KEY?.trim();
      if (!key || !process.env.TAURI_SIGNING_PRIVATE_KEY) throw Error('Desktop signing keys required');
      config.plugins.updater.pubkey = key;
      config.bundle.createUpdaterArtifacts = true;
      writeJson(file, config);
      break;
    }
    case 'manifest': manifests(version, 'all-installers', process.env.GITHUB_REPOSITORY); break;
    default: throw Error('Unknown native build task');
  }
}
