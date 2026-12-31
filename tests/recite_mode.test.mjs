import test from 'node:test';
import assert from 'node:assert/strict';

function createMemoryStorage() {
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

function createFakeHistory(initialHash = '#/subject/maogai/home') {
  const stack = [{ state: null, hash: initialHash }];
  let cursor = 0;
  return {
    location: {
      get hash() {
        return stack[cursor].hash;
      },
      set hash(v) {
        const next = String(v || '#/');
        if (stack[cursor].hash === next) return;
        stack.splice(cursor + 1);
        stack.push({ state: null, hash: next });
        cursor = stack.length - 1;
      }
    },
    history: {
      get length() {
        return stack.length;
      },
      get state() {
        return stack[cursor].state;
      },
      pushState(state, _title, url) {
        stack.splice(cursor + 1);
        stack.push({ state, hash: String(url || stack[cursor].hash) });
        cursor = stack.length - 1;
      },
      replaceState(state, _title, url) {
        stack[cursor] = { state, hash: String(url || stack[cursor].hash) };
      },
      back() {
        if (cursor > 0) cursor -= 1;
      }
    }
  };
}

function createTestDom() {
  const docListeners = new Map();
  const winListeners = new Map();

  function makeEl(id = '', tagName = 'DIV') {
    const listeners = new Map();
    const attrs = new Map();
    const classes = new Set();
    let html = '';
    const el = {
      id,
      tagName,
      hidden: false,
      disabled: false,
      value: '',
      textContent: '',
      dataset: {},
      scrollLeft: 0,
      offsetLeft: 0,
      clientWidth: 360,
      scrollTop: 0,
      style: {},
      classList: {
        add: (...c) => c.forEach((x) => classes.add(x)),
        remove: (...c) => c.forEach((x) => classes.delete(x)),
        toggle: (c, force) => {
          const on = force !== undefined ? Boolean(force) : !classes.has(c);
          if (on) classes.add(c);
          else classes.delete(c);
          return on;
        },
        contains: (c) => classes.has(c)
      },
      setAttribute: (k, v) => attrs.set(k, String(v)),
      getAttribute: (k) => attrs.get(k) ?? null,
      addEventListener: (ev, fn) => {
        if (!listeners.has(ev)) listeners.set(ev, []);
        listeners.get(ev).push(fn);
      },
      removeEventListener: (ev, fn) => {
        const arr = listeners.get(ev) || [];
        listeners.set(ev, arr.filter((f) => f !== fn));
      },
      click() {
        for (const fn of listeners.get('click') || []) fn({ currentTarget: el, target: el, preventDefault() {} });
      },
      scrollIntoView() {},
      closest() {
        return null;
      },
      _children: new Map(),
      _allBySelector: new Map(),
      get innerHTML() {
        return html;
      },
      set innerHTML(val) {
        html = String(val || '');
        el._children.clear();
        el._allBySelector.clear();

        const tagMatches = [...html.matchAll(/<([a-z]+)\b([^>]*)>/gi)];
        for (const m of tagMatches) {
          const idMatch = m[2].match(/\bid="([^"]+)"/);
          if (idMatch) {
            const child = makeEl(idMatch[1], m[1].toUpperCase());
            if (/\bhidden\b/.test(m[2])) child.hidden = true;
            if (/\bdisabled\b/.test(m[2])) child.disabled = true;
            const ariaPressed = m[2].match(/\baria-pressed="([^"]+)"/);
            if (ariaPressed) child.setAttribute('aria-pressed', ariaPressed[1]);
            el._children.set(`#${idMatch[1]}`, child);
          }
        }

        const collectAttr = (attrName, datasetKey) => {
          const re = new RegExp(`\\b${attrName}="([^"]+)"`, 'g');
          const matches = [...html.matchAll(re)];
          if (matches.length) {
            el._allBySelector.set(
              `[${attrName}]`,
              matches.map((m) => {
                const b = makeEl('', 'BUTTON');
                b.dataset[datasetKey] = m[1];
                return b;
              })
            );
          }
        };

        collectAttr('data-opt', 'opt');
        collectAttr('data-next-q', 'nextQ');
        collectAttr('data-jump-q', 'jumpQ');
        collectAttr('data-tab', 'tab');
        collectAttr('data-ch-recite', 'chRecite');
        collectAttr('data-recite-star', 'reciteStar');
        collectAttr('data-recite-jump', 'reciteJump');
        collectAttr('data-recite-quiz', 'reciteQuiz');
      },
      querySelector(sel) {
        return el._children.get(sel) || null;
      },
      querySelectorAll(sel) {
        return el._allBySelector.get(sel) || [];
      }
    };
    return el;
  }

  const doc = {
    visibilityState: 'visible',
    activeElement: null,
    fullscreenElement: null,
    body: { classList: { toggle() {}, remove() {}, add() {} } },
    documentElement: { dataset: { colorMode: 'light' }, style: { setProperty() {}, removeProperty() {} } },
    addEventListener(ev, fn) {
      if (!docListeners.has(ev)) docListeners.set(ev, []);
      docListeners.get(ev).push(fn);
    },
    removeEventListener(ev, fn) {
      const arr = docListeners.get(ev) || [];
      docListeners.set(ev, arr.filter((f) => f !== fn));
    },
    dispatchKeyDown(key, mods = {}) {
      let prevented = false;
      const ev = {
        key,
        ctrlKey: Boolean(mods.ctrlKey),
        metaKey: Boolean(mods.metaKey),
        altKey: Boolean(mods.altKey),
        shiftKey: Boolean(mods.shiftKey),
        preventDefault() {
          prevented = true;
        }
      };
      for (const fn of docListeners.get('keydown') || []) fn(ev);
      return prevented;
    },
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
    getElementById() {
      return null;
    }
  };

  const win = {
    scrollY: 0,
    scrollTo() {},
    printCalls: 0,
    print() {
      win.printCalls += 1;
    },
    addEventListener(ev, fn) {
      if (!winListeners.has(ev)) winListeners.set(ev, []);
      winListeners.get(ev).push(fn);
    },
    removeEventListener(ev, fn) {
      const arr = winListeners.get(ev) || [];
      winListeners.set(ev, arr.filter((f) => f !== fn));
    }
  };

  return { makeEl, document: doc, window: win };
}

function buildMockSubject() {
  const mockMeta = {
    id: 'maogai',
    name: '毛泽东思想和中国特色社会主义理论体系概论',
    shortName: '毛概',
    collegeId: 'ai-low-altitude',
    gradeId: 'sophomore',
    badge: '毛'
  };
  const longMaogaiAns =
    '【教材原文解析】（2023版教材第2–3页）1938年，毛泽东在党的六届六中全会上作了《论新阶段》的报告，首次明确提出“马克思主义中国化”的重大命题，这一历史性命题开启了马克思主义基本原理同中国具体实际相结合的新阶段，具有极其深远的理论指导意义与实践价值，是全党思想统一的重要里程碑。毛泽东深刻指出，离开中国特点来谈马克思主义，只是抽象的空洞的马克思主义，因此必须使马克思主义在中国具体化，使之在其每一表现中带着必须有的中国的特性，按照中国的特点去应用它，成为全党亟待了解并亟须解决的问题。党的七大进一步把毛泽东思想确立为党的指导思想并写入党章，标志着马克思主义中国化实现了第一次历史性飞跃。' +
    '\n【错项排雷】B项1948年完整概括新民主主义革命总路线（教材第45页），提出无产阶级领导的、人民大众的、反对帝国主义、封建主义和官僚资本主义的革命；C项1958年提出社会主义建设总路线（教材第112页）；D项1968年与题干史实完全不符，属于典型年份干扰项。' +
    '\n【顺口溜】一九三八六中全，论新阶段报告现，中国化命题首提出，基本原理结合真。';

  const mockData = {
    meta: { types: ['单选题', '多选题', '判断题', '填空题', '简答题'] },
    chapters: [{ ch: 0, code: '导论', title: '马克思主义中国化时代化的历史进程与理论成果' }],
    questions: [
      {
        id: 'q-single',
        ch: 0,
        chCode: '导论',
        t: '单选题',
        q: '首次提出“马克思主义中国化”命题的会议是？',
        o: ['六届六中全会', '中共七大', '遵义会议', '八七会议'],
        a: ['A'],
        ans: longMaogaiAns,
        key: '1938年、六届六中全会'
      },
      {
        id: 'q-multi',
        ch: 0,
        chCode: '导论',
        t: '多选题',
        q: '毛泽东思想活的灵魂包括？',
        o: ['实事求是', '群众路线', '独立自主', '武装斗争'],
        a: ['A', 'B', 'C'],
        ans: '实事求是、群众路线、独立自主是毛泽东思想活的灵魂。',
        key: '实事求是、群众路线、独立自主'
      },
      {
        id: 'q-judge',
        ch: 0,
        chCode: '导论',
        t: '判断题',
        q: '马克思主义中国化时代化实现了三次历史性飞跃。',
        a: ['对'],
        ans: '教材明确指出马克思主义中国化时代化实现了三次历史性飞跃。'
      },
      {
        id: 'q-fill',
        ch: 0,
        chCode: '导论',
        t: '填空题',
        q: '马克思主义中国化时代化的核心方法是 ____ 与 ____。',
        a: ['实事求是', '两个结合'],
        ans: '坚持实事求是与两个结合。'
      },
      {
        id: 'q-sub',
        ch: 0,
        chCode: '导论',
        t: '简答题',
        q: '简述马克思主义中国化时代化的科学内涵。',
        ans: '就是立足中国国情和时代特点，坚持把马克思主义基本原理同中国具体实际相结合、同中华优秀传统文化相结合。',
        key: '两个结合、中国具体实际、中华优秀传统文化'
      }
    ],
    examples: [],
    cards: [
      {
        id: 'fc-1',
        cat: '导论核心考点',
        ask: '马克思主义中国化命题首次提出的时间与会议？',
        back: '1938 年，中共六届六中全会，《论新阶段》。',
        tip: '口诀：一九三八六中全'
      }
    ]
  };
  return { mockMeta, mockData };
}

async function withMockBrowserEnv(fn) {
  const prevLS = globalThis.localStorage;
  const prevSS = globalThis.sessionStorage;
  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  const prevHist = globalThis.history;
  const prevLoc = globalThis.location;
  const prevRAF = globalThis.requestAnimationFrame;

  const ls = createMemoryStorage();
  const ss = createMemoryStorage();
  const dom = createTestDom();
  const nav = createFakeHistory('#/subject/maogai/home');

  globalThis.localStorage = ls;
  globalThis.sessionStorage = ss;
  globalThis.document = dom.document;
  globalThis.window = dom.window;
  globalThis.history = nav.history;
  globalThis.location = nav.location;
  globalThis.requestAnimationFrame = (cb) => cb();

  try {
    return await fn({ ls, ss, dom, nav });
  } finally {
    globalThis.localStorage = prevLS;
    globalThis.sessionStorage = prevSS;
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
    globalThis.history = prevHist;
    globalThis.location = prevLoc;
    globalThis.requestAnimationFrame = prevRAF;
  }
}

test('Recite mode displays answers immediately across all question types & flashcards without polluting stats or logging SKIPPED', async () => {
  await withMockBrowserEnv(async ({ dom }) => {
    const { createSubjectController } = await import('../src/views/subjectApp.js');
    const { loadStudyEvents } = await import('../src/core/studyEvents.js');
    const { loadSubjectDB } = await import('../src/core/storage.js');

    const root = dom.makeEl('root', 'MAIN');
    const navEl = dom.makeEl('nav', 'NAV');
    const notices = [];
    const { mockMeta, mockData } = buildMockSubject();

    const controller = createSubjectController({
      root,
      navEl,
      meta: mockMeta,
      data: mockData,
      initialTab: 'home',
      onNotify: (m) => notices.push(m),
      onOpenSync: () => {},
      onLaunchQuick5: () => {}
    });

    controller.mount();

    // Launch directly from home hero "背诵模式" button
    const startReciteBtn = root.querySelector('#btnStartReciteAll');
    assert.ok(startReciteBtn, 'home view must expose #btnStartReciteAll');
    startReciteBtn.click();

    // Q1 (Single-choice): answer highlighted, structured explanation expanded (open), no submit button
    assert.equal(root.querySelector('#btnModeRecite')?.getAttribute('aria-pressed'), 'true');
    assert.ok(root.innerHTML.includes('背诵模式'));
    assert.ok(root.innerHTML.includes('class="pick pass"'), 'single-choice correct option must be highlighted directly');
    assert.ok(root.innerHTML.includes('标准答案：</b>A'), 'standard answer must be shown directly');
    assert.ok(root.innerHTML.includes('<details class="expMoreDetails" open>'), 'long structured explanation must expand in recite mode');
    assert.equal(root.querySelector('#btnReveal'), null, 'submit button must not appear in recite mode');
    assert.equal(root.querySelector('#btnDirectReveal'), null, 'direct reveal button must not appear in recite mode');

    // Move to Q2 (Multi-choice) via next button
    root.querySelectorAll('[data-next-q]')[0].click();
    assert.ok(root.innerHTML.includes('多选题 · 共 3 个正确选项'));
    assert.ok(root.innerHTML.includes('标准答案：</b>ABC'));

    // Move to Q3 (Judge) via keyboard ArrowRight
    dom.document.dispatchKeyDown('ArrowRight');
    assert.ok(root.innerHTML.includes('正确（对）'));
    assert.ok(root.innerHTML.includes('✓ 正确（对）'));

    // Move to Q4 (Fill) -> displays reciteFillList instead of empty inputs
    dom.document.dispatchKeyDown('Enter');
    assert.ok(root.innerHTML.includes('reciteFillList'), 'fill question must show reciteFillList directly');
    assert.ok(root.innerHTML.includes('实事求是') && root.innerHTML.includes('两个结合'));
    assert.equal(root.innerHTML.includes('data-fill-idx='), false, 'fill inputs should not render in recite mode');

    // Move to Q5 (Subjective) -> hides blank textarea and shows reference answer directly
    dom.document.dispatchKeyDown(' ');
    assert.equal(root.querySelector('#subDraftArea'), null, 'subjective textarea should be hidden in recite mode');
    assert.ok(root.innerHTML.includes('立足中国国情和时代特点'));

    // Verify ZERO fake stats / ZERO skipped / ZERO revealed_only events were recorded!
    assert.equal(loadStudyEvents().length, 0, 'recite browsing must never emit study events or SKIPPED');
    const dbAfter = loadSubjectDB('maogai');
    assert.equal(Object.keys(dbAfter.stats || {}).length, 0, 'recite browsing must never mutate mastery stats');

    // Advance past last question -> lands on truthful recite summary with self-test CTA
    root.querySelectorAll('[data-next-q]')[0].click();
    assert.ok(root.innerHTML.includes('本轮背诵浏览 5 题'), 'summary should show truthful recite count');
    assert.ok(root.querySelector('#btnSumSelfTest'), 'recite summary must offer self-test CTA');

    // Clicking self-test CTA switches cleanly back to quiz mode with answers hidden
    root.querySelector('#btnSumSelfTest').click();
    assert.equal(root.querySelector('#btnModeQuiz')?.getAttribute('aria-pressed'), 'true');
    assert.ok(root.querySelector('#btnReveal'), 'quiz mode must show submit button');
    assert.equal(root.innerHTML.includes('标准答案：</b>A'), false, 'answers must be hidden in quiz mode');

    controller.destroy();
  });
});

test('Recite mode supports unified full-list layout (全览通背), compact toggle, star filter & jumping to quiz', async () => {
  await withMockBrowserEnv(async ({ dom }) => {
    const { createSubjectController } = await import('../src/views/subjectApp.js');
    const { loadActiveSession } = await import('../src/core/studySession.js');

    const root = dom.makeEl('root', 'MAIN');
    const navEl = dom.makeEl('nav', 'NAV');
    const { mockMeta, mockData } = buildMockSubject();

    const controller = createSubjectController({
      root,
      navEl,
      meta: mockMeta,
      data: mockData,
      initialTab: 'home',
      launchOptions: {
        queueIds: ['q-single', 'q-multi', 'q-fill', 'q-sub', 'fc-1'],
        startIdx: 0,
        reciteMode: true,
        taskTitle: '毛概 · 混合背诵'
      },
      onNotify: () => {},
      onOpenSync: () => {},
      onLaunchQuick5: () => {}
    });

    controller.mount();

    // Switch to 全览通背 (unified all-questions list)
    root.querySelector('#btnReciteAll').click();
    assert.equal(root.querySelector('#btnReciteAll')?.getAttribute('aria-pressed'), 'true');
    assert.ok(root.innerHTML.includes('isReciteAll'));
    // All 5 items (including flashcard) are displayed uniformly with answers!
    assert.ok(root.innerHTML.includes('首次提出“马克思主义中国化”命题的会议是？'));
    assert.ok(root.innerHTML.includes('毛泽东思想活的灵魂包括？'));
    assert.ok(root.innerHTML.includes('实事求是') && root.innerHTML.includes('两个结合'));
    assert.ok(root.innerHTML.includes('简述马克思主义中国化时代化的科学内涵。'));
    assert.ok(root.innerHTML.includes('1938 年，中共六届六中全会'), 'flashcard back must be shown in full-list recite');

    // Persisted active session reflects reciteMode + reciteLayout='all' + all 5 recitedIds
    const saved = loadActiveSession();
    assert.equal(saved.reciteMode, true);
    assert.equal(saved.reciteLayout, 'all');
    assert.equal(saved.recitedIds.length, 5);

    // Compact toggle hides objective explanation text while keeping standard answers & subjective answer
    root.querySelector('#btnReciteCompact').click();
    assert.ok(root.innerHTML.includes('reciteAllList isCompact'));
    assert.equal(root.innerHTML.includes('B项1948年完整概括'), false, 'compact mode should hide objective explanation');
    assert.ok(root.innerHTML.includes('立足中国国情和时代特点'), 'compact mode must still show subjective answer');

    // Star Q1 and filter by starred only
    root.querySelectorAll('[data-recite-star]')[0].click();
    root.querySelector('#btnReciteOnlyStarred').click();
    assert.ok(root.innerHTML.includes('共 1 题'));
    assert.ok(root.innerHTML.includes('首次提出“马克思主义中国化”命题的会议是？'));
    assert.equal(root.innerHTML.includes('毛泽东思想活的灵魂包括？'), false);

    // Unstar Q1 while filter is active -> empty state shows #btnReciteResetFilter -> clicking restores full list
    root.querySelectorAll('[data-recite-star]')[0].click();
    assert.ok(root.querySelector('#btnReciteResetFilter'), 'empty starred filter should show reset filter button');
    root.querySelector('#btnReciteResetFilter').click();
    const quizBtns = root.querySelectorAll('[data-recite-quiz]');
    assert.ok(quizBtns.length >= 2);
    quizBtns[1].click();
    assert.equal(root.querySelector('#btnModeQuiz')?.getAttribute('aria-pressed'), 'true');
    assert.ok(root.innerHTML.includes('第 2 题'));
    assert.ok(root.querySelector('#btnReveal'));

    controller.destroy();
  });
});

test('Recite mode is strictly blocked in closed-book retention and short remediation, and works from chapter/error entries', async () => {
  await withMockBrowserEnv(async ({ dom }) => {
    const { createSubjectController } = await import('../src/views/subjectApp.js');
    const { loadSubjectDB, saveSubjectDB } = await import('../src/core/storage.js');

    const root = dom.makeEl('root', 'MAIN');
    const navEl = dom.makeEl('nav', 'NAV');
    const { mockMeta, mockData } = buildMockSubject();

    // 1. Closed-book retention MUST block reciteMode (both launchOption and keyboard 'R')
    const retCtrl = createSubjectController({
      root,
      navEl,
      meta: mockMeta,
      data: mockData,
      initialTab: 'home',
      launchOptions: {
        queueIds: ['q-single', 'q-multi'],
        startIdx: 0,
        isRetention: true,
        reciteMode: true
      },
      onNotify: () => {},
      onOpenSync: () => {},
      onLaunchQuick5: () => {}
    });
    retCtrl.mount();
    assert.equal(root.querySelector('#btnModeRecite'), null, 'closed-book retention must NOT show recite switch');
    assert.ok(root.querySelector('#btnReveal'), 'retention must remain in quiz mode');
    dom.document.dispatchKeyDown('r');
    assert.ok(root.querySelector('#btnReveal'), 'pressing R in retention must NOT enable recite mode');
    retCtrl.destroy();

    // 2. Short remediation MUST also block reciteMode
    const remCtrl = createSubjectController({
      root,
      navEl,
      meta: mockMeta,
      data: mockData,
      initialTab: 'home',
      launchOptions: {
        queueIds: ['q-single'],
        startIdx: 0,
        isRemediation: true,
        reciteMode: true
      },
      onNotify: () => {},
      onOpenSync: () => {},
      onLaunchQuick5: () => {}
    });
    remCtrl.mount();
    assert.equal(root.querySelector('#btnModeRecite'), null, 'remediation must NOT show recite switch');
    remCtrl.destroy();

    // 3. Chapter card "背本章" & Errors view "背诵 X 题" launch directly into recite mode
    const db = loadSubjectDB('maogai');
    db.stats['q-single'] = { tries: 1, errors: 1, streak: 0, due: Date.now() };
    saveSubjectDB('maogai', db);

    const ctrl = createSubjectController({
      root,
      navEl,
      meta: mockMeta,
      data: mockData,
      initialTab: 'home',
      onNotify: () => {},
      onOpenSync: () => {},
      onLaunchQuick5: () => {}
    });
    ctrl.mount();

    const chReciteBtn = root.querySelectorAll('[data-ch-recite]')[0];
    assert.ok(chReciteBtn, 'chapter card must expose [data-ch-recite]');
    chReciteBtn.click();
    assert.equal(root.querySelector('#btnModeRecite')?.getAttribute('aria-pressed'), 'true');

    // Exit to errors tab and verify #btnReciteErr launches recite mode
    ctrl.exitPractice({ notifyUser: false });
    const errTab = navEl.querySelectorAll('[data-tab]').find((b) => b.dataset.tab === 'errors');
    errTab.click();
    const errReciteBtn = root.querySelector('#btnReciteErr');
    assert.ok(errReciteBtn, 'errors view must expose #btnReciteErr');
    errReciteBtn.click();
    assert.equal(root.querySelector('#btnModeRecite')?.getAttribute('aria-pressed'), 'true');

    ctrl.destroy();
  });
});
