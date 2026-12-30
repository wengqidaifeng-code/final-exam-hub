/**
 * Real Isolated Browser E2E Verification Suite for v5 Coach Round-2 (A - F + Mobile).
 * Uses local Microsoft Edge/Chrome Headless via native Node WebSocket CDP (zero extra deps).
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
  : path.join(os.tmpdir(), 'feh-v5-r2-screenshots');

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
  throw new Error('No Chromium/Edge executable found.');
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
    try { this.ws?.close(); } catch {}
  }
}

async function launchBrowser() {
  const exe = findBrowserExe();
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'feh-e2e-r2-'));
  const port = 9400 + Math.floor(Math.random() * 400);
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
      try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {}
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
  if (!fs.existsSync(DIST_DIR)) throw new Error('dist/ not found. Run npm run build first.');
  const { server, baseUrl } = await startStaticServer(DIST_DIR);
  const { client, dispose } = await launchBrowser();
  const screenshots = [];

  try {
    /* ==================== R2-E2E-A: All-correct 15/15 -> Day 2 & Day 3 ==================== */
    await client.setViewport(1366, 860, false);
    await resetBrowserState(client, baseUrl, '2026-12-28T10:00:00+08:00');
    await client.goto(`${baseUrl}/#/college/ai-low-altitude`);
    await client.waitFor(`document.querySelector('[data-start-task*="maogai"]')`);

    await client.click(`[data-start-task*="maogai"]`);
    await client.waitFor(`document.querySelector('.pick[data-opt]')`);
    const mgQueueA = await client.evalJs(`JSON.parse(localStorage.getItem('feh-active-session-v3')).queue`);
    const maogaiJson = await client.evalJs(`fetch('./data/subjects/maogai.json').then(r => r.json())`);
    const qMap = new Map(maogaiJson.questions.map((q) => [q.id, q]));

    for (let i = 0; i < mgQueueA.length; i++) {
      const q = qMap.get(mgQueueA[i]);
      for (const opt of q.a || ['A']) await client.click(`.pick[data-opt="${opt}"]`);
      await client.click(`#btnReveal`);
      await client.click(`[data-next-q]`);
      await client.sleep(50);
    }
    await client.waitFor(`document.querySelector('#btnSumHome')`);

    // Day 2 (2026-12-29 10:30): all-correct must NOT say 错题
    await client.installFakeClock('2026-12-29T10:30:00+08:00');
    await client.goto(`${baseUrl}/#/college/ai-low-altitude`);
    await client.reload();
    await client.waitFor(`document.querySelector('[data-coach-kind="retention"]')`);
    const day2Headline = await client.evalJs(`document.querySelector('.coachContext')?.innerText || ''`);
    assert.equal(day2Headline.includes('错题'), false, `R2-E2E-A Day 2 must NOT say 错题: ${day2Headline}`);
    screenshots.push(await client.screenshot('r2_a_day2_all_correct.png'));

    // Day 3 (2026-12-30 10:30, absent on 12-29): must show 2026-12-28, NOT 昨天
    await client.installFakeClock('2026-12-30T10:30:00+08:00');
    await client.goto(`${baseUrl}/#/college/ai-low-altitude`);
    await client.reload();
    await client.waitFor(`document.querySelector('[data-coach-kind="retention"]')`);
    const day3Headline = await client.evalJs(`document.querySelector('.coachContext')?.innerText || ''`);
    assert.equal(day3Headline.includes('昨天') || day3Headline.includes('昨日'), false, `R2-E2E-A Day 3 must NOT say 昨天: ${day3Headline}`);
    assert.ok(day3Headline.includes('2026-12-28'), `R2-E2E-A Day 3 must show 2026-12-28: ${day3Headline}`);
    screenshots.push(await client.screenshot('r2_a_day3_date_exact.png'));
    console.log(`✔ R2-E2E-A: Day2="${day2Headline}" | Day3="${day3Headline}"`);

    /* ==================== R2-E2E-B: Hint history survives collapse & records hint_correct ==================== */
    await resetBrowserState(client, baseUrl, '2026-12-28T10:00:00+08:00');
    await client.goto(`${baseUrl}/#/college/ai-low-altitude`);
    await client.waitFor(`document.querySelector('[data-start-task*="maogai"]')`);
    await client.click(`[data-start-task*="maogai"]`);
    await client.waitFor(`document.querySelector('.pick[data-opt]')`);

    // Answer 3 consecutive wrong in Maogai -> exit -> short remediation
    const mgQueueB = await client.evalJs(`JSON.parse(localStorage.getItem('feh-active-session-v3')).queue`);
    for (let i = 0; i < 3; i++) {
      const q = qMap.get(mgQueueB[i]);
      const wOpt = ['A', 'B', 'C', 'D'].find((o) => !(q.a || []).includes(o)) || 'D';
      await client.click(`.pick[data-opt="${wOpt}"]`);
      await client.click(`#btnReveal`);
      await client.click(`[data-next-q]`);
      await client.sleep(60);
    }
    await client.click(`#btnFinishEarly`);
    await client.waitFor(`document.querySelector('#btnSumHome')`);
    await client.click(`#btnSumHome`);
    await client.waitFor(`document.querySelector('[data-coach-kind="short_remediation"]')`);
    await client.click(`#btnStartTopTask`);
    await client.waitFor(`document.querySelector('#btnToggleRemHint')`);

    // Open hint -> verify no answer leak -> collapse hint -> answer right -> must be hint_correct!
    const remQ0Id = await client.evalJs(`JSON.parse(localStorage.getItem('feh-active-session-v3')).queue[0]`);
    const remQ0 = qMap.get(remQ0Id);
    await client.click(`#btnToggleRemHint`);
    const hintText = await client.evalJs(`document.querySelector('.coachMinimalHint')?.innerText || ''`);
    const ansOptText = remQ0.o?.['ABCDEFGH'.indexOf(remQ0.a?.[0] || 'A')] || '';
    if (ansOptText.length >= 2) {
      assert.equal(hintText.includes(ansOptText), false, `Hint leaked answer "${ansOptText}": ${hintText}`);
    }
    // Collapse hint
    await client.click(`#btnToggleRemHint`);
    const hintBadge = await client.evalJs(`document.body.innerText.includes('已用提示')`);
    assert.equal(hintBadge, true, 'Collapsed hint must keep 已用提示 badge');

    // Submit right answer on Q1 of remediation, skip Q2
    for (const opt of remQ0.a || ['A']) await client.click(`.pick[data-opt="${opt}"]`);
    await client.click(`#btnReveal`);
    await client.click(`[data-next-q]`);
    await client.click(`[data-next-q]`);
    await client.waitFor(`document.querySelector('.summaryBreakdownStrip')`);

    const bEvents = await client.evalJs(`JSON.parse(localStorage.getItem('feh-study-events-v3') || '[]').filter(e => e.isRemediation && e.itemId === ${JSON.stringify(remQ0Id)})`);
    assert.equal(bEvents[0]?.outcome, 'hint_correct', `Expected hint_correct after collapsed hint, got ${bEvents[0]?.outcome}`);
    assert.equal(bEvents[0]?.usedHint, true);
    const bSumText = await client.evalJs(`document.querySelector('.summaryBreakdownStrip').innerText`);
    assert.ok(bSumText.includes('独立答对 0') && bSumText.includes('用提示 1'), `Settlement must show 独立答对 0 & 用提示 1: ${bSumText}`);
    screenshots.push(await client.screenshot('r2_b_hint_collapsed_settlement.png'));
    console.log(`✔ R2-E2E-B: outcome=${bEvents[0].outcome}, usedHint=${bEvents[0].usedHint}, strip="${bSumText.replace(/\s+/g, ' ')}"`);

    /* ==================== R2-E2E-C: 2/2 Failed Remediation + #btnRemTryAgain reachable ==================== */
    await resetBrowserState(client, baseUrl, '2026-12-28T10:00:00+08:00');
    await client.goto(`${baseUrl}/#/college/ai-low-altitude`);
    await client.waitFor(`document.querySelector('[data-start-task*="maogai"]')`);
    await client.click(`[data-start-task*="maogai"]`);
    await client.waitFor(`document.querySelector('.pick[data-opt]')`);

    const mgQueueC = await client.evalJs(`JSON.parse(localStorage.getItem('feh-active-session-v3')).queue`);
    for (let i = 0; i < 3; i++) {
      const q = qMap.get(mgQueueC[i]);
      const wOpt = ['A', 'B', 'C', 'D'].find((o) => !(q.a || []).includes(o)) || 'D';
      await client.click(`.pick[data-opt="${wOpt}"]`);
      await client.click(`#btnReveal`);
      await client.click(`[data-next-q]`);
      await client.sleep(60);
    }
    await client.click(`#btnFinishEarly`);
    await client.waitFor(`document.querySelector('#btnSumHome')`);
    await client.click(`#btnSumHome`);
    await client.waitFor(`document.querySelector('[data-coach-kind="short_remediation"]')`);
    await client.click(`#btnStartTopTask`);
    await client.waitFor(`document.querySelector('.coachGuideCard')`);

    const remQueueC = await client.evalJs(`JSON.parse(localStorage.getItem('feh-active-session-v3')).queue`);
    let tryAgainReachable = false;
    for (let i = 0; i < remQueueC.length; i++) {
      const q = qMap.get(remQueueC[i]);
      const wOpt = ['A', 'B', 'C', 'D'].find((o) => !(q.a || []).includes(o)) || 'D';
      await client.click(`.pick[data-opt="${wOpt}"]`);
      await client.click(`#btnReveal`);
      if (i === 0) {
        tryAgainReachable = await client.evalJs(`Boolean(document.querySelector('#btnRemTryAgain'))`);
      }
      await client.click(`[data-next-q]`);
      await client.sleep(80);
    }
    assert.equal(tryAgainReachable, true, '#btnRemTryAgain MUST be reachable after 1st remediation failure');
    await client.waitFor(`document.querySelector('.summaryHero h1')`);
    const cHeadline = await client.evalJs(`document.querySelector('.summaryHero h1').innerText`);
    assert.equal(cHeadline.includes('已订正 2 题'), false, `Failed 2/2 remediation must NOT say 已订正 2 题: ${cHeadline}`);
    assert.ok(cHeadline.includes('尝试 2') && cHeadline.includes('改对 0') && cHeadline.includes('仍卡住 2'), `Expected 尝试 2/改对 0/仍卡住 2: ${cHeadline}`);
    const coachStateC = await client.evalJs(`JSON.parse(localStorage.getItem('feh-coach-state-v5'))`);
    const remRec = Object.values(coachStateC.remediatedOffers || {})[0];
    assert.deepEqual(remRec.fixedIds, [], 'fixedIds must be empty when 2/2 failed');
    assert.equal(remRec.stillStuckIds.length, 2, 'stillStuckIds must contain both failed items');
    screenshots.push(await client.screenshot('r2_c_failed_remediation_settlement.png'));
    console.log(`✔ R2-E2E-C: tryAgainReachable=${tryAgainReachable}, headline="${cHeadline}", fixedIds=[], stillStuck=2`);

    /* ==================== R2-E2E-D: "这章我已经会了" on Unit 2 + 一键补弱 launches real drill ==================== */
    await resetBrowserState(client, baseUrl, '2026-12-28T10:00:00+08:00');
    await client.goto(`${baseUrl}/#/college/ai-low-altitude`);
    await client.waitFor(`document.querySelector('#btnStartTopTask')`);

    // Seed a Unit 2 (ch=1) english-translation pending task as top task in today's plan
    await client.evalJs(`(async () => {
      const et = await fetch('./data/subjects/english-translation.json').then(r => r.json());
      const u2 = et.questions.filter(q => q.ch === 1).slice(0, 4);
      const plan = JSON.parse(localStorage.getItem('feh-daily-plan-v3:ai-low-altitude'));
      plan.tasks.unshift({
        id: 'task-et-unit2',
        stage: 'new_study',
        stageLabel: '新题推进',
        subjectId: 'english-translation',
        subjectName: '英汉互译',
        title: '英汉互译 · Unit 2（4 题）',
        reason: '测试 Unit 2',
        priority: 999,
        estMinutes: 6,
        targetCount: u2.length,
        doneCount: 0,
        completedIds: [],
        queueIds: u2.map(q => q.id),
        status: 'pending'
      });
      localStorage.setItem('feh-daily-plan-v3:ai-low-altitude', JSON.stringify(plan));
      return true;
    })()`);
    await client.reload();
    await client.waitFor(`document.querySelector('#btnClaimMastered')`);
    await client.click('[aria-controls="coachAdjust"]');
    await client.click('#btnClaimMastered');
    await client.waitFor(`document.querySelector('#btnDiagSubmit')`);

    // Submit diagnostic immediately (all skipped/unanswered -> weakQuestionIds populated)
    await client.click(`#btnDiagSubmit`);
    // If subjective selfcheck appears, confirm it
    await client.sleep(200);
    const hasSelfCheck = await client.evalJs(`Boolean(document.querySelector('#btnConfirmSelfCheck'))`);
    if (hasSelfCheck) await client.click(`#btnConfirmSelfCheck`);

    await client.waitFor(`document.querySelector('#btnDiagDrillAllWeak')`);
    const diagHeader = await client.evalJs(`document.querySelector('#diagnosticDialog h2')?.innerText || ''`);
    assert.ok(diagHeader.includes('Unit 2'), `Diagnostic MUST target Unit 2, NOT Unit 1! Got: ${diagHeader}`);
    screenshots.push(await client.screenshot('r2_d_unit2_diagnostic_report.png'));

    // Click 一键补弱 -> must launch real practice session (NOT just overview!)
    await client.click(`#btnDiagDrillAllWeak`);
    await client.waitFor(`document.querySelector('.practiceWorkarea')`);
    const drillSess = await client.evalJs(`JSON.parse(localStorage.getItem('feh-active-session-v3'))`);
    assert.equal(drillSess.subjectId, 'english-translation');
    assert.equal(drillSess.mode, 'diagnostic_remediation');
    assert.ok(drillSess.queue.length >= 1, 'Diagnostic remediation must launch real question queue');
    console.log(`✔ R2-E2E-D: diagHeader="${diagHeader}", launched queue=${drillSess.queue.length} items`);

    /* ==================== R2-E2E-F: "从现在起还有 5 分钟" decrements to 3 min after 120s ==================== */
    await resetBrowserState(client, baseUrl, '2026-12-28T10:00:00+08:00');
    await client.goto(`${baseUrl}/#/college/ai-low-altitude`);
    await client.waitFor(`document.querySelector('#btnApplyTodayBudget')`);

    await client.click('[aria-controls="coachTime"]');
    // Open budget details, set "从现在起还有" = 5 min, click apply
    await client.evalJs(`(() => {
      document.querySelector('#selTodayBudgetMode').value = 'remaining';
      document.querySelector('#inpTodayBudgetMin').value = '5';
      document.querySelector('#btnApplyTodayBudget').click();
      return true;
    })()`);
    await client.sleep(300);

    // Seed a 120s study attempt right after setting budget
    await client.evalJs(`(() => {
      const evs = JSON.parse(localStorage.getItem('feh-study-events-v3') || '[]');
      const now = Date.now() + 120000;
      evs.push({
        id: 'ev-f-120s',
        type: 'attempt',
        dateKey: '2026-12-28',
        ts: now,
        subjectId: 'maogai',
        itemId: 'q1',
        itemType: 'question',
        outcome: 'independent_correct',
        ok: true,
        independent: true,
        durationSec: 120,
        countedInFocusTimer: false
      });
      localStorage.setItem('feh-study-events-v3', JSON.stringify(evs));
      const sums = JSON.parse(localStorage.getItem('feh-daily-summaries-v3') || '{}');
      sums['2026-12-28'] = sums['2026-12-28'] || { dateKey: '2026-12-28', effectiveSec: 0, staySec: 0, answered: 0, subjectSec: {}, subjectAnswered: {} };
      sums['2026-12-28'].effectiveSec = 120;
      sums['2026-12-28'].answered = 1;
      sums['2026-12-28'].subjectSec.maogai = 120;
      sums['2026-12-28'].subjectAnswered.maogai = 1;
      localStorage.setItem('feh-daily-summaries-v3', JSON.stringify(sums));
      return true;
    })()`);
    await client.reload();
    await client.waitFor(`document.querySelector('.coachBudgetNums')`);
    await client.click('[aria-controls="coachTime"]');
    const budgetText = await client.evalJs(`document.querySelector('.coachBudgetNums').innerText`);
    assert.ok(budgetText.includes('3 / '), `After 120s, remainingAvailableMin must show 3 / ..., got: ${budgetText}`);
    screenshots.push(await client.screenshot('r2_f_budget_decremented_3min.png'));
    console.log(`✔ R2-E2E-F: budgetNums="${budgetText.replace(/\s+/g, ' ')}"`);

    /* ==================== R2-E2E-Mobile: 390x844 folded "调整今天" & zero overflow ==================== */
    await client.setViewport(390, 844, true);
    await client.reload();
    await client.waitFor(`document.querySelector('#coachAdjust')`);
    const mobCheck = await client.evalJs(`({
      adjustOpen: document.querySelector('#coachAdjust').getClientRects().length > 0,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    })`);
    assert.equal(mobCheck.adjustOpen, false, 'On mobile 390px, 调整今天 should start collapsed');
    assert.ok(mobCheck.overflow <= 1, `Mobile 390px overflow: ${mobCheck.overflow}`);
    screenshots.push(await client.screenshot('r2_mobile_390_folded_adjust.png'));
    console.log(`✔ R2-E2E-Mobile: adjustOpen=${mobCheck.adjustOpen}, overflow=${mobCheck.overflow}px`);

    assert.deepEqual(client.pageErrors, [], `Uncaught page errors: ${client.pageErrors.join(' | ')}`);
    console.log('\nALL ROUND-2 BROWSER E2E CASES PASSED (6/6)');
    console.log('SCREENSHOTS:', JSON.stringify(screenshots, null, 2));
  } finally {
    await dispose();
    server.close();
  }
}

runAll().catch((err) => {
  console.error('ROUND-2 E2E FAILED:', err);
  process.exit(1);
});
