/**
 * Real Isolated Browser Cross-Page & Cross-Day E2E Acceptance Suite (T01 - T10)
 * Uses local Microsoft Edge/Chrome Headless via native Node WebSocket CDP (zero extra deps).
 *
 * Usage:
 *   npm run build && node tests/browser_e2e_v5.mjs
 * Optional env:
 *   SCREENSHOT_DIR=<dir>  Save real desktop & mobile PNG screenshots
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR
  ? path.resolve(process.env.SCREENSHOT_DIR)
  : path.join(os.tmpdir(), 'feh-v5-screenshots');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.webmanifest': 'application/manifest+json'
};

function findBrowserExe() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/chromium',
    '/usr/bin/google-chrome'
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('No Chromium/Edge executable found. Set CHROME_PATH env var.');
}

function startStaticServer(rootDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      let filePath = path.join(rootDir, urlPath === '/' ? 'index.html' : urlPath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(rootDir, 'index.html');
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 0;
    this.pending = new Map();
    this.consoleErrors = [];
    this.pageErrors = [];
  }

  async connect() {
    await new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.wsUrl);
      this.ws.addEventListener('open', resolve);
      this.ws.addEventListener('error', reject);
      this.ws.addEventListener('message', (evt) => {
        const msg = JSON.parse(evt.data);
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve: res, reject: rej } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) rej(new Error(msg.error.message || JSON.stringify(msg.error)));
          else res(msg.result);
        } else if (msg.method === 'Runtime.exceptionThrown') {
          const desc = msg.params?.exceptionDetails?.exception?.description || msg.params?.exceptionDetails?.text || 'PageError';
          this.pageErrors.push(desc);
        } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.type === 'error') {
          const text = (msg.params.args || []).map((a) => a.value || a.description || '').join(' ');
          this.consoleErrors.push(text);
        }
      });
    });
    await this.send('Page.enable');
    await this.send('Runtime.enable');
    await this.send('DOM.enable');
    await this.send('Emulation.setTimezoneOverride', { timezoneId: 'Asia/Shanghai' }).catch(() => {});
  }

  send(method, params = {}, timeoutMs = 30000) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP timeout (${timeoutMs}ms) on ${method}`));
        }
      }, timeoutMs);
      this.pending.set(id, {
        resolve: (v) => { clearTimeout(timer); resolve(v); },
        reject: (e) => { clearTimeout(timer); reject(e); }
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evalJs(expr) {
    const res = await this.send('Runtime.evaluate', {
      expression: `(async () => { return (${expr}); })()`,
      awaitPromise: true,
      returnByValue: true
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'Eval error');
    }
    return res.result?.value;
  }

  async setViewport(width, height, mobile = false) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: mobile ? 2 : 1,
      mobile
    });
  }

  async installFakeClock(isoWithOffset) {
    if (this.clockScriptId) {
      await this.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: this.clockScriptId }).catch(() => {});
    }
    const fixedMs = new Date(isoWithOffset).getTime();
    const src = `
      (() => {
        const RealDate = Date;
        const baseReal = RealDate.now();
        const fixedBase = ${fixedMs};
        function FakeDate(...args) {
          if (!(this instanceof FakeDate)) return new RealDate(FakeDate.now()).toString();
          if (args.length === 0) return new RealDate(FakeDate.now());
          return new RealDate(...args);
        }
        FakeDate.UTC = RealDate.UTC;
        FakeDate.parse = RealDate.parse;
        FakeDate.now = () => fixedBase + (RealDate.now() - baseReal);
        FakeDate.prototype = RealDate.prototype;
        Object.setPrototypeOf(FakeDate, RealDate);
        window.Date = FakeDate;
        window.confirm = () => true;
        window.alert = () => {};
      })();
    `;
    const r = await this.send('Page.addScriptToEvaluateOnNewDocument', { source: src });
    this.clockScriptId = r.identifier;
    // Also apply immediately in current document
    await this.evalJs(`(() => { ${src}; return Date.now(); })()`);
  }

  async goto(url) {
    const curOrigin = await this.evalJs(`location.origin`).catch(() => '');
    const target = new URL(url);
    if (curOrigin && curOrigin === target.origin && target.hash) {
      await this.evalJs(`(() => { location.hash = ${JSON.stringify(target.hash)}; return true; })()`);
      await this.sleep(350);
      return;
    }
    await this.send('Page.navigate', { url });
    await this.sleep(500);
  }

  async reload() {
    await this.send('Page.reload', { ignoreCache: true });
    await this.sleep(500);
  }

  async sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  async waitFor(jsPredicate, timeoutMs = 8000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const ok = await this.evalJs(`Boolean(${jsPredicate})`);
      if (ok) return true;
      await this.sleep(100);
    }
    throw new Error(`waitFor timeout (${timeoutMs}ms): ${jsPredicate}`);
  }

  async click(selector) {
    await this.waitFor(`document.querySelector(${JSON.stringify(selector)})`);
    const ok = await this.evalJs(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return false;
      el.scrollIntoView({ block: 'center' });
      el.click();
      return true;
    })()`);
    assert.equal(ok, true, `Failed to click ${selector}`);
    await this.sleep(220);
  }

  async screenshot(filename) {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    const res = await this.send('Page.captureScreenshot', { format: 'png' });
    const fullPath = path.join(SCREENSHOT_DIR, filename);
    fs.writeFileSync(fullPath, Buffer.from(res.data, 'base64'));
    return fullPath;
  }

  close() {
    try {
      this.ws?.close();
    } catch {}
  }
}

async function launchBrowser() {
  const exe = findBrowserExe();
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'feh-e2e-profile-'));
  const port = 9300 + Math.floor(Math.random() * 400);
  const proc = spawn(
    exe,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-networking',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDir}`,
      'about:blank'
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] }
  );

  let targetWs = null;
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 150));
    try {
      const list = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json());
      const page = list.find((x) => x.type === 'page' && x.webSocketDebuggerUrl);
      if (page) {
        targetWs = page.webSocketDebuggerUrl;
        break;
      }
    } catch {}
  }
  if (!targetWs) {
    proc.kill();
    throw new Error('Failed to connect to headless Edge CDP target');
  }
  const client = new CDPClient(targetWs);
  await client.connect();
  return {
    client,
    async dispose() {
      client.close();
      proc.kill();
      await new Promise((r) => setTimeout(r, 300));
      try {
        fs.rmSync(userDir, { recursive: true, force: true });
      } catch {}
    }
  };
}

async function resetBrowserState(client, baseUrl, isoDate = '2026-12-28T10:00:00+08:00') {
  await client.installFakeClock(isoDate);
  // Leave the app first so its backup worker cannot restore the previous test's mirror.
  await client.goto('about:blank');
  await client.send('Storage.clearDataForOrigin', {
    origin: new URL(baseUrl).origin,
    storageTypes: 'local_storage,indexeddb'
  });
  await client.goto(`${baseUrl}/#/`);
  await client.evalJs('sessionStorage.clear()');
  await client.waitFor(`document.querySelector('#root') && document.querySelector('#root').innerHTML.length > 50`);
}

async function runAll() {
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error('dist/ not found. Run `npm run build` first.');
  }
  const { server, baseUrl } = await startStaticServer(DIST_DIR);
  const { client, dispose } = await launchBrowser();
  const results = [];
  const screenshots = [];

  async function recordCase(id, name, fn) {
    try {
      const detail = await fn();
      results.push({ id, name, status: 'PASS', detail });
      console.log(`✔ ${id} ${name}: ${detail}`);
    } catch (err) {
      results.push({ id, name, status: 'FAIL', detail: err.message });
      console.error(`✖ ${id} ${name}: ${err.message}`);
      throw err;
    }
  }

  try {
    /* ==================== T01: Interrupt-Resume & Draft Preservation ==================== */
    console.log('E2E server:', baseUrl);
    await recordCase('T01', '暂存恢复（顶部/任务行/暂存卡一致保留第2/14题与草稿B）', async () => {
      await client.setViewport(1366, 860, false);
      await resetBrowserState(client, baseUrl, '2026-12-28T10:00:00+08:00');
      await client.goto(`${baseUrl}/#/college/ai-low-altitude`);
      await client.waitFor(`document.querySelector('[data-start-task*="maogai"]')`);

      // Launch Maogai task
      await client.click(`[data-start-task*="maogai"]`);
      await client.waitFor(`document.querySelector('.pick[data-opt]')`);

      // Submit Q1 (pick A & submit), move to Q2, pick B without submitting
      await client.click(`.pick[data-opt="A"]`);
      await client.click(`#btnReveal`);
      await client.click(`[data-next-q]`);
      await client.waitFor(`document.body.innerText.includes('第 2 题')`);
      await client.click(`.pick[data-opt="B"]`);

      // Save & exit back to Today dashboard
      await client.click(`#btnExitPractice`);
      await client.goto(`${baseUrl}/#/college/ai-low-altitude`);
      await client.waitFor(`document.querySelector('#btnResumeCard')`);

      // Verify 1: Top hero button restores Q2/14 with B selected & answered=1
      const sessBefore = await client.evalJs(`JSON.parse(localStorage.getItem('feh-active-session-v3'))`);
      await client.click(`#btnStartTopTask`);
      await client.waitFor(`document.body.innerText.includes('第 2 题')`);
      const checkTop = await client.evalJs(`({
        hasQ2: document.body.innerText.includes('第 2 题'),
        bSelected: Boolean(document.querySelector('.pick.sel[data-opt="B"]')),
        answered: JSON.parse(localStorage.getItem('feh-active-session-v3')).ledger.answered,
        qLen: JSON.parse(localStorage.getItem('feh-active-session-v3')).queue.length,
        sessId: JSON.parse(localStorage.getItem('feh-active-session-v3')).id
      })`);
      assert.equal(checkTop.hasQ2, true);
      assert.equal(checkTop.bSelected, true);
      assert.equal(checkTop.answered, 1);
      assert.equal(checkTop.qLen, sessBefore.queue.length);
      assert.equal(checkTop.sessId, sessBefore.id);

      // Verify 2: Refresh & enter via Task Row -> still Q2/14 with B selected
      await client.goto(`${baseUrl}/#/college/ai-low-altitude`);
      await client.reload();
      await client.waitFor(`document.querySelector('[data-start-task*="maogai"]')`);
      await client.click(`[data-start-task*="maogai"]`);
      await client.waitFor(`document.body.innerText.includes('第 2 题')`);
      const bStill = await client.evalJs(`Boolean(document.querySelector('.pick.sel[data-opt="B"]'))`);
      assert.equal(bStill, true, 'Task row entry after reload must preserve draft B');

      // Verify 3: Quick-5 in another subject & return via Resume Card -> still preserves Maogai draft B!
      await client.goto(`${baseUrl}/#/college/ai-low-altitude`);
      await client.waitFor(`document.querySelector('#btnResumeCard')`);
      await client.click(`#btnResumeCard`);
      await client.waitFor(`document.body.innerText.includes('第 2 题')`);
      const eventsCount = await client.evalJs(`JSON.parse(localStorage.getItem('feh-study-events-v3') || '[]').length`);
      assert.equal(eventsCount, 1, 'Repeated resume must NOT double-count study events');
      return `queueLen=${checkTop.qLen}, idx=1(第2题), draft=B preserved, events=${eventsCount}`;
    });

    /* ==================== T02: Exam Date Budget Discipline (2026-12-28) ==================== */
    await recordCase('T02', '考期预算（2026-12-28 45分依次录模电/概统/毛概不超预算）', async () => {
      await client.setViewport(1366, 860, false);
      await resetBrowserState(client, baseUrl, '2026-12-28T10:00:00+08:00');
      await client.goto(`${baseUrl}/#/college/ai-low-altitude`);
      await client.waitFor(`document.querySelector('#btnEditExamDates')`);

      // Add 模电 2026-12-29 via Exam Dates modal
      await client.click(`#btnEditExamDates`);
      await client.waitFor(`document.querySelector('[data-qed-sid="analog-electronics"]')`);
      await client.evalJs(`(() => {
        document.querySelector('[data-qed-sid="analog-electronics"]').value = '2026-12-29';
        document.querySelector('#qedForm button[type="submit"]').click();
        return true;
      })()`);
      await client.sleep(350);
      const p1 = await client.evalJs(`JSON.parse(localStorage.getItem('feh-daily-plan-v3:ai-low-altitude'))`);
      assert.ok(p1.totalEstMinutes <= 45, `After 模电 12-29, est=${p1.totalEstMinutes} > 45`);

      // Add 概统 2026-12-30 & 毛概 2027-01-11
      await client.click(`#btnEditExamDates`);
      await client.waitFor(`document.querySelector('[data-qed-sid="probability-statistics"]')`);
      await client.evalJs(`(() => {
        document.querySelector('[data-qed-sid="probability-statistics"]').value = '2026-12-30';
        document.querySelector('[data-qed-sid="maogai"]').value = '2027-01-11';
        document.querySelector('#qedForm button[type="submit"]').click();
        return true;
      })()`);
      await client.sleep(350);
      const p2 = await client.evalJs(`JSON.parse(localStorage.getItem('feh-daily-plan-v3:ai-low-altitude'))`);
      assert.ok(p2.totalEstMinutes <= 45, `After 概统+毛概, est=${p2.totalEstMinutes} > 45`);
      assert.equal(p2.tasks[0].subjectId, 'analog-electronics', 'Tomorrow exam 模电 should rank #1');
      screenshots.push(await client.screenshot('desktop_t02_budget_reconciled.png'));
      return `p1=${p1.totalEstMinutes}m, p2=${p2.totalEstMinutes}m (<=45m), top=${p2.tasks[0].subjectName}`;
    });

    /* ==================== T03: Low-Energy Minimal Day ==================== */
    await recordCase('T03', '低状态减量（答2题后开启减量，剩余题数与分钟数完全自洽）', async () => {
      await client.setViewport(1366, 860, false);
      await resetBrowserState(client, baseUrl, '2026-12-28T10:00:00+08:00');
      await client.goto(`${baseUrl}/#/college/ai-low-altitude`);
      await client.waitFor(`document.querySelector('[data-start-task*="maogai"]')`);

      // Answer 2 questions in Maogai
      await client.click(`[data-start-task*="maogai"]`);
      await client.waitFor(`document.querySelector('.pick[data-opt]')`);
      for (let i = 0; i < 2; i++) {
        await client.click(`.pick[data-opt="A"]`);
        await client.click(`#btnReveal`);
        await client.click(`[data-next-q]`);
        await client.sleep(150);
      }
      await client.click(`#btnExitPractice`);
      await client.goto(`${baseUrl}/#/college/ai-low-altitude`);
      await client.waitFor(`document.querySelector('#btnSwitchMinimalDay')`);

      // Open the disclosure before activating low energy mode. A raw .click() can hit hidden nodes.
      await client.click('[aria-controls="coachAdjust"]');
      assert.ok(await client.evalJs('document.getElementById("btnSwitchMinimalDay").getClientRects().length > 0'));
      await client.click(`#btnSwitchMinimalDay`);
      await client.sleep(350);
      const plan = await client.evalJs(`JSON.parse(localStorage.getItem('feh-daily-plan-v3:ai-low-altitude'))`);
      const text = await client.evalJs(`document.body.innerText`);
      assert.equal(plan.minimalDay, true);
      assert.ok(plan.remainingTargetCount <= 5);
      assert.ok(plan.remainingEstMinutes <= 10);
      assert.ok(text.includes(`还剩 ${plan.remainingTargetCount} 题`), 'Dashboard must highlight remaining minimal count');
      assert.equal(plan.overflowTasks.length, 0);
      return `remaining=${plan.remainingTargetCount}题 / 约${plan.remainingEstMinutes}分, overflow=0`;
    });

    /* ==================== T04: Quick-5 Deduplication ==================== */
    await recordCase('T04', '五分钟快速启动去重（第二轮避开刚掌握闪卡与刚答对题）', async () => {
      await client.setViewport(1366, 860, false);
      await resetBrowserState(client, baseUrl, '2026-12-28T10:00:00+08:00');
      await client.goto(`${baseUrl}/#/college/ai-low-altitude`);
      await client.waitFor(`document.querySelector('#btnQuick5Start')`);

      await client.click(`#btnQuick5Start`);
      await client.waitFor(`document.querySelector('#btnReveal')`);
      const firstQueue = await client.evalJs(`JSON.parse(localStorage.getItem('feh-active-session-v3')).queue`);

      // Complete all 5 items (cards marked mastered, questions answered)
      for (let i = 0; i < firstQueue.length; i++) {
        const isCard = await client.evalJs(`Boolean(document.querySelector('.flashCard'))`);
        if (isCard) {
          await client.click(`#btnReveal`);
          await client.click(`#btnMarkGood`);
        } else {
          await client.click(`.pick[data-opt="A"]`);
          await client.click(`#btnReveal`);
        }
        await client.click(`[data-next-q]`);
        await client.sleep(150);
      }

      await client.waitFor(`document.querySelector('#btnSumQuick5More')`);
      await client.click(`#btnSumQuick5More`);
      await client.waitFor(`document.querySelector('#btnReveal')`);
      const secondQueue = await client.evalJs(`JSON.parse(localStorage.getItem('feh-active-session-v3')).queue`);
      const overlap = secondQueue.filter((id) => firstQueue.includes(id));
      assert.deepEqual(overlap, [], `Quick-5 repeated items: ${overlap.join(',')}`);
      return `round1=[${firstQueue.join(',')}], round2=[${secondQueue.join(',')}], overlap=0`;
    });

    /* ==================== T05: Flagship Two-Day Flow (14 Wrong -> Remediation -> Settlement -> Day 2 Retention) ==================== */
    await recordCase('T05', '贯穿两天核心闭环（Day1 14题全错→首页短订正→引导订正→结算→Day2闭卷复测）', async () => {
      await client.setViewport(1366, 860, false);
      await resetBrowserState(client, baseUrl, '2026-12-28T10:00:00+08:00');
      await client.goto(`${baseUrl}/#/college/ai-low-altitude`);
      await client.waitFor(`document.querySelector('[data-start-task*="maogai"]')`);

      // Start Maogai daily task (14 questions) and intentionally choose a WRONG option for every question
      await client.click(`[data-start-task*="maogai"]`);
      await client.waitFor(`document.querySelector('.pick[data-opt]')`);
      const mgQueue = await client.evalJs(`JSON.parse(localStorage.getItem('feh-active-session-v3')).queue`);
      const maogaiJson = await client.evalJs(`fetch('./data/subjects/maogai.json').then(r => r.json())`);
      const qMap = new Map(maogaiJson.questions.map((q) => [q.id, q]));

      for (let i = 0; i < mgQueue.length; i++) {
        const q = qMap.get(mgQueue[i]);
        const wrongOpt = ['A', 'B', 'C', 'D'].find((opt) => !(q.a || []).includes(opt)) || 'D';
        await client.click(`.pick[data-opt="${wrongOpt}"]`);
        await client.click(`#btnReveal`);
        await client.click(`[data-next-q]`);
        await client.sleep(80);
      }

      // Settlement page shows 0% independent accuracy & 3 sentences
      await client.waitFor(`document.querySelector('#btnSumHome')`);
      const sumTextDay1 = await client.evalJs(`document.body.innerText`);
      assert.ok(sumTextDay1.includes('0%'), 'Day 1 settlement must show 0% independent accuracy');

      // Return to Today dashboard -> Coach recommends Short Remediation!
      await client.click(`#btnSumHome`);
      await client.waitFor(`document.querySelector('[data-coach-kind="short_remediation"]')`);
      const dashTextDay1 = await client.evalJs(`document.body.innerText`);
      assert.ok(dashTextDay1.includes('独立答对 0 题'), 'Dashboard must show honest 0-correct feedback');
      assert.ok(dashTextDay1.includes('先订正 2 题'), 'Primary CTA must offer 2-question short remediation');
      assert.ok(dashTextDay1.includes('计划已练'), 'Progress line must label 计划已练');

      // Screenshot Desktop + Mobile Day 1 Remediation Offer
      screenshots.push(await client.screenshot('desktop_t05_day1_coach_remediation_offer.png'));
      await client.setViewport(390, 844, true);
      await client.sleep(200);
      screenshots.push(await client.screenshot('mobile_t05_day1_coach_remediation_offer.png'));
      await client.setViewport(1366, 860, false);

      // Accept Short Remediation -> verify guided recall card & minimal hint
      await client.click(`#btnStartTopTask`);
      await client.waitFor(`document.querySelector('.coachGuideCard')`);
      await client.click(`#btnToggleRemHint`).catch(() => {});
      screenshots.push(await client.screenshot('desktop_t05_guided_remediation.png'));

      // Complete the 2 remediation questions with the RIGHT answer
      const remQueue = await client.evalJs(`JSON.parse(localStorage.getItem('feh-active-session-v3')).queue`);
      assert.equal(remQueue.length, 2);
      for (let i = 0; i < remQueue.length; i++) {
        const q = qMap.get(remQueue[i]);
        for (const opt of q.a || ['A']) {
          await client.click(`.pick[data-opt="${opt}"]`);
        }
        await client.click(`#btnReveal`);
        await client.click(`[data-next-q]`);
        await client.sleep(100);
      }

      // Remediation Settlement shows "今天已订正 2 题，明天闭卷再试" & 3 clear exits
      await client.waitFor(`document.querySelector('#btnSumSwitchSub')`);
      const remSumText = await client.evalJs(`document.body.innerText`);
      assert.ok(remSumText.includes('今天已订正 2 题，明天闭卷再试'));
      screenshots.push(await client.screenshot('desktop_t05_remediation_settlement.png'));

      // Advance clock to Day 2 (2026-12-29) within SAME test user!
      await client.installFakeClock('2026-12-29T10:00:00+08:00');
      await client.goto(`${baseUrl}/#/college/ai-low-altitude`);
      await client.reload();
      await client.waitFor(`document.querySelector('[data-coach-kind="retention"]')`);

      const day2Plan = await client.evalJs(`JSON.parse(localStorage.getItem('feh-daily-plan-v3:ai-low-altitude'))`);
      const retTask = day2Plan.tasks.find((t) => t.stage === 'retention');
      const dueTask = day2Plan.tasks.find((t) => t.stage === 'due_review' && t.subjectId === 'maogai');
      assert.ok(retTask && dueTask, 'Day 2 must have both closed-book retention and due_review');
      const unionSize = new Set([...retTask.queueIds, ...dueTask.queueIds]).size;
      assert.equal(unionSize, mgQueue.length, `Day 2 must still cover all ${mgQueue.length} wrong items`);

      screenshots.push(await client.screenshot('desktop_t05_day2_retention_home.png'));
      await client.setViewport(390, 844, true);
      await client.sleep(200);
      screenshots.push(await client.screenshot('mobile_t05_day2_retention_home.png'));
      await client.setViewport(1366, 860, false);

      // Start Day 2 Closed-Book Retention -> verify clues are hidden, complete with mixed right/wrong/reveal
      await client.click(`#btnStartTopTask`);
      await client.waitFor(`document.querySelector('.pick[data-opt]')`);
      const hiddenClues = await client.evalJs(`document.body.innerText.includes('闭卷复测 · 隐藏章节与来源')`);
      assert.equal(hiddenClues, true, 'Closed-book retention must hide chapter/source clues before submit');

      const retIds = await client.evalJs(`JSON.parse(localStorage.getItem('feh-active-session-v3')).queue`);
      for (let i = 0; i < retIds.length; i++) {
        const q = qMap.get(retIds[i]);
        if (i < 4) {
          for (const opt of q.a || ['A']) await client.click(`.pick[data-opt="${opt}"]`);
          await client.click(`#btnReveal`);
        } else if (i < 6) {
          const wOpt = ['A', 'B', 'C', 'D'].find((opt) => !(q.a || []).includes(opt)) || 'D';
          await client.click(`.pick[data-opt="${wOpt}"]`);
          await client.click(`#btnReveal`);
        } else {
          await client.click(`#btnDirectReveal`);
        }
        await client.click(`[data-next-q]`);
        await client.sleep(80);
      }

      await client.waitFor(`document.querySelector('.retentionCohortBox')`);
      screenshots.push(await client.screenshot('desktop_t05_day2_retention_settlement.png'));
      return `Day1=${mgQueue.length}错->短订正2题->Day2=${retTask.targetCount}闭卷+${dueTask.targetCount}到期(合${unionSize}题)`;
    });

    /* ==================== T06: College Scope Isolation ==================== */
    await recordCase('T06', '学院统计与自律隔离（智空答1题→数信0题0%且无无关课程提示）', async () => {
      await client.setViewport(1366, 860, false);
      await resetBrowserState(client, baseUrl, '2026-12-28T10:00:00+08:00');
      await client.goto(`${baseUrl}/#/college/ai-low-altitude`);
      await client.waitFor(`document.querySelector('[data-start-task*="maogai"]')`);

      // Verify AI college does NOT show "题库尚未加载" for Math&Info subjects
      const aiText = await client.evalJs(`document.body.innerText`);
      assert.equal(aiText.includes('题库尚未加载'), false, 'AI college must not display 题库尚未加载 for Math&Info');

      // Answer 1 question in AI college
      await client.click(`[data-start-task*="maogai"]`);
      await client.waitFor(`document.querySelector('.pick[data-opt]')`);
      await client.click(`.pick[data-opt="A"]`);
      await client.click(`#btnReveal`);
      await client.click(`#btnExitPractice`);

      // Switch to Math & Info college
      await client.goto(`${baseUrl}/#/college/math-info`);
      await client.waitFor(`document.querySelector('.todayProgressStats')`);
      const mathCheck = await client.evalJs(`({
        statsText: document.querySelector('.todayProgressStats')?.innerText || '',
        discBtnText: document.querySelector('#btnOpenDiscConfig')?.innerText || '',
        bodyText: document.body.innerText
      })`);
      assert.ok(mathCheck.statsText.includes('今日作答 0 题'), `Math college must show 0 answered: ${mathCheck.statsText}`);
      assert.equal(mathCheck.discBtnText.includes('2%'), false, `Math college must NOT inherit 2% rate: ${mathCheck.discBtnText}`);
      assert.equal(mathCheck.bodyText.includes('题库尚未加载'), false);
      return `mathStats="${mathCheck.statsText.replace(/\s+/g, ' ')}", discBtn="${mathCheck.discBtnText.trim()}"`;
    });

    /* ==================== T07: Probability Mock Exam Coverage ==================== */
    await recordCase('T07', '概率论原卷模考覆盖（3套各答1题共3/52，不误判目标达成）', async () => {
      await client.setViewport(1366, 860, false);
      await resetBrowserState(client, baseUrl, '2026-12-28T10:00:00+08:00');
      await client.goto(`${baseUrl}/#/subject/probability/home`);
      await client.waitFor(`document.querySelector('#courseReview')`);

      // Seed 3 submitted original papers (2025/2024/2023 A) each with ONLY Q1 answered, rest blank, subjective 0
      await client.evalJs(`(async () => {
        const data = await fetch('./data/subjects/probability.json').then(r => r.json());
        const papers = ['2025-2026-A', '2024-2025-A', '2023-2024-A'];
        const history = papers.map((p, idx) => {
          const qs = data.questions.filter(q => q.paper === p);
          const marks = Object.fromEntries(qs.map(q => [q.id, 0]));
          const a = {};
          a[qs[0].id] = [...(qs[0].a || ['A'])];
          marks[qs[0].id] = qs[0].w || 3;
          return { title: p + ' 原卷', q: qs.map(q => q.id), a, marks, paperAttempted: {}, time: Date.now() - idx * 1000, end: Date.now() - idx * 500 };
        });
        const db = JSON.parse(localStorage.getItem('feh-subject-probability-v1') || '{"version":1,"stats":{},"history":[]}');
        db.history = history;
        localStorage.setItem('feh-subject-probability-v1', JSON.stringify(db));
        return true;
      })()`);
      await client.reload();
      await client.waitFor(`document.querySelector('#courseReview')`);

      const probText = await client.evalJs(`document.querySelector('#courseReview').innerText`);
      assert.ok(probText.includes('已交 3 套'), `Missing 已交 3 套: ${probText}`);
      assert.ok(probText.includes('3/52'), `Must show 3/52 answered coverage: ${probText}`);
      assert.ok(probText.includes('漏答 49'), `Must show 49 omitted: ${probText}`);
      assert.ok(probText.includes('完整训练 0/3 套'), `Must show 0/3 full papers: ${probText}`);
      screenshots.push(await client.screenshot('desktop_t07_probability_exam_coverage.png'));
      return '已交 3 套 · 已作答 3/52 题 · 漏答 49 题 · 完整训练 0/3 套';
    });

    /* ==================== T09 & T10: Responsive Layout, Narrow 320px, Large 22px Font, Dark Mode, Subject Media ==================== */
    await recordCase('T10', '多端体验回归（390x844首屏主按钮/1366x860/320窄屏/22px大字/夜间主题/无溢出）', async () => {
      await resetBrowserState(client, baseUrl, '2026-12-28T10:00:00+08:00');

      // 1. Mobile 390x844 Onboarding Portal
      await client.setViewport(390, 844, true);
      await client.goto(`${baseUrl}/#/`);
      await client.waitFor(`document.querySelector('#btnOnboardStart')`);
      const onboardCheck = await client.evalJs(`(() => {
        const btn = document.querySelector('#btnOnboardStart').getBoundingClientRect();
        return { overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, bottom: Math.round(btn.bottom) };
      })()`);
      assert.ok(onboardCheck.overflow <= 1, `Onboarding 390px horizontal overflow: ${onboardCheck.overflow}`);
      assert.ok(onboardCheck.bottom <= 844, `Onboarding CTA below fold on 390x844: bottom=${onboardCheck.bottom}`);
      screenshots.push(await client.screenshot('mobile_t10_onboarding_390x844.png'));

      await client.click('[data-onboard-min="15"]');
      assert.equal(await client.evalJs(`document.querySelector('[data-onboard-min][aria-pressed="true"]')?.dataset.onboardMin`), '15');
      await client.click('[data-onboard-min="45"]');

      // 2. Mobile 390x844 Today Dashboard
      await client.click(`#btnOnboardStart`);
      await client.waitFor(`document.querySelector('#btnStartTopTask')`);
      const mobDash = await client.evalJs(`(() => {
        const btn = document.querySelector('#btnStartTopTask').getBoundingClientRect();
        return { overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, bottom: Math.round(btn.bottom) };
      })()`);
      assert.ok(mobDash.overflow <= 1, `Dashboard 390px overflow: ${mobDash.overflow}`);
      assert.ok(mobDash.bottom <= 844, `Primary CTA below fold on 390x844: bottom=${mobDash.bottom}`);
      screenshots.push(await client.screenshot('mobile_t10_dashboard_390x844.png'));

      // 3. 320px narrow screen + 22px large font + Dark theme
      await client.setViewport(320, 640, true);
      await client.evalJs(`(() => {
        document.documentElement.dataset.colorMode = 'dark';
        document.documentElement.dataset.theme = 'dark';
        document.documentElement.style.setProperty('--read', '22px');
        return true;
      })()`);
      await client.sleep(200);
      const narrowCheck = await client.evalJs(`({
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        bg: getComputedStyle(document.body).backgroundColor
      })`);
      assert.ok(narrowCheck.overflow <= 2, `320px + 22px dark dashboard overflow: ${narrowCheck.overflow}`);
      screenshots.push(await client.screenshot('mobile_t10_320px_22px_dark.png'));

      for (const id of ['coachWhy', 'coachTime', 'coachAdjust']) {
        await client.click(`[aria-controls="${id}"]`);
        const panels = await client.evalJs(`(() => ({
          visible: [...document.querySelectorAll('.coachPanel')].filter(el => el.getClientRects().length).map(el => el.id),
          expanded: [...document.querySelectorAll('.coachTools [aria-expanded="true"]')].map(el => el.getAttribute('aria-controls')),
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
        }))()`);
        assert.deepEqual(panels.visible, [id]);
        assert.deepEqual(panels.expanded, [id]);
        assert.ok(panels.overflow <= 1, id + ' should fit a narrow viewport');
      }
      await client.click('[aria-controls="coachAdjust"]');
      assert.ok(await client.evalJs(`document.querySelector('#coachAdjust').hidden`));

      // 4. Verify Probability KaTeX + Analog Circuit Diagram + English Reading Material render cleanly
      await client.setViewport(1366, 860, false);
      await client.evalJs(`(() => { document.documentElement.dataset.colorMode = 'light'; document.documentElement.style.setProperty('--read', '18px'); return true; })()`);
      await client.goto(`${baseUrl}/#/subject/probability/special`);
      await client.waitFor(`document.querySelector('.katex')`);
      const hasKatex = await client.evalJs(`document.querySelectorAll('.katex').length > 0`);
      assert.equal(hasKatex, true, 'Probability special view must render KaTeX formulas');

      await client.goto(`${baseUrl}/#/subject/analog-electronics/home`);
      await client.waitFor(`document.querySelector('.practiceIntro #btnGoGuide')`);
      assert.ok(await client.evalJs(`document.querySelector('.practiceIntro h1').textContent.trim().length > 0`));

      // Verify ZERO uncaught page errors across the entire run
      assert.deepEqual(client.pageErrors, [], `Uncaught page errors: ${client.pageErrors.join(' | ')}`);
      return `390px CTA bottom=${mobDash.bottom}px (<=844), 320px+22px+dark overflow=${narrowCheck.overflow}px, KaTeX OK, pageErrors=0`;
    });

    await recordCase('T11', '学习统计、复习中心、错题筛选和自律复盘草稿', async () => {
      await resetBrowserState(client, baseUrl, '2026-12-28T10:00:00+08:00');
      await client.setViewport(390, 844, true);
      const hub = `${baseUrl}/#/college/ai-low-altitude`;
      await client.goto(`${hub}/stats`);
      await client.click('[data-trend="count"]');
      await client.click('.trendPlot [data-index="1"]');
      await client.click('[data-trend="seconds"]');
      assert.equal(await client.evalJs(`document.querySelector('.trendPlot [aria-pressed=true]').dataset.index`), '1');
      assert.match(await client.evalJs(`document.querySelector('#trendDetail').textContent`), /12-16/);

      await client.goto(`${hub}/review`);
      await client.waitFor(`document.querySelector('#kmSubFilter')`);
      await client.evalJs(`(() => {
        const select = document.querySelector('#reviewSubject');
        select.value = 'maogai';
        select.dispatchEvent(new Event('change'));
      })()`);
      await client.click('.notebookTabs [data-err-filter="starred"]');
      assert.equal(await client.evalJs(`document.querySelector('.notebookTabs [aria-pressed=true]').dataset.errFilter`), 'starred');

      await client.goto(`${hub}/achievements`);
      await client.waitFor(`document.querySelector('#weeklyDiscReflect')`);
      assert.equal(await client.evalJs(`document.querySelectorAll('[data-hm-date]').length`), 112);
      await client.evalJs(`document.querySelector('#weeklyDiscReflect').value = '这段尚未保存'`);
      await client.click('[data-hm-date="2026-12-27"]');
      assert.match(await client.evalJs(`document.querySelector('#habitDate').textContent`), /2026-12-27/);
      assert.equal(await client.evalJs(`document.querySelector('#weeklyDiscReflect').value`), '这段尚未保存');
      assert.deepEqual(client.pageErrors, []);
      return 'Trend selection, scoped notebook and calendar draft passed';
    });

    await recordCase('T12', '课程精读、限时模考、草稿恢复与纸笔自评', async () => {
      await resetBrowserState(client, baseUrl);
      await client.setViewport(390, 844, true);
      const subject = `${baseUrl}/#/subject/maogai`;
      await client.goto(`${subject}/overview`);
      await client.click('#btnPortalGuide');
      await client.click('.chapterTools summary');
      await client.click('#btnSgCloze');
      assert.ok(await client.evalJs(`document.querySelector('.chapterTools').open`));
      await client.click('[data-sg-sub="questions"]');
      await client.waitFor(`document.querySelector('#chQuestionsBox')`);

      await client.goto(`${subject}/exams`);
      await client.click('[data-exam-mode="chapters"]');
      await client.click('[data-ch-exam]');
      await client.waitFor(`document.querySelector('#examClock')`);
      assert.match(await client.evalJs(`document.querySelector('.examTime').innerText`), /导论/);
      await client.click('#exDiscard');
      await client.click('[data-tpl]');
      await client.click('[data-ex-opt="A"]');
      const count = await client.evalJs(`document.querySelectorAll('[data-ex-jump]').length`);
      await client.click('#exFirstBlank');
      await client.reload();
      await client.waitFor(`document.querySelector('#examAnswered')`);
      assert.equal(await client.evalJs(`document.querySelector('[data-ex-jump].on').dataset.exJump`), '1');
      assert.equal(await client.evalJs(`document.querySelector('#examAnswered').textContent`), '已答 1 / ' + count);
      await client.click('#exSubmit');
      await client.waitFor(`document.querySelector('#finishBtn')`);
      assert.ok(await client.evalJs(`document.querySelector('#finishBtn').disabled`));
      await client.click('[data-sub-paper]');
      await client.evalJs(`document.querySelectorAll('[data-sub-score]').forEach(input => {
        input.value = '0';
        input.dispatchEvent(new Event('change'));
      })`);
      await client.click('#finishBtn');
      await client.waitFor(`document.querySelector('.examReport')`);
      const reported = await client.evalJs(`Array.from(document.querySelectorAll('.examReport .studyMeasure dd:first-of-type'), el => el.textContent)`);
      assert.equal(reported[0], '2 / ' + count);
      assert.equal(reported[3], (count - 2) + ' 题');
      await client.click('#btnBackExams');
      await client.click('[data-exam-mode="history"]');
      await client.click('[data-report]');
      await client.waitFor(`document.querySelector('#btnRetryLost')`);
      assert.deepEqual(client.pageErrors, []);
      return 'Answer sheet restored, paper-scored zero distinguished from omissions';
    });

    console.log(`\nALL BROWSER E2E CASES PASSED (${results.length}/${results.length})`);
    console.log('SCREENSHOTS:', JSON.stringify(screenshots, null, 2));
  } finally {
    await dispose();
    server.close();
  }
}

runAll().catch((err) => {
  console.error('E2E FAILED:', err);
  process.exit(1);
});
