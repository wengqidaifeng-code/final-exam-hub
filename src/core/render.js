import katex from 'katex';

export function esc(s) {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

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

  // 1. Display math $$...$$
  let s = raw.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) =>
    stash(`<span class="mathBlock">${renderTex(tex, true)}</span>`)
  );

  // 2. Inline math $...$ (avoid matching currency like $100 with spaces or empty)
  s = s.replace(/(?<!\\)\$(?!\s)([^$\n]+?)(?<!\s)\$/g, (_, tex) =>
    stash(`<span class="mathInline">${renderTex(tex, false)}</span>`)
  );

  // 3. Inline images 【图1】
  s = s.replace(/【图(\d+)】/g, (full, n) => {
    const src = images?.[Number(n) - 1];
    if (!src) return full;
    return stash(
      `<img class="qImg" alt="原题图 ${Number(n)}" src="${esc(src)}" data-zoom="1" loading="lazy">`
    );
  });

  // 4. Escape remaining plain text
  s = esc(s);

  // 5. Highlight/underline syntax ==phrase==
  s = s.replace(/==([^=\n]+)==/g, '<u class="ulTerm">$1</u>');

  // 6. Restore stashed HTML tokens
  s = s.replace(/\u0000T(\d+)\u0000/g, (_, i) => tokens[Number(i)]);

  return s;
}

export function renderRichBlock(text, images = [], cls = 'txt') {
  return `<div class="${cls}">${renderRich(text, images)}</div>`;
}

/**
 * Render KaTeX math inside trusted static HTML config strings (examNotice / examStrategyHtml)
 */
export function renderRichHtml(html) {
  const raw = String(html ?? '');
  if (!raw) return '';
  let s = raw.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => `<span class="mathBlock">${renderTex(tex, true)}</span>`);
  s = s.replace(/(?<!\\)\$(?!\s)([^$\n]+?)(?<!\s)\$/g, (_, tex) => `<span class="mathInline">${renderTex(tex, false)}</span>`);
  return s;
}

export function renderImageGallery(images = [], text = '') {
  if (!images || !images.length) return '';
  // If all images were already referenced inline via 【图n】, skip duplicate gallery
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
        `<figure><img class="qImg" src="${esc(src)}" alt="题图 ${i + 1}" data-zoom="1" loading="lazy"><figcaption>图 ${i + 1}（点击放大）</figcaption></figure>`
    )
    .join('')}</div>`;
}

let lightboxBound = false;
export function initImageLightbox() {
  if (lightboxBound) return;
  lightboxBound = true;
  document.addEventListener('click', (e) => {
    const img = e.target.closest('img[data-zoom]');
    if (!img) return;
    const old = document.getElementById('imgLightbox');
    if (old) old.remove();
    const dlg = document.createElement('dialog');
    dlg.id = 'imgLightbox';
    dlg.className = 'lightboxDialog';
    dlg.innerHTML = `<div class="between"><small>${esc(img.alt || '原图预览')}</small><button type="button" class="closeBtn">关闭</button></div><div class="lightboxBody"><img src="${esc(img.src)}" alt="${esc(img.alt)}"></div>`;
    dlg.querySelector('.closeBtn').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (ev) => {
      if (ev.target === dlg) dlg.close();
    });
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
  });
}
