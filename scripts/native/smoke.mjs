// CI-only baseline. Candidate installers are immutable, downloaded in a separate job.
import fs from 'node:fs';
import http from 'node:http';
import { execFileSync, spawn } from 'node:child_process';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { prepareAndroid, versionCode } from './release.mjs';

if (process.env.GITHUB_ACTIONS !== 'true' || !process.env.RUNNER_TEMP) throw Error('Disposable CI runners only');
const read = f => fs.readFileSync(f, 'utf8');
const json = f => JSON.parse(read(f));
const version = json('package.json').version;
const old = '4.8.0';
const origin = 'https://github.com/wengqidaifeng-code/final-exam-hub/releases/';
const local = 'http://127.0.0.1:18374/';
const windows = process.platform === 'win32';
const android = process.platform === 'linux';
const exec = (program, ...args) => execFileSync(program, args, { encoding: 'utf8', timeout: 90000 }).trim();
const adb = (...args) => exec('adb', ...args);
const pkg = 'xyz.e20268686.finalexamhub';
function change(file, before, after) {
  const text = read(file);
  if (!text.includes(before)) throw Error('Baseline template mismatch in ' + file);
  fs.writeFileSync(file, text.replaceAll(before, after));
}

function prepare() {
  if (versionCode(version) <= versionCode(old)) throw Error('Expected a newer candidate');
  // Exercise the same JS check, confirmation dialog, bridge and native install commands.
  fs.appendFileSync('src/main.js', `
    setInterval(() => {
      const d = document.querySelector('dialog[aria-label="客户端更新"]');
      if (d?.textContent.includes('v${version}')) d.querySelector('[value="ok"]').click();
    }, 500);
  `);
  if (android) {
    prepareAndroid(old);
    change('android/app/src/main/AndroidManifest.xml', '<application', '<application android:usesCleartextTraffic="true"');
    const java = 'android/app/src/main/java/xyz/e20268686/finalexamhub/ExamUpdater.java';
    change(java, origin, local);
    change(java, 'import javax.net.ssl.HttpsURLConnection;', 'import java.net.HttpURLConnection;');
    change(java, 'HttpsURLConnection', 'HttpURLConnection');
    return;
  }
  const conf = json('src-tauri/tauri.conf.json');
  conf.version = old;
  if (!process.env.TAURI_UPDATER_PUBLIC_KEY) throw Error('Public key missing');
  Object.assign(conf.plugins.updater, {
    pubkey: process.env.TAURI_UPDATER_PUBLIC_KEY,
    endpoints: [local + 'latest/download/latest.json'],
    dangerousInsecureTransportProtocol: true
  });
  change('src-tauri/src/lib.rs', origin, local);
  change('src-tauri/Cargo.toml', 'version = "' + version + '"', 'version = "' + old + '"');
  fs.writeFileSync('src-tauri/tauri.conf.json', JSON.stringify(conf));
}

async function test() {
  const meta = json('candidate/latest.json');
  const mobile = json('candidate/android.json');
  if (meta.version !== version || mobile.version !== version || mobile.versionCode !== versionCode(version))
    throw Error('Manifest does not match build');
  const resources = new Map();
  for (const entry of Object.values(meta.platforms)) {
    if (!entry.url.startsWith(origin + 'download/v' + version + '/')) throw Error('Unexpected origin');
    const path = entry.url.slice(origin.length);
    resources.set('/' + path, join('candidate', path.split('/').at(-1)));
    entry.url = local + path;
  }
  const apk = 'Final-Exam-Hub_v' + version + '_android.apk';
  resources.set('/download/v' + version + '/' + apk, join('candidate', apk));
  let checked = false, downloaded = false;
  const server = http.createServer((req, res) => {
    console.log('Native request', req.url);
    if (req.url === '/latest/download/' + (android ? 'android' : 'latest') + '.json') {
      checked = true;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(android ? mobile : meta));
    } else if (resources.has(req.url)) {
      const file = resources.get(req.url);
      res.setHeader('Content-Length', fs.statSync(file).size);
      res.on('finish', () => { downloaded = true; });
      fs.createReadStream(file).pipe(res);
    } else res.writeHead(404).end();
  });
  server.listen(18374, '127.0.0.1');
  try {
    if (android) await testAndroid();
    else await testDesktop();
    if (!checked || !downloaded) throw Error('Updater did not fetch both manifest and binary');
    console.log('Verified installed upgrade', old, '->', version);
  } finally {
    server.close();
  }
}

async function testDesktop() {
  const folder = 'src-tauri/target/debug/bundle/';
  const programs = process.env.LOCALAPPDATA;
  let app;
  if (windows) {
    const nsis = folder + 'nsis/';
    exec(join(nsis, fs.readdirSync(nsis).find(x => x.endsWith('.exe'))), '/S');
    app = exec('powershell.exe', '-NoProfile', '-Command',
      `Get-ChildItem -LiteralPath $env:LOCALAPPDATA -Recurse -Filter final-exam-hub.exe -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName | ForEach-Object { [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($_)) };exit 0`);
    app = Buffer.from(app,'base64').toString();
    if (!app.startsWith(programs)) throw Error('NSIS installation missing');
  } else {
    app = folder + 'macos/期末自习室.app';
  }
  const installed = () => windows
    ? exec('powershell.exe','-NoProfile','-Command',`(Get-Item -LiteralPath '${app.replaceAll("'", "''")}').VersionInfo.ProductVersion`)
    : exec('/usr/libexec/PlistBuddy','-c','Print :CFBundleShortVersionString',app + '/Contents/Info.plist');
  const previous = installed();
  console.log('Baseline installed', previous);
  if (!previous.startsWith(old)) throw Error('Wrong baseline');
  const proc = spawn(windows ? app : app + '/Contents/MacOS/final-exam-hub', [], { stdio: 'inherit' });
  proc.unref();
  for (let i = 0; i < 90; i++) {
    await wait(2000);
    try { if (installed().startsWith(version)) return; } catch { /* installer replacing files */ }
  }
  throw Error('Installed version did not advance');
}

async function testAndroid() {
  console.log(adb('install', 'baseline.apk'));
  adb('reverse', 'tcp:18374', 'tcp:18374');
  adb('shell', 'appops', 'set', pkg, 'REQUEST_INSTALL_PACKAGES', 'allow');
  const info = () => adb('shell','dumpsys','package',pkg);
  const before = info();
  if (!before.includes('versionName=' + old)) throw Error('Wrong Android baseline');
  const uid = before.match(/(?:userId|appId)=(\d+)/)?.[1];
  adb('logcat','-c');
  adb('shell','am','start','-n',pkg + '/.MainActivity');
  for (let i=0; i<45; i++) {
    await wait(2000);
    const current = info();
    if (current.includes('versionName=' + version)) {
      if (!uid || !current.includes('Id=' + uid) || !current.includes('versionCode=' + versionCode(version)))
        throw Error('Package identity or version mismatch');
      return;
    }
    try {
      adb('shell','uiautomator','dump','/sdcard/window.xml');
      const xml = adb('shell','cat','/sdcard/window.xml');
      const button = xml.match(/<node [^>]*text="(?:Update|Install|UPDATE|INSTALL)"[^>]*package="(?:com\.android|com\.google\.android)\.packageinstaller"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
      if (button) {
        console.log('Confirming Android system update');
        const [,x,y,r,b] = button.map(Number);
        adb('shell','input','tap',String((x+r)>>1),String((y+b)>>1));
      }
      if (i % 10 === 4) console.log(xml.match(/text="[^"]+"/g)?.slice(-8));
    } catch { /* screen is changing */ }
  }
  console.log(adb('logcat','-d','-t','400').split('\n').filter(s => /ExamUpdater|Capacitor\/Console|AndroidRuntime/.test(s)).slice(-12));
  throw Error('Android installation did not complete');
}

if (process.argv[2] === 'prepare') prepare();
else await test();
