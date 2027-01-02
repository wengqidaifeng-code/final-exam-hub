import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  LOGICAL_WIDTH,
  DEFAULT_LOGICAL_HEIGHT,
  MAX_LOGICAL_HEIGHT,
  MAX_CANVAS_EDGE,
  MAX_CANVAS_PIXELS,
  makeNoteKey,
  isCalcHeavySubject,
  isScratchpadRecommended,
  isPrimaryBigQuestion,
  resolvePaperStyle,
  resolveInkColor,
  resolveStrokeWidth,
  detectTabletEnvironment,
  shouldAutoOpenScratchpad,
  loadScratchpadPrefs,
  saveScratchpadPrefs,
  loadScratchpadNote,
  saveScratchpadNote,
  deleteScratchpadNote,
  getScratchpadStorageStats,
  clearAllScratchpadNotes,
  hasSavedScratchpadSync,
  getSavedScratchpadStrokeCountSync,
  clearMemoryScratchpadCache,
  computeSafeBackingDimensions,
  classifyPointerAction,
  snapLineEndpoint,
  strokeIntersectsPoint,
  computeNoteContentBounds
} from '../src/core/scratchpadStore.js';
import { renderClozeAnswerHtml } from '../src/core/studyTools.js';

async function withMockLocalStorage(fn) {
  const map = new Map();
  const prev = globalThis.localStorage;
  globalThis.localStorage = {
    get length() {
      return map.size;
    },
    key(i) {
      return [...map.keys()][i] ?? null;
    },
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    }
  };
  clearMemoryScratchpadCache();
  try {
    return await fn(map);
  } finally {
    clearMemoryScratchpadCache();
    globalThis.localStorage = prev;
  }
}

test('Scratchpad heuristics: recommends and defaults paper styles appropriately for Analog Electronics & Probability', () => {
  assert.equal(isCalcHeavySubject('analog-electronics'), true);
  assert.equal(isCalcHeavySubject('analog-electronics-opto'), true);
  assert.equal(isCalcHeavySubject('probability'), true);
  assert.equal(isCalcHeavySubject('probability-statistics'), true);
  assert.equal(isCalcHeavySubject('signals-and-systems'), true);
  assert.equal(isCalcHeavySubject('maogai'), false);

  const aeBig = { id: 'ae-1', t: '电路分析题', q: '求静态工作点 Q 与 Au' };
  const probBig = { id: 'p-1', t: '计算与解答题', q: '求边缘概率密度' };
  const probFill = { id: 'p-2', t: '填空题', a: ['0.5'], q: '求方差' };
  const maogaiChoice = { id: 'm-1', t: '单选题', o: ['A', 'B'], a: ['A'], q: '单选' };

  assert.equal(isPrimaryBigQuestion('analog-electronics', aeBig), true);
  assert.equal(isPrimaryBigQuestion('probability', probBig), true);
  assert.equal(isPrimaryBigQuestion('probability', probFill), false);
  assert.equal(isScratchpadRecommended('probability', probFill), true);
  assert.equal(isScratchpadRecommended('maogai', maogaiChoice), false);

  // Analog Electronics & Signals default to engineering grid; Probability defaults to dot grid
  assert.equal(resolvePaperStyle('auto', 'analog-electronics'), 'grid');
  assert.equal(resolvePaperStyle('auto', 'analog-electronics-opto'), 'grid');
  assert.equal(resolvePaperStyle('auto', 'signals-and-systems'), 'grid');
  assert.equal(resolvePaperStyle('auto', 'probability'), 'dot');
  assert.equal(resolvePaperStyle('lined', 'analog-electronics'), 'lined');

  // Ink color adapts between light and dark themes
  assert.notEqual(resolveInkColor('ink', false), resolveInkColor('ink', true));
  assert.ok(resolveStrokeWidth('medium', 'highlighter') > resolveStrokeWidth('medium', 'pen'));
});

test('Scratchpad auto-open policy: opens automatically on iPad/tablet for big calc questions, respects explicit user toggles', async () => {
  await withMockLocalStorage(() => {
    const ipadEnv = {
      window: {
        innerWidth: 1180,
        innerHeight: 820,
        matchMedia: (q) => ({ matches: q.includes('coarse') })
      },
      navigator: {
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
        platform: 'MacIntel',
        maxTouchPoints: 5
      }
    };

    const desktopEnv = {
      window: {
        innerWidth: 1440,
        innerHeight: 900,
        matchMedia: () => ({ matches: false })
      },
      navigator: {
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        platform: 'Win32',
        maxTouchPoints: 0
      }
    };

    const androidTabletShortLandscapeEnv = {
      window: {
        innerWidth: 1024,
        innerHeight: 510,
        matchMedia: (q) => ({ matches: q.includes('coarse') })
      },
      navigator: {
        userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36',
        platform: 'Linux x86_64',
        maxTouchPoints: 10
      }
    };

    const phoneLandscapeEnv = {
      window: {
        innerWidth: 844,
        innerHeight: 390,
        matchMedia: (q) => ({ matches: q.includes('coarse') })
      },
      navigator: {
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148',
        platform: 'iPhone',
        maxTouchPoints: 5
      }
    };

    assert.equal(detectTabletEnvironment(ipadEnv).isTablet, true);
    assert.equal(detectTabletEnvironment(androidTabletShortLandscapeEnv).isTablet, true);
    assert.equal(detectTabletEnvironment(phoneLandscapeEnv).isTablet, false);
    assert.equal(detectTabletEnvironment(desktopEnv).isTablet, false);

    // Real Analog Electronics chapter 1 circuit problems (ae-hb-1 T1.5, ae-hb-3 习题 1.10)
    const aeHb1 = { id: 'ae-hb-1', t: '电路分析题', a: [], q: '（第1章自测题五 T1.5）电路如【图1】所示' };
    for (const subjectId of ['analog-electronics', 'analog-electronics-opto']) {
      const args = { subjectId, question: aeHb1, env: androidTabletShortLandscapeEnv };
      saveScratchpadPrefs({ mode: 'open' });
      assert.equal(shouldAutoOpenScratchpad(args), false);
      assert.equal(shouldAutoOpenScratchpad({ ...args, hasExistingNote: true }), false);
      saveScratchpadPrefs({ analogMode: 'open', mode: 'closed' });
      assert.equal(shouldAutoOpenScratchpad({ ...args, env: desktopEnv }), true);
      saveScratchpadPrefs({ analogMode: 'closed', mode: 'auto' });
    }

    const probBig = { id: 'p-10', t: '计算与解答题', q: '求联合分布' };
    const probSingle = { id: 'p-11', t: '单选题', o: ['A', 'B'], a: ['A'], q: '选' };

    // Tablet auto-opens for Probability big subjective questions
    assert.equal(
      shouldAutoOpenScratchpad({ subjectId: 'probability', question: probBig, env: ipadEnv }),
      true
    );
    // Tablet stays closed by default for objective single-choice without saved draft
    assert.equal(
      shouldAutoOpenScratchpad({ subjectId: 'probability', question: probSingle, env: ipadEnv }),
      false
    );
    // Desktop stays closed by default unless question already has saved handwritten work
    assert.equal(
      shouldAutoOpenScratchpad({ subjectId: 'probability', question: probBig, env: desktopEnv }),
      false
    );
    assert.equal(
      shouldAutoOpenScratchpad({ subjectId: 'probability', question: probBig, hasExistingNote: true, env: desktopEnv }),
      true
    );

    // Explicit user preference overrides auto mode
    saveScratchpadPrefs({ mode: 'closed' });
    assert.equal(
      shouldAutoOpenScratchpad({ subjectId: 'probability', question: probBig, env: ipadEnv }),
      false
    );
    saveScratchpadPrefs({ mode: 'open' });
    assert.equal(
      shouldAutoOpenScratchpad({ subjectId: 'probability', question: probSingle, env: desktopEnv }),
      true
    );
  });
});

test('Scratchpad prefs & vector note storage roundtrip with memory fallback and sync badge index', async () => {
  await withMockLocalStorage(async () => {
    const savedPrefs = saveScratchpadPrefs({
      paper: 'grid',
      tool: 'line',
      colorId: 'blue',
      widthId: 'fine',
      palmRejection: true,
      splitRatio: 0.9, // clamped to 0.66
      side: 'left',
      zoom: 1.25
    });
    assert.equal(savedPrefs.splitRatio, 0.66);
    assert.equal(savedPrefs.side, 'left');
    assert.equal(loadScratchpadPrefs().palmRejection, true);

    assert.equal(hasSavedScratchpadSync('analog-electronics', 'ae-hw-5'), false);

    const note = {
      subjectId: 'analog-electronics',
      questionId: 'ae-hw-5',
      canvasWidth: LOGICAL_WIDTH,
      canvasHeight: DEFAULT_LOGICAL_HEIGHT + 580,
      overlayImg: './images/ae/fig2-4.png',
      strokes: [
        {
          id: 's1',
          tool: 'pen',
          colorId: 'blue',
          width: 2.7,
          points: [
            [120.14, 240.86, 0.623],
            [180.52, 260.12, 0.715]
          ]
        }
      ]
    };

    const res = await saveScratchpadNote(note, { idbFactory: null });
    assert.equal(res.ok, true);
    assert.equal(hasSavedScratchpadSync('analog-electronics', 'ae-hw-5'), true);
    assert.equal(getSavedScratchpadStrokeCountSync('analog-electronics', 'ae-hw-5'), 1);

    const loaded = await loadScratchpadNote('analog-electronics', 'ae-hw-5', { idbFactory: null });
    assert.equal(loaded.strokes.length, 1);
    assert.equal(loaded.overlayImg, './images/ae/fig2-4.png');
    assert.deepEqual(loaded.strokes[0].points[0], [120.1, 240.9, 0.62]);

    const bounds = computeNoteContentBounds(loaded);
    assert.ok(bounds.height >= 260);
    assert.ok(bounds.minY <= 240);

    await deleteScratchpadNote('analog-electronics', 'ae-hw-5', { idbFactory: null });
    assert.equal(hasSavedScratchpadSync('analog-electronics', 'ae-hw-5'), false);
    const afterDelete = await loadScratchpadNote('analog-electronics', 'ae-hw-5', { idbFactory: null });
    assert.equal(afterDelete.strokes.length, 0);
  });
});

test('Stylus pointer classification: palm rejection, barrel eraser, and touch scrolling', () => {
  // Palm rejection on: touch scrolls, stylus draws
  assert.equal(
    classifyPointerAction({ pointerType: 'touch', palmRejection: true, activeTool: 'pen' }),
    'scroll'
  );
  assert.equal(
    classifyPointerAction({ pointerType: 'pen', palmRejection: true, activeTool: 'pen' }),
    'draw'
  );
  // Palm rejection off: touch can draw
  assert.equal(
    classifyPointerAction({ pointerType: 'touch', palmRejection: false, activeTool: 'pen' }),
    'draw'
  );
  // Stylus eraser tail button overrides pen tool
  assert.equal(
    classifyPointerAction({ pointerType: 'pen', buttons: 32, palmRejection: true, activeTool: 'pen' }),
    'erase'
  );
  assert.equal(
    classifyPointerAction({ pointerType: 'pen', button: 5, buttons: 0, palmRejection: true, activeTool: 'pen' }),
    'erase'
  );
  // Non-primary touch or mouse right-click ignored
  assert.equal(classifyPointerAction({ pointerType: 'touch', isPrimary: false }), 'ignore');
  assert.equal(classifyPointerAction({ pointerType: 'mouse', button: 2 }), 'ignore');
});

test('Ink geometry: 0/45/90-degree line snapping and whole-stroke eraser hit detection', () => {
  // Nearly horizontal line snaps cleanly to horizontal (deltaY === 0)
  const hEnd = snapLineEndpoint([100, 200, 0.5], [300, 208, 0.5]);
  assert.equal(hEnd[1], 200);
  assert.ok(hEnd[0] > 295);

  // Nearly vertical line snaps cleanly to vertical (deltaX === 0)
  const vEnd = snapLineEndpoint([100, 200, 0.5], [105, 420, 0.5]);
  assert.equal(vEnd[0], 100);
  assert.ok(vEnd[1] > 415);

  // Non-aligned angle (e.g. ~22 deg) stays freehand straight
  const freeEnd = snapLineEndpoint([100, 200, 0.5], [200, 240, 0.5]);
  assert.equal(freeEnd[0], 200);
  assert.equal(freeEnd[1], 240);

  // Whole-stroke eraser hit testing
  const stroke = {
    width: 3,
    points: [
      [50, 50, 0.5],
      [150, 50, 0.5],
      [150, 150, 0.5]
    ]
  };
  assert.equal(strokeIntersectsPoint(stroke, 100, 54, 16), true);
  assert.equal(strokeIntersectsPoint(stroke, 152, 100, 16), true);
  assert.equal(strokeIntersectsPoint(stroke, 50, 150, 16), false);
});

test('Scratchpad stylesheet has balanced braces and responsive tablet rules', () => {
  const css = fs.readFileSync(path.resolve('src/styles/scratchpad.css'), 'utf8');
  const openBraces = (css.match(/\{/g) || []).length;
  const closeBraces = (css.match(/\}/g) || []).length;
  assert.equal(openBraces, closeBraces, `Unbalanced braces in scratchpad.css: {=${openBraces}, }=${closeBraces}`);
  assert.match(css, /\.practiceWorkarea\.hasScratchpad/);
  assert.match(css, /\.examDesk\.hasScratchpad/);
  assert.match(css, /\.spLiveCanvas\.isPalmReject/);
  assert.match(css, /\.spLiveCanvas\.isPenActive/);
  assert.match(css, /align-items:\s*safe center/);
  assert.match(css, /body\.focus-mode-active:not\(\.focus-mode-strict\)\s*\.spMountSlot/);
  assert.match(css, /@media\s*\(max-width:\s*820px\)/);
  assert.doesNotMatch(css, /touch-action:\s*pan-x pan-y pinch-zoom/);
});

test('Audit fixes: exam vs practice scratchpad isolation, safe canvas cap, overlay bounds & storage cleanup', async () => {
  await withMockLocalStorage(async () => {
    const qId = 'ae-hw-12';
    const examScope = 'exam:ex-test-1';

    assert.notEqual(makeNoteKey('analog-electronics', qId), makeNoteKey('analog-electronics', qId, examScope));

    // Save practice solution strokes
    await saveScratchpadNote(
      {
        subjectId: 'analog-electronics',
        questionId: qId,
        strokes: [{ id: 'p1', tool: 'pen', colorId: 'ink', width: 2.7, points: [[100, 100, 0.5], [200, 150, 0.5]] }]
      },
      { idbFactory: null }
    );

    // Practice note must NOT bleed into mock exam scope or mark exam item answered!
    assert.equal(hasSavedScratchpadSync('analog-electronics', qId), true);
    assert.equal(hasSavedScratchpadSync('analog-electronics', qId, { scope: examScope }), false);
    const examLoaded = await loadScratchpadNote('analog-electronics', qId, { scope: examScope, idbFactory: null });
    assert.equal(examLoaded.strokes.length, 0);

    // Drawing & deleting in mock exam must NEVER delete practice note!
    await saveScratchpadNote(
      {
        subjectId: 'analog-electronics',
        questionId: qId,
        scope: examScope,
        strokes: [{ id: 'e1', tool: 'pen', colorId: 'blue', width: 2.7, points: [[80, 520, 0.5], [220, 620, 0.5]] }],
        overlayImg: './images/ae/circuit-1.png'
      },
      { idbFactory: null }
    );
    assert.equal(hasSavedScratchpadSync('analog-electronics', qId, { scope: examScope }), true);

    // Overlay diagram must never be cropped out by computeNoteContentBounds even when strokes are below y=500
    const examWithOverlay = await loadScratchpadNote('analog-electronics', qId, { scope: examScope, idbFactory: null });
    const bounds = computeNoteContentBounds(examWithOverlay);
    assert.equal(bounds.minY, 0);
    assert.ok(bounds.maxY >= 620);

    await deleteScratchpadNote('analog-electronics', qId, { scope: examScope, idbFactory: null });
    assert.equal(hasSavedScratchpadSync('analog-electronics', qId, { scope: examScope }), false);
    assert.equal(hasSavedScratchpadSync('analog-electronics', qId), true);

    // Safe backing dimensions never exceed WebKit edge or pixel area caps even at max height + 150% zoom + dpr=2.5
    const safeDims = computeSafeBackingDimensions(1650, Math.round((1650 * MAX_LOGICAL_HEIGHT) / LOGICAL_WIDTH), 2.5);
    assert.ok(safeDims.width <= MAX_CANVAS_EDGE);
    assert.ok(safeDims.height <= MAX_CANVAS_EDGE);
    assert.ok(safeDims.width * safeDims.height <= MAX_CANVAS_PIXELS + 50000);

    // Storage stats & clearAll wipe everything cleanly
    const statsBefore = await getScratchpadStorageStats({ idbFactory: null });
    assert.equal(statsBefore.count, 1);
    await clearAllScratchpadNotes({ idbFactory: null });
    assert.equal(hasSavedScratchpadSync('analog-electronics', qId), false);
    const statsAfter = await getScratchpadStorageStats({ idbFactory: null });
    assert.equal(statsAfter.count, 0);
  });
});

test('Audit fixes: renderClozeAnswerHtml preserves KaTeX math formulas & images while blanking plain keywords', () => {
  const ans = '利用「叠加定理」求解静态工作点：$U_{BEQ} = 0.7\\text{V}$，并按【图1】计算 $$A_u = -\\beta \\frac{R_L\'}{r_{be}}$$。';
  const html = renderClozeAnswerHtml(ans, '叠加定理、静态工作点', ['./images/ae/fig1.png']);
  assert.match(html, /class="clozeChip"/);
  assert.match(html, /叠加定理/);
  assert.match(html, /class="katex"/);
  assert.match(html, /class="qImg"/);
  assert.doesNotMatch(html, /\$U_\{BEQ\}/);
  assert.doesNotMatch(html, /【图1】/);
});

test('Audit fixes: responsive breakpoints, dark-mode conceal, toast z-index & practice UX guards', () => {
  const css04 = fs.readFileSync(path.resolve('src/styles/modules/04-practice-and-exam.css'), 'utf8');
  const css05 = fs.readFileSync(path.resolve('src/styles/modules/05-themes-and-workbenches.css'), 'utf8');
  const cssSkins = fs.readFileSync(path.resolve('src/styles/motivationSkins.css'), 'utf8');
  const cssCourse = fs.readFileSync(path.resolve('src/styles/course.css'), 'utf8');
  const cssHeader = fs.readFileSync(path.resolve('src/styles/redesign/01-primitives-and-header.css'), 'utf8');
  const practiceJs = fs.readFileSync(path.resolve('src/views/subject/practice.js'), 'utf8');
  const subjectAppJs = fs.readFileSync(path.resolve('src/views/subjectApp.js'), 'utf8');

  // 1. Legacy <=960px rule scoped strictly to .bookLayout > aside (never hides .examSheet / .practiceAside / .readerSidebar!)
  assert.match(css04, /\.bookLayout > aside \{ display: none; \}/);
  assert.doesNotMatch(css04, /\n\s+aside \{ display: none; \}/);
  assert.match(cssCourse, /\.examSheet \{ display: block; position: static; \}/);

  // 2. Dark mode & dark skins highlight .optItem.ansHit cleanly and hide it in .conceal without white-on-white spoiler
  assert.match(css05, /:root\[data-color-mode="dark"\] \.optItem\.ansHit/);
  assert.match(css05, /:root\[data-color-mode="dark"\] \.conceal \.qCard:not\(\.peek\) \.optItem\.ansHit/);
  assert.match(cssSkins, /:root\[data-skin-tone="dark"\] \.conceal \.qCard:not\(\.peek\) \.optItem\.ansHit/);

  // 3. Toast #notice stacks above fullscreen scratchpad (z-index: 80) & mock exam hides distracting chrome
  assert.match(cssHeader, /#notice[\s\S]*?z-index:\s*95/);
  assert.match(cssHeader, /body\.in-exam-view \.beaconHost/);
  assert.match(cssHeader, /body\.in-exam-view \.subNav/);

  // 4. Fullscreen scratchpad guards quiz hotkeys & Space never spoils regular questions
  assert.match(subjectAppJs, /scratchpad-fullscreen/);
  assert.match(subjectAppJs, /e\.key === ' ' && !pState\.shown && pState\.cardMode/);

  // 5. Discussion thread renders AFTER footerBarHtml / notePanelHtml so self-mark & next-question stay reachable
  assert.match(practiceJs, /\$\{footerBarHtml\}\$\{notePanelHtml\}\$\{discussHtml\}/);
});
