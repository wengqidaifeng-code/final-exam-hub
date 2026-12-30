#!/usr/bin/env node
/**
 * Strict KaTeX + HTML + Pedagogical Coverage Audit across all 13 subject JSONs.
 * Runs real katex.renderToString(..., { throwOnError: true, strict: 'ignore' })
 * on every display ($$...$$) and inline ($...$) formula inside every studySection.
 */
import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';
import { SUBJECTS } from '../src/subjects/registry.js';

const ROOT = process.cwd();
const SUBJECTS_DIR = path.join(ROOT, 'public', 'data', 'subjects');

let totalSections = 0;
let totalFormulas = 0;
let totalExamples = 0;
let totalBytes = 0;
const failures = [];

for (const meta of SUBJECTS) {
  const filePath = path.join(SUBJECTS_DIR, `${meta.id}.json`);
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  let subSec = 0;
  let subForm = 0;
  let subEx = 0;
  let subBytes = 0;

  for (const ch of data.chapters || []) {
    for (const sec of ch.studySections || []) {
      totalSections++;
      subSec++;
      const html = String(sec.html || '');
      subBytes += Buffer.byteLength(html, 'utf8');
      totalBytes += Buffer.byteLength(html, 'utf8');

      const exMatches = html.match(/class="[^"]*\bsgExample\b/g);
      const exCount = exMatches ? exMatches.length : 0;
      subEx += exCount;
      totalExamples += exCount;

      const noCode = html
        .replace(/<pre\b[\s\S]*?<\/pre>/gi, '')
        .replace(/<code\b[\s\S]*?<\/code>/gi, '');

      // Check display math $$...$$
      const withoutDisplay = noCode.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => {
        totalFormulas++;
        subForm++;
        try {
          katex.renderToString(tex.trim(), { displayMode: true, throwOnError: true, strict: 'ignore' });
        } catch (err) {
          failures.push(`[${meta.id}:ch${ch.ch}:${sec.id}] Display KaTeX error: ${err.message} | ${tex.slice(0, 80)}`);
        }
        return '';
      });

      // Check inline math $...$
      withoutDisplay.replace(/(?<!\\)\$(?!\s)([^$\n<>]+?)(?<!\s)\$/g, (_, tex) => {
        totalFormulas++;
        subForm++;
        try {
          katex.renderToString(tex.trim(), { displayMode: false, throwOnError: true, strict: 'ignore' });
        } catch (err) {
          failures.push(`[${meta.id}:ch${ch.ch}:${sec.id}] Inline KaTeX error: ${err.message} | ${tex.slice(0, 80)}`);
        }
        return '';
      });

      // Verify zero unrendered raw $ remaining outside escaped \$
      const residual = withoutDisplay
        .replace(/(?<!\\)\$(?!\s)([^$\n<>]+?)(?<!\s)\$/g, '')
        .replace(/\\\$/g, '');
      if (residual.includes('$')) {
        const idx = residual.indexOf('$');
        failures.push(
          `[${meta.id}:ch${ch.ch}:${sec.id}] Unrendered '$' fragment: ${residual.slice(Math.max(0, idx - 25), idx + 45)}`
        );
      }
    }
  }

  console.log(
    `${meta.id.padEnd(26)} | ch=${String(data.chapters.length).padStart(2)} | sec=${String(subSec).padStart(2)} | ex=${String(subEx).padStart(3)} | formulas=${String(subForm).padStart(4)} | ${(subBytes / 1024).toFixed(1).padStart(6)} KB`
  );
}

console.log(
  `\nTOTAL: ${SUBJECTS.length} subjects | ${totalSections} sections | ${totalExamples} worked examples | ${totalFormulas} KaTeX formulas | ${(totalBytes / 1024).toFixed(1)} KB`
);

if (failures.length) {
  console.error(`\nFAILED with ${failures.length} KaTeX/rendering errors:`);
  for (const f of failures.slice(0, 30)) console.error('  ERROR:', f);
  process.exit(1);
}
console.log('ALL KaTeX formulas rendered cleanly with throwOnError: true!');
