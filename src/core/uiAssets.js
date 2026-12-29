/**
 * Unified UI Visual Assets, Stroke Icons, Course Book Covers & Reading Preferences.
 * Zero external network font/icon dependencies; offline-safe inline SVG primitives.
 */
import { esc } from './escape.js';
import { getColorMode, setColorMode } from './storage.js';
import { safeGetItem, safeSetItem } from './dataMigration.js';

export const READ_FONT_SIZE_KEY = 'feh-read-size-v1';
export const READ_FONT_SIZES = [16, 18, 20, 22];

const ICON_PATHS = {
  home: 'M3 10L12 2.8 21 10V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  book: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  notes: 'M19 12v8H4V4h9 M10 11L19 2l3 3-9 9-4 1z',
  down: 'M6 9l6 6 6-6',
  next: 'M9 5l7 7-7 7',
  back: 'M15 5l-7 7 7 7',
  up: 'M18 15l-6-6-6 6',
  star: 'M12 2l3.1 6.2 6.9 1-5 4.9 1.18 6.9L12 17.8 5.82 21 7 14.1 2 9.2l6.9-1z',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 6.5v5.8l3.5 1.9',
  settings: 'M3 6h10m4 0h4M3 12h4m4 0h10M3 18h8m4 0h6M17 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0M11 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0M15 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  hat: 'M1.7 9l10.3-5 10.3 5-10.3 5z M6 11.4v5.5q6 4.4 12 0v-5.5M22 9v7',
  moon: 'M20.8 14A9 9 0 0 1 10 3.2a9 9 0 1 0 10.8 10.8Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  type: 'M2 19L8 5l6 14M4 14h8m4-3.2q5-2.4 5 2.3V19M21 14q-6-1-5 3.2 1 3 5-.2',
  close: 'M6 6l12 12M6 18L18 6',
  check: 'M4.5 12.5l5 5 10-11',
  play: 'M5 3.8Q5 2 7 3l13.2 8q1.4 1 0 2L7 21q-2 1-2-1z',
  calendar: 'M4 5h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1M7 3v4m10-4v4M3 10h18M8 14h2m4 0h2M8 17h2',
  pencil: 'M4 15L17 2l5 5L9 20l-6 1z M14 5l5 5',
  mark: 'M6 4.5a1.5 1.5 0 0 1 1.5-1.5h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4Z',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  chart: 'M4 19h16M7 16v-5M12 16V7M17 16v-8',
  shield: 'M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z',
  sync: 'M20 7v5h-5M4 17v-5h5M19 12a7 7 0 0 0-12-4.5L4 10M5 12a7 7 0 0 0 12 4.5l3-2.5',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  eye: 'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  eyeOff: 'M3 3l18 18M10.6 10.6a2.5 2.5 0 0 0 2.8 2.8M9.5 5.3A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 4-.8',
  filter: 'M3 5h18l-7 8v5l-4 2v-7L3 5z',
  flag: 'M5 21V4m0 0h11l-2 4 2 4H5',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7l1-8z',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  file: 'M6 3h8l5 5v13H6zM14 3v5h5'
};

export function svgIcon(name, fill = false, extraClass = '') {
  const d = ICON_PATHS[name] || ICON_PATHS.book;
  const cls = extraClass ? `ic ${extraClass}` : 'ic';
  return `<svg class="${cls}" aria-hidden="true" viewBox="0 0 24 24"><path d="${d}"${
    fill ? ' fill="currentColor" stroke-width="0"' : ''
  }/></svg>`;
}

export const BRAND_LOGO_SVG = `<svg class="brandMark" viewBox="0 0 40 40" aria-hidden="true"><path d="M2 6Q12 6 19 13V37Q12 30 2 30Z" fill="#514ED6"/><path d="M38 6Q28 6 21 13V37Q28 30 38 30Z" fill="#8781F4"/><path d="M21 17L32 11V28L26.5 26L21 33Z" fill="#433DC1"/><circle cx="20" cy="6" r="4.3" fill="#FF995F"/></svg>`;

const BOOK_COVERS = {
  probability: {
    c: '#6564d7',
    d: '#4749a5',
    glyph: '<path d="M14 28q4 0 5-7t4-7q3 0 4 7t6 7M14 29h19M23 16v13" />'
  },
  'probability-statistics': {
    c: '#4d6fd0',
    d: '#364fa3',
    glyph: '<path d="M14 29h19M16 29v-5M21 29v-11M26 29v-8M31 29v-4" />'
  },
  'analog-electronics': {
    c: '#ce7241',
    d: '#a74b29',
    glyph: '<path d="M14 17h4v-4h4v4h5v-4h4M14 26h5l2-5 3 9 3-9 2 5h4" />'
  },
  'analog-electronics-opto': {
    c: '#c46a49',
    d: '#96472c',
    glyph: '<path d="M14 17h4v-4h4v4h5v-4h4M14 26h5l2-5 3 9 3-9 2 5h4" />'
  },
  'signals-and-systems': {
    c: '#7c4da8',
    d: '#5b3382',
    glyph: '<path d="M14 22c2-7 4-7 6 0s4 7 6 0 4-7 6 0M14 28h18M23 14v15" />'
  },
  'english-translation': {
    c: '#417dc4',
    d: '#2c5ca3',
    glyph: '<text x="14" y="27" style="font:italic bold 16px Georgia,serif" fill="#fff9e8" stroke="none">Aa</text>'
  },
  'english-iv': {
    c: '#4b78b8',
    d: '#33588f',
    glyph: '<path d="M15 16h16M15 21h14M15 26h10M28 24l3 3" />'
  },
  maogai: {
    c: '#b05272',
    d: '#8c405a',
    glyph: '<path d="M15 29h17M17 26h13M18 17v8m5-8v8m5-8v8M15 16l8-4 9 4Z" />'
  },
  'database-principles': {
    c: '#a85468',
    d: '#823b4c',
    glyph: '<ellipse cx="23" cy="16" rx="7" ry="3"/><path d="M16 16v10c0 1.7 3.1 3 7 3s7-1.3 7-3V16M16 21c0 1.7 3.1 3 7 3s7-1.3 7-3"/>'
  },
  'linux-os': {
    c: '#3d6fb3',
    d: '#2a5087',
    glyph: '<path d="M15 17l5 4-5 4M22 25h8" />'
  },
  'computer-networks': {
    c: '#5572c4',
    d: '#3b5299',
    glyph: '<circle cx="23" cy="15" r="2.2"/><circle cx="16" cy="27" r="2.2"/><circle cx="30" cy="27" r="2.2"/><path d="M22 17l-5 8M24 17l5 8M18.2 27h9.6"/>'
  },
  csapp: {
    c: '#6e57bd',
    d: '#503d94',
    glyph: '<rect x="17" y="16" width="12" height="12" rx="1.5"/><path d="M20 13v3M26 13v3M20 28v3M26 28v3M14 19h3M14 25h3M29 19h3M29 25h3"/>'
  },
  'oop-java': {
    c: '#c96f3e',
    d: '#9c4e24',
    glyph: '<path d="M18 16l-4 6 4 6M28 16l4 6-4 6M24.5 15l-3 14" />'
  }
};

export function renderBookCover(subjectOrId, sizeClass = '') {
  const id = typeof subjectOrId === 'string' ? subjectOrId : subjectOrId?.id || '';
  const spec = BOOK_COVERS[id] || {
    c: '#6564d7',
    d: '#4749a5',
    glyph: '<path d="M16 17h14M16 22h11M16 27h8" />'
  };
  return `<span class="bookCover${sizeClass ? ` ${sizeClass}` : ''}" aria-hidden="true"><svg viewBox="0 0 42 48"><rect x="3" y="2" width="36" height="45" rx="4" fill="${spec.d}"/><rect x="5" y="41" width="33" height="4" rx="2" fill="#fff3de"/><path d="M37 44v4l-2-1-2 1v-4Z" fill="${spec.d}"/><path d="M3 44V6q0-5 5-5h29q2 0 2 2v36q0 2-2 2H7q-3 0-4 3Z" fill="${spec.c}"/><path d="M8 1v40" stroke="${spec.d}" stroke-width="2"/><path d="M10 2v38" stroke="white" opacity=".4"/><g fill="none" stroke="#fff9e8" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">${spec.glyph}</g></svg></span>`;
}

export function getReadFontSize() {
  try {
    const v = Number(safeGetItem(READ_FONT_SIZE_KEY));
    if (READ_FONT_SIZES.includes(v)) return v;
  } catch {
    // ignore
  }
  return 18;
}

export function setReadFontSize(px) {
  const safe = READ_FONT_SIZES.includes(Number(px)) ? Number(px) : 18;
  safeSetItem(READ_FONT_SIZE_KEY, String(safe));
  applyReadFontSize(safe);
  return safe;
}

export function applyReadFontSize(px = getReadFontSize()) {
  const safe = READ_FONT_SIZES.includes(Number(px)) ? Number(px) : 18;
  if (typeof document !== 'undefined') {
    document.documentElement.style.setProperty('--read', `${safe}px`);
  }
  return safe;
}

export function openReadingSettingsModal({ onColorModeChange, onFontSizeChange } = {}) {
  const existing = document.getElementById('readingSettingsDialog');
  if (existing) existing.remove();

  const dlg = document.createElement('dialog');
  dlg.id = 'readingSettingsDialog';
  dlg.className = 'cleanDialog';

  const curMode = getColorMode();
  const curSize = getReadFontSize();

  dlg.innerHTML = `
    <div class="between" style="margin-bottom:14px">
      <h2 style="margin:0;font-size:20px">阅读与外观设置</h2>
      <button type="button" class="iconBtn" id="rsCloseBtn" aria-label="关闭">${svgIcon('close')}</button>
    </div>
    <p class="muted" style="margin:0 0 14px;font-size:14.5px">字号同时作用于刷题题干、解析与章节精读正文，自动保存在本地。</p>
    <div class="dialogField">
      <label for="rsColorMode">配色方案</label>
      <select id="rsColorMode">
        <option value="light" ${curMode === 'light' ? 'selected' : ''}>明亮纸面</option>
        <option value="warm" ${curMode === 'warm' ? 'selected' : ''}>暖纸护眼</option>
        <option value="dark" ${curMode === 'dark' ? 'selected' : ''}>夜间星空</option>
      </select>
    </div>
    <div class="dialogField">
      <label for="rsFontSize">题目与精读字号</label>
      <select id="rsFontSize">
        ${READ_FONT_SIZES.map((n) => `<option value="${n}" ${curSize === n ? 'selected' : ''}>${n} px${n === 18 ? '（默认）' : ''}</option>`).join('')}
      </select>
    </div>
    <button type="button" class="primary" id="rsDoneBtn" style="width:100%;margin-top:20px">完成</button>
  `;

  dlg.querySelector('#rsCloseBtn')?.addEventListener('click', () => dlg.close());
  dlg.querySelector('#rsDoneBtn')?.addEventListener('click', () => dlg.close());
  dlg.querySelector('#rsColorMode')?.addEventListener('change', (e) => {
    const next = setColorMode(e.target.value);
    onColorModeChange?.(next);
  });
  dlg.querySelector('#rsFontSize')?.addEventListener('change', (e) => {
    const next = setReadFontSize(Number(e.target.value));
    onFontSizeChange?.(next);
  });
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
  dlg.addEventListener('close', () => dlg.remove());

  document.body.append(dlg);
  dlg.showModal();
}

export function formatWeekdayZh(date = new Date()) {
  const days = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  return days[date.getDay()] || '';
}

export function formatMonthDayZh(date = new Date()) {
  return `${date.getMonth() + 1} 月 ${date.getDate()} 日`;
}

export function formatStructuredExplanation(text, renderRichFn, images = []) {
  const raw = String(text || '').trim();
  if (!raw) return '';

  // Detect Maogai-style structured sections: 【教材原文解析】【错项排雷】【顺口溜】
  const hasMaogaiMarkers = /【(?:教材原文解析|错项排雷|顺口溜|教材依据|易错提示|考点速记)】/.test(raw);
  if (hasMaogaiMarkers) {
    const blocks = raw
      .split(/(?=【(?:教材原文解析|错项排雷|顺口溜|教材依据|易错提示|考点速记)】)/g)
      .map((s) => s.trim())
      .filter(Boolean);

    const renderedBlocks = blocks.map((blk) => {
      const m = blk.match(/^【([^】]+)】\s*([\s\S]*)$/);
      if (!m) return `<div class="expSegment">${renderRichFn(blk, images)}</div>`;
      const label = m[1];
      const body = m[2].trim();

      if (label === '错项排雷') {
        // Split distractor explanations by A项 / B项 / C项 / D项 / ; / ；
        const items = body
          .split(/(?:；\s*|;\s*|\n+)(?=[A-H]项|[A-H]\s*[：:.、])/)
          .map((s) => s.trim())
          .filter(Boolean);
        return `<div class="expSegment isDistractor">
          <div class="expSegTitle">${esc(label)}</div>
          ${
            items.length > 1
              ? `<ul class="expDistractorList">${items.map((it) => `<li>${renderRichFn(it, images)}</li>`).join('')}</ul>`
              : `<div class="expSegBody">${renderRichFn(body, images)}</div>`
          }
        </div>`;
      }
      const cls = label === '顺口溜' || label === '考点速记' ? ' isTip' : label.includes('教材') ? ' isTextbook' : '';
      return `<div class="expSegment${cls}">
        <div class="expSegTitle">${esc(label)}</div>
        <div class="expSegBody">${renderRichFn(body, images)}</div>
      </div>`;
    });

    // If very long (> 420 chars), show the first textbook conclusion block immediately and fold the remaining details
    if (raw.length > 420 && renderedBlocks.length > 1) {
      return `<div class="expStructured">
        ${renderedBlocks[0]}
        <details class="expMoreDetails">
          <summary>展开逐项错因、教材原文与记忆提示（共 ${renderedBlocks.length - 1} 段）</summary>
          <div class="expMoreBody">${renderedBlocks.slice(1).join('')}</div>
        </details>
      </div>`;
    }
    return `<div class="expStructured">${renderedBlocks.join('')}</div>`;
  }

  // Long general explanation: lead summary sentence + expandable full explanation (preserving 100% original text)
  // Guard against splitting inside an unclosed fenced code block or $$...$$ math block.
  if (raw.length > 480) {
    const splitIdx = raw.search(/\n\n|[。！？]\s*\n/);
    if (splitIdx > 60 && splitIdx < 240) {
      const head = raw.slice(0, splitIdx + 1).trim();
      const rest = raw.slice(splitIdx + 1).trim();
      const codeFencesBalanced = (head.match(/```/g) || []).length % 2 === 0;
      const mathFencesBalanced = (head.match(/\$\$/g) || []).length % 2 === 0;
      if (codeFencesBalanced && mathFencesBalanced && rest) {
        return `<div class="expStructured">
          <div class="expSegment isConclusion">${renderRichFn(head, images)}</div>
          <details class="expMoreDetails">
            <summary>展开完整解析原文</summary>
            <div class="expMoreBody"><div class="ansText">${renderRichFn(rest, images)}</div></div>
          </details>
        </div>`;
      }
    }
  }

  return `<div class="ansText">${renderRichFn(raw, images)}</div>`;
}
