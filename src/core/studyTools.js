import { esc, renderRich } from './render.js';

export function normalizeSpellAnswer(str = '') {
  return String(str || '')
    .trim()
    .replace(/^[“”""'‘’]+|[“”""'‘’.!?。！？]+$/g, '')
    .replace(/\s*\/\s*/g, ' / ')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

const GRAMMAR_LABEL_RE = /^(?:让步状语|原因状语|目的状语|条件状语|结果状语|时间状语|地点状语|条件句|并列句|让步句|目的句)$/;

/**
 * Extract all ==underlined== vocabulary/phrases from a subject's objective choice questions
 * (especially useful for English Translation underlined-word multiple-choice drills).
 */
export function extractUnderlinedTerms(questions = []) {
  const items = [];
  const seen = new Set();
  for (const q of questions) {
    if (!Array.isArray(q.o) || !q.o.length) continue;
    const matches = [...String(q.q || '').matchAll(/==([^=\n]+)==/g)];
    if (!matches.length) continue;
    const rawTerm = matches
      .map((m) => m[1].trim().replace(/^[“”""'‘’]+|[“”""'‘’]+$/g, ''))
      .filter(Boolean)
      .join(' / ');
    if (!rawTerm) continue;
    const ansIdx = q.a?.[0] ? 'ABCDEFGH'.indexOf(q.a[0]) : -1;
    const correctOpt = ansIdx >= 0 && q.o?.[ansIdx] ? q.o[ansIdx] : '';
    const dedupKey = `${q.id || ''}|${rawTerm.toLowerCase()}|${correctOpt}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);
    const sentence =
      String(q.q || '')
        .split('\n')
        .find((line) => line.includes('==')) || q.q;
    const plainLine = sentence.replace(/==/g, '').trim();
    const wordCount = rawTerm.split(/\s+/).filter(Boolean).length;
    const isFullSentence =
      /[.?!]$/.test(rawTerm) ||
      wordCount >= 6 ||
      (plainLine.length > 0 && rawTerm.length / plainLine.length >= 0.72);
    const isGrammarLabel = GRAMMAR_LABEL_RE.test(String(correctOpt || '').trim());
    items.push({
      id: q.id,
      vocabKey: q.id,
      chCode: q.chCode || '',
      term: rawTerm,
      correctOpt,
      key: q.key || '',
      sentence,
      isFullSentence,
      isGrammarLabel
    });
  }
  return items;
}

/**
 * Extract pure reference translation body when wrapped in `【参考译文】 ... 【...】`.
 */
export function extractTranslationBody(text = '') {
  const raw = String(text || '').trim();
  if (!raw) return '';
  const m = raw.match(/【参考译文】\s*([\s\S]*?)(?=\n\s*【|$)/);
  if (m && m[1].trim()) return m[1].trim();
  return raw;
}

/**
 * Split English / Chinese passages into sentence arrays for bilingual sentence-by-sentence flipping.
 */
function splitSentences(text = '') {
  const raw = String(text || '').trim();
  if (!raw) return [];
  // Protect common abbreviations, initials, decimals, and terms like PM2.5 from false splits
  const protectedStr = raw
    .replace(/\b(Mr|Mrs|Ms|Dr|Prof|St|etc|e\.g|i\.e|vs|U\.S|U\.K|A\.D|B\.C|a\.m|p\.m)\./gi, '$1\u0001')
    .replace(/(?<=\d)\.(?=\d)/g, '\u0001')
    .replace(/(?<=\b[A-Z])\.(?=[A-Z]\b|\s)/g, '\u0001');
  const parts = protectedStr
    .split(/(?<=[.!?]["”'’]?)\s+(?=[A-Z0-9"“'‘\u4e00-\u9fff])|(?<=[。！？][”’」]?)(?=\S)|\n+/)
    .map((s) => s.replaceAll('\u0001', '.').trim())
    .filter(Boolean);
  return parts;
}

export function buildBilingualPairs(srcText = '', tgtText = '', explicitPairs = null) {
  if (Array.isArray(explicitPairs) && explicitPairs.length > 0) {
    return explicitPairs
      .map((p) => ({
        src: String(p?.src || '').trim(),
        tgt: String(p?.tgt || '').trim()
      }))
      .filter((p) => p.src || p.tgt);
  }
  const src = splitSentences(srcText);
  const tgt = splitSentences(extractTranslationBody(tgtText));
  if (!src.length) return [];
  if (src.length === tgt.length) {
    return src.map((s, i) => ({ src: s, tgt: tgt[i] }));
  }
  // If counts differ slightly, align proportionally so every source sentence has a meaningful reference
  const pairs = [];
  const ratio = tgt.length / src.length;
  for (let i = 0; i < src.length; i++) {
    const start = Math.floor(i * ratio);
    const end = i === src.length - 1 ? tgt.length : Math.max(start + 1, Math.floor((i + 1) * ratio));
    const slice = tgt.slice(start, end).join(' ');
    pairs.push({ src: src[i], tgt: slice || tgt[Math.min(i, tgt.length - 1)] || '' });
  }
  return pairs;
}

export function renderBilingualFlipHtml(srcText, tgtText, uid = 'bi', explicitPairs = null) {
  const pairs = buildBilingualPairs(srcText, tgtText, explicitPairs);
  if (!pairs.length) return '';
  return `
    <div class="bilingualBox" data-bi-box="${esc(uid)}">
      <div class="between" style="margin-bottom:8px">
        <small><b>逐句双语翻牌</b> · 点击任意句子展开/收起对应译文（共 ${pairs.length} 句）</small>
        <button type="button" class="miniBtn" data-bi-toggle-all="1">全部展开 / 收起</button>
      </div>
      ${pairs
        .map(
          (p, i) => `
          <div class="biRow" data-bi-row="${i}">
            <div class="biSrc"><span class="biIdx">${i + 1}</span><div>${renderRich(p.src)}</div></div>
            <div class="biTgt" hidden>${renderRich(p.tgt)}</div>
          </div>`
        )
        .join('')}
    </div>
  `;
}

export function bindBilingualFlip(container) {
  if (!container) return;
  container.querySelectorAll('[data-bi-row]').forEach((row) => {
    row.addEventListener('click', (e) => {
      // Allow clicking words inside an already-open sentence row to trigger dictionary lookup without collapsing the row
      if (row.classList.contains('open') && e.target?.closest?.('.engWord')) {
        return;
      }
      const tgt = row.querySelector('.biTgt');
      if (!tgt) return;
      tgt.hidden = !tgt.hidden;
      row.classList.toggle('open', !tgt.hidden);
    });
  });
  container.querySelectorAll('[data-bi-toggle-all]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const box = btn.closest('.bilingualBox');
      if (!box) return;
      const rows = [...box.querySelectorAll('.biRow')];
      const anyClosed = rows.some((r) => !r.classList.contains('open'));
      rows.forEach((r) => {
        r.classList.toggle('open', anyClosed);
        const tgt = r.querySelector('.biTgt');
        if (tgt) tgt.hidden = !anyClosed;
      });
    });
  });
}

/**
 * Turn key phrases inside subjective reference answers into clickable cloze blanks
 * for high-efficiency active recall (especially effective for Maogai essays & short answers).
 */
export function renderClozeAnswerHtml(ansText = '', keyText = '', images = []) {
  const raw = String(ansText || '');
  if (!raw) return '';

  // Protect fenced code, math blocks, inline math, inline code & image tags before keyword matching
  // so KaTeX formulas ($...$, $$...$$) and 【图N】 are never corrupted into raw source!
  const stashed = [];
  const hold = (m) => {
    const idx = stashed.length;
    stashed.push(m);
    return `@@CLZHOLD${idx}@@`;
  };
  const shielded = raw
    .replace(/```[\s\S]*?```/g, hold)
    .replace(/\$\$[\s\S]+?\$\$/g, hold)
    .replace(/(?<!\\)\$(?!\s)([^$\n]+?)(?<!\s)\$/g, hold)
    .replace(/`[^`\n]+`/g, hold)
    .replace(/【图\d+】/g, hold);

  // Extract candidate key phrases from `key` plus Chinese quoted phrases in plain text
  const candidates = new Set();
  String(keyText || '')
    .split(/[、；;，,+＋：:（()）\s→=]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2 && s.length <= 24 && !/^\d+$/.test(s) && !/[$`\\]/.test(s))
    .forEach((s) => candidates.add(s));

  for (const m of shielded.matchAll(/[“「《]([^”」》]{2,18})[”」》]/g)) {
    const phrase = m[1].trim();
    if (!phrase.includes('@@CLZHOLD')) candidates.add(phrase);
  }

  // Sort longest first to avoid nested partial replacements
  const phrases = [...candidates]
    .filter((p) => shielded.includes(p))
    .sort((a, b) => b.length - a.length)
    .slice(0, 14);

  if (!phrases.length) {
    return `<div class="ansText">${renderRich(raw, images)}</div><small class="muted">本题未提取到可挖空短语，已直接展示全文。</small>`;
  }

  let marked = shielded;
  const blanks = [];
  for (const p of phrases) {
    if (!marked.includes(p)) continue;
    const token = `@@CLZBLANK${blanks.length}@@`;
    blanks.push(`<button type="button" class="clozeChip" data-cloze="1" title="点击显示/隐藏得分词">${esc(p)}</button>`);
    marked = marked.replaceAll(p, token);
  }
  const restoredForRich = marked.replace(/@@CLZHOLD(\d+)@@/g, (_, idx) => stashed[Number(idx)]);
  let rendered = renderRich(restoredForRich, images);
  for (let i = 0; i < blanks.length; i++) {
    rendered = rendered.replaceAll(`@@CLZBLANK${i}@@`, () => blanks[i]);
  }

  return `
    <div class="clozeWrap">
      <div class="between" style="margin-bottom:8px">
        <small><b>关键词挖空背诵</b> · 点击蓝色遮罩块逐个核对踩分词</small>
        <button type="button" class="miniBtn" data-cloze-all="1">全部显示 / 隐藏</button>
      </div>
      <div class="ansText">${rendered}</div>
    </div>
  `;
}

export function bindClozeInteractions(container) {
  if (!container) return;
  container.querySelectorAll('[data-cloze]').forEach((chip) => {
    chip.addEventListener('click', () => chip.classList.toggle('revealed'));
  });
  container.querySelectorAll('[data-cloze-all]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const wrap = btn.closest('.clozeWrap');
      if (!wrap) return;
      const chips = [...wrap.querySelectorAll('[data-cloze]')];
      const anyHidden = chips.some((c) => !c.classList.contains('revealed'));
      chips.forEach((c) => c.classList.toggle('revealed', anyHidden));
    });
  });
}
