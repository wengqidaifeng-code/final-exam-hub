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

/**
 * Interactive Circuit & Image Lightbox:
 * Supports zoom (- / 100% / + / wheel) and an annotation canvas overlay for drawing
 * DC/AC paths or instantaneous polarities right on schematics.
 */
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
    dlg.innerHTML = `
      <div class="between lightboxBar">
        <small>${esc(img.alt || '原图预览')} · 支持滚轮缩放与画笔标注</small>
        <div class="row">
          <button type="button" class="miniBtn" id="lbZoomOut">−</button>
          <span class="pill" id="lbZoomVal">100%</span>
          <button type="button" class="miniBtn" id="lbZoomIn">+</button>
          <button type="button" class="miniBtn" id="lbZoomReset">重置</button>
          <button type="button" class="miniBtn" id="lbDrawToggle">✏️ 画笔标注</button>
          <button type="button" class="miniBtn" id="lbPenRed" hidden style="color:#e11d48">● 红</button>
          <button type="button" class="miniBtn" id="lbPenBlue" hidden style="color:#2563eb">● 蓝</button>
          <button type="button" class="miniBtn" id="lbClear" hidden>清屏</button>
          <button type="button" class="closeBtn">关闭</button>
        </div>
      </div>
      <div class="lightboxBody" id="lbBody">
        <div class="lightboxStage" id="lbStage">
          <img id="lbImg" src="${esc(img.src)}" alt="${esc(img.alt)}" draggable="false">
          <canvas id="lbCanvas" class="lbCanvas"></canvas>
        </div>
      </div>
    `;

    let scale = 1;
    let drawOn = false;
    let penColor = '#e11d48';
    let drawing = false;
    let canvasReady = false;

    const stage = dlg.querySelector('#lbStage');
    const lbImg = dlg.querySelector('#lbImg');
    const canvas = dlg.querySelector('#lbCanvas');
    const ctx = canvas.getContext('2d');
    const zoomVal = dlg.querySelector('#lbZoomVal');
    const drawBtn = dlg.querySelector('#lbDrawToggle');
    const redBtn = dlg.querySelector('#lbPenRed');
    const blueBtn = dlg.querySelector('#lbPenBlue');
    const clearBtn = dlg.querySelector('#lbClear');

    function syncCanvasSize() {
      if (canvasReady || !lbImg.naturalWidth) return;
      canvas.width = lbImg.naturalWidth;
      canvas.height = lbImg.naturalHeight;
      canvasReady = true;
    }

    function applyZoom(next) {
      scale = Math.max(0.5, Math.min(3, Math.round(next * 100) / 100));
      stage.style.width = `${Math.round(scale * 100)}%`;
      zoomVal.textContent = `${Math.round(scale * 100)}%`;
    }

    lbImg.addEventListener('load', syncCanvasSize);
    if (lbImg.complete) syncCanvasSize();

    dlg.querySelector('#lbZoomOut').addEventListener('click', () => applyZoom(scale - 0.25));
    dlg.querySelector('#lbZoomIn').addEventListener('click', () => applyZoom(scale + 0.25));
    dlg.querySelector('#lbZoomReset').addEventListener('click', () => applyZoom(1));
    dlg.querySelector('#lbBody').addEventListener(
      'wheel',
      (ev) => {
        if (ev.ctrlKey || !drawOn) {
          ev.preventDefault();
          applyZoom(scale + (ev.deltaY < 0 ? 0.15 : -0.15));
        }
      },
      { passive: false }
    );

    drawBtn.addEventListener('click', () => {
      syncCanvasSize();
      drawOn = !drawOn;
      drawBtn.classList.toggle('on', drawOn);
      canvas.classList.toggle('active', drawOn);
      redBtn.hidden = !drawOn;
      blueBtn.hidden = !drawOn;
      clearBtn.hidden = !drawOn;
      redBtn.classList.toggle('on', penColor === '#e11d48');
      blueBtn.classList.toggle('on', penColor === '#2563eb');
    });

    redBtn.addEventListener('click', () => {
      penColor = '#e11d48';
      redBtn.classList.add('on');
      blueBtn.classList.remove('on');
    });
    blueBtn.addEventListener('click', () => {
      penColor = '#2563eb';
      blueBtn.classList.add('on');
      redBtn.classList.remove('on');
    });
    clearBtn.addEventListener('click', () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    });

    function toCanvasXY(ev) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
        y: ((ev.clientY - rect.top) / rect.height) * canvas.height
      };
    }

    canvas.addEventListener('pointerdown', (ev) => {
      if (!drawOn) return;
      ev.preventDefault();
      canvas.setPointerCapture(ev.pointerId);
      drawing = true;
      const pt = toCanvasXY(ev);
      ctx.strokeStyle = penColor;
      ctx.lineWidth = Math.max(2.5, canvas.width / 260);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
    });

    canvas.addEventListener('pointermove', (ev) => {
      if (!drawing || !drawOn) return;
      ev.preventDefault();
      const pt = toCanvasXY(ev);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    });

    const stopDraw = () => {
      drawing = false;
    };
    canvas.addEventListener('pointerup', stopDraw);
    canvas.addEventListener('pointercancel', stopDraw);

    dlg.querySelector('.closeBtn').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (ev) => {
      if (ev.target === dlg) dlg.close();
    });
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
  });
}
