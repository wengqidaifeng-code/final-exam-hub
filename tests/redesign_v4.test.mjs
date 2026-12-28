import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  COLLEGES,
  SUBJECTS,
  HUB_THEME,
  applyTheme
} from '../src/subjects/registry.js';
import {
  svgIcon,
  renderBookCover,
  getReadFontSize,
  setReadFontSize,
  READ_FONT_SIZES,
  formatStructuredExplanation
} from '../src/core/uiAssets.js';
import { renderRich } from '../src/core/render.js';

function createMockDocument(initialColorMode = 'light') {
  const props = new Map();
  let themeColorMeta = '#f7f8fc';
  return {
    props,
    get themeColorMeta() {
      return themeColorMeta;
    },
    documentElement: {
      dataset: { colorMode: initialColorMode },
      style: {
        setProperty(k, v) {
          props.set(k, v);
        },
        removeProperty(k) {
          props.delete(k);
        },
        getPropertyValue(k) {
          return props.get(k) || '';
        }
      }
    },
    getElementById(id) {
      if (id === 'themeColorMeta') {
        return {
          setAttribute(attr, val) {
            if (attr === 'content') themeColorMeta = val;
          }
        };
      }
      return null;
    }
  };
}

test('v4 UI: applyTheme never overwrites global base palette tokens across all subjects & colleges', () => {
  const prevDoc = globalThis.document;
  const mockDoc = createMockDocument('light');
  // Seed legacy inline tokens to verify applyTheme actively clears them
  mockDoc.documentElement.style.setProperty('--bg', '#103b35');
  mockDoc.documentElement.style.setProperty('--brand', '#17594a');
  mockDoc.documentElement.style.setProperty('--hero-grad', 'linear-gradient(red,green)');
  globalThis.document = mockDoc;

  try {
    const forbidden = [
      '--bg',
      '--bg-glow',
      '--ink',
      '--muted',
      '--brand',
      '--brand-dark',
      '--brand-soft',
      '--brand-border',
      '--hero-grad',
      '--accent',
      '--line'
    ];

    const themes = [HUB_THEME, ...COLLEGES.map((c) => c.theme), ...SUBJECTS.map((s) => s.theme)];
    for (const t of themes) {
      applyTheme(t);
      for (const k of forbidden) {
        assert.equal(mockDoc.props.has(k), false, `applyTheme must not set global inline variable ${k}`);
      }
      assert.ok(mockDoc.props.get('--ctx-brand'), 'scoped --ctx-brand should be set');
    }

    assert.equal(mockDoc.themeColorMeta, '#f7f8fc');
    mockDoc.documentElement.dataset.colorMode = 'dark';
    applyTheme(SUBJECTS[0].theme);
    assert.equal(mockDoc.themeColorMeta, '#151829');
    mockDoc.documentElement.dataset.colorMode = 'warm';
    applyTheme(SUBJECTS[0].theme);
    assert.equal(mockDoc.themeColorMeta, '#f7f4ec');
  } finally {
    globalThis.document = prevDoc;
  }
});

test('v4 UI: no dark-green legacy themes remain in registry, manifest, or icon', () => {
  const forbiddenGreens = ['#103b35', '#17594a', '#116553', '#14574e', '#0f766e', '#0f3f34'];
  const serialized = JSON.stringify({ HUB_THEME, COLLEGES, SUBJECTS }).toLowerCase();
  for (const hex of forbiddenGreens) {
    assert.equal(serialized.includes(hex), false, `Registry must not contain legacy green ${hex}`);
  }

  const manifest = fs.readFileSync(path.resolve('public/manifest.webmanifest'), 'utf8').toLowerCase();
  const iconSvg = fs.readFileSync(path.resolve('public/icon.svg'), 'utf8').toLowerCase();
  for (const hex of forbiddenGreens) {
    assert.equal(manifest.includes(hex), false, `Manifest must not contain legacy green ${hex}`);
    assert.equal(iconSvg.includes(hex), false, `icon.svg must not contain legacy green ${hex}`);
  }
});

test('v4 UI: campus.svg asset exists with viewBox and dark-mode starry hooks', () => {
  const svg = fs.readFileSync(path.resolve('src/assets/campus.svg'), 'utf8');
  assert.ok(svg.includes('viewBox="0 0 750 290"'), 'campus.svg should preserve original viewBox');
  assert.ok(svg.includes('class="campus"'), 'campus.svg should carry .campus class');
  assert.ok(svg.includes('class="stars"'), 'campus.svg should contain .stars group for dark mode');
  assert.ok(svg.includes('class="sunset"'), 'campus.svg should contain .sunset element for dark mode');
});

test('v4 UI: uniform book cover SVG & icons render for all registered subjects and fallback subjects', () => {
  for (const s of SUBJECTS) {
    const html = renderBookCover(s.id);
    assert.ok(html.includes('class="bookCover"'), `bookCover missing for ${s.id}`);
    assert.ok(html.includes('viewBox="0 0 42 48"'), `uniform book viewBox missing for ${s.id}`);
  }
  const fallback = renderBookCover('analog-electronics-opto');
  assert.ok(fallback.includes('viewBox="0 0 42 48"'), 'fallback book cover works for parallel opto subject');
  assert.ok(svgIcon('home').includes('viewBox="0 0 24 24"'));
});

test('v4 UI: reading font size preference validates and clamps to 16-22px', () => {
  const store = new Map();
  const prevLS = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };
  try {
    assert.deepEqual(READ_FONT_SIZES, [16, 18, 20, 22]);
    assert.equal(getReadFontSize(), 18);
    assert.equal(setReadFontSize(22), 22);
    assert.equal(getReadFontSize(), 22);
    assert.equal(setReadFontSize(99), 18);
  } finally {
    globalThis.localStorage = prevLS;
  }
});

test('v4 UI: Maogai structured explanations segment textbook citations, distractors, and mnemonics without dropping text', () => {
  const sample =
    '【教材原文解析】（2023版教材第2–3页）1938年，毛泽东在党的六届六中全会上作了《论新阶段》的报告。\n' +
    '【错项排雷】B项1948年完整概括新民主主义革命总路线（教材第45页）；C项1958年大跃进（教材第112页）；D项1968年距1938年已晚30年。\n' +
    '【顺口溜】一九三八六中全，中国化命题首出现。';

  const html = formatStructuredExplanation(sample, renderRich, []);
  assert.ok(html.includes('expStructured'), 'should wrap structured explanation');
  assert.ok(html.includes('expDistractorList'), 'should split distractors into list items');
  assert.ok(html.includes('2023版教材第2–3页'), 'must preserve textbook page citation');
  assert.ok(html.includes('教材第45页'), 'must preserve distractor page citation');
  assert.ok(html.includes('一九三八六中全'), 'must preserve mnemonic tip');

  // Guard: never split inside unclosed fenced code block or display math
  const longCode =
    '结论说明：以下是一段超过 60 个字符的前置说明，包含未闭合代码块，防止被错误折断在代码中间。\n```java\nint x = 1;\n\n' +
    'int y = 2;\n'.repeat(60) +
    '```';
  const codeHtml = formatStructuredExplanation(longCode, renderRich, []);
  assert.equal(codeHtml.includes('expMoreDetails'), false, 'must not split inside unclosed code fence');
});
