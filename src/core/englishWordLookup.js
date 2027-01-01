/**
 * Offline English Word Lookup & Contextual Analysis Engine
 *
 * Powers post-answer click-any-word lookups across both English subjects
 * (`english-translation` & `english-iv`) using:
 * 1. `public/data/english-lexicon.json` (100% coverage of all words in both banks)
 * 2. Morphological & contraction/possessive/compound resolution
 * 3. Multi-word phrase & idiom matching inside the clicked sentence
 * 4. Course-specific contextual overrides & exact aligned sentence translation
 *    from `question.pairs` + automatic question考点 linking
 */

const LEXICON_URL = './data/english-lexicon.json';

let cachedLexicon = null;
let pendingPromise = null;

const IRREGULAR_MAP = {
  was: 'be', were: 'be', been: 'be', am: 'be', is: 'be', are: 'be',
  had: 'have', has: 'have',
  did: 'do', does: 'do', done: 'do',
  went: 'go', gone: 'go',
  came: 'come',
  saw: 'see', seen: 'see',
  got: 'get', gotten: 'get',
  made: 'make',
  took: 'take', taken: 'take',
  gave: 'give', given: 'give',
  found: 'find',
  thought: 'think',
  told: 'tell',
  said: 'say',
  left: 'leave',
  felt: 'feel',
  kept: 'keep',
  held: 'hold',
  brought: 'bring',
  wrote: 'write', written: 'write',
  knew: 'know', known: 'know',
  shown: 'show', showed: 'show',
  sank: 'sink', sunk: 'sink',
  struck: 'strike',
  swept: 'sweep',
  built: 'build',
  driven: 'drive', drove: 'drive',
  fled: 'flee',
  lost: 'lose',
  meant: 'mean',
  taught: 'teach',
  broken: 'break', broke: 'break',
  hidden: 'hide', hid: 'hide',
  chosen: 'choose', chose: 'choose',
  forgiven: 'forgive', forgave: 'forgive',
  sold: 'sell',
  spent: 'spend',
  caught: 'catch',
  slept: 'sleep',
  won: 'win',
  read: 'read',
  led: 'lead',
  understood: 'understand',
  began: 'begin', begun: 'begin',
  ran: 'run',
  shook: 'shake', shaken: 'shake',
  spread: 'spread',
  fed: 'feed',
  shot: 'shoot',
  met: 'meet',
  sat: 'sit',
  stood: 'stand',
  became: 'become',
  men: 'man',
  women: 'woman',
  children: 'child',
  people: 'person',
  lives: 'life',
  knives: 'knife',
  wolves: 'wolf',
  feet: 'foot',
  teeth: 'tooth',
  better: 'good',
  best: 'good',
  worse: 'bad',
  worst: 'bad',
  further: 'far',
  farther: 'far',
};

const CONTRACTIONS = {
  "don't": { lemma: 'do', note: '否定缩写 do not' },
  "doesn't": { lemma: 'do', note: '否定缩写 does not' },
  "didn't": { lemma: 'do', note: '否定缩写 did not' },
  "can't": { lemma: 'can', note: '否定缩写 cannot' },
  "couldn't": { lemma: 'could', note: '否定缩写 could not' },
  "won't": { lemma: 'will', note: '否定缩写 will not' },
  "wouldn't": { lemma: 'would', note: '否定缩写 would not' },
  "shouldn't": { lemma: 'should', note: '否定缩写 should not' },
  "isn't": { lemma: 'be', note: '否定缩写 is not' },
  "aren't": { lemma: 'be', note: '否定缩写 are not' },
  "wasn't": { lemma: 'be', note: '否定缩写 was not' },
  "weren't": { lemma: 'be', note: '否定缩写 were not' },
  "hasn't": { lemma: 'have', note: '否定缩写 has not' },
  "haven't": { lemma: 'have', note: '否定缩写 have not' },
  "hadn't": { lemma: 'have', note: '否定缩写 had not' },
  "he'd": { lemma: 'he', note: '缩写 he had / he would' },
  "she'd": { lemma: 'she', note: '缩写 she had / she would' },
  "we'd": { lemma: 'we', note: '缩写 we had / we would' },
  "they'd": { lemma: 'they', note: '缩写 they had / they would' },
  "i'd": { lemma: 'i', note: '缩写 I had / I would' },
  "it's": { lemma: 'it', note: '缩写 it is / it has' },
  "that's": { lemma: 'that', note: '缩写 that is' },
  "there's": { lemma: 'there', note: '缩写 there is' },
  "i'm": { lemma: 'be', note: '缩写 I am' },
  "i'll": { lemma: 'will', note: '缩写 I will' },
  "we're": { lemma: 'be', note: '缩写 we are' },
  "they're": { lemma: 'be', note: '缩写 they are' },
  "you're": { lemma: 'be', note: '缩写 you are' },
  "one's": { lemma: 'one', note: '所有格（某人的）' },
  "i've": { lemma: 'have', note: '缩写 I have' },
  "we've": { lemma: 'have', note: '缩写 we have' },
  "they've": { lemma: 'have', note: '缩写 they have' },
};

export function setLexiconForTest(data) {
  cachedLexicon = data || null;
  pendingPromise = null;
}

export function getLoadedLexicon() {
  return cachedLexicon;
}

export function loadEnglishLexicon() {
  if (cachedLexicon) return Promise.resolve(cachedLexicon);
  if (pendingPromise) return pendingPromise;
  if (typeof fetch !== 'function') {
    return Promise.resolve({ version: 1, words: {}, properNouns: {}, phrases: {}, contextOverrides: {} });
  }
  pendingPromise = fetch(LEXICON_URL)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((data) => {
      cachedLexicon = data && typeof data === 'object'
        ? data
        : { version: 1, words: {}, properNouns: {}, phrases: {}, contextOverrides: {} };
      return cachedLexicon;
    })
    .catch(() => {
      pendingPromise = null;
      return { version: 1, words: {}, properNouns: {}, phrases: {}, contextOverrides: {} };
    });
  return pendingPromise;
}

function normToken(raw = '') {
  return String(raw || '')
    .trim()
    .replace(/^[“”""'‘’([{\s.,;:!?]+|[“”""'‘’)\]}\s.,;:!?]+$/g, '')
    .replace(/’/g, "'")
    .toLowerCase();
}

function resolveWordChain(key, words, maxHops = 4) {
  const entry = words?.[key];
  if (!entry) return null;
  let cur = entry;
  let zh = cur.zh || '';
  let ipa = cur.ipa || '';
  let pos = cur.pos || '';
  let tags = Array.isArray(cur.tags) ? cur.tags : [];
  let lemma = cur.lemma || key;
  const form = cur.form || '';

  let hops = 0;
  let ptr = cur.lemma;
  while (ptr && ptr !== key && words[ptr] && hops < maxHops) {
    const base = words[ptr];
    lemma = ptr;
    if (!zh && base.zh) zh = base.zh;
    if (!ipa && base.ipa) ipa = base.ipa;
    if (!pos && base.pos) pos = base.pos;
    if (!tags.length && Array.isArray(base.tags) && base.tags.length) tags = base.tags;
    ptr = base.lemma && base.lemma !== ptr ? base.lemma : null;
    hops++;
  }

  return { zh, ipa, pos, tags, lemma, form };
}

function regularLemmaCandidates(w) {
  const cands = [];
  if (w.endsWith("'s") && w.length > 3) cands.push([w.slice(0, -2), '名词所有格']);
  if (w.endsWith("s'") && w.length > 3) cands.push([w.slice(0, -1), '复数名词所有格'], [w.slice(0, -2), '复数名词所有格']);
  if (w.endsWith('ies') && w.length > 4) cands.push([`${w.slice(0, -3)}y`, '复数 / 第三人称单数']);
  if (w.endsWith('ves') && w.length > 4) cands.push([`${w.slice(0, -3)}f`, '复数'], [`${w.slice(0, -3)}fe`, '复数']);
  if (w.endsWith('es') && w.length > 3) cands.push([w.slice(0, -2), '复数 / 第三人称单数'], [w.slice(0, -1), '复数 / 第三人称单数']);
  if (w.endsWith('s') && !w.endsWith('ss') && w.length > 2) cands.push([w.slice(0, -1), '复数 / 第三人称单数']);
  if (w.endsWith('ied') && w.length > 4) cands.push([`${w.slice(0, -3)}y`, '过去式 / 过去分词']);
  if (w.endsWith('ed') && w.length > 3) {
    cands.push([w.slice(0, -2), '过去式 / 过去分词'], [w.slice(0, -1), '过去式 / 过去分词']);
    if (w.length > 4 && w[w.length - 3] === w[w.length - 4]) {
      cands.push([w.slice(0, -3), '过去式 / 过去分词']);
    }
  }
  if (w.endsWith('ing') && w.length > 4) {
    cands.push([w.slice(0, -3), '现在分词 / 动名词'], [`${w.slice(0, -3)}e`, '现在分词 / 动名词']);
    if (w.length > 5 && w[w.length - 4] === w[w.length - 5]) {
      cands.push([w.slice(0, -4), '现在分词 / 动名词']);
    }
  }
  if (w.endsWith('er') && w.length > 4) {
    cands.push([w.slice(0, -2), '比较级 / 派生词'], [w.slice(0, -1), '比较级 / 派生词']);
  }
  if (w.endsWith('est') && w.length > 5) {
    cands.push([w.slice(0, -3), '最高级'], [w.slice(0, -2), '最高级']);
  }
  if (w.endsWith('ly') && w.length > 4) cands.push([w.slice(0, -2), '副词形式'], [`${w.slice(0, -3)}y`, '副词形式']);
  return cands;
}

export function analyzeWordMorphology(rawWord, lexicon = null) {
  const lex = lexicon || cachedLexicon || { words: {}, properNouns: {} };
  const words = lex.words || {};
  const proper = lex.properNouns || {};
  const cleaned = normToken(rawWord);
  if (!cleaned) {
    return { word: '', lemma: '', formNote: '', entry: null, isProper: false };
  }

  // 1. Direct proper noun match
  if (proper[cleaned]) {
    const p = proper[cleaned];
    return {
      word: cleaned,
      lemma: p.display || cleaned,
      formNote: '',
      entry: { zh: p.zh || '', ipa: p.ipa || '', pos: p.pos || '专有名词', tags: ['专有名词'] },
      isProper: true,
    };
  }

  // 2. Contractions (prefer explicit expansion note even if contraction exists in dict)
  if (CONTRACTIONS[cleaned]) {
    const c = CONTRACTIONS[cleaned];
    const base = resolveWordChain(c.lemma, words);
    const own = resolveWordChain(cleaned, words);
    if (base && base.zh) {
      return {
        word: cleaned,
        lemma: c.lemma,
        formNote: c.note,
        entry: own && own.zh ? { ...base, ipa: own.ipa || base.ipa, zh: `${own.zh}；原型 ${c.lemma}：${base.zh}` } : base,
        isProper: false,
      };
    }
  }

  // 3. Direct word match (follows lemma chain automatically)
  const direct = resolveWordChain(cleaned, words);
  if (direct && direct.zh) {
    const hasDiffLemma = direct.lemma && direct.lemma !== cleaned;
    return {
      word: cleaned,
      lemma: direct.lemma || cleaned,
      formNote: hasDiffLemma ? direct.form || `原型 ${direct.lemma}` : '',
      entry: direct,
      isProper: false,
    };
  }

  // 4. Possessive stripping before proper nouns & words
  if (cleaned.endsWith("'s") && cleaned.length > 3) {
    const stem = cleaned.slice(0, -2);
    if (proper[stem]) {
      const p = proper[stem];
      return {
        word: cleaned,
        lemma: p.display || stem,
        formNote: '所有格',
        entry: { zh: p.zh || '', ipa: p.ipa || '', pos: p.pos || '专有名词', tags: ['专有名词'] },
        isProper: true,
      };
    }
    const stemResolved = resolveWordChain(stem, words);
    if (stemResolved && stemResolved.zh) {
      return { word: cleaned, lemma: stemResolved.lemma || stem, formNote: '所有格', entry: stemResolved, isProper: false };
    }
  }

  // 5. Irregular forms
  if (IRREGULAR_MAP[cleaned]) {
    const lm = IRREGULAR_MAP[cleaned];
    const base = resolveWordChain(lm, words);
    if (base && base.zh) {
      return { word: cleaned, lemma: lm, formNote: '不规则变形', entry: base, isProper: false };
    }
  }

  // 6. Regular suffix stripping
  for (const [cand, note] of regularLemmaCandidates(cleaned)) {
    if (proper[cand]) {
      const p = proper[cand];
      return {
        word: cleaned,
        lemma: p.display || cand,
        formNote: note,
        entry: { zh: p.zh || '', ipa: p.ipa || '', pos: p.pos || '专有名词', tags: ['专有名词'] },
        isProper: true,
      };
    }
    const resolved = resolveWordChain(cand, words);
    if (resolved && resolved.zh) {
      return { word: cleaned, lemma: resolved.lemma || cand, formNote: note, entry: resolved, isProper: false };
    }
  }

  // 7. Hyphenated compound decomposition fallback (e.g. "self-effacing", "old-world")
  if (cleaned.includes('-')) {
    const parts = cleaned.split('-').filter((s) => s.length >= 2);
    if (parts.length >= 2) {
      const partResults = parts.map((pt) => analyzeWordMorphology(pt, lex)).filter((r) => r.entry?.zh);
      if (partResults.length) {
        const gloss = partResults
          .map((r) => `${r.word}：${String(r.entry.zh).split(/[；;，,]/)[0]}`)
          .join(' ＋ ');
        return {
          word: cleaned,
          lemma: cleaned,
          formNote: '合成词拆解',
          entry: { zh: gloss, ipa: '', pos: '合成词', tags: [] },
          isProper: false,
        };
      }
    }
  }

  return { word: cleaned, lemma: cleaned, formNote: '', entry: null, isProper: false };
}

function escapeRegExp(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function findMatchingPhrase(sentence = '', word = '', lexicon = null, lemma = '') {
  const lex = lexicon || cachedLexicon || {};
  const phrases = lex.phrases || {};
  const sentLower = String(sentence || '').replace(/’/g, "'").toLowerCase();
  const wLower = normToken(word);
  const lLower = normToken(lemma);
  if (!sentLower || !wLower) return null;

  const hits = [];
  for (const [phrase, info] of Object.entries(phrases)) {
    const pLower = phrase.replace(/’/g, "'").toLowerCase();
    if (!sentLower.includes(pLower)) continue;
    const tokens = pLower
      .split(/[^a-z']+/)
      .flatMap((t) => (t.endsWith("'s") && t.length > 2 ? [t, t.slice(0, -2)] : [t]))
      .filter(Boolean);
    const matchesClicked = tokens.some(
      (t) => t === wLower || (lLower && t === lLower) || (wLower.length >= 4 && t.startsWith(wLower.slice(0, 4)) && Math.abs(t.length - wLower.length) <= 3)
    );
    if (!matchesClicked) continue;
    // Check whole-phrase word boundary in sentence
    const re = new RegExp(`(?<![a-z])${escapeRegExp(pLower)}(?![a-z])`, 'i');
    if (re.test(sentLower)) {
      hits.push({ phrase, zh: info.zh || '', ctx: info.ctx || '', len: pLower.length });
    }
  }

  if (!hits.length) return null;
  hits.sort((a, b) => b.len - a.len);
  return { phrase: hits[0].phrase, zh: hits[0].zh, ctx: hits[0].ctx };
}

function normMatchText(s = '') {
  return String(s || '')
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/==/g, '')
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, ' ')
    .trim();
}

export function findSentenceContext(word = '', sentence = '', question = null) {
  const out = { alignedSentence: sentence || '', alignedTranslation: '', questionKeyNote: '' };
  if (!question) return out;

  // 1. Match sentence against explicit `question.pairs` for exact aligned Chinese translation
  const pairs = Array.isArray(question.pairs) ? question.pairs : [];
  if (pairs.length && sentence) {
    const targetNorm = normMatchText(sentence);
    let best = null;
    let bestScore = 0;

    for (const pair of pairs) {
      const srcNorm = normMatchText(pair.src);
      const tgtNorm = normMatchText(pair.tgt);
      if (!srcNorm && !tgtNorm) continue;

      let score = 0;
      if (targetNorm && (srcNorm === targetNorm || tgtNorm === targetNorm)) {
        score = 1000;
      } else if (targetNorm && targetNorm.length >= 8 && (srcNorm.includes(targetNorm) || tgtNorm.includes(targetNorm))) {
        score = 500 + Math.min(targetNorm.length, 200);
      } else if (targetNorm && srcNorm.length >= 8 && targetNorm.includes(srcNorm)) {
        score = 400 + Math.min(srcNorm.length, 200);
      } else {
        const wSet = new Set(targetNorm.split(' ').filter((t) => t.length >= 3));
        const pTokens = `${srcNorm} ${tgtNorm}`.split(' ').filter((t) => t.length >= 3);
        if (wSet.size && pTokens.length) {
          let overlap = 0;
          for (const t of pTokens) if (wSet.has(t)) overlap++;
          const ratio = overlap / Math.max(1, Math.min(wSet.size, pTokens.length));
          if (ratio >= 0.45 && overlap >= 2) score = ratio * 100 + overlap;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        best = pair;
      }
    }

    if (best) {
      // For EC (English→Chinese) show tgt; for CE (Chinese→English) show src (Chinese meaning)
      const isEnglishTarget = /^[A-Za-z0-9\s.,;:'"!?()—–-]+$/.test(best.tgt.slice(0, 40));
      out.alignedSentence = isEnglishTarget ? best.tgt : best.src;
      out.alignedTranslation = isEnglishTarget ? best.src : best.tgt;
    }
  }

  // 2. Surface automatic 本题考点关联 note if word matches underlined terms, key, walk, or vocab answer
  const wLower = normToken(word);
  if (wLower.length >= 2) {
    const qText = String(question.q || '');
    const ulMatches = [...qText.matchAll(/==([^=\n]+)==/g)].map((m) => m[1].trim());
    const hitUl = ulMatches.find((u) => new RegExp(`(?<![a-z])${escapeRegExp(wLower)}(?![a-z])`, 'i').test(u));
    if (hitUl && Array.isArray(question.o) && question.a?.length) {
      const idx = 'ABCDEFGH'.indexOf(question.a[0]);
      const opt = idx >= 0 ? question.o[idx] : '';
      if (opt) {
        out.questionKeyNote = `本题划线考点「${hitUl}」→ 语境正确译法：${opt}`;
        return out;
      }
    }

    // Check press vocabulary fill-in answer (english-iv)
    if (question.t === '词汇填空' && Array.isArray(question.o) && question.a?.length) {
      const idx = 'ABCDEFGH'.indexOf(question.a[0]);
      const correctWord = idx >= 0 ? String(question.o[idx] || '').trim() : '';
      if (correctWord && normToken(correctWord).includes(wLower)) {
        out.questionKeyNote = `本题核心答案词：${question.key || correctWord}`;
        return out;
      }
    }

    // Check walkthrough lines
    if (Array.isArray(question.walk?.lines)) {
      const hitLine = question.walk.lines.find(
        ([en]) => new RegExp(`(?<![a-z])${escapeRegExp(wLower)}(?![a-z])`, 'i').test(String(en || ''))
      );
      if (hitLine && hitLine[1]) {
        out.questionKeyNote = `逐句拆解：${hitLine[1]}`;
        return out;
      }
    }

    // Check `question.key`
    const keyStr = String(question.key || '');
    if (keyStr && new RegExp(`(?<![a-z])${escapeRegExp(wLower)}(?![a-z])`, 'i').test(keyStr)) {
      out.questionKeyNote = `本题得分要点：${keyStr}`;
    }
  }

  return out;
}

export function lookupWordInContext({ word, sentence = '', question = null, lexicon = null } = {}) {
  const lex = lexicon || cachedLexicon || { words: {}, properNouns: {}, phrases: {}, contextOverrides: {} };
  const morph = analyzeWordMorphology(word, lex);
  const wLower = normToken(word);
  const lLower = normToken(morph.lemma);

  // Course/question-specific override
  const qOverrides = (question?.id && lex.contextOverrides?.[question.id]) || null;
  let override = null;
  if (qOverrides) {
    override = qOverrides[wLower] || (lLower && qOverrides[lLower]) || null;
  }

  const phraseMatch = findMatchingPhrase(sentence, word, lex, morph.lemma);
  const sentCtx = findSentenceContext(word, sentence, question);

  const courseNote = override
    ? `${override.phrase ? `「${override.phrase}」` : ''}本句义：${override.zh}${override.ctx ? `。${override.ctx}` : ''}`
    : '';

  const tags = [...(morph.entry?.tags || [])];
  if (override || phraseMatch || sentCtx.questionKeyNote) {
    if (!tags.includes('本题考点')) tags.unshift('本题考点');
  }

  return {
    displayWord: String(word || '').trim(),
    lemma: morph.lemma || wLower,
    formNote: morph.formNote || '',
    ipa: morph.entry?.ipa || '',
    pos: morph.entry?.pos || '',
    zh: morph.entry?.zh || '',
    tags: tags.slice(0, 4),
    isProper: Boolean(morph.isProper),
    phraseMatch,
    courseNote,
    alignedSentence: sentCtx.alignedSentence,
    alignedTranslation: sentCtx.alignedTranslation,
    questionKeyNote: sentCtx.questionKeyNote,
    found: Boolean(morph.entry?.zh || override || phraseMatch),
  };
}
