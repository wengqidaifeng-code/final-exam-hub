import { esc } from './escape.js';

/**
 * Interactive Circuit & Image Lightbox (zero KaTeX dependency):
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
        <small>${esc(img.alt || '原图预览')} · 支持 Ctrl+滚轮缩放与画笔标注</small>
        <div class="row">
          <button type="button" class="miniBtn" id="lbZoomOut">−</button>
          <span class="pill" id="lbZoomVal">100%</span>
          <button type="button" class="miniBtn" id="lbZoomIn">+</button>
          <button type="button" class="miniBtn" id="lbZoomReset">重置</button>
          <button type="button" class="miniBtn" id="lbDrawToggle">✏️ 画笔标注</button>
          <button type="button" class="miniBtn" id="lbPenRed" hidden><span class="lbDot" style="background:#e11d48"></span>红</button>
          <button type="button" class="miniBtn" id="lbPenBlue" hidden><span class="lbDot" style="background:#2563eb"></span>蓝</button>
          <button type="button" class="miniBtn" id="lbUndo" hidden disabled>撤销</button>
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
    let strokes = [];
    let currentStroke = null;

    const stage = dlg.querySelector('#lbStage');
    const lbImg = dlg.querySelector('#lbImg');
    const canvas = dlg.querySelector('#lbCanvas');
    const ctx = canvas.getContext('2d');
    const zoomVal = dlg.querySelector('#lbZoomVal');
    const drawBtn = dlg.querySelector('#lbDrawToggle');
    const redBtn = dlg.querySelector('#lbPenRed');
    const blueBtn = dlg.querySelector('#lbPenBlue');
    const undoBtn = dlg.querySelector('#lbUndo');
    const clearBtn = dlg.querySelector('#lbClear');

    function redrawAll() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const list = currentStroke ? [...strokes, currentStroke] : strokes;
      for (const s of list) {
        if (!s.points.length) continue;
        ctx.save();
        ctx.strokeStyle = s.color;
        ctx.fillStyle = s.color;
        ctx.lineWidth = s.width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (s.points.length === 1) {
          ctx.beginPath();
          ctx.arc(s.points[0].x, s.points[0].y, s.width * 0.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(s.points[0].x, s.points[0].y);
          for (let i = 1; i < s.points.length; i++) {
            ctx.lineTo(s.points[i].x, s.points[i].y);
          }
          ctx.stroke();
        }
        ctx.restore();
      }
      if (undoBtn) undoBtn.disabled = strokes.length === 0;
    }

    function syncCanvasSize() {
      if (canvasReady || !lbImg.naturalWidth) return;
      canvas.width = lbImg.naturalWidth;
      canvas.height = lbImg.naturalHeight;
      canvasReady = true;
      redrawAll();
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
    // Only hijack wheel when Ctrl/Meta is held so scrolling tall zoomed schematics still works natively!
    dlg.querySelector('#lbBody').addEventListener(
      'wheel',
      (ev) => {
        if (ev.ctrlKey || ev.metaKey) {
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
      undoBtn.hidden = !drawOn;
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
    undoBtn.addEventListener('click', () => {
      if (!strokes.length) return;
      strokes.pop();
      redrawAll();
    });
    clearBtn.addEventListener('click', () => {
      strokes = [];
      currentStroke = null;
      redrawAll();
    });

    function toCanvasXY(ev) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
        y: ((ev.clientY - rect.top) / rect.height) * canvas.height
      };
    }

    canvas.addEventListener(
      'touchstart',
      (ev) => {
        if (drawOn && ev.touches.length === 1) ev.preventDefault();
      },
      { passive: false }
    );
    canvas.addEventListener(
      'touchmove',
      (ev) => {
        if (drawOn && (drawing || ev.touches.length === 1)) ev.preventDefault();
      },
      { passive: false }
    );

    canvas.addEventListener('pointerdown', (ev) => {
      if (!drawOn || !ev.isPrimary) return;
      ev.preventDefault();
      try { canvas.setPointerCapture(ev.pointerId); } catch { /* ignore */ }
      drawing = true;
      currentStroke = {
        color: penColor,
        width: Math.max(2.5, canvas.width / 260),
        points: [toCanvasXY(ev)]
      };
      redrawAll();
    });

    canvas.addEventListener('pointermove', (ev) => {
      if (!drawing || !drawOn || !currentStroke) return;
      ev.preventDefault();
      currentStroke.points.push(toCanvasXY(ev));
      redrawAll();
    });

    canvas.addEventListener('pointerup', () => {
      if (!drawing) return;
      drawing = false;
      if (currentStroke && currentStroke.points.length) {
        strokes.push(currentStroke);
      }
      currentStroke = null;
      redrawAll();
    });
    canvas.addEventListener('pointercancel', () => {
      drawing = false;
      currentStroke = null;
      redrawAll();
    });

    dlg.querySelector('.closeBtn').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (ev) => {
      if (ev.target === dlg) dlg.close();
    });
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
  });
}
