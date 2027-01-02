/**
 * Tablet Freeform Scratchpad Panel (GoodNotes / Apple Notes-inspired)
 *
 * Dual-layer Canvas architecture for 120Hz Apple Pencil / M-Pencil / S-Pen responsiveness:
 * - baseCanvas: paper ruling (dot / grid / lined / blank), optional schematic trace overlay, settled strokes
 * - liveCanvas: active in-progress stroke / snapped straight-line preview / eraser reticle
 *
 * Features:
 * - Smart palm rejection (auto-activates on first stylus pointerdown; touch scrolls sheet while pen inks)
 * - Stylus barrel/tail eraser support (buttons & 32 || button === 5)
 * - High-frequency coalesced events + pressure-modulated quadratic Bezier ink smoothing
 * - Angle-snapped straight line tool (0/45/90 deg) for circuits, waveforms & 2D integration regions
 * - Whole-stroke eraser, 60-step Undo/Redo (clear is undoable!), infinite vertical sheet extension
 * - Optional schematic/figure overlay from current question images
 * - Fullscreen immersive mode with floating stem peek drawer & left/right handedness swap
 */

import { esc, renderRich, renderImageGallery } from '../core/render.js';
import { svgIcon } from '../core/uiAssets.js';
import {
  LOGICAL_WIDTH,
  DEFAULT_LOGICAL_HEIGHT,
  PAGE_EXTEND_STEP,
  MAX_LOGICAL_HEIGHT,
  OVERLAY_TOP_Y,
  OVERLAY_MAX_HEIGHT,
  PAPER_STYLES,
  INK_COLORS,
  PEN_WIDTHS,
  resolvePaperStyle,
  resolveInkColor,
  resolveStrokeWidth,
  loadScratchpadPrefs,
  isAnalogSubject,
  saveScratchpadPrefs,
  loadScratchpadNote,
  saveScratchpadNote,
  createEmptyNote,
  markStylusSeen,
  classifyPointerAction,
  snapLineEndpoint,
  strokeIntersectsPoint,
  computeNoteContentBounds,
  computeSafeBackingDimensions,
  round1,
  round2
} from '../core/scratchpadStore.js';

const MAX_UNDO_STEPS = 60;
const ZOOM_STEPS = [0.75, 1, 1.25, 1.5];

function isDarkSurface() {
  if (typeof document === 'undefined') return false;
  const ds = document.documentElement.dataset;
  if (ds.skin) return ds.skinTone === 'dark';
  return ds.colorMode === 'dark';
}

function getPaperPalette() {
  const dark = isDarkSurface();
  const mode = typeof document !== 'undefined' ? document.documentElement.dataset.colorMode : 'light';
  const skin = typeof document !== 'undefined' ? document.documentElement.dataset.skin : '';

  if (skin === 'oscilloscope') {
    return {
      dark: true,
      bg: '#0f1715',
      dot: 'rgba(58, 209, 150, 0.24)',
      gridMinor: 'rgba(58, 209, 150, 0.11)',
      gridMajor: 'rgba(58, 209, 150, 0.22)',
      rule: 'rgba(58, 209, 150, 0.16)',
      marginLine: 'rgba(228, 168, 70, 0.34)'
    };
  }
  if (skin === 'gauss-blueprint') {
    return {
      dark: false,
      bg: '#f8fbff',
      dot: 'rgba(28, 83, 173, 0.24)',
      gridMinor: 'rgba(28, 83, 173, 0.085)',
      gridMajor: 'rgba(28, 83, 173, 0.18)',
      rule: 'rgba(28, 83, 173, 0.14)',
      marginLine: 'rgba(181, 126, 39, 0.36)'
    };
  }
  if (skin === 'song-celadon') {
    return {
      dark: false,
      bg: '#fbfaf3',
      dot: 'rgba(45, 111, 101, 0.22)',
      gridMinor: 'rgba(45, 111, 101, 0.08)',
      gridMajor: 'rgba(45, 111, 101, 0.16)',
      rule: 'rgba(45, 111, 101, 0.13)',
      marginLine: 'rgba(179, 58, 49, 0.28)'
    };
  }
  if (skin === 'warm-lamp-study' || (!skin && mode === 'warm')) {
    return {
      dark: false,
      bg: '#fffdf7',
      dot: 'rgba(110, 90, 70, 0.24)',
      gridMinor: 'rgba(140, 115, 88, 0.09)',
      gridMajor: 'rgba(140, 115, 88, 0.18)',
      rule: 'rgba(140, 115, 88, 0.15)',
      marginLine: 'rgba(196, 106, 48, 0.28)'
    };
  }
  if (dark) {
    return {
      dark: true,
      bg: '#181c30',
      dot: 'rgba(185, 195, 232, 0.22)',
      gridMinor: 'rgba(165, 178, 224, 0.085)',
      gridMajor: 'rgba(165, 178, 224, 0.17)',
      rule: 'rgba(165, 178, 224, 0.14)',
      marginLine: 'rgba(235, 132, 148, 0.26)'
    };
  }
  return {
    dark: false,
    bg: '#ffffff',
    dot: 'rgba(72, 84, 128, 0.22)',
    gridMinor: 'rgba(81, 78, 214, 0.075)',
    gridMajor: 'rgba(81, 78, 214, 0.15)',
    rule: 'rgba(81, 78, 214, 0.13)',
    marginLine: 'rgba(220, 86, 108, 0.25)'
  };
}

function drawPaperPattern(ctx, paperStyle, w, h, palette, yOffset = 0) {
  ctx.save();
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, w, h);

  if (paperStyle === 'dot') {
    const step = 32;
    ctx.fillStyle = palette.dot;
    const startY = step - (yOffset % step);
    for (let y = startY; y < h; y += step) {
      for (let x = step; x < w; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (paperStyle === 'grid') {
    const step = 28;
    const major = step * 5;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.strokeStyle = palette.gridMinor;
    for (let x = step; x < w; x += step) {
      if (x % major === 0) continue;
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    const startMinorY = step - (yOffset % step);
    for (let y = startMinorY; y < h; y += step) {
      const worldY = Math.round(y + yOffset);
      if (worldY % major === 0) continue;
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();

    ctx.beginPath();
    ctx.strokeStyle = palette.gridMajor;
    for (let x = major; x < w; x += major) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    const startMajorY = major - (yOffset % major);
    for (let y = startMajorY; y < h; y += major) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();
  } else if (paperStyle === 'lined') {
    const step = 42;
    ctx.lineWidth = 1;
    ctx.strokeStyle = palette.rule;
    ctx.beginPath();
    const startY = step - (yOffset % step);
    for (let y = startY; y < h; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();

    // Subtle exam answer-sheet left margin rule
    ctx.strokeStyle = palette.marginLine;
    ctx.beginPath();
    ctx.moveTo(64.5, 0);
    ctx.lineTo(64.5, h);
    ctx.stroke();
  }

  ctx.restore();
}

function drawStroke(ctx, stroke, isDark, yOffset = 0) {
  const pts = stroke?.points;
  if (!pts || !pts.length) return;

  const color = resolveInkColor(stroke.colorId, isDark);
  const baseW = Number(stroke.width || 2.6);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (stroke.tool === 'highlighter') {
    ctx.globalAlpha = isDark ? 0.28 : 0.26;
    if (!isDark) ctx.globalCompositeOperation = 'multiply';
    ctx.lineWidth = baseW;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1] - yOffset);
    if (pts.length === 1) {
      ctx.lineTo(pts[0][0] + 0.5, pts[0][1] - yOffset);
    } else {
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) * 0.5;
        const my = (pts[i][1] + pts[i + 1][1]) * 0.5 - yOffset;
        ctx.quadraticCurveTo(pts[i][0], pts[i][1] - yOffset, mx, my);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last[0], last[1] - yOffset);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (stroke.tool === 'line') {
    const a = pts[0];
    const b = pts[pts.length - 1];
    ctx.lineWidth = baseW;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1] - yOffset);
    ctx.lineTo(b[0], b[1] - yOffset);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Variable-pressure smooth pen ink
  if (pts.length === 1) {
    const p = pts[0][2] ?? 0.5;
    const r = Math.max(0.75, baseW * (0.55 + p * 0.65) * 0.5);
    ctx.beginPath();
    ctx.arc(pts[0][0], pts[0][1] - yOffset, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (pts.length === 2) {
    const p = ((pts[0][2] ?? 0.5) + (pts[1][2] ?? 0.5)) * 0.5;
    ctx.lineWidth = Math.max(1, baseW * (0.62 + p * 0.72));
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1] - yOffset);
    ctx.lineTo(pts[1][0], pts[1][1] - yOffset);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Smooth quadratic midpoint segments with pressure-modulated width
  let prevMidX = pts[0][0];
  let prevMidY = pts[0][1] - yOffset;
  for (let i = 1; i < pts.length; i++) {
    const curr = pts[i];
    const prev = pts[i - 1];
    const midX = i === pts.length - 1 ? curr[0] : (prev[0] + curr[0]) * 0.5;
    const midY = (i === pts.length - 1 ? curr[1] : (prev[1] + curr[1]) * 0.5) - yOffset;
    const p = ((prev[2] ?? 0.5) + (curr[2] ?? 0.5)) * 0.5;
    ctx.lineWidth = Math.max(0.95, baseW * (0.6 + p * 0.76));
    ctx.beginPath();
    ctx.moveTo(prevMidX, prevMidY);
    ctx.quadraticCurveTo(prev[0], prev[1] - yOffset, midX, midY);
    ctx.stroke();
    prevMidX = midX;
    prevMidY = midY;
  }
  ctx.restore();
}

function drawPenIncremental(ctx, stroke, fromIdx, isDark, yOffset = 0) {
  const pts = stroke?.points;
  if (!pts || !pts.length) return;
  const color = resolveInkColor(stroke.colorId, isDark);
  const baseW = Number(stroke.width || 2.6);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (pts.length === 1) {
    const p = pts[0][2] ?? 0.5;
    const r = Math.max(0.75, baseW * (0.55 + p * 0.65) * 0.5);
    ctx.beginPath();
    ctx.arc(pts[0][0], pts[0][1] - yOffset, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const start = Math.max(1, fromIdx);
  for (let i = start; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const p = ((prev[2] ?? 0.5) + (curr[2] ?? 0.5)) * 0.5;
    ctx.lineWidth = Math.max(0.95, baseW * (0.6 + p * 0.76));
    if (i === 1) {
      const midX = (prev[0] + curr[0]) * 0.5;
      const midY = (prev[1] + curr[1]) * 0.5 - yOffset;
      ctx.beginPath();
      ctx.moveTo(prev[0], prev[1] - yOffset);
      ctx.lineTo(midX, midY);
      ctx.stroke();
    } else {
      const prev2 = pts[i - 2];
      const prevMidX = (prev2[0] + prev[0]) * 0.5;
      const prevMidY = (prev2[1] + prev[1]) * 0.5 - yOffset;
      const currMidX = (prev[0] + curr[0]) * 0.5;
      const currMidY = (prev[1] + curr[1]) * 0.5 - yOffset;
      ctx.beginPath();
      ctx.moveTo(prevMidX, prevMidY);
      ctx.quadraticCurveTo(prev[0], prev[1] - yOffset, currMidX, currMidY);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawOverlayImage(ctx, imgEl, canvasWidth, opacity = 0.52, yOffset = 0, isDark = false) {
  if (!imgEl || !imgEl.complete || !imgEl.naturalWidth) return;
  const maxW = canvasWidth - 88;
  const maxH = OVERLAY_MAX_HEIGHT;
  const scale = Math.min(1, maxW / imgEl.naturalWidth, maxH / imgEl.naturalHeight);
  const drawW = imgEl.naturalWidth * scale;
  const drawH = imgEl.naturalHeight * scale;
  const x = (canvasWidth - drawW) * 0.5;
  const y = OVERLAY_TOP_Y - yOffset;

  ctx.save();
  // Subtle frame behind schematic; in dark mode invert dark lines to luminous lines so light ink stays 100% visible!
  ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.045)' : 'rgba(255, 255, 255, 0.72)';
  ctx.strokeStyle = isDark ? 'rgba(185, 195, 232, 0.22)' : 'rgba(81, 78, 214, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect?.(x - 10, y - 10, drawW + 20, drawH + 20, 12);
  if (!ctx.roundRect) ctx.rect(x - 10, y - 10, drawW + 20, drawH + 20);
  ctx.fill();
  ctx.stroke();

  if (isDark) {
    ctx.globalAlpha = Math.max(0.56, Math.min(0.85, opacity + 0.16));
    if ('filter' in ctx) {
      ctx.filter = 'invert(0.92) hue-rotate(180deg) contrast(1.08)';
    }
    ctx.drawImage(imgEl, x, y, drawW, drawH);
  } else {
    ctx.globalAlpha = Math.max(0.46, Math.min(0.82, opacity));
    ctx.drawImage(imgEl, x, y, drawW, drawH);
  }
  ctx.restore();
}

/**
 * Render a saved note to a PNG data URL (used for PNG export & exam self-grade review thumbnails).
 */
export async function renderScratchpadPreviewDataUrl(note, { subjectId = '', paper = 'auto', trimEmpty = true, scale = 1 } = {}) {
  if (typeof document === 'undefined' || !note) return '';
  const hasStrokes = Array.isArray(note.strokes) && note.strokes.length > 0;
  if (!hasStrokes && !note.overlayImg) return '';

  const palette = getPaperPalette();
  const paperStyle = resolvePaperStyle(paper, subjectId || note.subjectId);
  const w = note.canvasWidth || LOGICAL_WIDTH;
  const bounds = trimEmpty ? computeNoteContentBounds(note) : { minY: 0, maxY: note.canvasHeight || DEFAULT_LOGICAL_HEIGHT, height: note.canvasHeight || DEFAULT_LOGICAL_HEIGHT };
  const yOffset = trimEmpty ? bounds.minY : 0;
  const h = bounds.height;

  const safeDims = computeSafeBackingDimensions(w, h, scale);
  const canvas = document.createElement('canvas');
  canvas.width = safeDims.width;
  canvas.height = safeDims.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.scale(safeDims.width / w, safeDims.height / h);
  drawPaperPattern(ctx, paperStyle, w, h, palette, yOffset);

  if (note.overlayImg) {
    try {
      const img = await loadImageAsync(note.overlayImg);
      if (img) drawOverlayImage(ctx, img, w, note.overlayOpacity ?? 0.52, yOffset, palette.dark);
    } catch {
      // ignore failed image
    }
  }

  for (const s of note.strokes || []) {
    if (s.tool === 'highlighter') drawStroke(ctx, s, palette.dark, yOffset);
  }
  for (const s of note.strokes || []) {
    if (s.tool !== 'highlighter') drawStroke(ctx, s, palette.dark, yOffset);
  }
  return canvas.toDataURL('image/png');
}

function loadImageAsync(src) {
  return new Promise((resolve) => {
    if (!src || typeof Image === 'undefined') return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function cloneStrokes(strokes) {
  return strokes.map((s) => ({
    ...s,
    points: s.points.map((pt) => [...pt])
  }));
}

/**
 * Create a live, reusable tablet scratchpad panel instance.
 * Can be moved between DOM slots on re-render of the same question without losing undo stack or scroll.
 */
export function createScratchpadPanel({
  subjectId,
  subjectName = '',
  onNotify = null,
  onClose = null,
  onSwapSide = null,
  onStrokesChanged = null,
  onFullscreenChange = null
} = {}) {
  let prefs = loadScratchpadPrefs();
  let curSubjectId = String(subjectId || '');
  let curScope = '';
  let curQuestion = null;
  let curQuestionLabel = '';
  let note = createEmptyNote(curSubjectId, '', { scope: curScope });
  let overlayImgEl = null;
  let loadSeq = 0;

  let undoStack = [];
  let redoStack = [];
  let saveTimer = null;
  let saveState = 'idle'; // 'idle' | 'saving' | 'saved'
  let fullscreen = false;
  let peekOpen = false;
  let destroyed = false;

  // Preserved scroll offsets across same-question DOM re-mounts (e.g. revealing answers / starring)
  let savedScrollTop = 0;
  let savedScrollLeft = 0;
  let suppressScrollCapture = false;

  // Active pointer stroke & two-finger scroll state
  let activePointerId = null;
  let activeAction = null; // 'draw' | 'erase'
  let liveStroke = null;
  let eraserPos = null;
  let erasedDuringDrag = false;
  let prevEraserSnapshot = null;
  let stylusBannerShown = false;
  let twoFingerPan = null; // { midX, midY }

  // Build root DOM
  const el = document.createElement('section');
  el.className = 'scratchpadPane sheet';
  el.setAttribute('aria-label', '自由草稿答题纸');

  el.innerHTML = `
    <div class="spHeader">
      <div class="spTitleGroup">
        <span class="spTitleIcon">${svgIcon('stylus', false, 'ic-sm')}</span>
        <div class="spTitleText">
          <strong class="spHeading">自由答题纸</strong>
          <span class="spStatusText" data-sp-status>本机自动保存</span>
        </div>
      </div>
      <div class="spHeadActions">
        <button type="button" class="spIconBtn" data-sp-palm title="防手掌误触：开启后仅触控笔可写，手指可自由滑动纸面" aria-pressed="false">
          ${svgIcon('hands', false, 'ic-sm')}
          <span class="spBtnLabel" data-sp-palm-label>手笔同写</span>
        </button>
        <button type="button" class="spIconBtn" data-sp-peek hidden title="全屏时随时查看当前题干与配图" aria-pressed="false">
          ${svgIcon('eye', false, 'ic-sm')}
          <span class="spBtnLabel">看题干</span>
        </button>
        <button type="button" class="spIconBtn" data-sp-swap title="左右切换答题纸位置（适配左手/右手书写）">
          ${svgIcon('swap', false, 'ic-sm')}
        </button>
        <button type="button" class="spIconBtn" data-sp-full title="展开全屏沉浸书写">
          ${svgIcon('maximize', false, 'ic-sm')}
        </button>
        <button type="button" class="spIconBtn" data-sp-close title="收起答题纸">
          ${svgIcon('close', false, 'ic-sm')}
        </button>
      </div>
    </div>

    <div class="spPeekDrawer" data-sp-peek-drawer hidden></div>

    <div class="spToolbar" role="toolbar" aria-label="画笔与纸面工具">
      <div class="spToolGroup" role="group" aria-label="笔具">
        <button type="button" class="spToolBtn" data-sp-tool="pen" title="钢笔（支持压感）" aria-label="钢笔">
          ${svgIcon('pencil', false, 'ic-sm')}
        </button>
        <button type="button" class="spToolBtn" data-sp-tool="highlighter" title="荧光笔（标重点与区域）" aria-label="荧光笔">
          ${svgIcon('highlighter', false, 'ic-sm')}
        </button>
        <button type="button" class="spToolBtn" data-sp-tool="line" title="直线尺（自动吸附水平/垂直/45°，画电路与坐标轴）" aria-label="直线尺">
          ${svgIcon('lineTool', false, 'ic-sm')}
        </button>
        <button type="button" class="spToolBtn" data-sp-tool="eraser" title="整笔橡皮擦（划过即擦除整笔）" aria-label="橡皮擦">
          ${svgIcon('eraser', false, 'ic-sm')}
        </button>
      </div>

      <span class="spToolSep" aria-hidden="true"></span>

      <div class="spColorGroup" role="group" aria-label="墨水颜色">
        ${INK_COLORS.map(
          (c) =>
            `<button type="button" class="spColorDot" data-sp-color="${c.id}" title="${c.label}" aria-label="${c.label}"></button>`
        ).join('')}
      </div>

      <span class="spToolSep" aria-hidden="true"></span>

      <div class="spWidthGroup" role="group" aria-label="笔迹粗细">
        ${PEN_WIDTHS.map(
          (w) =>
            `<button type="button" class="spWidthBtn" data-sp-width="${w.id}" title="${w.label}笔尖" aria-label="${w.label}笔尖"><i style="--dot-sz:${
              w.id === 'fine' ? 4 : w.id === 'medium' ? 6.5 : 9.5
            }px"></i></button>`
        ).join('')}
      </div>

      <span class="spToolSep" aria-hidden="true"></span>

      <div class="spActionGroup">
        <button type="button" class="spToolBtn" data-sp-undo title="撤销 (Ctrl+Z)" aria-label="撤销" disabled>
          ${svgIcon('undo', false, 'ic-sm')}
        </button>
        <button type="button" class="spToolBtn" data-sp-redo title="重做 (Ctrl+Y)" aria-label="重做" disabled>
          ${svgIcon('redo', false, 'ic-sm')}
        </button>
        <button type="button" class="spToolBtn" data-sp-clear title="清空本题草稿（可撤销）" aria-label="清空">
          ${svgIcon('trash', false, 'ic-sm')}
        </button>
      </div>

      <div class="spSheetControls">
        <select class="spPaperSelect" data-sp-paper aria-label="切换纸张底纹" title="切换纸张底纹">
          ${PAPER_STYLES.map((p) => `<option value="${p.id}">${p.label}</option>`).join('')}
        </select>
        <select class="spPaperSelect" data-sp-mode aria-label="答题纸默认展开方式" title="答题纸默认展开方式">
          ${isAnalogSubject(curSubjectId) ? '' : '<option value="auto">大题自动</option>'}
          <option value="open">默认打开</option>
          <option value="closed">默认不打开</option>
        </select>
        <button type="button" class="spMiniChip" data-sp-overlay hidden title="将本题电路图/题图铺在纸面顶部，直接描图与标注">
          ${svgIcon('image', false, 'ic-xs')}
          <span data-sp-overlay-label>贴入题图</span>
        </button>
        <button type="button" class="spMiniChip" data-sp-zoom title="缩放纸面（便于写下标与分式）">100%</button>
        <button type="button" class="spMiniChip" data-sp-export title="导出高清草稿 PNG 图片">
          ${svgIcon('download', false, 'ic-xs')}
        </button>
      </div>
    </div>

    <div class="spStageScroll" data-sp-scroll>
      <div class="spPaperFrame" data-sp-frame>
        <canvas class="spBaseCanvas" data-sp-base></canvas>
        <canvas class="spLiveCanvas" data-sp-live></canvas>
      </div>
      <div class="spBottomStrip">
        <button type="button" class="miniBtn" data-sp-extend>
          ${svgIcon('plus', false, 'ic-xs')}
          <span>续写半页纸</span>
        </button>
        <span class="spPageHint" data-sp-page-hint></span>
      </div>
    </div>
  `;

  const statusEl = el.querySelector('[data-sp-status]');
  const palmBtn = el.querySelector('[data-sp-palm]');
  const palmLabelEl = el.querySelector('[data-sp-palm-label]');
  const peekBtn = el.querySelector('[data-sp-peek]');
  const peekDrawer = el.querySelector('[data-sp-peek-drawer]');
  const swapBtn = el.querySelector('[data-sp-swap]');
  const fullBtn = el.querySelector('[data-sp-full]');
  const closeBtn = el.querySelector('[data-sp-close]');
  const undoBtn = el.querySelector('[data-sp-undo]');
  const redoBtn = el.querySelector('[data-sp-redo]');
  const clearBtn = el.querySelector('[data-sp-clear]');
  const paperSelect = el.querySelector('[data-sp-paper]');
  const modeSelect = el.querySelector('[data-sp-mode]');
  const overlayBtn = el.querySelector('[data-sp-overlay]');
  const overlayLabelEl = el.querySelector('[data-sp-overlay-label]');
  const zoomBtn = el.querySelector('[data-sp-zoom]');
  const exportBtn = el.querySelector('[data-sp-export]');
  const extendBtn = el.querySelector('[data-sp-extend]');
  const pageHintEl = el.querySelector('[data-sp-page-hint]');
  const scrollEl = el.querySelector('[data-sp-scroll]');
  const frameEl = el.querySelector('[data-sp-frame]');
  const baseCanvas = el.querySelector('[data-sp-base]');
  const liveCanvas = el.querySelector('[data-sp-live]');
  const baseCtx = baseCanvas.getContext('2d');
  const liveCtx = liveCanvas.getContext('2d');

  scrollEl.addEventListener(
    'scroll',
    () => {
      if (suppressScrollCapture || !el.isConnected) return;
      savedScrollTop = scrollEl.scrollTop;
      savedScrollLeft = scrollEl.scrollLeft;
    },
    { passive: true }
  );

  function restoreScrollPosition() {
    suppressScrollCapture = true;
    scrollEl.scrollTop = savedScrollTop;
    scrollEl.scrollLeft = savedScrollLeft;
    requestAnimationFrame(() => {
      suppressScrollCapture = false;
    });
  }

  // Observe theme/skin switches so paper & ink adapt live
  let themeObserver = null;
  if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
    themeObserver = new MutationObserver(() => {
      if (!destroyed) redrawBase();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-color-mode', 'data-skin', 'data-skin-tone']
    });
  }

  let resizeObserver = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      if (!destroyed) syncCanvasBackingSize();
    });
    resizeObserver.observe(scrollEl);
  }

  function updateToolbarState() {
    el.querySelectorAll('[data-sp-tool]').forEach((b) => {
      const active = b.dataset.spTool === prefs.tool;
      b.classList.toggle('isActive', active);
      b.setAttribute('aria-pressed', String(active));
    });
    el.querySelectorAll('[data-sp-color]').forEach((b) => {
      const active = b.dataset.spColor === prefs.colorId;
      b.classList.toggle('isActive', active);
      b.setAttribute('aria-pressed', String(active));
    });
    el.querySelectorAll('[data-sp-width]').forEach((b) => {
      const active = b.dataset.spWidth === prefs.widthId;
      b.classList.toggle('isActive', active);
      b.setAttribute('aria-pressed', String(active));
    });

    const effPaper = resolvePaperStyle(prefs.paper, curSubjectId);
    paperSelect.value = effPaper;
    if (modeSelect) modeSelect.value = isAnalogSubject(curSubjectId) ? prefs.analogMode : prefs.mode;

    palmBtn.classList.toggle('isActive', prefs.palmRejection);
    palmBtn.setAttribute('aria-pressed', String(prefs.palmRejection));
    palmLabelEl.textContent = prefs.palmRejection ? '仅笔写' : '手笔同写';
    liveCanvas.classList.toggle('isPalmReject', prefs.palmRejection);
    liveCanvas.classList.toggle('isEraser', prefs.tool === 'eraser');

    undoBtn.disabled = undoStack.length === 0;
    redoBtn.disabled = redoStack.length === 0;
    clearBtn.disabled = note.strokes.length === 0 && !note.overlayImg;

    zoomBtn.textContent = `${Math.round((prefs.zoom || 1) * 100)}%`;

    const imgs = Array.isArray(curQuestion?.img) ? curQuestion.img.filter(Boolean) : [];
    overlayBtn.hidden = imgs.length === 0;
    if (imgs.length > 0) {
      const hasOv = Boolean(note.overlayImg);
      overlayBtn.classList.toggle('isActive', hasOv);
      if (!hasOv) {
        overlayLabelEl.textContent = imgs.length > 1 ? '贴入题图' : '贴入电路图';
      } else if (imgs.length > 1) {
        const idx = imgs.indexOf(note.overlayImg);
        overlayLabelEl.textContent = idx >= 0 ? `题图 ${idx + 1}/${imgs.length}` : '隐藏题图';
      } else {
        overlayLabelEl.textContent = '隐藏题图';
      }
    }

    peekBtn.hidden = !fullscreen;
    peekBtn.classList.toggle('isActive', peekOpen);
    peekBtn.setAttribute('aria-pressed', String(peekOpen));
    peekDrawer.hidden = !fullscreen || !peekOpen;

    fullBtn.innerHTML = svgIcon(fullscreen ? 'minimize' : 'maximize', false, 'ic-sm');
    fullBtn.title = fullscreen ? '退出全屏' : '展开全屏沉浸书写';

    const pages = Math.max(1, Math.round((note.canvasHeight || DEFAULT_LOGICAL_HEIGHT) / 1000 * 10) / 10);
    extendBtn.disabled = (note.canvasHeight || DEFAULT_LOGICAL_HEIGHT) >= MAX_LOGICAL_HEIGHT;
    pageHintEl.textContent = `${note.strokes.length} 笔 · 纸长 ${pages} 页`;

    if (saveState === 'saving') {
      statusEl.textContent = '保存中…';
    } else if (saveState === 'saved') {
      statusEl.textContent = note.strokes.length ? `已自动保存 · ${note.strokes.length} 笔` : '空白纸面 · 落笔即存';
    } else {
      statusEl.textContent = note.strokes.length ? `已载入 ${note.strokes.length} 笔草稿` : '触控笔/鼠标直接书写';
    }
  }

  function getRenderScale() {
    const availW = Math.max(280, (scrollEl.clientWidth || 520) - 24);
    const cssW = Math.round(availW * (prefs.zoom || 1));
    const logicalW = note.canvasWidth || LOGICAL_WIDTH;
    const logicalH = note.canvasHeight || DEFAULT_LOGICAL_HEIGHT;
    const cssH = Math.round((cssW * logicalH) / logicalW);
    return { cssW, cssH, logicalW, logicalH };
  }

  function syncCanvasBackingSize() {
    const { cssW, cssH, logicalW, logicalH } = getRenderScale();
    const dpr = Math.min(2.5, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);

    frameEl.style.width = `${cssW}px`;
    frameEl.style.height = `${cssH}px`;

    const safeDims = computeSafeBackingDimensions(cssW, cssH, dpr);
    const targetW = safeDims.width;
    const targetH = safeDims.height;

    if (baseCanvas.width !== targetW || baseCanvas.height !== targetH) {
      baseCanvas.width = targetW;
      baseCanvas.height = targetH;
      liveCanvas.width = targetW;
      liveCanvas.height = targetH;
    }

    const scaleX = targetW / logicalW;
    const scaleY = targetH / logicalH;
    baseCtx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    liveCtx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

    redrawBase();
    redrawLive();
  }

  function redrawBase() {
    const logicalW = note.canvasWidth || LOGICAL_WIDTH;
    const logicalH = note.canvasHeight || DEFAULT_LOGICAL_HEIGHT;
    const palette = getPaperPalette();
    const paperStyle = resolvePaperStyle(prefs.paper, curSubjectId);

    baseCtx.clearRect(0, 0, logicalW, logicalH);
    drawPaperPattern(baseCtx, paperStyle, logicalW, logicalH, palette, 0);

    if (note.overlayImg && overlayImgEl && overlayImgEl.complete && overlayImgEl.naturalWidth) {
      drawOverlayImage(baseCtx, overlayImgEl, logicalW, note.overlayOpacity ?? 0.52, 0, palette.dark);
    }

    for (const s of note.strokes) {
      if (s.tool === 'highlighter') drawStroke(baseCtx, s, palette.dark, 0);
    }
    for (const s of note.strokes) {
      if (s.tool !== 'highlighter') drawStroke(baseCtx, s, palette.dark, 0);
    }
  }

  function redrawLive() {
    const logicalW = note.canvasWidth || LOGICAL_WIDTH;
    const logicalH = note.canvasHeight || DEFAULT_LOGICAL_HEIGHT;
    liveCtx.clearRect(0, 0, logicalW, logicalH);

    if (liveStroke) {
      drawStroke(liveCtx, liveStroke, isDarkSurface(), 0);
    }

    if (eraserPos) {
      liveCtx.save();
      liveCtx.strokeStyle = isDarkSurface() ? 'rgba(255, 140, 158, 0.9)' : 'rgba(214, 51, 76, 0.85)';
      liveCtx.fillStyle = isDarkSurface() ? 'rgba(255, 140, 158, 0.16)' : 'rgba(214, 51, 76, 0.1)';
      liveCtx.lineWidth = 2;
      liveCtx.beginPath();
      liveCtx.arc(eraserPos[0], eraserPos[1], 18, 0, Math.PI * 2);
      liveCtx.fill();
      liveCtx.stroke();
      liveCtx.restore();
    }
  }

  function toLogicalPoint(ev) {
    const rect = liveCanvas.getBoundingClientRect();
    const logicalW = note.canvasWidth || LOGICAL_WIDTH;
    const logicalH = note.canvasHeight || DEFAULT_LOGICAL_HEIGHT;
    const rx = rect.width > 0 ? (ev.clientX - rect.left) / rect.width : 0;
    const ry = rect.height > 0 ? (ev.clientY - rect.top) / rect.height : 0;
    const rawPressure =
      ev.pointerType === 'pen' && Number.isFinite(ev.pressure) && ev.pressure > 0 ? ev.pressure : 0.5;
    return [
      round1(Math.max(0, Math.min(logicalW, rx * logicalW))),
      round1(Math.max(0, Math.min(logicalH, ry * logicalH))),
      round2(rawPressure)
    ];
  }

  function pushUndoSnapshot(prevStrokes, prevOverlay = note.overlayImg) {
    undoStack.push({
      strokes: cloneStrokes(prevStrokes),
      overlayImg: prevOverlay
    });
    if (undoStack.length > MAX_UNDO_STEPS) undoStack.shift();
    redoStack = [];
  }

  function scheduleSave(immediate = false) {
    clearTimeout(saveTimer);
    saveState = 'saving';
    updateToolbarState();
    onStrokesChanged?.({
      subjectId: curSubjectId,
      questionId: curQuestion?.id || '',
      scope: curScope,
      strokeCount: note.strokes.length
    });

    const doSave = async () => {
      if (!curSubjectId || !curQuestion?.id) return;
      await saveScratchpadNote(note);
      if (!destroyed) {
        saveState = 'saved';
        updateToolbarState();
      }
    };

    if (immediate) {
      doSave();
    } else {
      saveTimer = setTimeout(doSave, 380);
    }
  }

  function eraseAtPoint(x, y) {
    let hitAny = false;
    const remaining = [];
    for (const s of note.strokes) {
      if (strokeIntersectsPoint(s, x, y, 18)) {
        hitAny = true;
      } else {
        remaining.push(s);
      }
    }
    if (hitAny) {
      if (!erasedDuringDrag) {
        prevEraserSnapshot = cloneStrokes(note.strokes);
        erasedDuringDrag = true;
      }
      note.strokes = remaining;
      redrawBase();
    }
  }

  // ---- Pointer & Multi-Platform Tablet Stylus / Touch Event Pipeline ----

  function onTouchStart(ev) {
    const touches = Array.from(ev.touches || []);
    const hasStylusTouch = touches.some((t) => t.touchType === 'stylus');

    // In finger+pen mode (!palmRejection), 2 fingers pan/scroll the sheet cleanly without leaving ink!
    if (!prefs.palmRejection && !hasStylusTouch && touches.length >= 2) {
      ev.preventDefault();
      // Discard accidental 1-3 point dot started just before the second finger touched down
      if (activeAction === 'draw' && liveStroke && liveStroke.points.length <= 3) {
        liveStroke = null;
        activePointerId = null;
        activeAction = null;
        redrawLive();
      }
      twoFingerPan = {
        midX: (touches[0].clientX + touches[1].clientX) * 0.5,
        midY: (touches[0].clientY + touches[1].clientY) * 0.5
      };
      return;
    }

    // Prevent native scroll/zoom for stylus touches or single-finger drawing
    if (hasStylusTouch || (!prefs.palmRejection && touches.length === 1)) {
      ev.preventDefault();
    }
  }

  function onTouchMove(ev) {
    const touches = Array.from(ev.touches || []);
    const hasStylusTouch = touches.some((t) => t.touchType === 'stylus');

    if (twoFingerPan && touches.length >= 2) {
      ev.preventDefault();
      const midX = (touches[0].clientX + touches[1].clientX) * 0.5;
      const midY = (touches[0].clientY + touches[1].clientY) * 0.5;
      scrollEl.scrollLeft -= midX - twoFingerPan.midX;
      scrollEl.scrollTop -= midY - twoFingerPan.midY;
      twoFingerPan = { midX, midY };
      return;
    }

    if (activePointerId !== null || hasStylusTouch || (!prefs.palmRejection && touches.length === 1)) {
      ev.preventDefault();
    }
  }

  function onTouchEnd(ev) {
    if (!ev.touches || ev.touches.length < 2) {
      twoFingerPan = null;
    }
  }

  function onPointerEnterOrHover(ev) {
    if (ev.pointerType === 'pen') {
      liveCanvas.classList.add('isPenActive');
    } else if (ev.pointerType === 'touch') {
      liveCanvas.classList.remove('isPenActive');
    }
  }

  function onPointerLeave(ev) {
    if (ev.pointerType === 'pen' && activePointerId === null) {
      liveCanvas.classList.remove('isPenActive');
    }
  }

  function onPointerDown(ev) {
    if (twoFingerPan && ev.pointerType === 'touch') return;

    // Auto-recognize real stylus hardware & activate palm rejection gracefully
    if (ev.pointerType === 'pen') {
      liveCanvas.classList.add('isPenActive');
      markStylusSeen();
      if (!prefs.palmRejection) {
        prefs = saveScratchpadPrefs({ palmRejection: true });
        updateToolbarState();
        if (!stylusBannerShown) {
          stylusBannerShown = true;
          onNotify?.('已识别触控笔：已自动开启「仅笔写防误触」，手指可直接上下滑纸');
        }
      }
    } else if (ev.pointerType === 'touch') {
      liveCanvas.classList.remove('isPenActive');
    }

    const action = classifyPointerAction({
      pointerType: ev.pointerType,
      button: ev.button,
      buttons: ev.buttons,
      isPrimary: ev.isPrimary,
      palmRejection: prefs.palmRejection,
      activeTool: prefs.tool
    });

    if (action === 'scroll' || action === 'ignore') {
      return;
    }

    ev.preventDefault();
    activePointerId = ev.pointerId;
    activeAction = action;
    try {
      liveCanvas.setPointerCapture(ev.pointerId);
    } catch {
      // ignore synthetic events without capture
    }

    const pt = toLogicalPoint(ev);

    if (action === 'erase') {
      erasedDuringDrag = false;
      prevEraserSnapshot = null;
      eraserPos = pt;
      eraseAtPoint(pt[0], pt[1]);
      redrawLive();
      return;
    }

    const tool = prefs.tool === 'eraser' ? 'pen' : prefs.tool;
    liveStroke = {
      id: `st-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      tool,
      colorId: prefs.colorId,
      width: resolveStrokeWidth(prefs.widthId, tool),
      points: [pt]
    };
    if (tool === 'pen') {
      liveCtx.clearRect(0, 0, note.canvasWidth || LOGICAL_WIDTH, note.canvasHeight || DEFAULT_LOGICAL_HEIGHT);
      drawPenIncremental(liveCtx, liveStroke, 0, isDarkSurface(), 0);
    } else {
      redrawLive();
    }
  }

  function onPointerMove(ev) {
    if (activePointerId === null || ev.pointerId !== activePointerId) return;
    ev.preventDefault();

    const events = typeof ev.getCoalescedEvents === 'function' ? ev.getCoalescedEvents() : [ev];
    const sampleEvents = events && events.length ? events : [ev];

    if (activeAction === 'erase') {
      for (const cev of sampleEvents) {
        const pt = toLogicalPoint(cev);
        eraserPos = pt;
        eraseAtPoint(pt[0], pt[1]);
      }
      redrawLive();
      return;
    }

    if (!liveStroke) return;

    if (liveStroke.tool === 'line') {
      const endPt = toLogicalPoint(sampleEvents[sampleEvents.length - 1]);
      const snapped = snapLineEndpoint(liveStroke.points[0], endPt);
      liveStroke.points = [liveStroke.points[0], snapped];
      redrawLive();
      return;
    }

    const prevCount = liveStroke.points.length;
    for (const cev of sampleEvents) {
      const pt = toLogicalPoint(cev);
      const last = liveStroke.points[liveStroke.points.length - 1];
      const dist = Math.hypot(pt[0] - last[0], pt[1] - last[1]);
      if (dist >= 1.6) {
        liveStroke.points.push(pt);
      }
    }

    if (liveStroke.points.length === prevCount) return;

    // O(1) incremental draw for pen strokes prevents O(N^2) frame drops on 120Hz/240Hz tablets
    if (liveStroke.tool === 'pen') {
      drawPenIncremental(liveCtx, liveStroke, prevCount, isDarkSurface(), 0);
    } else {
      redrawLive();
    }
  }

  function finishPointer(ev) {
    if (activePointerId === null || (ev && ev.pointerId !== activePointerId)) return;
    try {
      if (ev && liveCanvas.hasPointerCapture?.(ev.pointerId)) {
        liveCanvas.releasePointerCapture(ev.pointerId);
      }
    } catch {
      // ignore
    }

    if (activeAction === 'erase') {
      eraserPos = null;
      if (erasedDuringDrag && prevEraserSnapshot) {
        pushUndoSnapshot(prevEraserSnapshot);
        scheduleSave();
      }
      erasedDuringDrag = false;
      prevEraserSnapshot = null;
      activePointerId = null;
      activeAction = null;
      redrawLive();
      updateToolbarState();
      return;
    }

    if (liveStroke && liveStroke.points.length > 0) {
      pushUndoSnapshot(note.strokes);
      note.strokes.push(liveStroke);
      if (liveStroke.tool === 'highlighter') {
        // Keep highlighters layered cleanly beneath pen/line ink
        redrawBase();
      } else {
        drawStroke(baseCtx, liveStroke, isDarkSurface(), 0);
      }
      liveStroke = null;
      scheduleSave();
    }

    activePointerId = null;
    activeAction = null;
    redrawLive();
    updateToolbarState();
  }

  function cancelPointer(ev) {
    if (activePointerId === null || (ev && ev.pointerId !== activePointerId)) return;
    try {
      if (ev && liveCanvas.hasPointerCapture?.(ev.pointerId)) {
        liveCanvas.releasePointerCapture(ev.pointerId);
      }
    } catch {
      // ignore
    }
    // CRITICAL: OS palm rejection fires pointercancel — discard accidental in-progress stroke!
    if (activeAction === 'erase') {
      eraserPos = null;
      if (erasedDuringDrag && prevEraserSnapshot) {
        pushUndoSnapshot(prevEraserSnapshot);
        scheduleSave();
      }
      erasedDuringDrag = false;
      prevEraserSnapshot = null;
    } else {
      liveStroke = null;
    }
    activePointerId = null;
    activeAction = null;
    redrawLive();
    updateToolbarState();
  }

  liveCanvas.addEventListener('touchstart', onTouchStart, { passive: false });
  liveCanvas.addEventListener('touchmove', onTouchMove, { passive: false });
  liveCanvas.addEventListener('touchend', onTouchEnd, { passive: true });
  liveCanvas.addEventListener('touchcancel', onTouchEnd, { passive: true });
  liveCanvas.addEventListener('pointerenter', onPointerEnterOrHover);
  liveCanvas.addEventListener('pointerleave', onPointerLeave);
  liveCanvas.addEventListener('pointerdown', onPointerDown);
  liveCanvas.addEventListener('pointermove', onPointerMove);
  liveCanvas.addEventListener('pointerup', finishPointer);
  liveCanvas.addEventListener('pointercancel', cancelPointer);

  // ---- Toolbar Interactions ----

  el.querySelectorAll('[data-sp-tool]').forEach((btn) => {
    btn.addEventListener('click', () => {
      prefs = saveScratchpadPrefs({ tool: btn.dataset.spTool });
      updateToolbarState();
    });
  });

  el.querySelectorAll('[data-sp-color]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextPatch = { colorId: btn.dataset.spColor };
      if (prefs.tool === 'eraser') nextPatch.tool = 'pen';
      prefs = saveScratchpadPrefs(nextPatch);
      updateToolbarState();
    });
  });

  el.querySelectorAll('[data-sp-width]').forEach((btn) => {
    btn.addEventListener('click', () => {
      prefs = saveScratchpadPrefs({ widthId: btn.dataset.spWidth });
      updateToolbarState();
    });
  });

  palmBtn.addEventListener('click', () => {
    const next = !prefs.palmRejection;
    prefs = saveScratchpadPrefs({ palmRejection: next });
    updateToolbarState();
    onNotify?.(next ? '已开启「仅笔写防误触」：手指可上下滑纸，触控笔直接书写' : '已切换为「手笔同写」：手指与触控笔均可书写');
  });

  paperSelect.addEventListener('change', () => {
    prefs = saveScratchpadPrefs({ paper: paperSelect.value });
    redrawBase();
    updateToolbarState();
  });

  modeSelect?.addEventListener('change', () => {
    const nextMode = modeSelect.value;
    prefs = saveScratchpadPrefs(isAnalogSubject(curSubjectId) ? { analogMode: nextMode } : { mode: nextMode });
    updateToolbarState();
    const labelMap = {
      auto: '已设为「大题自动展开」（平板或已有草稿自动弹出，单选/判断不打扰）',
      open: '已设为「常驻展开」（每题默认打开答题纸）',
      closed: '已设为「仅手动打开」（需点击答题纸按钮展开）'
    };
    onNotify?.(labelMap[nextMode] || '已更新答题纸展开偏好');
  });

  function applyOverlaySource(src) {
    note.overlayImg = src || '';
    overlayImgEl = null;
    if (note.overlayImg) {
      loadImageAsync(note.overlayImg).then((img) => {
        if (!destroyed && note.overlayImg === src) {
          overlayImgEl = img;
          redrawBase();
        }
      });
    } else {
      redrawBase();
    }
  }

  overlayBtn.addEventListener('click', () => {
    const imgs = Array.isArray(curQuestion?.img) ? curQuestion.img.filter(Boolean) : [];
    if (!imgs.length) return;
    pushUndoSnapshot(note.strokes, note.overlayImg);
    const curIdx = imgs.indexOf(note.overlayImg);
    if (curIdx < 0) {
      applyOverlaySource(imgs[0]);
      onNotify?.('已将题图淡底贴入答题纸顶部，可直接用红蓝笔标极性与辅助线');
    } else if (curIdx + 1 < imgs.length) {
      applyOverlaySource(imgs[curIdx + 1]);
    } else {
      applyOverlaySource('');
      onNotify?.('已隐藏草稿纸上的题图底板');
    }
    scheduleSave();
    updateToolbarState();
  });

  zoomBtn.addEventListener('click', () => {
    const curIdx = ZOOM_STEPS.findIndex((z) => Math.abs(z - (prefs.zoom || 1)) < 0.05);
    const nextZoom = ZOOM_STEPS[(curIdx + 1) % ZOOM_STEPS.length];
    prefs = saveScratchpadPrefs({ zoom: nextZoom });
    syncCanvasBackingSize();
    updateToolbarState();
  });

  undoBtn.addEventListener('click', () => undo());
  redoBtn.addEventListener('click', () => redo());

  function undo() {
    if (!undoStack.length) return;
    redoStack.push({ strokes: cloneStrokes(note.strokes), overlayImg: note.overlayImg });
    const prev = undoStack.pop();
    note.strokes = prev.strokes;
    if (prev.overlayImg !== note.overlayImg) {
      applyOverlaySource(prev.overlayImg);
    } else {
      redrawBase();
    }
    scheduleSave();
    updateToolbarState();
  }

  function redo() {
    if (!redoStack.length) return;
    undoStack.push({ strokes: cloneStrokes(note.strokes), overlayImg: note.overlayImg });
    const next = redoStack.pop();
    note.strokes = next.strokes;
    if (next.overlayImg !== note.overlayImg) {
      applyOverlaySource(next.overlayImg);
    } else {
      redrawBase();
    }
    scheduleSave();
    updateToolbarState();
  }

  clearBtn.addEventListener('click', () => {
    if (!note.strokes.length && !note.overlayImg) return;
    pushUndoSnapshot(note.strokes, note.overlayImg);
    note.strokes = [];
    if (note.overlayImg) applyOverlaySource('');
    else redrawBase();
    scheduleSave();
    updateToolbarState();
    onNotify?.('已清空本题草稿纸（点击撤销可立即恢复）');
  });

  extendBtn.addEventListener('click', () => {
    const nextH = Math.min(MAX_LOGICAL_HEIGHT, (note.canvasHeight || DEFAULT_LOGICAL_HEIGHT) + PAGE_EXTEND_STEP);
    if (nextH === note.canvasHeight) return;
    note.canvasHeight = nextH;
    syncCanvasBackingSize();
    scheduleSave();
    updateToolbarState();
    scrollEl.scrollTo({ top: scrollEl.scrollHeight, behavior: 'smooth' });
  });

  exportBtn.addEventListener('click', async () => {
    if (!note.strokes.length && !note.overlayImg) {
      onNotify?.('当前答题纸还是空白的，先写下推导过程再导出吧');
      return;
    }
    const url = await renderScratchpadPreviewDataUrl(note, {
      subjectId: curSubjectId,
      paper: prefs.paper,
      trimEmpty: true,
      scale: 2
    });
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    const safeName = `${subjectName || curSubjectId || 'scratchpad'}-${curQuestion?.id || 'note'}.png`.replace(
      /[\\/:*?"<>|\s]+/g,
      '_'
    );
    a.download = safeName;
    a.click();
    onNotify?.('已导出高清手写草稿 PNG 图片');
  });

  swapBtn.addEventListener('click', () => {
    const nextSide = prefs.side === 'left' ? 'right' : 'left';
    prefs = saveScratchpadPrefs({ side: nextSide });
    onSwapSide?.(nextSide);
    onNotify?.(nextSide === 'left' ? '已切换为左手布局（答题纸在左侧）' : '已切换为右手布局（答题纸在右侧）');
  });

  function setFullscreen(next) {
    fullscreen = Boolean(next);
    if (!fullscreen) peekOpen = false;
    el.classList.toggle('isFullscreen', fullscreen);
    document.body?.classList?.toggle('scratchpad-fullscreen', fullscreen);
    onFullscreenChange?.(fullscreen);
    updateToolbarState();
    requestAnimationFrame(() => syncCanvasBackingSize());
  }

  fullBtn.addEventListener('click', () => setFullscreen(!fullscreen));

  peekBtn.addEventListener('click', () => {
    peekOpen = !peekOpen;
    updateToolbarState();
  });

  closeBtn.addEventListener('click', () => {
    if (fullscreen) {
      setFullscreen(false);
    } else {
      onClose?.();
    }
  });

  function onKeyDown(ev) {
    if (destroyed || !el.isConnected) return;
    const active = document.activeElement;
    if (active && (['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName) || active.isContentEditable)) {
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && !ev.shiftKey && ev.key.toLowerCase() === 'z') {
      if (undoStack.length) {
        ev.preventDefault();
        undo();
      }
    } else if ((ev.ctrlKey || ev.metaKey) && (ev.key.toLowerCase() === 'y' || (ev.shiftKey && ev.key.toLowerCase() === 'z'))) {
      if (redoStack.length) {
        ev.preventDefault();
        redo();
      }
    } else if (ev.key === 'Escape' && fullscreen) {
      ev.preventDefault();
      setFullscreen(false);
    }
  }
  document.addEventListener('keydown', onKeyDown);

  function renderPeekContent() {
    if (!curQuestion) {
      peekDrawer.innerHTML = '';
      return;
    }
    const stem = String(curQuestion.q || '');
    peekDrawer.innerHTML = `
      <div class="spPeekHead">
        <div>
          <span class="tag">${esc(curQuestion.t || '题目')}</span>
          <small class="muted">${esc(curQuestionLabel)}</small>
        </div>
        <button type="button" class="miniBtn" data-sp-peek-close>收起题干</button>
      </div>
      <div class="spPeekBody">
        ${curQuestion.mat ? `<div class="matBox">${renderRich(curQuestion.mat, curQuestion.img)}</div>` : ''}
        <div class="qStem">${renderRich(stem, curQuestion.img)}</div>
        ${renderImageGallery(curQuestion.img, `${curQuestion.mat || ''} ${stem}`)}
      </div>
    `;
    peekDrawer.querySelector('[data-sp-peek-close]')?.addEventListener('click', () => {
      peekOpen = false;
      updateToolbarState();
    });
  }

  async function flushSave() {
    clearTimeout(saveTimer);
    saveTimer = null;
    if (!curSubjectId || !curQuestion?.id) return;
    await saveScratchpadNote(note);
  }

  async function setQuestion({ subjectId: nextSubjectId, question, questionLabel = '', scope = '' }) {
    const sid = String(nextSubjectId || curSubjectId || '');
    const qid = String(question?.id || '');
    const sc = String(scope || '').trim();
    const isSame = sid === curSubjectId && qid === curQuestion?.id && sc === curScope;

    curSubjectId = sid;
    curScope = sc;
    curQuestion = question || null;
    curQuestionLabel = questionLabel;
    renderPeekContent();

    if (isSame) {
      prefs = loadScratchpadPrefs();
      updateToolbarState();
      requestAnimationFrame(() => {
        if (destroyed) return;
        syncCanvasBackingSize();
        restoreScrollPosition();
      });
      return;
    }

    // Save previous question immediately before switching
    if (note.subjectId && note.questionId && saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
      saveScratchpadNote(note);
    }

    const seq = ++loadSeq;
    undoStack = [];
    redoStack = [];
    liveStroke = null;
    eraserPos = null;
    activePointerId = null;
    activeAction = null;
    twoFingerPan = null;
    overlayImgEl = null;
    savedScrollTop = 0;
    savedScrollLeft = 0;
    note = createEmptyNote(sid, qid, { scope: sc });
    saveState = 'idle';
    prefs = loadScratchpadPrefs();
    updateToolbarState();
    requestAnimationFrame(() => syncCanvasBackingSize());

    if (!sid || !qid) return;

    const loaded = await loadScratchpadNote(sid, qid, { scope: sc });
    if (destroyed || seq !== loadSeq) return;
    note = loaded;
    if (note.overlayImg) {
      overlayImgEl = await loadImageAsync(note.overlayImg);
      if (destroyed || seq !== loadSeq) return;
    }
    saveState = 'idle';
    savedScrollTop = 0;
    savedScrollLeft = 0;
    scrollEl.scrollTop = 0;
    scrollEl.scrollLeft = 0;
    syncCanvasBackingSize();
    updateToolbarState();
  }

  updateToolbarState();

  return {
    el,
    setQuestion,
    syncSize: () => syncCanvasBackingSize(),
    flushSave,
    setFullscreen,
    getStrokeCount: () => note.strokes.length,
    getQuestionId: () => curQuestion?.id || '',
    destroy() {
      destroyed = true;
      clearTimeout(saveTimer);
      document.removeEventListener('keydown', onKeyDown);
      document.body?.classList?.remove('scratchpad-fullscreen');
      themeObserver?.disconnect();
      resizeObserver?.disconnect();
      el.remove();
    }
  };
}

/**
 * Attach pointer drag-to-resize & double-click reset on the vertical split handle
 * between the question column and the scratchpad column.
 */
export function bindSplitResizer({ containerEl, handleEl, side = 'right', onRatioChange = null }) {
  if (!containerEl || !handleEl) return () => {};
  let dragging = false;
  let activeId = null;

  const updateFromClientX = (clientX) => {
    const rect = containerEl.getBoundingClientRect();
    if (rect.width <= 0) return;
    const raw = (clientX - rect.left) / rect.width;
    const questionRatio = side === 'left' ? 1 - raw : raw;
    const clamped = Math.max(0.34, Math.min(0.66, Math.round(questionRatio * 100) / 100));
    containerEl.style.setProperty('--sp-split', `${Math.round(clamped * 100)}%`);
    onRatioChange?.(clamped, false);
  };

  const onDown = (ev) => {
    if (!ev.isPrimary) return;
    ev.preventDefault();
    dragging = true;
    activeId = ev.pointerId;
    handleEl.classList.add('isDragging');
    try {
      handleEl.setPointerCapture(ev.pointerId);
    } catch {
      // ignore
    }
  };

  const onMove = (ev) => {
    if (!dragging || ev.pointerId !== activeId) return;
    ev.preventDefault();
    updateFromClientX(ev.clientX);
  };

  const onUp = (ev) => {
    if (!dragging || ev.pointerId !== activeId) return;
    dragging = false;
    activeId = null;
    handleEl.classList.remove('isDragging');
    try {
      if (handleEl.hasPointerCapture?.(ev.pointerId)) {
        handleEl.releasePointerCapture(ev.pointerId);
      }
    } catch {
      // ignore
    }
    const rect = containerEl.getBoundingClientRect();
    if (rect.width > 0) {
      const raw = (ev.clientX - rect.left) / rect.width;
      const questionRatio = side === 'left' ? 1 - raw : raw;
      const clamped = Math.max(0.34, Math.min(0.66, Math.round(questionRatio * 100) / 100));
      onRatioChange?.(clamped, true);
    }
  };

  const onDblClick = () => {
    containerEl.style.setProperty('--sp-split', '50%');
    onRatioChange?.(0.5, true);
  };

  handleEl.addEventListener('pointerdown', onDown);
  handleEl.addEventListener('pointermove', onMove);
  handleEl.addEventListener('pointerup', onUp);
  handleEl.addEventListener('pointercancel', onUp);
  handleEl.addEventListener('dblclick', onDblClick);

  return () => {
    handleEl.removeEventListener('pointerdown', onDown);
    handleEl.removeEventListener('pointermove', onMove);
    handleEl.removeEventListener('pointerup', onUp);
    handleEl.removeEventListener('pointercancel', onUp);
    handleEl.removeEventListener('dblclick', onDblClick);
  };
}
