import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const STYLES_DIR = path.resolve(process.cwd(), 'src/styles');

test('P1 Phase 3: main.css is a thin ordered manifest and all modular CSS partials have balanced braces', () => {
  const mainCss = fs.readFileSync(path.join(STYLES_DIR, 'main.css'), 'utf8');
  const imports = [...mainCss.matchAll(/@import\s+['"]([^'"]+)['"]\s*;/g)].map((m) => m[1]);

  assert.equal(imports.length, 8, 'main.css should import all 8 ordered style modules');
  assert.deepEqual(imports, [
    './modules/01-tokens-and-base.css',
    './modules/02-lobby.css',
    './modules/03-community-and-portal.css',
    './modules/04-practice-and-exam.css',
    './modules/05-themes-and-workbenches.css',
    './modules/06-smart-study-and-college.css',
    './modules/07-sprint-and-admin.css',
    './modules/08-knowledge-and-diagnostic.css'
  ]);

  for (const rel of imports) {
    const full = path.resolve(STYLES_DIR, rel);
    assert.ok(fs.existsSync(full), `Missing CSS module: ${rel}`);
    const content = fs.readFileSync(full, 'utf8');
    assert.ok(content.trim().length > 0, `Empty CSS module: ${rel}`);
    const openBraces = (content.match(/\{/g) || []).length;
    const closeBraces = (content.match(/\}/g) || []).length;
    assert.equal(openBraces, closeBraces, `Unbalanced braces in ${rel}: {=${openBraces}, }=${closeBraces}`);
  }
});

test('P1 Phase 3: fully shadowed legacy rules removed from base modules while preserved in redesign.css', () => {
  const baseCss = fs.readFileSync(path.join(STYLES_DIR, 'modules/01-tokens-and-base.css'), 'utf8');
  const practiceCss = fs.readFileSync(path.join(STYLES_DIR, 'modules/04-practice-and-exam.css'), 'utf8');
  const knowCss = fs.readFileSync(path.join(STYLES_DIR, 'modules/08-knowledge-and-diagnostic.css'), 'utf8');
  const redesignCss = fs.readFileSync(path.join(STYLES_DIR, 'redesign.css'), 'utf8');

  assert.doesNotMatch(baseCss, /^\.brandLink\s*\{/m);
  assert.doesNotMatch(baseCss, /^\.hubBackBtn\s*\{/m);
  assert.doesNotMatch(baseCss, /^\.primary:hover:enabled\s*\{/m);
  assert.doesNotMatch(baseCss, /^\.miniBtn\s*\{/m);
  assert.doesNotMatch(practiceCss, /^h3\s*\{\s*font-size:\s*17px;\s*\}/m);
  assert.doesNotMatch(knowCss, /^\.sgSubTabs button\s*\{/m);
  assert.doesNotMatch(knowCss, /^\.sgCard\.isDone \.sgCardIdx\s*\{/m);
  assert.doesNotMatch(knowCss, /^\.sgTip\s*\{/m);
  assert.doesNotMatch(knowCss, /^\.kpCheckItem\.isDone \.kpTickBtn\s*\{/m);

  // Authoritative v4 definitions remain intact in redesign.css
  assert.match(redesignCss, /^\.brandLink\s*\{/m);
  assert.match(redesignCss, /^\.hubBackBtn\s*\{/m);
  assert.match(redesignCss, /^\.miniBtn\s*\{/m);
  assert.match(redesignCss, /^\.sgSubTabs button\s*\{/m);
  assert.match(redesignCss, /^\.kpCheckItem\.isDone \.kpTickBtn\s*\{/m);
});
