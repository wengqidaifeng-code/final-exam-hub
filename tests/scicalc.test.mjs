import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  evaluateExpression,
  exprToTex,
  numericIntegral,
  numericDerivative,
  solveQuadratic,
  solveCubic,
  solveLinearSystem,
  computeStats,
  convertUnit,
  PHYSICAL_CONSTANTS
} from '../src/core/scicalcEngine.js';
import { latexToEngine, normalizeLatex } from '../src/core/scicalcLatex.js';

const DEG = { angleMode: 'D' };
const RAD = { angleMode: 'R' };

test('SciCalc engine: Casio precedence, exact fractions, and surd simplification', () => {
  // Casio implicit multiplication precedence: 1 ÷ 2sin(30) = 1
  const r1 = evaluateExpression('1÷2sin(30)', DEG);
  assert.equal(r1.err, null);
  assert.equal(r1.exactTex, '1');
  assert.equal(r1.value, 1);

  // Exact fractions: 1/3 + 1/6 = 1/2
  const r2 = evaluateExpression('1÷3+1÷6', DEG);
  assert.equal(r2.err, null);
  assert.equal(r2.exactTex, '\\frac{1}{2}');
  assert.equal(r2.hasExact, true);

  // Surd simplification & general surd multiplication
  assert.equal(evaluateExpression('√(8)', DEG).exactTex, '2\\sqrt{2}');
  assert.equal(evaluateExpression('√(6)×√(2)', DEG).exactTex, '2\\sqrt{3}');
  assert.equal(evaluateExpression('√(2)×√(8)', DEG).exactTex, '4');

  // Conjugate rationalization: 1 ÷ (√2 - 1) = √2 + 1
  const r3 = evaluateExpression('1÷(√(2)-1)', DEG);
  assert.equal(r3.err, null);
  assert.equal(r3.exactTex, '\\sqrt{2}+1');
});

test('SciCalc engine: exact special-angle trig, errors, logs, Ans, combinatorics, percent', () => {
  // Special angles in DEG and RAD
  assert.equal(evaluateExpression('sin(15)', DEG).exactTex, '\\frac{\\sqrt{6}-\\sqrt{2}}{4}');
  assert.equal(evaluateExpression('cos(36)', DEG).exactTex, '\\frac{\\sqrt{5}+1}{4}');
  assert.equal(evaluateExpression('sin(π÷6)', RAD).exactTex, '\\frac{1}{2}');

  // Error cases
  assert.equal(evaluateExpression('tan(90)', DEG).err, 'Math ERROR');
  assert.equal(evaluateExpression('5÷0', DEG).err, 'Math ERROR');

  // Regression: ln(e) === 1 AND ln(exp(3)) ≈ 3 (NOT 1 due to eOnly bug!)
  assert.equal(evaluateExpression('ln(e)', DEG).exactTex, '1');
  const lnExp3 = evaluateExpression('ln(exp(3))', DEG);
  assert.equal(lnExp3.err, null);
  assert.ok(Math.abs(lnExp3.value - 3) < 1e-10, `Expected ~3, got ${lnExp3.value}`);
  assert.equal(evaluateExpression('ln(-1)', DEG).err, 'Math ERROR');

  // Two-arg exact log
  assert.equal(evaluateExpression('log(2,8)', DEG).exactTex, '3');
  assert.equal(evaluateExpression('log(1,8)', DEG).err, 'Math ERROR');

  // Ans propagation (exact and fallback numeric)
  const prev = evaluateExpression('1÷3', DEG);
  const next = evaluateExpression('Ans+1÷6', { angleMode: 'D', ans: prev.value, Ans: prev.rawRes });
  assert.equal(next.exactTex, '\\frac{1}{2}');
  const nextNumeric = evaluateExpression('Ans×4', { angleMode: 'D', ans: 2.5 });
  assert.equal(nextNumeric.exactTex, '10');

  // Combinatorics, factorial, and Casio percentage
  assert.equal(evaluateExpression('5C2', DEG).exactTex, '10');
  assert.equal(evaluateExpression('5P2', DEG).exactTex, '20');
  assert.equal(evaluateExpression('5!', DEG).exactTex, '120');
  assert.equal(evaluateExpression('200+10%', DEG).exactTex, '220');
});

test('SciCalc engine: numeric calculus, equation solvers, stats, and unit conversion', () => {
  const intVal = numericIntegral('x^2', 0, 1, DEG);
  assert.ok(Math.abs(intVal - 1 / 3) < 1e-6, `Expected ~1/3, got ${intVal}`);

  const derivVal = numericDerivative('x^3', 2, DEG);
  assert.ok(Math.abs(derivVal - 12) < 1e-5, `Expected ~12, got ${derivVal}`);

  // Quadratic real & complex roots
  assert.deepEqual(solveQuadratic(1, -3, 2), ['2', '1']);
  const cRoots = solveQuadratic(1, 0, 1);
  assert.equal(cRoots.length, 2);
  assert.ok(cRoots[0].includes('i') && cRoots[1].includes('i'));

  // Cubic: (x-1)(x-2)(x-3) = x^3 - 6x^2 + 11x - 6
  const cub = solveCubic(1, -6, 11, -6).map(Number);
  assert.equal(cub.length, 3);
  assert.ok(Math.abs(cub[0] - 1) < 1e-5 && Math.abs(cub[1] - 2) < 1e-5 && Math.abs(cub[2] - 3) < 1e-5);

  // Linear system 2x2 & 3x3
  const sol2 = solveLinearSystem(
    [
      [2, 1, 5],
      [1, -1, 1]
    ],
    2
  );
  assert.ok(Math.abs(sol2[0] - 2) < 1e-9 && Math.abs(sol2[1] - 1) < 1e-9);

  const sol3 = solveLinearSystem(
    [
      [1, 1, 1, 6],
      [0, 2, 5, -4],
      [2, 5, -1, 27]
    ],
    3
  );
  assert.ok(
    Math.abs(sol3[0] - 5) < 1e-9 && Math.abs(sol3[1] - 3) < 1e-9 && Math.abs(sol3[2] - -2) < 1e-9
  );

  // Stats
  const st = computeStats([2, 4, 4, 4, 5, 5, 7, 9]);
  assert.equal(st.n, 8);
  assert.equal(st.sum, 40);
  assert.equal(st.mean, 5);
  assert.equal(st.median, 4.5);
  assert.equal(st.variance, 4);
  assert.equal(st.sd, 2);

  // Unit conversion
  assert.ok(Math.abs(convertUnit('温度', '℃', '℉', 100) - 212) < 1e-9);
  assert.ok(Math.abs(convertUnit('温度', '℉', 'K', 32) - 273.15) < 1e-9);
  assert.ok(Math.abs(convertUnit('长度', 'km', 'm', 2.5) - 2500) < 1e-9);
});

test('SciCalc LaTeX transpiler: fractions, degrees, nth roots, log base, delimiters', () => {
  const golden = evaluateExpression(latexToEngine('\\frac{-1+\\sqrt{5}}{2}'), DEG);
  assert.equal(golden.exactTex, '\\frac{\\sqrt{5}-1}{2}');

  const trigFrac = evaluateExpression(latexToEngine('\\sin(30^\\circ)+\\frac{1}{3}'), DEG);
  assert.equal(trigFrac.exactTex, '\\frac{5}{6}');

  const trigFracBraced = evaluateExpression(latexToEngine('\\sin(30^{\\circ})+\\frac{1}{3}'), DEG);
  assert.equal(trigFracBraced.exactTex, '\\frac{5}{6}');

  // Regression: \sqrt[3]{8}+1 offset bug must NOT drop '+1'
  const cube = latexToEngine('\\sqrt[3]{8}+1');
  assert.equal(evaluateExpression(cube, DEG).exactTex, '3');

  // Log with explicit base
  assert.equal(evaluateExpression(latexToEngine('\\log_{2}{8}'), DEG).exactTex, '3');
  assert.equal(evaluateExpression(latexToEngine('\\log_{2}(16)'), DEG).exactTex, '4');

  // Delimiter stripping
  assert.equal(normalizeLatex('$\\frac{1}{2}$'), '\\frac{1}{2}');
  assert.equal(normalizeLatex('\\[\\sqrt{2}\\]'), '\\sqrt{2}');
});

test('SciCalc regression fixes: sci notation, CODATA, unary minus, var case, Pol/Rec, exprToTex', () => {
  // Scientific notation & CODATA constants
  assert.ok(Math.abs(evaluateExpression('6.67430×10^-11', DEG).value - 6.67430e-11) < 1e-20);
  assert.ok(Math.abs(evaluateExpression('6.67430e-11', DEG).value - 6.67430e-11) < 1e-20);
  assert.ok(Math.abs(evaluateExpression('1E-5', DEG).value - 1e-5) < 1e-15);
  assert.ok(Math.abs(evaluateExpression('2e+1', DEG).value - (2 * Math.E + 1)) < 1e-10);
  for (const [name, val] of PHYSICAL_CONSTANTS) {
    const r = evaluateExpression(val, DEG);
    assert.equal(r.err, null, `CODATA constant ${name} (${val}) failed to evaluate`);
  }

  // Unary minus after exponent: 2^−3 = 1/8
  assert.equal(evaluateExpression('2^−3', DEG).exactTex, '\\frac{1}{8}');

  // Lowercase x/y reads uppercase X/Y registers when local x/y absent
  assert.equal(evaluateExpression('x+y', { angleMode: 'D', vars: { X: 3, Y: 4 } }).exactTex, '7');
  // Local lowercase x still takes precedence over uppercase X
  assert.equal(evaluateExpression('x+y', { angleMode: 'D', vars: { x: 10, X: 3, Y: 4 } }).exactTex, '14');

  // Pol & Rec
  assert.equal(evaluateExpression('Pol(3,4)', DEG).exactTex, '5');
  assert.equal(evaluateExpression('Pol(1,1)', DEG).exactTex, '\\sqrt{2}');
  assert.ok(Math.abs(evaluateExpression('Rec(10,60)', DEG).value - 5) < 1e-10);

  // exprToTex multi-char exponents
  assert.ok(exprToTex('2^-3').includes('2^{-3}'), `Expected 2^{-3} in ${exprToTex('2^-3')}`);
  assert.ok(
    exprToTex('6.67430×10^-11').includes('10^{-11}'),
    `Expected 10^{-11} in ${exprToTex('6.67430×10^-11')}`
  );
  assert.ok(exprToTex('x^(n+1)').includes('x^{n+1}'), `Expected x^{n+1} in ${exprToTex('x^(n+1)')}`);
});

test('SciCalc integration: scoped CSS, lazy loading, launcher markup, and shortcut guard', () => {
  const css = fs.readFileSync(path.resolve('src/styles/scicalc.css'), 'utf8');
  let depth = 0;
  for (const ch of css) {
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    assert.ok(depth >= 0, 'Unmatched closing brace in scicalc.css');
  }
  assert.equal(depth, 0, 'Unbalanced braces in scicalc.css');

  // Strip comments and check every rule selector (including those nested inside @media)
  const noComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const selectorBlocks = [...noComments.matchAll(/(@?[^{}]+)\{/g)].map((m) => m[1].trim());
  for (const rawSel of selectorBlocks) {
    if (!rawSel || rawSel.startsWith('@') || /^(?:from|to|\d+%)$/.test(rawSel)) continue;
    for (const part of rawSel.split(',').map((s) => s.trim()).filter(Boolean)) {
      assert.ok(
        /^\.scicalc(?:EdgeTab|Scrim|Drawer)\b/.test(part),
        `Unscoped selector found in scicalc.css: "${part}"`
      );
    }
  }

  const indexHtml = fs.readFileSync(path.resolve('index.html'), 'utf8');
  assert.ok(indexHtml.includes('id="calcToggleBtn"'), 'index.html must include #calcToggleBtn');
  assert.ok(indexHtml.includes('id="calcEdgeTab"'), 'index.html must include #calcEdgeTab');

  const mainJs = fs.readFileSync(path.resolve('src/main.js'), 'utf8');
  assert.ok(
    !mainJs.match(/^\s*import\s+.*scicalcDrawer/m),
    'src/main.js must NOT statically import scicalcDrawer.js'
  );
  assert.ok(
    mainJs.includes("import('./views/scicalcDrawer.js')"),
    'src/main.js must lazy-load ./views/scicalcDrawer.js'
  );

  const subjectAppJs = fs.readFileSync(path.resolve('src/views/subjectApp.js'), 'utf8');
  assert.ok(
    subjectAppJs.includes("closest?.('#scicalcDrawer')"),
    'subjectApp.js must guard #scicalcDrawer in onKeyDown'
  );

  // Structural drawer regressions: avoid focus-mode-strict nav hide, dark-skin section override, D-pad undefined
  const drawerJs = fs.readFileSync(path.resolve('src/views/scicalcDrawer.js'), 'utf8');
  assert.ok(drawerJs.includes('<div class="sc-tabs"'), 'drawer tabs must use <div>, not <nav>');
  assert.ok(!/<nav\b/.test(drawerJs), 'drawer must not contain <nav> hidden by focus-mode-strict');
  assert.ok(drawerJs.includes('<div class="sc-aux-section"'), 'drawer aux panels must use <div>, not <section>');
  assert.ok(!/<section\b/.test(drawerJs), 'drawer must not contain <section> overridden by dark skins');
  assert.ok(drawerJs.includes('direct: true'), 'D-pad keys must set direct: true to avoid inserting undefined');
  assert.ok(!drawerJs.includes("'(-1)'"), '(−) key must insert unary minus −, not (-1)');
  assert.ok(drawerJs.includes("insert('RanInt(')"), 'ALPHA RanInt must insert opening paren RanInt(');
  assert.ok(drawerJs.includes("K(')', ',', 'x', ')')"), 'SHIFT + ) on keypad must map to comma for 2-arg functions');
  assert.ok(drawerJs.includes("k === ','"), 'physical keyboard handler must accept comma for 2-arg functions');
});

test('SciCalc Round-2 audit fixes: LaTeX binom/sec/trig-power/abs, LCD radicals/dangling-exp, odd roots & safe rational overflow', () => {
  // 1. LaTeX \binom, C_n^k, A_n^k, coefficient + \sec/\cot/\csc, trig powers, inverse trig powers, and |x|
  assert.equal(evaluateExpression(latexToEngine('\\binom{6}{2}'), DEG).exactTex, '15');
  assert.equal(evaluateExpression(latexToEngine('\\frac{C_4^2 \\cdot C_6^1}{C_{10}^3}'), DEG).exactTex, '\\frac{3}{10}');
  assert.equal(evaluateExpression(latexToEngine('\\mathrm{A}_5^2'), DEG).exactTex, '20');
  assert.equal(evaluateExpression(latexToEngine('2\\sec(60^\\circ)'), DEG).exactTex, '4');
  assert.equal(evaluateExpression(latexToEngine('3\\cot(45^\\circ)'), DEG).exactTex, '3');
  assert.equal(evaluateExpression(latexToEngine('5\\csc(30^\\circ)'), DEG).exactTex, '10');
  assert.equal(evaluateExpression(latexToEngine('\\cot(90^\\circ)'), DEG).exactTex, '0');
  assert.equal(evaluateExpression(latexToEngine('\\sin^2(30^\\circ) + \\cos^2(30^\\circ)'), DEG).exactTex, '1');
  assert.equal(evaluateExpression(latexToEngine('\\sin^{-1}(0.5)'), DEG).exactTex, '30');
  assert.equal(evaluateExpression(latexToEngine('|-7| + \\left|-\\frac{1}{2}\\right|'), DEG).exactTex, '\\frac{15}{2}');

  // 2. LCD exprToTex wraps full radicand in braces and safely renders mid-input radicals & dangling exponents
  assert.equal(exprToTex('√(9)'), '\\sqrt{9}');
  assert.equal(exprToTex('√(2+3)'), '\\sqrt{2+3}');
  assert.equal(exprToTex('√('), '\\sqrt{\\square}');
  assert.equal(exprToTex('∛(8)'), '\\sqrt[3]{8}');
  assert.equal(exprToTex('3×10^'), '3\\times 10^{\\square}');
  assert.equal(exprToTex('2^('), '2^{\\square}');

  // 3. Negative odd roots succeed instead of Math ERROR, while negative even roots still error
  assert.equal(evaluateExpression('nthroot(-8, 3)', DEG).exactTex, '-2');
  assert.equal(evaluateExpression(latexToEngine('\\sqrt[5]{-32}'), DEG).exactTex, '-2');
  assert.equal(evaluateExpression('(-8)^(2/3)', DEG).exactTex, '4');
  assert.equal(evaluateExpression('nthroot(-16, 4)', DEG).err, 'Math ERROR');

  // 4. Huge prime-denominator sum exceeding MAX_SAFE_INTEGER degrades cleanly to float instead of fake fraction
  const primes = [97, 89, 83, 79, 73, 71, 67, 61, 59, 53, 47, 43, 41, 37, 31, 29, 23, 19, 17];
  const rSum = evaluateExpression(primes.map((p) => `1/${p}`).join('+'), DEG);
  assert.equal(rSum.err, null);
  assert.equal(rSum.hasExact, false);
  assert.ok(!rSum.exactTex.includes('\\frac'), `Expected decimal fallback, got ${rSum.exactTex}`);
  const expected = primes.reduce((s, p) => s + 1 / p, 0);
  assert.ok(Math.abs(rSum.value - expected) < 1e-12);
});
