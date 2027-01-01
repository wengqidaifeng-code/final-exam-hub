import katex from 'katex';
import { esc } from './escape.js';
import { initImageLightbox } from './lightbox.js';

export { esc, initImageLightbox };

function renderTex(tex, displayMode) {
  try {
    return katex.renderToString(tex.trim(), {
      displayMode,
      throwOnError: false,
      strict: 'ignore'
    });
  } catch {
    return `<code>${esc(tex)}</code>`;
  }
}

/**
 * Rich text renderer supporting:
 * - Display math: $$ ... $$
 * - Inline math:  $ ... $
 * - Underlined vocabulary/phrase (for translation questions): == ... ==
 * - Embedded question images: 【图1】 referencing question.img[0]
 * - Safe HTML escaping for all other text
 */
export function renderRich(text, images = []) {
  const raw = String(text ?? '');
  if (!raw) return '';

  const tokens = [];
  const stash = (html) => {
    const idx = tokens.length;
    tokens.push(html);
    return `\u0000T${idx}\u0000`;
  };

  let s = raw.replace(/```[a-zA-Z0-9_-]*\n([\s\S]*?)```/g, (_, code) => {
    const clean = code.replace(/\\\$/g, '$').replace(/\n$/, '');
    return stash(`<pre class="codeBlock"><code>${esc(clean)}</code></pre>`);
  });

  s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) =>
    stash(`<span class="mathBlock">${renderTex(tex, true)}</span>`)
  );

  s = s.replace(/(?<!\\)\$(?!\s)([^$\n]+?)(?<!\s)\$/g, (_, tex) =>
    stash(`<span class="mathInline">${renderTex(tex, false)}</span>`)
  );

  s = s.replace(/`([^`\n]+)`/g, (_, code) =>
    stash(`<code class="inlineCode">${esc(code.replace(/\\\$/g, '$'))}</code>`)
  );

  s = s.replace(/【图(\d+)】/g, (full, n) => {
    const src = images?.[Number(n) - 1];
    if (!src) return full;
    return stash(
      `<img class="qImg" alt="原题图 ${Number(n)}" src="${esc(src)}" data-zoom="1" loading="lazy">`
    );
  });

  s = esc(s);
  s = s.replace(/\\\$/g, '$');
  s = s.replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/==([^=\n]+)==/g, '<u class="ulTerm">$1</u>');
  s = s.replace(/\u0000T(\d+)\u0000/g, (_, i) => tokens[Number(i)]);

  return s;
}

export function renderRichBlock(text, images = [], cls = 'txt') {
  return `<div class="${cls}">${renderRich(text, images)}</div>`;
}

export function renderRichHtml(html) {
  const raw = String(html ?? '');
  if (!raw) return '';
  let s = raw.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => `<span class="mathBlock">${renderTex(tex, true)}</span>`);
  s = s.replace(/(?<!\\)\$(?!\s)([^$\n]+?)(?<!\s)\$/g, (_, tex) => `<span class="mathInline">${renderTex(tex, false)}</span>`);
  s = s.replace(/`([^`\n]+)`/g, (_, code) => `<code class="inlineCode">${esc(code.replace(/\\\$/g, '$'))}</code>`);
  s = s.replace(/\\\$/g, '$');
  return s;
}

/**
 * Render sanitized semantic HTML for integrated chapter study guides.
 * Protects <pre> and <code> blocks so shell variables ($1, $?, $HOME) and code
 * snippets are never misinterpreted as KaTeX math delimiters.
 */
export function renderGuideHtml(html) {
  const raw = String(html ?? '');
  if (!raw) return '';
  const stash = [];
  const hold = (m) => {
    const idx = stash.length;
    stash.push(m);
    return `\u0000G${idx}\u0000`;
  };
  let s = raw.replace(/<pre\b[\s\S]*?<\/pre>/gi, hold);
  s = s.replace(/<code\b[\s\S]*?<\/code>/gi, hold);
  s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => `<span class="mathBlock">${renderTex(tex, true)}</span>`);
  s = s.replace(/(?<!\\)\$(?!\s)([^$\n<>]+?)(?<!\s)\$/g, (_, tex) => `<span class="mathInline">${renderTex(tex, false)}</span>`);
  s = s.replace(/==([^=\n<>]+?)==/g, '<u class="ulTerm">$1</u>');
  s = s.replace(/\\\$/g, '$');
  s = s.replace(/\u0000G(\d+)\u0000/g, (_, i) => stash[Number(i)]);
  return s;
}

export function renderImageGallery(images = [], text = '') {
  if (!images || !images.length) return '';
  const referenced = new Set();
  for (const m of String(text || '').matchAll(/【图(\d+)】/g)) {
    referenced.add(Number(m[1]) - 1);
  }
  const extra = images
    .map((src, i) => ({ src, i }))
    .filter(({ i }) => !referenced.has(i));
  if (!extra.length) return '';
  return `<div class="imgGallery">${extra
    .map(
      ({ src, i }) =>
        `<figure><img class="qImg" src="${esc(src)}" alt="题图 ${i + 1}" data-zoom="1" loading="lazy"><figcaption>图 ${i + 1}（点击放大 / 画通路标注）</figcaption></figure>`
    )
    .join('')}</div>`;
}


