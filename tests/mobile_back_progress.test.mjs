import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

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
      store.set(k, String(v));
    },
    removeItem(k) {
      store.delete(k);
    },
    clear() {
      store.clear();
    }
  };
}

function createFakeHistory(initialHash = '#/college/ai-low-altitude') {
  const stack = [{ state: null, hash: initialHash }];
  let cursor = 0;
  let onNavigate = null;

  const loc = {
    get hash() {
      return stack[cursor].hash;
    },
    set hash(v) {
      const next = String(v || '#/');
      if (stack[cursor].hash === next) return;
      stack.splice(cursor + 1);
      stack.push({ state: null, hash: next });
      cursor = stack.length - 1;
      onNavigate?.(next);
    }
  };

  const hist = {
    get length() {
      return stack.length;
    },
    get state() {
      return stack[cursor].state;
    },
    pushState(state, _title, url) {
      stack.splice(cursor + 1);
      stack.push({ state, hash: String(url || loc.hash) });
      cursor = stack.length - 1;
    },
    replaceState(state, _title, url) {
      stack[cursor] = { state, hash: String(url || loc.hash) };
    },
    back() {
      if (cursor > 0) {
        cursor -= 1;
        onNavigate?.(stack[cursor].hash);
      }
    },
    forward() {
      if (cursor < stack.length - 1) {
        cursor += 1;
        onNavigate?.(stack[cursor].hash);
      }
    },
    _dump() {
      return { cursor, entries: stack.map((e) => e.hash) };
    },
    _setOnNavigate(fn) {
      onNavigate = fn;
    }
  };

  return { location: loc, history: hist };
}

function createSimpleDom() {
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
      dispatchInput(val) {
        el.value = val;
        for (const fn of listeners.get('input') || []) fn({ currentTarget: el, target: el, preventDefault() {} });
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
            el._children.set(`#${idMatch[1]}`, child);
          }
        }
        const optMatches = [...html.matchAll(/data-opt="([^"]+)"/g)];
        if (optMatches.length) {
          el._allBySelector.set(
            '[data-opt]',
            optMatches.map((m) => {
              const b = makeEl('', 'BUTTON');
              b.dataset.opt = m[1];
              return b;
            })
          );
        }
        if (html.includes('data-next-q=')) {
          el._allBySelector.set('[data-next-q]', [makeEl('', 'BUTTON')]);
        }
        const tabMatches = [...html.matchAll(/data-tab="([^"]+)"/g)];
        if (tabMatches.length) {
          el._allBySelector.set(
            '[data-tab]',
            tabMatches.map((m) => {
              const b = makeEl('', 'BUTTON');
              b.dataset.tab = m[1];
              return b;
            })
          );
        }
        const pickMatches = [...html.matchAll(/data-pick-type="([^"]+)"/g)];
        if (pickMatches.length) {
          el._allBySelector.set(
            '[data-pick-type]',
            pickMatches.map((m) => {
              const b = makeEl('', 'BUTTON');
              b.dataset.pickType = m[1];
              return b;
            })
          );
        }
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
    documentElement: { dataset: { colorMode: 'light' }, style: { setProperty() {}, removeProperty() {} } },
    addEventListener(ev, fn) {
      if (!docListeners.has(ev)) docListeners.set(ev, []);
      docListeners.get(ev).push(fn);
    },
    removeEventListener(ev, fn) {
      const arr = docListeners.get(ev) || [];
      docListeners.set(ev, arr.filter((f) => f !== fn));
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

test('Per-queue session checkpoints survive switching queues and clear only on completion/restart', async () => {
  globalThis.localStorage = createMemoryStorage();
  const {
    createSessionRecord,
    saveActiveSession,
    findSavedQueueSession,
    clearActiveSession,
    clearSavedQueueSession,
    hasSessionProgress
  } = await import('../src/core/studySession.js');

  const singleQueue = ['q1', 'q2', 'q3', 'q4'];
  const multiQueue = ['m1', 'm2', 'm3'];
  const singleKey = 'types:maogai:单选题:ch=-1:src=all:q=';
  const multiKey = 'types:maogai:多选题:ch=-1:src=all:q=';

  const s1 = createSessionRecord({
    subjectId: 'maogai',
    queue: singleQueue,
    idx: 2,
    queueKey: singleKey,
    originTab: 'types',
    taskTitle: '毛概 · 单选题 · 顺序刷'
  });
  s1.resolvedSlots = {
    '0:q1': { shown: true, result: true, draft: ['A'] },
    '1:q2': { shown: true, result: false, draft: ['B'] }
  };
  s1.ledger.answered = 2;
  saveActiveSession(s1);

  // User switches to 多选题 and answers 1 question -> ACTIVE_SESSION_KEY changes, but 单选题 checkpoint stays!
  const s2 = createSessionRecord({
    subjectId: 'maogai',
    queue: multiQueue,
    idx: 1,
    queueKey: multiKey,
    originTab: 'types',
    taskTitle: '毛概 · 多选题 · 顺序刷'
  });
  s2.resolvedSlots = { '0:m1': { shown: true, result: true, draft: ['A', 'B'] } };
  s2.ledger.answered = 1;
  saveActiveSession(s2);

  const restoredSingle = findSavedQueueSession('maogai', { queueKey: singleKey, queue: singleQueue });
  assert.ok(restoredSingle, '单选题 checkpoint must survive after brushing another queue');
  assert.equal(hasSessionProgress(restoredSingle), true);
  assert.equal(restoredSingle.idx, 2);
  assert.equal(restoredSingle.resolvedSlots['0:q1'].result, true);

  // Finishing 多选题 clears only 多选题 checkpoint, keeping 单选题 intact
  clearActiveSession({ subjectId: 'maogai', queueKey: multiKey, queueFingerprint: s2.queueFingerprint });
  assert.equal(findSavedQueueSession('maogai', { queueKey: multiKey, queue: multiQueue }), null);
  assert.ok(findSavedQueueSession('maogai', { queueKey: singleKey, queue: singleQueue }));

  // Explicit restart clears 单选题 checkpoint
  clearSavedQueueSession('maogai', { queueKey: singleKey, queue: singleQueue });
  assert.equal(findSavedQueueSession('maogai', { queueKey: singleKey, queue: singleQueue }), null);
});

test('Mobile back from 分类题型汇总 -> 单选题 -> 顺序刷当前结果 returns one level without losing progress', async () => {
  const prevLS = globalThis.localStorage;
  const prevSS = globalThis.sessionStorage;
  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  const prevHist = globalThis.history;
  const prevLoc = globalThis.location;
  const prevRAF = globalThis.requestAnimationFrame;

  const ls = createMemoryStorage();
  const ss = createMemoryStorage();
  const dom = createSimpleDom();
  const nav = createFakeHistory('#/college/ai-low-altitude');

  globalThis.localStorage = ls;
  globalThis.sessionStorage = ss;
  globalThis.document = dom.document;
  globalThis.window = dom.window;
  globalThis.history = nav.history;
  globalThis.location = nav.location;
  globalThis.requestAnimationFrame = (cb) => cb();

  try {
    const { createSubjectController } = await import('../src/views/subjectApp.js');
    const root = dom.makeEl('root', 'MAIN');
    const navEl = dom.makeEl('nav', 'NAV');
    const notices = [];
    const practiceStates = [];

    const mockMeta = {
      id: 'maogai',
      name: '毛泽东思想和中国特色社会主义理论体系概论',
      shortName: '毛概',
      collegeId: 'ai-low-altitude',
      badge: '毛'
    };
    const mockData = {
      meta: { types: ['单选题', '多选题'], tabLabels: { types: '题型汇总' } },
      chapters: [{ ch: 0, code: '导论', title: '导论' }],
      questions: [
        { id: 'c0-s1', ch: 0, chCode: '导论', t: '单选题', q: '[单选题] 题目1', o: ['选项A', '选项B'], a: ['A'], ans: '解析1' },
        { id: 'c0-s2', ch: 0, chCode: '导论', t: '单选题', q: '[单选题] 题目2', o: ['选项A', '选项B'], a: ['B'], ans: '解析2' },
        { id: 'c0-s3', ch: 0, chCode: '导论', t: '单选题', q: '[单选题] 题目3', o: ['选项A', '选项B'], a: ['A'], ans: '解析3' },
        { id: 'c0-m1', ch: 0, chCode: '导论', t: '多选题', q: '[多选题] 题目4', o: ['选项A', '选项B'], a: ['A', 'B'], ans: '解析4' }
      ],
      examples: [],
      cards: []
    };

    nav.location.hash = '#/subject/maogai';

    const controller = createSubjectController({
      root,
      navEl,
      meta: mockMeta,
      data: mockData,
      initialTab: 'overview',
      onNotify: (m) => notices.push(m),
      onOpenSync: () => {},
      onLaunchQuick5: () => {},
      onPracticeStateChange: (st) => practiceStates.push(st)
    });

    nav.history._setOnNavigate((hash) => {
      const [pathPart, queryPart = ''] = hash.split('?');
      const m = pathPart.match(/^#\/subject\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?/i);
      if (m && m[1] === 'maogai') {
        controller.syncRoute(m[2] || 'overview', new URLSearchParams(queryPart));
      }
    });

    controller.mount();
    assert.deepEqual(nav.history._dump().entries, ['#/college/ai-low-altitude', '#/subject/maogai/overview']);

    // 1. Tap "题型汇总" tab -> pushes history entry
    const typesTabBtn = navEl.querySelectorAll('[data-tab]').find((b) => b.dataset.tab === 'types');
    assert.ok(typesTabBtn);
    typesTabBtn.click();
    assert.equal(nav.location.hash, '#/subject/maogai/types');
    assert.deepEqual(nav.history._dump().entries, [
      '#/college/ai-low-altitude',
      '#/subject/maogai/overview',
      '#/subject/maogai/types'
    ]);
    assert.ok(root.innerHTML.includes('顺序刷当前结果 →'));
    // Restart button exists in DOM (hidden when no progress yet) so live search toggling works
    assert.equal(root.querySelector('#btnRestartFiltered')?.hidden, true);

    // 2. Tap "顺序刷当前结果 →" -> pushes practice history entry
    root.querySelector('#btnStartFiltered').click();
    assert.equal(nav.location.hash, '#/subject/maogai/types?mode=practice');
    assert.equal(controller.isInPractice(), true);
    assert.equal(practiceStates.at(-1).inPractice, true);
    assert.equal(nav.history.state?.fehPushedPractice, true);
    assert.equal(nav.history.state?.fehQueueKey, 'types:maogai:单选题:ch=-1:src=all:q=');

    // 3. Answer Q1 correctly, move to Q2, and pick a draft option 'A' on Q2 without submitting
    root.querySelectorAll('[data-opt]').find((b) => b.dataset.opt === 'A').click();
    root.querySelector('#btnReveal').click();
    root.querySelectorAll('[data-next-q]')[0].click();
    assert.ok(root.innerHTML.includes('第 2 题'), 'should now be on question 2');
    root.querySelectorAll('[data-opt]').find((b) => b.dataset.opt === 'A').click();

    // 4. Simulate mobile swipe-back / browser Back -> MUST return to 题型汇总 (NOT exit subject!)
    nav.history.back();
    assert.equal(nav.location.hash, '#/subject/maogai/types');
    assert.equal(controller.isInPractice(), false);
    assert.ok(root.innerHTML.includes('继续顺序刷（第 2/3 题）→'), 'types view must expose resume button with saved progress');
    assert.equal(root.querySelector('#btnRestartFiltered')?.hidden, false);

    // 4b. Typing a search keyword hides restart button; clearing search restores it dynamically
    root.querySelector('#typeSearch').dispatchInput('题目1');
    assert.equal(root.querySelector('#btnRestartFiltered').hidden, true);
    root.querySelector('#typeSearch').dispatchInput('');
    assert.equal(root.querySelector('#btnRestartFiltered').hidden, false);

    // 5. Re-clicking primary button resumes at Q2 with Q1 answered & Q2 draft preserved!
    root.querySelector('#btnStartFiltered').click();
    assert.equal(nav.location.hash, '#/subject/maogai/types?mode=practice');
    assert.ok(root.innerHTML.includes('第 2 题'), 'must resume on question 2, not reset to question 1');
    assert.ok(root.innerHTML.includes('已答 1 / 3'), 'must keep answer sheet progress (1 answered)');
    assert.ok(root.innerHTML.includes('class="pick sel"'), 'must preserve unsubmitted draft selection on Q2');

    // 6. Tapping in-app exitPractice pops history cleanly without duplicate entries
    controller.exitPractice({ notifyUser: true });
    assert.equal(nav.location.hash, '#/subject/maogai/types');
    assert.equal(controller.isInPractice(), false);

    // 7. Mobile back again goes to overview (NOT back into practice, NOT jumping straight out of subject!)
    nav.history.back();
    assert.equal(nav.location.hash, '#/subject/maogai/overview');

    // 8. Browser forward twice goes back to types -> then practice (auto-resuming exact queue!)
    nav.history.forward();
    assert.equal(nav.location.hash, '#/subject/maogai/types');
    nav.history.forward();
    assert.equal(nav.location.hash, '#/subject/maogai/types?mode=practice');
    assert.equal(controller.isInPractice(), true);
    assert.ok(root.innerHTML.includes('第 2 题'));

    // 9. Entering summary via finish early and exiting back pops history cleanly (no duplicate #/subject/maogai/types!)
    root.querySelector('#btnFinishEarly').click();
    assert.equal(nav.location.hash, '#/subject/maogai/types?mode=summary');
    assert.equal(nav.history.state?.fehPushedPractice, true, 'summary should preserve fehPushedPractice so exit pops cleanly');
    controller.exitPractice({ notifyUser: false });
    assert.equal(nav.location.hash, '#/subject/maogai/types');
    assert.deepEqual(nav.history._dump().entries.slice(0, nav.history._dump().cursor + 1), [
      '#/college/ai-low-altitude',
      '#/subject/maogai/overview',
      '#/subject/maogai/types'
    ]);

    controller.destroy();
  } finally {
    globalThis.localStorage = prevLS;
    globalThis.sessionStorage = prevSS;
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
    globalThis.history = prevHist;
    globalThis.location = prevLoc;
    globalThis.requestAnimationFrame = prevRAF;
  }
});

test('main.js listens to popstate & hashchange, reuses activeController within same subject, and lets header back exit practice', () => {
  const mainSrc = fs.readFileSync(path.resolve('src/main.js'), 'utf8');
  assert.ok(mainSrc.includes("window.addEventListener('popstate', handleBrowserNavigation)"));
  assert.ok(mainSrc.includes("window.addEventListener('hashchange', handleBrowserNavigation)"));
  assert.ok(mainSrc.includes('activeController.syncRoute?.(route.tab, route.params'));
  assert.ok(mainSrc.includes('activeController.exitPractice?.({ notifyUser: true })'));
});
