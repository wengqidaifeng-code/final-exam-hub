/**
 * Post-Answer Click-Any-Word Interactive Dictionary & Context Popover
 *
 * Wraps English words inside explicitly allowed containers AFTER answers are revealed
 * and displays an instant offline contextual explanation popover (or mobile bottom sheet).
 */
import { esc } from '../core/escape.js';
import { loadEnglishLexicon, lookupWordInContext } from '../core/englishWordLookup.js';

const ENGLISH_SUBJECT_IDS = new Set(['english-translation', 'english-iv']);

const DEFAULT_INCLUDE_SELECTORS = [
  '.readingMatBody',
  '.matBox',
  '.qtext',
  '.qStem',
  '.choice',
  '.optItem',
  '.biSrc',
  '.biTgt',
  '.answerBox .ansText',
  '.answerBox .expSegment',
  '.answerBox .keyTag',
  '.answerBox .stepFormula',
  '.reciteListStem',
  '.reciteListAnsPanel .ansText',
  '.reciteListAnsPanel .keyTag',
  '.reciteListAnsPanel .stepFormula',
  '.sentRef',
  '.sentenceCard.isRevealed .biSrc',
  '.flashCard.isChecked',
  '.examQBody'
].join(',');

const SKIP_ANCESTOR_SELECTOR =
  'script,style,input,textarea,select,option,button.miniBtn,button.primary,button.secondaryBtn,button.flatBtn,button.peekBtn,button.clozeChip,.katex,.engWord,.wordPopCard,.letter,.tag,.pill,.biIdx,.qmeta,.optStatus,.optHoverCue,code.inlineCode,.mistakeChipRow,.wordLookupCue,.spInlinePrompt,.reciteMaskRevealBtn';

const WORD_TOKEN_RE = /[A-Za-z]{2,}(?:['’\-][A-Za-z]+)*/g;

let activePopoverEl = null;
let activeBackdropEl = null;
let activeWordEl = null;
let globalOutsideHandler = null;
let globalEscHandler = null;
let activeHandlers = {};

export function isEnglishSubject(subjectId) {
  return ENGLISH_SUBJECT_IDS.has(subjectId);
}

export function isWordPopoverOpen() {
  return Boolean(activePopoverEl);
}

export function closeWordPopover() {
  if (activeWordEl) {
    activeWordEl.classList.remove('isActive');
    activeWordEl = null;
  }
  if (activePopoverEl) {
    activePopoverEl.remove();
    activePopoverEl = null;
  }
  if (activeBackdropEl) {
    activeBackdropEl.remove();
    activeBackdropEl = null;
  }
  if (globalOutsideHandler) {
    document.removeEventListener('pointerdown', globalOutsideHandler, true);
    globalOutsideHandler = null;
  }
  if (globalEscHandler) {
    document.removeEventListener('keydown', globalEscHandler, true);
    globalEscHandler = null;
  }
}

function shouldSkipTextNode(node, boundaryEl) {
  if (!node || !node.nodeValue || !/[A-Za-z]{2,}/.test(node.nodeValue)) return true;
  let el = node.parentElement;
  if (!el) return true;
  if (el.closest?.(SKIP_ANCESTOR_SELECTOR)) return true;
  // Ensure we don't accidentally walk outside the root
  if (boundaryEl && !boundaryEl.contains(el)) return true;
  return false;
}

function wrapEnglishTextNodes(targetEl) {
  if (!targetEl || targetEl.dataset?.wordsWrapped === '1') return 0;
  const doc = targetEl.ownerDocument || document;
  const walker = doc.createTreeWalker(targetEl, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  let n;
  while ((n = walker.nextNode())) {
    if (!shouldSkipTextNode(n, targetEl)) {
      textNodes.push(n);
    }
  }
  let wrappedCount = 0;
  for (const node of textNodes) {
    const val = node.nodeValue;
    WORD_TOKEN_RE.lastIndex = 0;
    if (!WORD_TOKEN_RE.test(val)) continue;
    WORD_TOKEN_RE.lastIndex = 0;
    const frag = doc.createDocumentFragment();
    let lastIdx = 0;
    let match;
    while ((match = WORD_TOKEN_RE.exec(val)) !== null) {
      const start = match.index;
      const word = match[0];
      if (start > lastIdx) {
        frag.appendChild(doc.createTextNode(val.slice(lastIdx, start)));
      }
      const span = doc.createElement('span');
      span.className = 'engWord';
      span.dataset.word = word;
      span.setAttribute('tabindex', '0');
      span.setAttribute('role', 'button');
      span.setAttribute('aria-label', `查词：${word}`);
      span.textContent = word;
      frag.appendChild(span);
      wrappedCount++;
      lastIdx = start + word.length;
    }
    if (lastIdx < val.length) {
      frag.appendChild(doc.createTextNode(val.slice(lastIdx)));
    }
    node.parentNode?.replaceChild(frag, node);
  }
  if (targetEl.dataset) targetEl.dataset.wordsWrapped = '1';
  return wrappedCount;
}

function extractContainingSentence(wordEl) {
  const host =
    wordEl.closest('.biSrc, .biTgt, .readingMatBody, .matBox, .qtext, .qStem, .choice, .optItem, .ansText, .expSegment, .stepFormula, .sentRef, .reciteListStem, .examQBody, p, li, div') ||
    wordEl.parentElement;
  if (!host) return wordEl.dataset.word || '';

  const fullText = String(host.textContent || '').replace(/\s+/g, ' ').trim();
  // Inside explicit bilingual sentence cells, the whole cell IS the sentence
  if (host.matches?.('.biSrc, .biTgt, .choice, .optItem')) {
    return fullText.replace(/^\d+\s+/, '').trim();
  }

  const targetWord = wordEl.dataset.word || wordEl.textContent || '';
  const sentences = fullText
    .replace(/\b(Mr|Mrs|Ms|Dr|Prof|St|etc|e\.g|i\.e|vs|U\.S|U\.K|A\.D|B\.C)\./gi, '$1\u0001')
    .split(/(?<=[.!?]["”'’]?)\s+(?=[A-Z0-9"“'‘\u4e00-\u9fff])|(?<=[。！？][”’」]?)(?=\S)/)
    .map((s) => s.replaceAll('\u0001', '.').trim())
    .filter(Boolean);

  if (sentences.length <= 1) return fullText;
  const escaped = targetWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?<![A-Za-z])${escaped}(?![A-Za-z])`, 'i');
  return sentences.find((s) => re.test(s)) || fullText;
}

function highlightInSentence(sentence, word, phrase) {
  const safeSent = esc(sentence || '');
  const needle = phrase || word || '';
  if (!needle) return safeSent;
  const escaped = esc(needle).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?<![A-Za-z])(${escaped})(?![A-Za-z])`, 'i');
  return safeSent.replace(re, '<mark class="wpMark">$1</mark>');
}

function speakWord(word) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !word) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(word);
    utter.lang = 'en-US';
    utter.rate = 0.92;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

function positionPopover(popEl, anchorEl) {
  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 640;
  popEl.classList.toggle('isMobileSheet', isMobile);
  if (isMobile) {
    popEl.style.left = '';
    popEl.style.top = '';
    return;
  }
  const rect = anchorEl.getBoundingClientRect();
  const popW = Math.min(390, window.innerWidth - 24);
  popEl.style.width = `${popW}px`;
  // Measure height after append
  const popH = popEl.offsetHeight || 280;
  let left = rect.left + rect.width / 2 - popW / 2;
  left = Math.max(12, Math.min(window.innerWidth - popW - 12, left));

  let top = rect.bottom + 8;
  if (top + popH > window.innerHeight - 12) {
    const above = rect.top - popH - 8;
    top = above >= 12 ? above : Math.max(12, window.innerHeight - popH - 12);
  }
  popEl.style.left = `${Math.round(left)}px`;
  popEl.style.top = `${Math.round(top)}px`;
}

async function fetchMoreExamples(lemma, targetEl) {
  if (!targetEl) return;
  targetEl.innerHTML = '<small class="muted">正在查询更多英英释义与例句…</small>';
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 4500) : null;
  try {
    const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(lemma)}`, {
      signal: controller?.signal
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const meanings = Array.isArray(data?.[0]?.meanings) ? data[0].meanings.slice(0, 2) : [];
    const lines = [];
    for (const m of meanings) {
      const def = m.definitions?.[0];
      if (!def) continue;
      lines.push(
        `<li><b>${esc(m.partOfSpeech || '')}</b> ${esc(def.definition || '')}${
          def.example ? `<div class="wpExampleEn">“${esc(def.example)}”</div>` : ''
        }</li>`
      );
    }
    if (!lines.length) {
      targetEl.innerHTML = '<small class="muted">暂未检索到更多英英例句。</small>';
      return;
    }
    targetEl.innerHTML = `<ul class="wpEnDefList">${lines.join('')}</ul>`;
  } catch {
    targetEl.innerHTML = '<small class="muted">当前离线或接口超时，请直接使用上方内置释义与本句语境讲解。</small>';
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function openWordPopover({
  anchorEl,
  word,
  sentence,
  question,
  onSaveWord,
  onAppendNote,
  isWordSaved,
  onNotify
}) {
  if (!anchorEl || !word) return null;
  closeWordPopover();

  activeWordEl = anchorEl;
  anchorEl.classList.add('isActive');
  activeHandlers = { onSaveWord, onAppendNote, isWordSaved, onNotify };

  const lex = await loadEnglishLexicon();
  // Guard if user clicked elsewhere while lexicon loaded
  if (activeWordEl !== anchorEl) return null;

  const info = lookupWordInContext({ word, sentence, question, lexicon: lex });
  const saved = Boolean(activeHandlers.isWordSaved?.(info.lemma));
  const hasSpeech = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 640;

  if (isMobile) {
    const bd = document.createElement('div');
    bd.className = 'wordPopBackdrop';
    bd.addEventListener('click', closeWordPopover);
    document.body.append(bd);
    activeBackdropEl = bd;
  }

  const pop = document.createElement('div');
  pop.className = `wordPopCard${isMobile ? ' isMobileSheet' : ''}`;
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', `${info.displayWord} 释义与语境讲解`);

  const hasContextBlock = Boolean(info.phraseMatch || info.courseNote || info.questionKeyNote || info.alignedTranslation);

  pop.innerHTML = `
    <div class="wpHead">
      <div class="wpWordLine">
        <strong class="wpWordTitle">${esc(info.displayWord)}</strong>
        ${info.ipa ? `<span class="wpIpa">${esc(info.ipa)}</span>` : ''}
        ${hasSpeech ? `<button type="button" class="wpIconBtn" id="wpSpeakBtn" title="朗读单词" aria-label="朗读 ${esc(info.lemma)}">🔊</button>` : ''}
      </div>
      <button type="button" class="wpCloseBtn" id="wpCloseBtn" aria-label="关闭">✕</button>
    </div>
    ${
      info.formNote || (info.lemma && info.lemma.toLowerCase() !== info.displayWord.toLowerCase()) || info.tags.length
        ? `<div class="wpMetaRow">
            ${info.lemma && info.lemma.toLowerCase() !== info.displayWord.toLowerCase() ? `<span class="wpTag isLemma">原型：${esc(info.lemma)}</span>` : ''}
            ${info.formNote ? `<span class="wpTag isForm">${esc(info.formNote)}</span>` : ''}
            ${info.tags.map((t) => `<span class="wpTag ${t === '本题考点' ? 'isFocus' : ''}">${esc(t)}</span>`).join('')}
          </div>`
        : ''
    }
    ${
      hasContextBlock
        ? `<div class="wpContextBox">
            <div class="wpSecLabel">本句语境讲解</div>
            ${
              info.phraseMatch
                ? `<div class="wpCtxItem"><b>高频短语「${esc(info.phraseMatch.phrase)}」：</b>${esc(info.phraseMatch.zh)}${
                    info.phraseMatch.ctx ? `<div class="wpCtxSub">${esc(info.phraseMatch.ctx)}</div>` : ''
                  }</div>`
                : ''
            }
            ${info.courseNote ? `<div class="wpCtxItem isHighlight">${esc(info.courseNote)}</div>` : ''}
            ${info.questionKeyNote ? `<div class="wpCtxItem isKey">${esc(info.questionKeyNote)}</div>` : ''}
            ${
              sentence
                ? `<div class="wpSentenceBox">
                    <div class="wpSentEn">${highlightInSentence(sentence, info.displayWord, info.phraseMatch?.phrase)}</div>
                    ${info.alignedTranslation ? `<div class="wpSentZh">${esc(info.alignedTranslation)}</div>` : ''}
                  </div>`
                : ''
            }
          </div>`
        : ''
    }
    <div class="wpDictBox">
      <div class="wpSecLabel">词典释义</div>
      <div class="wpZhMean">${info.zh ? esc(info.zh) : '暂未收录该词的详细中文释义，可点击下方尝试在线英英查询。'}</div>
    </div>
    <div class="wpMoreBox" id="wpMoreBox"></div>
    <div class="wpActions">
      ${
        activeHandlers.onSaveWord
          ? `<button type="button" class="miniBtn ${saved ? 'ok' : ''}" id="wpSaveBtn">${saved ? '★ 已收藏生词' : '☆ 收藏生词'}</button>`
          : ''
      }
      ${
        activeHandlers.onAppendNote
          ? `<button type="button" class="miniBtn" id="wpNoteBtn">📝 记入本题笔记</button>`
          : ''
      }
      <button type="button" class="miniBtn" id="wpMoreBtn">更多英英例句</button>
    </div>
  `;

  document.body.append(pop);
  activePopoverEl = pop;
  positionPopover(pop, anchorEl);

  pop.querySelector('#wpCloseBtn')?.addEventListener('click', closeWordPopover);
  pop.querySelector('#wpSpeakBtn')?.addEventListener('click', () => {
    speakWord(info.lemma || info.displayWord);
  });
  pop.querySelector('#wpSaveBtn')?.addEventListener('click', (e) => {
    const btn = e.currentTarget;
    const nowSaved = Boolean(activeHandlers.onSaveWord?.(info));
    btn.classList.toggle('ok', nowSaved);
    btn.textContent = nowSaved ? '★ 已收藏生词' : '☆ 收藏生词';
    activeHandlers.onNotify?.(nowSaved ? `已收藏生词「${info.lemma}」` : `已从生词本移除「${info.lemma}」`);
  });
  pop.querySelector('#wpNoteBtn')?.addEventListener('click', () => {
    const shortMean = String(info.courseNote || info.phraseMatch?.zh || info.zh || '')
      .replace(/^本句义：/, '')
      .split(/[。；;\n]/)[0]
      .trim()
      .slice(0, 36);
    const snippet = shortMean ? `${info.displayWord}（${shortMean}）` : info.displayWord;
    activeHandlers.onAppendNote?.(snippet, info);
    activeHandlers.onNotify?.(`已记入本题笔记：${snippet}`);
  });
  pop.querySelector('#wpMoreBtn')?.addEventListener('click', (e) => {
    e.currentTarget.disabled = true;
    fetchMoreExamples(info.lemma || info.displayWord, pop.querySelector('#wpMoreBox'));
  });

  // Close on outside click or Escape
  globalOutsideHandler = (ev) => {
    if (!activePopoverEl) return;
    if (activePopoverEl.contains(ev.target)) return;
    if (ev.target?.closest?.('.engWord')) return;
    closeWordPopover();
  };
  globalEscHandler = (ev) => {
    if (ev.key === 'Escape') {
      ev.stopPropagation();
      closeWordPopover();
    }
  };
  document.addEventListener('pointerdown', globalOutsideHandler, true);
  document.addEventListener('keydown', globalEscHandler, true);

  return pop;
}

/**
 * Enable post-answer click-any-word lookup inside `container`.
 * Safe to call repeatedly — already-wrapped nodes are skipped and only one listener is bound per container.
 */
export function enableClickableEnglishWords(
  container,
  {
    subjectId,
    question = null,
    getQuestionForEl = null,
    includeSelector = DEFAULT_INCLUDE_SELECTORS,
    onSaveWord = null,
    onAppendNote = null,
    isWordSaved = null,
    onNotify = null
  } = {}
) {
  if (!container || !isEnglishSubject(subjectId)) return 0;

  // Prefetch offline lexicon quietly in background
  loadEnglishLexicon();

  let total = 0;
  const targets = includeSelector ? [...container.querySelectorAll(includeSelector)] : [container];
  for (const el of targets) {
    // Allow re-wrapping if nested containers were skipped earlier
    total += wrapEnglishTextNodes(el);
  }

  // Always keep latest callbacks stored on container
  container.__wordLookupOpts = { question, getQuestionForEl, onSaveWord, onAppendNote, isWordSaved, onNotify };

  if (!container.dataset?.wordLookupBound) {
    if (container.dataset) container.dataset.wordLookupBound = '1';

    const triggerFromTarget = (target) => {
      const wordEl = target?.closest?.('.engWord');
      if (!wordEl || !container.contains(wordEl)) return false;
      const sel = typeof window !== 'undefined' ? window.getSelection?.() : null;
      if (sel && sel.toString().trim().includes(' ')) return false;
      const opts = container.__wordLookupOpts || {};
      const q = typeof opts.getQuestionForEl === 'function' ? opts.getQuestionForEl(wordEl) : opts.question;
      const word = wordEl.dataset.word || wordEl.textContent || '';
      const sentence = extractContainingSentence(wordEl);
      openWordPopover({
        anchorEl: wordEl,
        word,
        sentence,
        question: q,
        onSaveWord: opts.onSaveWord,
        onAppendNote: opts.onAppendNote,
        isWordSaved: opts.isWordSaved,
        onNotify: opts.onNotify
      });
      return true;
    };

    container.addEventListener('click', (ev) => {
      const wordEl = ev.target?.closest?.('.engWord');
      if (!wordEl) return;
      if (triggerFromTarget(wordEl)) {
        // Prevent collapsing already-open bilingual rows when clicking a word inside
        ev.stopPropagation();
      }
    });

    container.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      const wordEl = ev.target?.closest?.('.engWord');
      if (!wordEl) return;
      ev.preventDefault();
      ev.stopPropagation();
      triggerFromTarget(wordEl);
    });
  }

  return total;
}

/**
 * Re-wrap a specific freshly revealed sub-element (e.g., after clicking `.peekBtn` or `.reciteMaskRevealBtn`).
 */
export function wrapRevealedEnglishElement(el) {
  if (!el) return 0;
  let total = 0;
  const targets = [...el.querySelectorAll(DEFAULT_INCLUDE_SELECTORS)];
  if (!targets.length) return wrapEnglishTextNodes(el);
  for (const t of targets) {
    total += wrapEnglishTextNodes(t);
  }
  return total;
}
