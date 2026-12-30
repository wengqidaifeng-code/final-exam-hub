import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  LOGICAL_WIDTH,
  DEFAULT_LOGICAL_HEIGHT,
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
  hasSavedScratchpadSync,
  getSavedScratchpadStrokeCountSync,
  clearMemoryScratchpadCache,
  classifyPointerAction,
  snapLineEndpoint,
  strokeIntersectsPoint,
  computeNoteContentBounds
} from '../src/core/scratchpadStore.js';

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
    assert.equal(
      shouldAutoOpenScratchpad({ subjectId: 'analog-electronics', question: aeHb1, env: androidTabletShortLandscapeEnv }),
      true
    );

    const probBig = { id: 'p-10', t: '计算与解答题', q: '求联合分布' };
    const probSingle = { id: 'p-11', t: '单选题', o: ['A', 'B'], a: ['A'], q: '选' };

    // Tablet auto-opens for Probability / Analog big subjective questions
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
  assert.match(css, /@media\s*\(max-width:\s*820px\)/);
});
