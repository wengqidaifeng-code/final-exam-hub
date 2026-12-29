import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const STYLES_DIR = path.resolve(process.cwd(), 'src/styles');

function loadManifestAndPartials(entryFile, expectedImports) {
  const entryText = fs.readFileSync(path.join(STYLES_DIR, entryFile), 'utf8');
  const imports = [...entryText.matchAll(/@import\s+['"]([^'"]+)['"]\s*;/g)].map((m) => m[1]);

  assert.equal(imports.length, expectedImports.length, `${entryFile} should import ${expectedImports.length} ordered style modules`);
  assert.deepEqual(imports, expectedImports);

  const chunks = [];
  for (const rel of imports) {
    const full = path.resolve(STYLES_DIR, rel);
    assert.ok(fs.existsSync(full), `Missing CSS module: ${rel}`);
    const content = fs.readFileSync(full, 'utf8');
    assert.ok(content.trim().length > 0, `Empty CSS module: ${rel}`);
    const openBraces = (content.match(/\{/g) || []).length;
    const closeBraces = (content.match(/\}/g) || []).length;
    assert.equal(openBraces, closeBraces, `Unbalanced braces in ${rel}: {=${openBraces}, }=${closeBraces}`);
    chunks.push(content);
  }
  return chunks.join('\n');
}

test('P1 Phase 3: main.css is a thin ordered manifest and all 8 modular CSS partials have balanced braces', () => {
  loadManifestAndPartials('main.css', [
    './modules/01-tokens-and-base.css',
    './modules/02-lobby.css',
    './modules/03-community-and-portal.css',
    './modules/04-practice-and-exam.css',
    './modules/05-themes-and-workbenches.css',
    './modules/06-smart-study-and-college.css',
    './modules/07-sprint-and-admin.css',
    './modules/08-knowledge-and-diagnostic.css'
  ]);
});

test('P1 Phase 3: redesign.css is a thin ordered manifest and all 6 modular CSS partials have balanced braces', () => {
  loadManifestAndPartials('redesign.css', [
    './redesign/01-primitives-and-header.css',
    './redesign/02-today-dashboard.css',
    './redesign/03-practice-workarea.css',
    './redesign/04-study-guide-and-lists.css',
    './redesign/05-dialogs-media-and-responsive.css',
    './redesign/06-v5-coach-and-sync.css'
  ]);
});

test('P1 Phase 3: fully shadowed legacy rules removed from base modules while preserved in redesign modules', () => {
  const baseCss = fs.readFileSync(path.join(STYLES_DIR, 'modules/01-tokens-and-base.css'), 'utf8');
  const practiceCss = fs.readFileSync(path.join(STYLES_DIR, 'modules/04-practice-and-exam.css'), 'utf8');
  const knowCss = fs.readFileSync(path.join(STYLES_DIR, 'modules/08-knowledge-and-diagnostic.css'), 'utf8');
  const redesignCombined = loadManifestAndPartials('redesign.css', [
    './redesign/01-primitives-and-header.css',
    './redesign/02-today-dashboard.css',
    './redesign/03-practice-workarea.css',
    './redesign/04-study-guide-and-lists.css',
    './redesign/05-dialogs-media-and-responsive.css',
    './redesign/06-v5-coach-and-sync.css'
  ]);

  assert.doesNotMatch(baseCss, /^\.brandLink\s*\{/m);
  assert.doesNotMatch(baseCss, /^\.hubBackBtn\s*\{/m);
  assert.doesNotMatch(baseCss, /^\.primary:hover:enabled\s*\{/m);
  assert.doesNotMatch(baseCss, /^\.miniBtn\s*\{/m);
  assert.doesNotMatch(practiceCss, /^h3\s*\{\s*font-size:\s*17px;\s*\}/m);
  assert.doesNotMatch(knowCss, /^\.sgSubTabs button\s*\{/m);
  assert.doesNotMatch(knowCss, /^\.sgCard\.isDone \.sgCardIdx\s*\{/m);
  assert.doesNotMatch(knowCss, /^\.sgTip\s*\{/m);
  assert.doesNotMatch(knowCss, /^\.kpCheckItem\.isDone \.kpTickBtn\s*\{/m);

  // Authoritative v4 definitions remain intact in modularized redesign layer
  assert.match(redesignCombined, /^\.brandLink\s*\{/m);
  assert.match(redesignCombined, /^\.hubBackBtn\s*\{/m);
  assert.match(redesignCombined, /^\.miniBtn\s*\{/m);
  assert.match(redesignCombined, /^\.sgSubTabs button\s*\{/m);
  assert.match(redesignCombined, /^\.kpCheckItem\.isDone \.kpTickBtn\s*\{/m);
});
