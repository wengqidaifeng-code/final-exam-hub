import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';

import { SUBJECTS } from '../src/subjects/registry.js';
import { renderGuideHtml } from '../src/core/render.js';

const ROOT = process.cwd();
const SUBJECTS_DIR = path.join(ROOT, 'public', 'data', 'subjects');

test('Zero-base Study Guides: all 13 subjects cover every chapter with rich pedagogical blocks and examples', () => {
  let totalChapters = 0;
  let totalSections = 0;
  let totalExamples = 0;

  for (const meta of SUBJECTS) {
    const data = JSON.parse(fs.readFileSync(path.join(SUBJECTS_DIR, `${meta.id}.json`), 'utf8'));
    assert.ok(
      typeof data.meta?.studyGuideNotice === 'string' && data.meta.studyGuideNotice.length >= 30,
      `${meta.id} should define a pedagogical studyGuideNotice`
    );

    let subExamples = 0;
    let subIntuitions = 0;
    for (const ch of data.chapters || []) {
      totalChapters++;
      const secs = ch.studySections || [];
      assert.ok(secs.length >= 2, `${meta.id} ${ch.code} should have >=2 rich studySections, got ${secs.length}`);
      for (const sec of secs) {
        totalSections++;
        assert.ok(sec.id && sec.title && sec.html, `${meta.id} section missing id/title/html`);
        assert.equal(/<script\b|\son[a-z]+\s*=/i.test(sec.html), false, `${meta.id}:${sec.id} contains unsafe markup`);
        if (sec.html.includes('sgIntuition')) subIntuitions++;
        const exMatches = sec.html.match(/class="[^"]*\bsgExample\b/g);
        if (exMatches) {
          subExamples += exMatches.length;
          totalExamples += exMatches.length;
        }
      }
    }

    assert.ok(
      subIntuitions >= data.chapters.length,
      `${meta.id} should include zero-base intuition blocks across chapters (got ${subIntuitions})`
    );
    assert.ok(
      subExamples >= data.chapters.length,
      `${meta.id} should include worked examples across chapters (got ${subExamples})`
    );
  }

  assert.equal(totalChapters, 107);
  assert.ok(totalSections >= 390, `Expected >=390 study sections across 13 subjects, got ${totalSections}`);
  assert.ok(totalExamples >= 450, `Expected >=450 worked examples across 13 subjects, got ${totalExamples}`);
});

test('Zero-base Study Guides: every KaTeX formula across all 13 subjects renders cleanly with zero errors', () => {
  let formulaCount = 0;

  for (const meta of SUBJECTS) {
    const data = JSON.parse(fs.readFileSync(path.join(SUBJECTS_DIR, `${meta.id}.json`), 'utf8'));
    for (const ch of data.chapters || []) {
      for (const sec of ch.studySections || []) {
        const html = String(sec.html || '');
        const noCode = html
          .replace(/<pre\b[\s\S]*?<\/pre>/gi, '')
          .replace(/<code\b[\s\S]*?<\/code>/gi, '');

        const withoutDisplay = noCode.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => {
          formulaCount++;
          katex.renderToString(tex.trim(), { displayMode: true, throwOnError: true, strict: 'ignore' });
          return '';
        });

        withoutDisplay.replace(/(?<!\\)\$(?!\s)([^$\n<>]+?)(?<!\s)\$/g, (_, tex) => {
          formulaCount++;
          katex.renderToString(tex.trim(), { displayMode: false, throwOnError: true, strict: 'ignore' });
          return '';
        });

        const residual = withoutDisplay
          .replace(/(?<!\\)\$(?!\s)([^$\n<>]+?)(?<!\s)\$/g, '')
          .replace(/\\\$/g, '');
        assert.equal(
          residual.includes('$'),
          false,
          `${meta.id}:${sec.id} contains unrendered '$' fragment`
        );
      }
    }
  }

  assert.ok(formulaCount >= 15000, `Expected >=15000 verified KaTeX formulas, got ${formulaCount}`);
});

test('renderGuideHtml: protects code/pre shell vars, unescapes \\$, and renders pedagogical math', () => {
  const sample =
    '<div class="sgIntuition"><p>价格约 \\$100，变量 <code>$1</code> 与 <code>$?</code>，公式 $A_{uf} = -\\frac{R_f}{R_1}$</p>' +
    '<pre><code>echo "$HOME $?"</code></pre></div>';
  const rendered = renderGuideHtml(sample);
  assert.ok(rendered.includes('价格约 $100'), 'escaped \\$ should render as literal $');
  assert.ok(rendered.includes('<code>$1</code>') && rendered.includes('<code>$?</code>'));
  assert.ok(rendered.includes('echo "$HOME $?"'));
  assert.ok(rendered.includes('katex'), 'inline formula should render via KaTeX');
  assert.equal(rendered.includes('katex-error'), false, 'KaTeX output must not contain error spans');
});
