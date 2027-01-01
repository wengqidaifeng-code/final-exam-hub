import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { renderGuideHtml } from '../src/core/render.js';
import {
  buildBilingualPairs,
  extractTranslationBody,
  extractUnderlinedTerms,
  normalizeSpellAnswer
} from '../src/core/studyTools.js';
import {
  setLexiconForTest,
  lookupWordInContext,
  analyzeWordMorphology,
  findMatchingPhrase
} from '../src/core/englishWordLookup.js';

const ROOT = process.cwd();
const ET_PATH = path.join(ROOT, 'public', 'data', 'subjects', 'english-translation.json');
const E4_PATH = path.join(ROOT, 'public', 'data', 'subjects', 'english-iv.json');
const LEX_PATH = path.join(ROOT, 'public', 'data', 'english-lexicon.json');

const et = JSON.parse(fs.readFileSync(ET_PATH, 'utf8'));
const e4 = JSON.parse(fs.readFileSync(E4_PATH, 'utf8'));
const lex = JSON.parse(fs.readFileSync(LEX_PATH, 'utf8'));

test('English translation pairs: all 30 passages have exact aligned pairs without wrapper leaks', () => {
  const etTrans = et.questions.filter((q) => q.t === '英译汉' || q.t === '汉译英');
  const e4Trans = e4.questions.filter((q) => q.t === '英译中');
  assert.equal(etTrans.length, 20);
  assert.equal(e4Trans.length, 10);

  const norm = (s) => String(s || '').replace(/\s+/g, '');
  for (const q of [...etTrans, ...e4Trans]) {
    assert.ok(Array.isArray(q.pairs) && q.pairs.length >= 1, `${q.id} must define explicit pairs`);
    const built = buildBilingualPairs(q.mat, q.ans, q.pairs);
    assert.equal(built.length, q.pairs.length);
    for (const p of built) {
      assert.ok(p.src.trim().length > 0 && p.tgt.trim().length > 0, `${q.id} has empty pair`);
      assert.equal(/【参考译文】|【拆句与采分提示】/.test(p.tgt), false, `${q.id} leaked commentary wrapper`);
    }
    assert.equal(norm(built.map((p) => p.src).join('')), norm(q.mat), `${q.id} src pairs drifted from mat`);
    const pureAns = extractTranslationBody(q.ans);
    assert.equal(norm(built.map((p) => p.tgt).join('')), norm(pureAns), `${q.id} tgt pairs drifted from ans`);
  }
});

test('English study guides: renderGuideHtml renders ==...== underlines and titles have no raw <code> tags', () => {
  const rendered = renderGuideHtml('<p>重点词 ==depth== 与 <code>$HOME</code>，公式 $x=1$</p><pre><code>==keep==</code></pre>');
  assert.ok(rendered.includes('<u class="ulTerm">depth</u>'));
  assert.ok(rendered.includes('<code>$HOME</code>'));
  assert.ok(rendered.includes('<code>==keep==</code>'));

  for (const d of [et, e4]) {
    for (const ch of d.chapters) {
      for (const sec of ch.studySections || []) {
        assert.equal(/<[a-z]+/i.test(sec.title), false, `${d.id}:${sec.id} title contains raw HTML: ${sec.title}`);
        const html = renderGuideHtml(sec.html);
        const noCode = html.replace(/<pre\b[\s\S]*?<\/pre>/gi, '').replace(/<code\b[\s\S]*?<\/code>/gi, '');
        assert.equal(/==[^=\n<>]{1,60}==/.test(noCode), false, `${d.id}:${sec.id} still has unrendered ==...==`);
      }
    }
  }
});

test('english-iv typos, quotes, and example fallbacks are fixed', () => {
  const qMap = new Map(e4.questions.map((q) => [q.id, q]));
  assert.ok(qMap.get('e4-trans-4').mat.endsWith('"'));
  assert.ok(qMap.get('e4-trans-4').ans.includes('究竟在找什么。”'));
  assert.ok(qMap.get('e4-trans-5').mat.includes('passions. Mesmerized'));
  assert.ok(qMap.get('e4-trans-5').mat.includes('the Wild'));
  assert.ok(qMap.get('e4-trans-8').mat.includes('teens, he'));
  assert.ok(qMap.get('e4-itw-5-1').q.includes('McCandless’s'));
  assert.ok(qMap.get('e4-itw-5-3').q.includes("McDonald's"));
  assert.ok(qMap.get('e4-itw-5-10').q.includes('McCandless'));
  assert.ok(qMap.get('e4-itw-7-5').o.some((o) => o.includes('sexually innocent')));
  assert.ok(qMap.get('e4-itw-10-1').o.some((o) => o.includes('claim the body')));
  assert.ok(qMap.get('e4-itw-16-6').q.includes('Teklanika'));
  assert.ok(qMap.get('e4-itw-17-4').o.some((o) => o.includes('caliber')));
  assert.ok(qMap.get('e4-itw-17-8').o.some((o) => o.includes('grizzly')));
  assert.ok(qMap.get('e4-read-u8-2').q.includes('is not what'));
  assert.ok(qMap.get('e4-read-u8-3').o.some((o) => o.includes('Rodger')));
  assert.ok(qMap.get('e4-read-u8-4').q.includes('#notallmen'));

  const exMap = new Map((e4.examples || []).map((e) => [e.id, e]));
  assert.ok(exMap.get('e4-ex2').fullAns && exMap.get('e4-ex2').fullAns.length > 80);
  assert.ok(exMap.get('e4-ex5').fullAns && exMap.get('e4-ex5').fullAns.length > 80);
});

test('extractUnderlinedTerms: unique vocabKey, stripped quotes, full-sentence/grammar tagging & spelling normalization', () => {
  const terms = extractUnderlinedTerms(et.questions);
  const keys = new Set(terms.map((t) => t.vocabKey));
  assert.equal(keys.size, terms.length, 'every extracted term must have a unique vocabKey');

  const setItem = terms.find((t) => t.id === 'eng-s22');
  assert.equal(setItem.term, 'set');
  const baseItems = terms.filter((t) => t.term === 'base');
  assert.equal(baseItems.length, 2);
  assert.notEqual(baseItems[0].vocabKey, baseItems[1].vocabKey);

  const fullSent = terms.find((t) => t.id === 'eng-s40');
  assert.equal(fullSent.isFullSentence, true);
  const grammarItem = terms.find((t) => t.id === 'eng-s52');
  assert.equal(grammarItem.isGrammarLabel, true);

  assert.equal(normalizeSpellAnswer('“Set”.'), 'set');
  assert.equal(normalizeSpellAnswer('less through/and more from'), 'less through / and more from');
});

test('cheatsheetModal Unit 3 rules match textbook source', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src', 'views', 'cheatsheetModal.js'), 'utf8');
  assert.ok(src.includes('构词法') && src.includes('上下文语境或词语搭配') && src.includes('不同学科或专业类型'));
  assert.ok(src.includes('buildEnglishIvSheet'));
});

test('english-lexicon.json achieves 100% lookup coverage across both English subjects', () => {
  setLexiconForTest(lex);
  const missing = [];
  for (const d of [et, e4]) {
    for (const q of d.questions) {
      for (const txt of [q.mat || '', q.q || '', ...(q.o || []), q.ans || '', q.key || '']) {
        const matches = String(txt).match(/[A-Za-z]{2,}(?:['’\-][A-Za-z]+)*/g) || [];
        for (const w of matches) {
          const res = analyzeWordMorphology(w, lex);
          if (!res.entry?.zh) {
            missing.push(`${d.id}:${q.id}:${w}`);
          }
        }
      }
    }
  }
  assert.equal(missing.length, 0, `Unresolved English words: ${missing.slice(0, 15).join(', ')}`);
});

test('lookupWordInContext resolves inflections, contractions, compounds, phrases, proper nouns, overrides & aligned sentence', () => {
  setLexiconForTest(lex);
  const ec1 = et.questions.find((q) => q.id === 'eng-ec1');
  const veryRes = lookupWordInContext({
    word: 'very',
    sentence: 'He points out that he always experienced much difficulty in expressing himself clearly and concisely, but he believes that this very difficulty may have had the compensating advantage of forcing him to think long and intently about every sentence, and thus enabling him to detect errors in reasoning and in his own observations.',
    question: ec1,
    lexicon: lex
  });
  assert.equal(veryRes.found, true);
  assert.ok(veryRes.courseNote.includes('正是'));
  assert.ok(veryRes.alignedTranslation.includes('扬长避短'));

  const infRes = lookupWordInContext({ word: 'infatuated', sentence: 'McCandless had been infatuated with London since childhood.', lexicon: lex });
  assert.equal(infRes.found, true);
  assert.equal(infRes.lemma, 'infatuate');
  assert.ok(infRes.ipa.includes('ɪ'));

  const contrRes = lookupWordInContext({ word: "he'd", sentence: "He'd successfully kept Jan Burres at arm's length.", lexicon: lex });
  assert.equal(contrRes.found, true);
  assert.equal(contrRes.lemma, 'he');
  assert.ok(contrRes.formNote.includes('缩写'));

  const phrase = findMatchingPhrase("He'd successfully kept Jan Burres at arm's length.", 'arm', lex, 'arm');
  assert.ok(phrase && phrase.phrase === "at arm's length");

  const hyphRes = lookupWordInContext({ word: 'self-effacing', sentence: 'quiet, smart, easy-going and self-effacing', lexicon: lex });
  assert.equal(hyphRes.found, true);

  const properRes = lookupWordInContext({ word: 'Teklanika', sentence: 'The Teklanika River is uncrossable.', lexicon: lex });
  assert.equal(properRes.found, true);
  assert.equal(properRes.isProper, true);
  assert.ok(properRes.zh.includes('特克拉尼卡河'));

  const baseElec = lookupWordInContext({ word: 'base', question: et.questions.find((q) => q.id === 'eng-s20'), lexicon: lex });
  const baseChem = lookupWordInContext({ word: 'base', question: et.questions.find((q) => q.id === 'eng-s21'), lexicon: lex });
  assert.ok(baseElec.courseNote.includes('基极'));
  assert.ok(baseChem.courseNote.includes('碱'));
});

test('Post-answer gating invariants are enforced in practice, specialEnglish, browse, and exams views', () => {
  const practiceSrc = fs.readFileSync(path.join(ROOT, 'src', 'views', 'subject', 'practice.js'), 'utf8');
  assert.ok(practiceSrc.includes('else if (singleShowAnswer)'));
  assert.ok(practiceSrc.includes('.reciteListCard:not(.isMasked)'));
  assert.ok(practiceSrc.includes('closeWordPopover()'));

  const specialSrc = fs.readFileSync(path.join(ROOT, 'src', 'views', 'subject', 'specialEnglish.js'), 'utf8');
  assert.ok(specialSrc.includes('.sentenceCard.isRevealed .biSrc'));
  assert.ok(specialSrc.includes('.flashCard.isChecked .ansPanel'));
  assert.ok(specialSrc.includes('buildBilingualPairs(activePassage.mat || activePassage.q, activePassage.ans, activePassage.pairs)'));

  const examsSrc = fs.readFileSync(path.join(ROOT, 'src', 'views', 'subject', 'exams.js'), 'utf8');
  // Must only appear twice (renderExamReport + post-submit grading screen), never in active exam desk
  const callCount = (examsSrc.match(/enableClickableEnglishWords\(/g) || []).length;
  assert.equal(callCount, 2);

  const swSrc = fs.readFileSync(path.join(ROOT, 'public', 'sw.js'), 'utf8');
  assert.ok(swSrc.includes('english-lexicon'));

  const cssSrc = fs.readFileSync(path.join(ROOT, 'src', 'styles', 'wordPopover.css'), 'utf8');
  const openBraces = (cssSrc.match(/\{/g) || []).length;
  const closeBraces = (cssSrc.match(/\}/g) || []).length;
  assert.equal(openBraces, closeBraces, 'wordPopover.css must have balanced braces');
});
