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

test('v4 UI: structured explanation fold summary matches actual folded blocks and renders point-by-point paragraphs', () => {
  // 1. Subjective question with separated 【参考答案】 + 【教材依据】 + 【顺口溜】 (> 420 chars)
  const subjectiveAns =
    '【参考答案】\n' +
    '(1) 第一小问要点：' + '详细分析内容'.repeat(30) + '\n' +
    '(2) 第二小问要点：\n' +
    '① 分点一：' + '深入阐释'.repeat(25) + '\n' +
    '② 分点二：' + '总结提升'.repeat(25) + '\n' +
    '【教材依据】\n' +
    '出处：2023版教材第35–37页 · 第一章 第三节 毛泽东思想的历史地位\n' +
    '教材原文：\n' +
    '· 毛泽东是伟大的马克思主义者，伟大的无产阶级革命家、战略家和理论家。（第36页）\n' +
    '【顺口溜】一错凡是搞教条，功一过二坚持好。';

  const collapsedHtml = formatStructuredExplanation(subjectiveAns, renderRich, [], { expandDetails: false });
  assert.ok(collapsedHtml.includes('expSegment isAnswer'), 'reference answer should use .isAnswer segment');
  assert.ok(collapsedHtml.includes('expSegBody isParagraphs'), 'multi-point answer must render as paragraph list');
  assert.ok(collapsedHtml.includes('class="expPara isPoint"'), 'major points should render with .isPoint paragraph');
  assert.ok(collapsedHtml.includes('class="expPara isSubPoint"'), 'nested sub-points and textbook quotes should render with .isSubPoint');
  assert.ok(
    collapsedHtml.includes('expSegment isTextbook') && collapsedHtml.includes('教材原文：'),
    'textbook basis segment must render original textbook excerpt quotes'
  );
  assert.ok(
    collapsedHtml.includes('<summary>展开教材依据与顺口溜（共 2 项）</summary>'),
    'fold summary must list only the actual folded sections'
  );
  assert.equal(
    collapsedHtml.includes('逐项错因'),
    false,
    'fold summary must never mention 逐项错因 when no distractor section is folded'
  );

  // 2. Long explanation whose only trailing block is a short 顺口溜 must not create a misleading fold
  const onlyTipTail =
    '【教材原文解析】（2023版教材第1页）' +
    '长段核心内容说明。'.repeat(55) +
    '\n【顺口溜】简短顺口溜一句记牢。';
  const onlyTipHtml = formatStructuredExplanation(onlyTipTail, renderRich, [], { expandDetails: false });
  assert.equal(onlyTipHtml.includes('expMoreDetails'), false, 'single short mnemonic tail should render directly');
  assert.equal(onlyTipHtml.includes('逐项错因'), false, 'must never show false 逐项错因 summary');

  // 3. Long MCQ with 【错项排雷】 + 【顺口溜】 folds truthfully without falsely claiming 教材原文 inside fold
  const longMcq =
    '【教材原文解析】（2023版教材第2页）' +
    '核心原文解析。'.repeat(60) +
    '\n【错项排雷】B项时间有误；C项主体混淆；D项表述绝对化。\n' +
    '【顺口溜】抓住关键词不踩坑。';
  const mcqHtml = formatStructuredExplanation(longMcq, renderRich, [], { expandDetails: false });
  assert.ok(
    mcqHtml.includes('<summary>展开错项排雷与顺口溜（共 2 项）</summary>'),
    'long MCQ fold summary must reflect actual folded blocks'
  );
  assert.equal(mcqHtml.includes('教材原文与记忆提示'), false, 'must not claim 教材原文 is inside fold when it is above fold');

  // 4. CSS regression guard: .expSegBody must preserve newlines with white-space: pre-wrap
  const practiceCss = fs.readFileSync(path.resolve('src/styles/redesign/03-practice-workarea.css'), 'utf8');
  assert.match(practiceCss, /\.expSegBody\s*\{[^}]*white-space:\s*pre-wrap;/, '.expSegBody must preserve newlines');

  // 5. Data regression guard: all 78 Maogai subjective questions separate 【参考答案】 and 【教材依据】 with textbook excerpts & multi-line paragraphs
  const maogai = JSON.parse(fs.readFileSync(path.resolve('public/data/subjects/maogai.json'), 'utf8'));
  const subTypes = new Set(['简答题', '材料分析题', '论述题']);
  const maogaiSubs = maogai.questions.filter((q) => subTypes.has(q.t));
  assert.equal(maogaiSubs.length, 78);
  for (const q of maogaiSubs) {
    assert.ok(q.ans.startsWith('【参考答案】\n'), `${q.id} must start with 【参考答案】`);
    assert.ok(q.ans.includes('\n【教材依据】\n出处：'), `${q.id} must separate 【教材依据】 with page citation`);
    assert.ok(q.ans.includes('\n教材原文：\n· '), `${q.id} must include verbatim 2023 textbook excerpts inside 【教材依据】`);
    const basisBlock = (q.ans.split('\n【教材依据】\n')[1] || '').split('\n【顺口溜】')[0];
    const quoteLines = basisBlock.split('\n').filter((l) => l.startsWith('· '));
    assert.ok(quoteLines.length >= 2, `${q.id} must have at least 2 textbook excerpt items`);
    const ansBody = q.ans.split('\n【教材依据】')[0].replace(/^【参考答案】\n/, '');
    assert.ok(ansBody.split('\n').filter(Boolean).length >= 2, `${q.id} reference answer must be split into multiple paragraphs`);
  }
});

test('v4 UI: global header avoids backdrop/dark-skin nav bleed and keeps all 6 primary destinations spacious', () => {
  const indexHtml = fs.readFileSync(path.resolve('index.html'), 'utf8');
  const headerCss = fs.readFileSync(path.resolve('src/styles/redesign/01-primitives-and-header.css'), 'utf8');
  const responsiveCss = fs.readFileSync(path.resolve('src/styles/redesign/05-dialogs-media-and-responsive.css'), 'utf8');
  const darkThemesCss = fs.readFileSync(path.resolve('src/styles/modules/05-themes-and-workbenches.css'), 'utf8');
  const skinsCss = fs.readFileSync(path.resolve('src/styles/motivationSkins.css'), 'utf8');
  const pwaCss = fs.readFileSync(path.resolve('src/styles/pwaAndAnnouncements.css'), 'utf8');
  const uiAssetsJs = fs.readFileSync(path.resolve('src/core/uiAssets.js'), 'utf8');

  // 1. Unified appearance button replaces redundant themeToggleBtn in headerTools
  assert.ok(indexHtml.includes('id="readSettingsBtn"'), 'header must keep unified #readSettingsBtn');
  assert.equal(indexHtml.includes('id="themeToggleBtn"'), false, 'redundant #themeToggleBtn should be merged into appearance panel');
  assert.ok(indexHtml.includes('class="headerIconCluster"'), 'header icons must be grouped cleanly');

  // 2. .globalNav explicitly clears backdrop-filter and is excluded from opaque dark nav surface fills
  assert.match(headerCss, /\.globalNav\s*\{[^}]*backdrop-filter:\s*none;/, '.globalNav must disable nested backdrop-filter');
  assert.match(headerCss, /--header-max,\s*1320px/, '.headerInner should expand to --header-max so 6 tabs fit cleanly');
  assert.ok(darkThemesCss.includes('nav:not(.globalNav)'), 'dark mode nav background rule must exclude .globalNav');
  assert.ok(skinsCss.includes('nav:not(.globalNav)'), 'dark skin nav surface rule must exclude .globalNav');

  // 3. Online badge no longer hides identity text, and install button hover respects --btn / --btn-ink
  assert.equal(
    responsiveCss.includes('.headerTools:has(:is(.onlineBadge, .netPill):not([hidden])) .identityText'),
    false,
    'online badge must not hide student identity chip text on wide screens'
  );
  assert.match(pwaCss, /\.installAppBtn:hover:enabled\s*\{[^}]*color:\s*var\(--btn-ink/, 'install button hover must use --btn-ink for dark skin contrast');

  // 4. Unified appearance panel supports active custom skin exit & wardrobe shortcut
  assert.ok(uiAssetsJs.includes('rsActiveSkinBar'), 'appearance modal must show active custom skin status & one-click base theme exit');
  assert.ok(uiAssetsJs.includes('data-rs-mode'), 'appearance modal must provide one-click base theme cards');
  assert.ok(uiAssetsJs.includes('data-rs-size'), 'appearance modal must provide one-click font size buttons');
});
