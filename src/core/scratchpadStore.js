/**
 * Tablet Freeform Scratchpad Storage, Preferences & Ink Geometry Core
 *
 * - Stores vector strokes per (subjectId, questionId) in a dedicated IndexedDB database
 *   so hundreds of worked solutions never bloat the 5MB localStorage quota or sync codes.
 * - Gracefully falls back to an in-memory Map in headless/restricted environments.
 * - Provides subject/question heuristics for tablet auto-open (especially Analog Electronics,
 *   Probability, Signals & Systems, and other calculation-heavy subjective questions).
 */

import { isSubjective } from './judge.js';
import { safeGetItem, safeSetItem } from './dataMigration.js';

export const SCRATCHPAD_DB_NAME = 'final-exam-hub-scratchpad-v1';
export const SCRATCHPAD_STORE_NAME = 'notes';
const SCRATCHPAD_DB_VERSION = 1;

export const SCRATCHPAD_PREFS_KEY = 'feh-scratchpad-prefs-v1';
export const SCRATCHPAD_INDEX_KEY = 'feh-scratchpad-index-v1';
export const SCRATCHPAD_STYLUS_SEEN_KEY = 'feh-scratchpad-stylus-seen-v1';

export const LOGICAL_WIDTH = 960;
export const DEFAULT_LOGICAL_HEIGHT = 1120;
export const PAGE_EXTEND_STEP = 580;
export const MAX_LOGICAL_HEIGHT = 5200;

export const MAX_CANVAS_EDGE = 8192;
export const MAX_CANVAS_PIXELS = 12_000_000;
export const OVERLAY_TOP_Y = 32;
export const OVERLAY_MAX_HEIGHT = 380;

/**
 * Subjects where calculation / circuit sketching / derivation is core to problem solving.
 */
export const CALC_HEAVY_SUBJECT_IDS = new Set([
  'analog-electronics',
  'analog-electronics-opto',
  'probability',
  'probability-statistics',
  'signals-and-systems',
  'csapp',
  'computer-networks',
  'database-principles'
]);

/**
 * Subjects that default to engineering grid vs dot grid when user has not explicitly picked a paper style.
 */
export const GRID_PREFERRED_SUBJECT_IDS = new Set([
  'analog-electronics',
  'analog-electronics-opto',
  'signals-and-systems'
]);

export const PAPER_STYLES = [
  { id: 'dot', label: '点阵纸' },
  { id: 'grid', label: '方格纸' },
  { id: 'lined', label: '横线纸' },
  { id: 'blank', label: '白纸' }
];

export const INK_COLORS = [
  { id: 'ink', label: '墨黑', light: '#1d243c', dark: '#eef2ff', swatch: '#232a44' },
  { id: 'blue', label: '解题蓝', light: '#2458d6', dark: '#6ba8ff', swatch: '#2563eb' },
  { id: 'red', label: '批改红', light: '#d6334c', dark: '#ff7d8e', swatch: '#dc2626' },
  { id: 'green', label: '辅线绿', light: '#0f7a58', dark: '#4be0ad', swatch: '#059669' },
  { id: 'amber', label: '重点橙', light: '#c46a10', dark: '#fbbf49', swatch: '#d97706' }
];

export const PEN_WIDTHS = [
  { id: 'fine', label: '细', size: 1.7, highlighterSize: 16 },
  { id: 'medium', label: '中', size: 2.7, highlighterSize: 22 },
  { id: 'bold', label: '粗', size: 4.4, highlighterSize: 30 }
];

export const DEFAULT_PREFS = Object.freeze({
  mode: 'auto', // 'auto' | 'open' | 'closed'
  analogMode: 'closed',
  answerSplit: false,
  paper: 'auto', // 'auto' | 'dot' | 'grid' | 'lined' | 'blank'
  tool: 'pen', // 'pen' | 'highlighter' | 'line' | 'eraser'
  colorId: 'ink',
  widthId: 'medium',
  palmRejection: false,
  splitRatio: 0.5, // question pane ratio (0.34 - 0.66)
  side: 'right', // 'right' | 'left'
  zoom: 1
});

const memoryNotes = new Map();
const keyVersions = new Map();
const deletedKeys = new Set();
const pendingWrites = new Map();

function bumpKeyVersion(key) {
  const next = (keyVersions.get(key) || 0) + 1;
  keyVersions.set(key, next);
  return next;
}

function enqueueKeyWrite(key, workFn) {
  const prev = pendingWrites.get(key) || Promise.resolve();
  const next = prev.catch(() => {}).then(workFn);
  pendingWrites.set(key, next);
  next.finally(() => {
    if (pendingWrites.get(key) === next) pendingWrites.delete(key);
  });
  return next;
}

export function makeNoteKey(subjectId, questionId, scope = '') {
  const sc = String(scope || '').trim();
  return sc
    ? `${String(subjectId || '')}::${sc}::${String(questionId || '')}`
    : `${String(subjectId || '')}::${String(questionId || '')}`;
}

export function isCalcHeavySubject(subjectId) {
  return CALC_HEAVY_SUBJECT_IDS.has(String(subjectId || ''));
}

/**
 * Whether the question strongly benefits from a side-by-side freeform scratchpad.
 */
export function isScratchpadRecommended(subjectId, question) {
  if (!question) return false;
  if (isSubjective(question)) return true;
  if (isCalcHeavySubject(subjectId)) {
    const t = String(question.t || '');
    if (/计算|电路|分析|解答|推导|设计|应用|填空/.test(t)) return true;
  }
  return false;
}

export function isPrimaryBigQuestion(subjectId, question) {
  if (!question) return false;
  if (!isSubjective(question)) return false;
  if (isCalcHeavySubject(subjectId)) return true;
  return /计算|电路|解答|推导|画图|波形|证明|设计|分析/.test(String(question.t || ''));
}

export function resolvePaperStyle(prefsPaper, subjectId) {
  if (prefsPaper && prefsPaper !== 'auto' && PAPER_STYLES.some((p) => p.id === prefsPaper)) {
    return prefsPaper;
  }
  return GRID_PREFERRED_SUBJECT_IDS.has(String(subjectId || '')) ? 'grid' : 'dot';
}

export function resolveInkColor(colorId, isDark = false) {
  const item = INK_COLORS.find((c) => c.id === colorId) || INK_COLORS[0];
  return isDark ? item.dark : item.light;
}

export function resolveStrokeWidth(widthId, tool = 'pen') {
  const item = PEN_WIDTHS.find((w) => w.id === widthId) || PEN_WIDTHS[1];
  if (tool === 'highlighter') return item.highlighterSize;
  return item.size;
}

export function hasSeenStylus() {
  try {
    return safeGetItem(SCRATCHPAD_STYLUS_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markStylusSeen() {
  try {
    safeSetItem(SCRATCHPAD_STYLUS_SEEN_KEY, '1');
  } catch {
    // ignore
  }
}

/**
 * Detect tablet / touch-first wide devices (iPadOS Safari, HarmonyOS/Huawei MatePad,
 * Xiaomi Pad, Android tablets — including landscape browser bars reducing innerHeight to ~460-580px).
 */
export function detectTabletEnvironment(env = null) {
  const win = env?.window ?? (typeof window !== 'undefined' ? window : null);
  const nav = env?.navigator ?? (typeof navigator !== 'undefined' ? navigator : null);
  if (!win) return { isTablet: false, isTouchDevice: false, viewportWidth: 0, viewportHeight: 0, hasStylusHistory: hasSeenStylus() };

  const vw = Number(win.innerWidth || 0);
  const vh = Number(win.innerHeight || 0);
  const maxTouch = Number(nav?.maxTouchPoints || 0);
  const coarsePointer = Boolean(win.matchMedia?.('(pointer: coarse)')?.matches || win.matchMedia?.('(any-pointer: coarse)')?.matches);
  const ua = String(nav?.userAgent || '');
  const platform = String(nav?.platform || '');
  const isIpad = /iPad/i.test(ua) || (platform === 'MacIntel' && maxTouch > 0);
  const isNamedTablet = /Tablet|PlayBook|Silk|HarmonyOS|OpenHarmony|MatePad|MiPad|Pad\b/i.test(ua);
  const isAndroidTablet = /Android/i.test(ua) && !/Mobile/i.test(ua);
  const isTouchDevice = maxTouch > 0 || coarsePointer;
  const minDim = Math.min(vw, vh);
  const maxDim = Math.max(vw, vh);
  // Phones even in landscape stay <= 420px CSS height; 8"-14" tablets with browser chrome sit >= 440px
  const isTabletViewport = isTouchDevice && minDim >= 440 && maxDim >= 760;
  const isTablet = isIpad || isNamedTablet || isAndroidTablet || isTabletViewport;

  return {
    isTablet,
    isTouchDevice,
    viewportWidth: vw,
    viewportHeight: vh,
    hasStylusHistory: hasSeenStylus()
  };
}

/**
 * Decide whether the side-by-side scratchpad should auto-open for this question.
 * - Explicit user choice ('open' / 'closed') always wins.
 * - In 'auto' mode: auto-opens on tablets (or devices that previously used a stylus)
 *   for calculation-heavy subjective questions (e.g. Analog Electronics, Probability, Signals),
 *   or when the current question already has saved handwritten work!
 */
export function shouldAutoOpenScratchpad({ subjectId, question, prefs = null, hasExistingNote = false, env = null }) {
  if (!question) return false;
  const p = prefs || loadScratchpadPrefs();
  if (isAnalogSubject(subjectId)) return p.analogMode === 'open';
  if (p.mode === 'open') return true;
  if (p.mode === 'closed') return false;

  const device = detectTabletEnvironment(env);
  if (hasExistingNote && (device.isTablet || device.hasStylusHistory || device.viewportWidth >= 980)) {
    return true;
  }
  if ((device.isTablet || device.hasStylusHistory) && isPrimaryBigQuestion(subjectId, question)) {
    return true;
  }
  return false;
}

export function isAnalogSubject(subjectId) {
  return subjectId === 'analog-electronics' || subjectId === 'analog-electronics-opto';
}

export function loadScratchpadPrefs() {
  try {
    const raw = safeGetItem(SCRATCHPAD_PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw);
    return {
      mode: ['auto', 'open', 'closed'].includes(parsed?.mode) ? parsed.mode : DEFAULT_PREFS.mode,
      analogMode: parsed?.analogMode === 'open' ? 'open' : 'closed',
      answerSplit: parsed?.answerSplit === true,
      paper: parsed?.paper === 'auto' || PAPER_STYLES.some((p) => p.id === parsed?.paper) ? parsed.paper : DEFAULT_PREFS.paper,
      tool: ['pen', 'highlighter', 'line', 'eraser'].includes(parsed?.tool) ? parsed.tool : DEFAULT_PREFS.tool,
      colorId: INK_COLORS.some((c) => c.id === parsed?.colorId) ? parsed.colorId : DEFAULT_PREFS.colorId,
      widthId: PEN_WIDTHS.some((w) => w.id === parsed?.widthId) ? parsed.widthId : DEFAULT_PREFS.widthId,
      palmRejection: Boolean(parsed?.palmRejection),
      splitRatio: clampNumber(Number(parsed?.splitRatio), 0.34, 0.66, DEFAULT_PREFS.splitRatio),
      side: parsed?.side === 'left' ? 'left' : 'right',
      zoom: clampNumber(Number(parsed?.zoom), 0.75, 1.75, DEFAULT_PREFS.zoom)
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function saveScratchpadPrefs(patch = {}) {
  const next = {
    ...loadScratchpadPrefs(),
    ...patch
  };
  next.splitRatio = clampNumber(Number(next.splitRatio), 0.34, 0.66, DEFAULT_PREFS.splitRatio);
  next.zoom = clampNumber(Number(next.zoom), 0.75, 1.75, DEFAULT_PREFS.zoom);
  try {
    safeSetItem(SCRATCHPAD_PREFS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

function clampNumber(v, min, max, fallback) {
  if (!Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, v));
}

// ---- Lightweight Sync Index (for instant badge indicators without waiting on IDB) ----

function loadNoteIndex() {
  try {
    const raw = safeGetItem(SCRATCHPAD_INDEX_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveNoteIndex(idx) {
  try {
    safeSetItem(SCRATCHPAD_INDEX_KEY, JSON.stringify(idx));
  } catch {
    // ignore
  }
}

function updateNoteIndex(subjectId, questionId, strokeCount, scope = '') {
  const idx = loadNoteIndex();
  const key = makeNoteKey(subjectId, questionId, scope);
  if (strokeCount > 0) {
    idx[key] = { count: strokeCount, updatedAt: Date.now() };
  } else {
    delete idx[key];
  }
  saveNoteIndex(idx);
}

export function hasSavedScratchpadSync(subjectId, questionId, { scope = '' } = {}) {
  const key = makeNoteKey(subjectId, questionId, scope);
  if (deletedKeys.has(key)) return false;
  const mem = memoryNotes.get(key);
  if (mem) return Array.isArray(mem.strokes) && mem.strokes.length > 0;
  const idx = loadNoteIndex();
  return Boolean(idx[key]?.count > 0);
}

export function getSavedScratchpadStrokeCountSync(subjectId, questionId, { scope = '' } = {}) {
  const key = makeNoteKey(subjectId, questionId, scope);
  if (deletedKeys.has(key)) return 0;
  const mem = memoryNotes.get(key);
  if (mem) return Array.isArray(mem.strokes) ? mem.strokes.length : 0;
  const idx = loadNoteIndex();
  return Number(idx[key]?.count || 0);
}

// ---- IndexedDB Backing Store ----

function getIdbFactory(override = null) {
  if (override) return override;
  try {
    return typeof globalThis !== 'undefined' ? globalThis.indexedDB || null : null;
  } catch {
    return null;
  }
}

function openScratchpadDb(idbFactory = null) {
  const factory = getIdbFactory(idbFactory);
  if (!factory || typeof factory.open !== 'function') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = factory.open(SCRATCHPAD_DB_NAME, SCRATCHPAD_DB_VERSION);
      req.onupgradeneeded = () => {
        try {
          const db = req.result;
          if (!db.objectStoreNames.contains(SCRATCHPAD_STORE_NAME)) {
            const store = db.createObjectStore(SCRATCHPAD_STORE_NAME, { keyPath: 'id' });
            store.createIndex('subjectId', 'subjectId', { unique: false });
          }
        } catch {
          // ignore
        }
      };
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function createEmptyNote(subjectId, questionId, { scope = '' } = {}) {
  const cleanScope = String(scope || '').trim();
  return {
    id: makeNoteKey(subjectId, questionId, cleanScope),
    subjectId: String(subjectId || ''),
    questionId: String(questionId || ''),
    scope: cleanScope,
    version: 1,
    canvasWidth: LOGICAL_WIDTH,
    canvasHeight: DEFAULT_LOGICAL_HEIGHT,
    overlayImg: '',
    overlayOpacity: 0.52,
    strokes: [],
    updatedAt: 0
  };
}

export function normalizeNote(raw, subjectId, questionId, { scope = '' } = {}) {
  const cleanScope = String(scope || raw?.scope || '').trim();
  const base = createEmptyNote(subjectId, questionId, { scope: cleanScope });
  if (!raw || typeof raw !== 'object') return base;
  const strokes = Array.isArray(raw.strokes)
    ? raw.strokes
        .filter((s) => s && Array.isArray(s.points) && s.points.length > 0)
        .map((s) => ({
          id: String(s.id || ''),
          tool: ['pen', 'highlighter', 'line'].includes(s.tool) ? s.tool : 'pen',
          colorId: INK_COLORS.some((c) => c.id === s.colorId) ? s.colorId : 'ink',
          width: clampNumber(Number(s.width), 0.8, 48, 2.6),
          points: s.points
            .filter((pt) => Array.isArray(pt) && pt.length >= 2)
            .map((pt) => [
              round1(Number(pt[0]) || 0),
              round1(Number(pt[1]) || 0),
              round2(clampNumber(Number(pt[2] ?? 0.5), 0.05, 1, 0.5))
            ])
        }))
    : [];

  return {
    ...base,
    canvasWidth: clampNumber(Number(raw.canvasWidth), 400, 2000, LOGICAL_WIDTH),
    canvasHeight: clampNumber(Number(raw.canvasHeight), 600, MAX_LOGICAL_HEIGHT, DEFAULT_LOGICAL_HEIGHT),
    overlayImg: typeof raw.overlayImg === 'string' ? raw.overlayImg : '',
    overlayOpacity: clampNumber(Number(raw.overlayOpacity), 0.15, 0.9, 0.52),
    strokes,
    updatedAt: Number(raw.updatedAt || 0)
  };
}

export async function loadScratchpadNote(subjectId, questionId, { scope = '', idbFactory = null } = {}) {
  const cleanScope = String(scope || '').trim();
  const key = makeNoteKey(subjectId, questionId, cleanScope);
  const inflight = pendingWrites.get(key);
  if (inflight) {
    try { await inflight; } catch { /* ignore */ }
  }
  const verBefore = keyVersions.get(key) || 0;
  if (deletedKeys.has(key)) {
    return createEmptyNote(subjectId, questionId, { scope: cleanScope });
  }
  const db = await openScratchpadDb(idbFactory);
  if (!db) {
    const cached = memoryNotes.get(key);
    return normalizeNote(cached, subjectId, questionId, { scope: cleanScope });
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(SCRATCHPAD_STORE_NAME, 'readonly');
      const store = tx.objectStore(SCRATCHPAD_STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        try { db.close(); } catch { /* ignore */ }
        // Guard against stale async read overwriting a newer in-memory save or delete
        if ((keyVersions.get(key) || 0) !== verBefore) {
          if (deletedKeys.has(key)) {
            resolve(createEmptyNote(subjectId, questionId, { scope: cleanScope }));
            return;
          }
          resolve(normalizeNote(memoryNotes.get(key), subjectId, questionId, { scope: cleanScope }));
          return;
        }
        const idbVal = req.result || null;
        const memVal = memoryNotes.get(key) || null;
        const chosen =
          idbVal && memVal
            ? Number(memVal.updatedAt || 0) >= Number(idbVal.updatedAt || 0)
              ? memVal
              : idbVal
            : idbVal || memVal;
        const note = normalizeNote(chosen, subjectId, questionId, { scope: cleanScope });
        if (chosen) {
          memoryNotes.set(key, note);
        } else {
          memoryNotes.delete(key);
        }
        // Self-heal stale localStorage index if IndexedDB was purged by browser ITP/cleanup
        updateNoteIndex(subjectId, questionId, note.strokes.length, cleanScope);
        resolve(note);
      };
      req.onerror = () => {
        try { db.close(); } catch { /* ignore */ }
        resolve(normalizeNote(memoryNotes.get(key), subjectId, questionId, { scope: cleanScope }));
      };
    } catch {
      try { db.close(); } catch { /* ignore */ }
      resolve(normalizeNote(memoryNotes.get(key), subjectId, questionId, { scope: cleanScope }));
    }
  });
}

export async function saveScratchpadNote(note, { idbFactory = null } = {}) {
  if (!note || !note.subjectId || !note.questionId) return { ok: false };
  const cleanScope = String(note.scope || '').trim();
  const clean = normalizeNote(note, note.subjectId, note.questionId, { scope: cleanScope });
  clean.updatedAt = Date.now();
  const key = clean.id;

  if (!clean.strokes.length && !clean.overlayImg) {
    return deleteScratchpadNote(clean.subjectId, clean.questionId, { scope: cleanScope, idbFactory });
  }

  bumpKeyVersion(key);
  deletedKeys.delete(key);
  memoryNotes.set(key, clean);
  updateNoteIndex(clean.subjectId, clean.questionId, clean.strokes.length, cleanScope);

  return enqueueKeyWrite(key, async () => {
    const db = await openScratchpadDb(idbFactory);
    if (!db) return { ok: true, fallback: 'memory', note: clean };

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(SCRATCHPAD_STORE_NAME, 'readwrite');
        tx.objectStore(SCRATCHPAD_STORE_NAME).put(clean);
        tx.oncomplete = () => {
          try { db.close(); } catch { /* ignore */ }
          resolve({ ok: true, note: clean });
        };
        tx.onerror = () => {
          try { db.close(); } catch { /* ignore */ }
          resolve({ ok: false, note: clean });
        };
        tx.onabort = () => {
          try { db.close(); } catch { /* ignore */ }
          resolve({ ok: false, note: clean });
        };
      } catch {
        try { db.close(); } catch { /* ignore */ }
        resolve({ ok: false, note: clean });
      }
    });
  });
}

export async function deleteScratchpadNote(subjectId, questionId, { scope = '', idbFactory = null } = {}) {
  const cleanScope = String(scope || '').trim();
  const key = makeNoteKey(subjectId, questionId, cleanScope);
  bumpKeyVersion(key);
  deletedKeys.add(key);
  memoryNotes.delete(key);
  updateNoteIndex(subjectId, questionId, 0, cleanScope);

  return enqueueKeyWrite(key, async () => {
    const db = await openScratchpadDb(idbFactory);
    if (!db) return { ok: true, fallback: 'memory' };

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(SCRATCHPAD_STORE_NAME, 'readwrite');
        tx.objectStore(SCRATCHPAD_STORE_NAME).delete(key);
        tx.oncomplete = () => {
          try { db.close(); } catch { /* ignore */ }
          resolve({ ok: true });
        };
        tx.onerror = () => {
          try { db.close(); } catch { /* ignore */ }
          resolve({ ok: false });
        };
      } catch {
        try { db.close(); } catch { /* ignore */ }
        resolve({ ok: false });
      }
    });
  });
}

export async function getScratchpadStorageStats({ idbFactory = null } = {}) {
  const db = await openScratchpadDb(idbFactory);
  if (!db) {
    const idx = loadNoteIndex();
    const entries = Object.values(idx).filter((v) => Number(v?.count || 0) > 0);
    return {
      count: entries.length,
      totalStrokes: entries.reduce((sum, v) => sum + Number(v?.count || 0), 0),
      source: 'index'
    };
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(SCRATCHPAD_STORE_NAME, 'readonly');
      const req = tx.objectStore(SCRATCHPAD_STORE_NAME).getAll();
      req.onsuccess = () => {
        try { db.close(); } catch { /* ignore */ }
        const all = Array.isArray(req.result) ? req.result : [];
        const rebuiltIdx = {};
        let totalStrokes = 0;
        let count = 0;
        for (const item of all) {
          const strokesLen = Array.isArray(item?.strokes) ? item.strokes.length : 0;
          if (strokesLen > 0 || item?.overlayImg) {
            count++;
            totalStrokes += strokesLen;
            if (item?.id && strokesLen > 0) {
              rebuiltIdx[item.id] = { count: strokesLen, updatedAt: Number(item.updatedAt || Date.now()) };
            }
          }
        }
        saveNoteIndex(rebuiltIdx);
        resolve({ count, totalStrokes, source: 'idb' });
      };
      req.onerror = () => {
        try { db.close(); } catch { /* ignore */ }
        const idx = loadNoteIndex();
        const entries = Object.values(idx).filter((v) => Number(v?.count || 0) > 0);
        resolve({
          count: entries.length,
          totalStrokes: entries.reduce((sum, v) => sum + Number(v?.count || 0), 0),
          source: 'index'
        });
      };
    } catch {
      try { db.close(); } catch { /* ignore */ }
      resolve({ count: 0, totalStrokes: 0, source: 'error' });
    }
  });
}

export async function clearAllScratchpadNotes({ idbFactory = null } = {}) {
  for (const k of memoryNotes.keys()) {
    bumpKeyVersion(k);
    deletedKeys.add(k);
  }
  memoryNotes.clear();
  saveNoteIndex({});

  const db = await openScratchpadDb(idbFactory);
  if (!db) return { ok: true, fallback: 'memory' };
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(SCRATCHPAD_STORE_NAME, 'readwrite');
      tx.objectStore(SCRATCHPAD_STORE_NAME).clear();
      tx.oncomplete = () => {
        try { db.close(); } catch { /* ignore */ }
        resolve({ ok: true });
      };
      tx.onerror = () => {
        try { db.close(); } catch { /* ignore */ }
        resolve({ ok: false });
      };
    } catch {
      try { db.close(); } catch { /* ignore */ }
      resolve({ ok: false });
    }
  });
}

export function clearMemoryScratchpadCache() {
  memoryNotes.clear();
  keyVersions.clear();
  deletedKeys.clear();
  pendingWrites.clear();
}

/**
 * Clamp physical canvas backing dimensions safely below iOS/iPadOS WebKit GPU limits
 * (16384px max edge / 16.7M pixel area limit) so extending & zooming never causes blank canvases.
 */
export function computeSafeBackingDimensions(cssW, cssH, dpr = 1) {
  const safeCssW = Math.max(1, Number(cssW) || 1);
  const safeCssH = Math.max(1, Number(cssH) || 1);
  const rawDpr = Math.max(0.5, Math.min(2.5, Number(dpr) || 1));
  const edgeScaleW = MAX_CANVAS_EDGE / safeCssW;
  const edgeScaleH = MAX_CANVAS_EDGE / safeCssH;
  const areaScale = Math.sqrt(MAX_CANVAS_PIXELS / (safeCssW * safeCssH));
  const effectiveDpr = Math.max(0.5, Math.min(rawDpr, edgeScaleW, edgeScaleH, areaScale));
  return {
    width: Math.max(1, Math.min(MAX_CANVAS_EDGE, Math.round(safeCssW * effectiveDpr))),
    height: Math.max(1, Math.min(MAX_CANVAS_EDGE, Math.round(safeCssH * effectiveDpr))),
    effectiveDpr: round2(effectiveDpr)
  };
}

// ---- Pure Geometry & Stylus Input Helpers (Fully Unit-Testable) ----

export function round1(n) {
  return Math.round(n * 10) / 10;
}

export function round2(n) {
  return Math.round(n * 100) / 100;
}

/**
 * Determine how a pointer event on the scratchpad canvas should behave.
 * Returns: 'draw' | 'erase' | 'scroll' | 'ignore'
 */
export function classifyPointerAction({ pointerType = 'mouse', button = 0, buttons = 1, isPrimary = true, palmRejection = false, activeTool = 'pen' }) {
  if (!isPrimary) return 'ignore';

  // Stylus tail / barrel eraser button (PointerEvent standard: button 5 or buttons bitmask 32)
  if (pointerType === 'pen' && (button === 5 || (buttons & 32) === 32)) {
    return 'erase';
  }

  // Right-click on desktop is ignored
  if (pointerType === 'mouse' && button === 2) {
    return 'ignore';
  }

  // Palm rejection: touch fingers scroll/pan the sheet instead of leaving stray marks
  if (palmRejection && pointerType === 'touch') {
    return 'scroll';
  }

  return activeTool === 'eraser' ? 'erase' : 'draw';
}

/**
 * Snap straight-line endpoints to 0/45/90-degree axes when within tolerance (great for circuits & axes).
 */
export function snapLineEndpoint(start, end, toleranceDeg = 6) {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const dist = Math.hypot(dx, dy);
  if (dist < 10) return [round1(end[0]), round1(end[1]), end[2] ?? 0.5];

  const angleRad = Math.atan2(dy, dx);
  const angleDeg = (angleRad * 180) / Math.PI;
  const step = 45;
  const nearest = Math.round(angleDeg / step) * step;
  if (Math.abs(angleDeg - nearest) <= toleranceDeg) {
    const snappedRad = (nearest * Math.PI) / 180;
    return [
      round1(start[0] + Math.cos(snappedRad) * dist),
      round1(start[1] + Math.sin(snappedRad) * dist),
      end[2] ?? 0.5
    ];
  }
  return [round1(end[0]), round1(end[1]), end[2] ?? 0.5];
}

/**
 * Shortest Euclidean distance from point (px, py) to line segment (ax, ay)-(bx, by).
 */
export function pointToSegmentDist(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy;
  if (lenSq <= 1e-6) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq));
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

/**
 * Hit-test whether an eraser point (x, y) with radius intersects a stroke.
 */
export function strokeIntersectsPoint(stroke, x, y, radius = 16) {
  if (!stroke || !Array.isArray(stroke.points) || !stroke.points.length) return false;
  const pad = radius + (stroke.width || 2.5) * 0.6;
  const pts = stroke.points;
  if (pts.length === 1) {
    return Math.hypot(x - pts[0][0], y - pts[0][1]) <= pad;
  }
  for (let i = 1; i < pts.length; i++) {
    const d = pointToSegmentDist(x, y, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
    if (d <= pad) return true;
  }
  return false;
}

/**
 * Compute tight vertical content height so exported images / exam review previews aren't mostly empty space.
 */
export function computeNoteContentBounds(note) {
  const strokes = Array.isArray(note?.strokes) ? note.strokes : [];
  const hasOverlay = Boolean(note?.overlayImg);
  if (!strokes.length && !hasOverlay) {
    return { minY: 0, maxY: 420, height: 420 };
  }
  let minY = hasOverlay ? Math.max(0, OVERLAY_TOP_Y - 16) : Infinity;
  let maxY = hasOverlay ? OVERLAY_TOP_Y + OVERLAY_MAX_HEIGHT + 24 : 0;
  for (const s of strokes) {
    for (const pt of s.points || []) {
      if (pt[1] < minY) minY = pt[1];
      if (pt[1] > maxY) maxY = pt[1];
    }
  }
  const topPad = hasOverlay ? 0 : Math.max(0, Math.floor(minY - 48));
  const bottomY = Math.min(note?.canvasHeight || DEFAULT_LOGICAL_HEIGHT, Math.ceil(maxY + 72));
  const clampedMaxY = Math.max(topPad + 260, bottomY);
  return {
    minY: topPad,
    maxY: clampedMaxY,
    height: Math.max(260, clampedMaxY - topPad)
  };
}
