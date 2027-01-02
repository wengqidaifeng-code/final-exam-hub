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
  file: 'M6 3h8l5 5v13H6zM14 3v5h5',
  crown: 'M3 18h18M4.5 14.5L3 7.5l5 3.5L12 5l4 6 5-3.5-1.5 7z',
  sparkles: 'M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6zM18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8zM5.5 15.5l.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6z',
  palette: 'M12 3a9 9 0 1 0 0 18h1.2a2.3 2.3 0 0 0 2.3-2.3c0-.6-.2-1.1-.6-1.5-.4-.4-.6-.9-.6-1.5A2.2 2.2 0 0 1 16.5 13.5h1.7A3.8 3.8 0 0 0 22 9.7C22 6 17.5 3 12 3zM7.5 10.5h.01M10.5 7.5h.01M14.5 7.5h.01M17.5 10.5h.01',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2.2 5.2-5.2 2.2 2.2-5.2z',
  orbit: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4.6 16.4c-1.8-1.8.2-6 4.4-10.2s8.4-6.2 10.2-4.4-.2 6-4.4 10.2-8.4 6.2-10.2 4.4zM19.4 16.4c-1.8 1.8-6-.2-10.2-4.4S3 3.6 4.6 1.8s6 .2 10.2 4.4 6.2 8.4 4.6 10.2z',
  camera: 'M4 8h3l1.6-2.2A1.5 1.5 0 0 1 9.8 5h4.4a1.5 1.5 0 0 1 1.2.8L17 8h3a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 8zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  printer: 'M6 9V4h12v5M6 17H4.5A1.5 1.5 0 0 1 3 15.5v-5A1.5 1.5 0 0 1 4.5 9h15A1.5 1.5 0 0 1 21 10.5v5a1.5 1.5 0 0 1-1.5 1.5H18M6 14h12v6H6z',
  ruler: 'M4 16L16 4l4 4L8 20zM12.5 7.5l1.8 1.8M9.5 10.5l1.8 1.8M6.5 13.5l1.8 1.8',
  rocket: 'M5 15l-1 5 5-1 8.8-8.8a6 6 0 0 0 1.7-5.7 6 6 0 0 0-5.7 1.7zM9 11l4 4M4.5 12.5L7 10M11.5 19.5L14 17',
  repeat: 'M17 2l3 3-3 3M20 5H8a4 4 0 0 0-4 4v2M7 22l-3-3 3-3M4 19h12a4 4 0 0 0 4-4v-2',
  shuffle: 'M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5',
  lock: 'M6 11h12a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 18 21H6a1.5 1.5 0 0 1-1.5-1.5v-7A1.5 1.5 0 0 1 6 11zM8 11V7.5a4 4 0 0 1 8 0V11',
  award: 'M12 14a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM8.5 13l-1.5 8 5-2.8 5 2.8-1.5-8',
  trophy: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v5M8 20h8',
  seal: 'M12 3l2.1 1.6 2.6-.3 1.1 2.4 2.4 1.1-.3 2.6L21.5 12l-1.6 2.1.3 2.6-2.4 1.1-1.1 2.4-2.6-.3L12 21.5l-2.1-1.6-2.6.3-1.1-2.4-2.4-1.1.3-2.6L2.5 12l1.6-2.1-.3-2.6 2.4-1.1 1.1-2.4 2.6.3zM9 12.2l2 2 4-4.2',
  flame: 'M12 21a6.5 6.5 0 0 0 6.5-6.5c0-4-3.3-6.4-4.8-9.8-1.2 1.8-1.7 3.6-1.5 5.3-1.7-1.1-2.8-2.8-3.1-4.8C6.8 7.5 5.5 10.6 5.5 14.5A6.5 6.5 0 0 0 12 21z',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
  lightbulb: 'M9 18h6M10 21h4M12 3a6.5 6.5 0 0 0-4 11.6c.7.6 1 1.3 1 2.4h6c0-1.1.3-1.8 1-2.4A6.5 6.5 0 0 0 12 3z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0',
  users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 19.5a6.5 6.5 0 0 1 13 0M16.5 11a3 3 0 1 0 0-6M18 14.5a5 5 0 0 1 3.5 5',
  badge: 'M4 6h16a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 18H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 6zM8.5 12a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6zM6 15.5c.6-1.2 1.5-1.8 2.5-1.8s1.9.6 2.5 1.8M13.5 10.5h4.5M13.5 13.5h3.5',
  cloud: 'M7 18h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.6 8.3 4.2 4.2 0 0 0 7 18z',
  download: 'M12 4v11m0 0l-4-4m4 4l4-4M4 19h16',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  lamp: 'M8 14h8l-1.8-7.5A1.5 1.5 0 0 0 12.7 5.5h-1.4a1.5 1.5 0 0 0-1.5 1zM12 14v6M8.5 20h7',
  sunrise: 'M12 4v3M5.6 8.6l2.1 2.1M18.4 8.6l-2.1 2.1M3 16h18M7 16a5 5 0 0 1 10 0M6 20h12',
  layers: 'M12 3l9 4.5-9 4.5-9-4.5zM3 12l9 4.5 9-4.5M3 16.5L12 21l9-4.5',
  checkCircle: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 12.3l2.3 2.3 4.7-5',
  xCircle: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.2 9.2l5.6 5.6M14.8 9.2l-5.6 5.6',
  brain: 'M9.5 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5.2A3.2 3.2 0 0 0 6.5 18a2.5 2.5 0 0 0 3 2V4zM14.5 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5.2 3.2 3.2 0 0 1-2 5.8 2.5 2.5 0 0 1-3 2V4z',
  wrench: 'M14.7 6.3a4.5 4.5 0 0 0-5.4 6.2L4 17.8a1.6 1.6 0 0 0 2.2 2.2l5.3-5.3a4.5 4.5 0 0 0 6.2-5.4l-2.6 2.6-2.8-2.8z',
  pin: 'M15 4.5l4.5 4.5-2.5 2.5 1 4-3.5-1-3.5 3.5-1.5-1.5-5 5 5-5-1.5-1.5 3.5-3.5-1-3.5 4 1z',
  brush: 'M18.5 3.5a2.1 2.1 0 0 1 3 3L11 17l-4 1 1-4zM6 17c-1.7 0-3 1.3-3 3 2.5 0 4.5-.5 5.5-2.2',
  hands: 'M7 11.5V6.5a1.5 1.5 0 0 1 3 0V11M10 10V5.5a1.5 1.5 0 0 1 3 0V10M13 10.5V6.5a1.5 1.5 0 0 1 3 0v5.5M16 11v-2a1.5 1.5 0 0 1 3 0v5a6 6 0 0 1-6 6h-1.5a5.5 5.5 0 0 1-4.8-2.8l-2-3.5a1.5 1.5 0 0 1 2.3-1.9z',
  swords: 'M4 20l5-5m-2-2l9-9h4v4l-9 9m-4-4l4 4M20 20l-5-5m2-2l-3-3',
  highlighter: 'M15.5 4.5l4 4-9.5 9.5-5 1.5 1.5-5zM13 7l4 4M4 20h16',
  lineTool: 'M4 20L20 4M4 20h4v-4M20 4h-4v4',
  eraser: 'M7 20h13M5.2 14.8l8.6-8.6a2 2 0 0 1 2.8 0l3.2 3.2a2 2 0 0 1 0 2.8L12.6 19.4a2 2 0 0 1-1.4.6H7.8a2 2 0 0 1-1.4-.6l-1.2-1.2a2 2 0 0 1 0-2.8zM10.5 9.5l5 5',
  undo: 'M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 1 1 0 11H11',
  redo: 'M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 1 0 0 11H13',
  trash: 'M4 7h16M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7M6.5 7l1 13a1.5 1.5 0 0 0 1.5 1.4h6a1.5 1.5 0 0 0 1.5-1.4l1-13M10 11v6M14 11v6',
  maximize: 'M15 4h5v5M9 20H4v-5M20 4l-6 6M4 20l6-6',
  minimize: 'M4 14h6v6M20 10h-6V4M14 10l6-6M10 14l-6 6',
  swap: 'M7 7h13m0 0l-3.5-3.5M20 7l-3.5 3.5M17 17H4m0 0l3.5-3.5M4 17l3.5 3.5',
  image: 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM9 9.5a1.5 1.5 0 1 0 0-.01M5 17l5-5 3.5 3.5 2.5-2.5 3 4',
  plus: 'M12 5v14M5 12h14',
  stylus: 'M17 3a2.8 2.8 0 1 1 4 4L8.5 19.5 3 21l1.5-5.5zM14 6l4 4M4 20l2-2',
  calculator: 'M5 3h14a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 19 21H5a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 5 3zM7.5 6.5h9v3h-9zM8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01M16 17h.01',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0',
  smartphone: 'M7 2.5h10a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 20V4A1.5 1.5 0 0 1 7 2.5zM12 18h.01'
};

export const TITLE_ICON_MAP = {
  beacon_crown: 'crown',
  crown_legend: 'trophy',
  subject_pilot: 'compass',
  dawn_reader: 'sunrise',
  error_reaper: 'swords',
  variant_breaker: 'brain',
  chapter_healer: 'wrench',
  pool_luminary: 'orbit',
  warm_lantern: 'lamp',
  errata_detective: 'search',
  mnemonic_master: 'lightbulb',
  wiki_editor: 'book',
  steady_streak: 'flame',
  contract_keeper: 'seal',
  true_master: 'hat'
};

export const CHEER_ICON_MAP = {
  spark: 'sparkles',
  clap: 'hands',
  pomodoro: 'clock',
  exam_pass: 'target'
};

export const SKIN_BADGE_ICON_MAP = {
  default: 'layers',
  'gilded-library': 'crown',
  'song-celadon': 'brush',
  oscilloscope: 'bolt',
  'gauss-blueprint': 'ruler',
  'aurora-observatory': 'orbit',
  'warm-lamp-study': 'lamp'
};

export function titleIconSvg(titleId, extraClass = '') {
  return svgIcon(TITLE_ICON_MAP[titleId] || 'award', false, extraClass);
}

export function cheerIconSvg(kindId, extraClass = '') {
  return svgIcon(CHEER_ICON_MAP[kindId] || 'sparkles', false, extraClass);
}

export function skinBadgeIconSvg(skinId, extraClass = '') {
  return svgIcon(SKIN_BADGE_ICON_MAP[skinId] || 'palette', false, extraClass);
}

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

export function openReadingSettingsModal({
  activeSkin = null,
  onColorModeChange,
  onFontSizeChange,
  onOpenWardrobe
} = {}) {
  const existing = document.getElementById('readingSettingsDialog');
  if (existing) existing.remove();

  const dlg = document.createElement('dialog');
  dlg.id = 'readingSettingsDialog';
  dlg.className = 'cleanDialog readingAppearanceDialog';

  let curMode = getColorMode();
  let curSize = getReadFontSize();
  let wearingSkin = activeSkin && activeSkin.id && activeSkin.id !== 'default' ? activeSkin : null;

  const modeChoices = [
    { id: 'light', label: '明亮纸面', icon: 'sun', desc: '清爽白底' },
    { id: 'warm', label: '暖纸护眼', icon: 'lamp', desc: '柔和微黄' },
    { id: 'dark', label: '夜间星空', icon: 'moon', desc: '暗色低眩光' }
  ];

  const renderBody = () => {
    dlg.innerHTML = `
      <div class="between" style="margin-bottom:12px">
        <h2 style="margin:0;font-size:19.5px">外观主题与阅读字号</h2>
        <button type="button" class="iconBtn" id="rsCloseBtn" aria-label="关闭">${svgIcon('close')}</button>
      </div>
      ${
        wearingSkin
          ? `<div class="rsActiveSkinBar">
              <span class="rsActiveSkinInfo">
                ${svgIcon('palette', false, 'ic-sm')}
                <span>当前穿戴专属皮肤：<b>${esc(wearingSkin.name)}</b><small class="muted">（点选下方任意基础配色即可一键退回）</small></span>
              </span>
            </div>`
          : ''
      }
      <div class="rsBlock">
        <div class="rsBlockLabel">基础配色方案</div>
        <div class="rsModeGrid" role="radiogroup" aria-label="配色方案">
          ${modeChoices
            .map((m) => {
              const isSelected = !wearingSkin && curMode === m.id;
              return `<button type="button" class="rsChoiceCard ${isSelected ? 'isSelected' : ''}" data-rs-mode="${esc(m.id)}" role="radio" aria-checked="${isSelected}">
                <span class="rsChoiceIcon">${svgIcon(m.icon)}</span>
                <strong>${esc(m.label)}</strong>
                <small>${esc(m.desc)}</small>
              </button>`;
            })
            .join('')}
        </div>
      </div>
      <div class="rsBlock">
        <div class="rsBlockLabel">题目与精读正文字号</div>
        <div class="rsSizeGrid" role="radiogroup" aria-label="题目与精读字号">
          ${READ_FONT_SIZES.map((n) => {
            const isSelected = curSize === n;
            return `<button type="button" class="rsSizeBtn ${isSelected ? 'isSelected' : ''}" data-rs-size="${n}" role="radio" aria-checked="${isSelected}">
              <strong>${n}px</strong>
              <small>${n === 16 ? '紧凑' : n === 18 ? '标准' : n === 20 ? '舒展' : '大字'}</small>
            </button>`;
          }).join('')}
        </div>
      </div>
      <div class="rsFooterRow">
        ${
          typeof onOpenWardrobe === 'function'
            ? `<button type="button" class="secondaryBtn rsWardrobeBtn" id="rsWardrobeBtn">${svgIcon('palette', false, 'ic-sm')}<span>专属材质皮肤与称号馆</span></button>`
            : '<span></span>'
        }
        <button type="button" class="primary" id="rsDoneBtn">完成</button>
      </div>
    `;

    dlg.querySelector('#rsCloseBtn')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#rsDoneBtn')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#rsWardrobeBtn')?.addEventListener('click', () => {
      dlg.close();
      onOpenWardrobe?.();
    });
    dlg.querySelectorAll('[data-rs-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetMode = btn.dataset.rsMode;
        const next = setColorMode(targetMode);
        curMode = next;
        wearingSkin = null;
        onColorModeChange?.(next);
        renderBody();
      });
    });
    dlg.querySelectorAll('[data-rs-size]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = setReadFontSize(Number(btn.dataset.rsSize));
        curSize = next;
        onFontSizeChange?.(next);
        renderBody();
      });
    });
  };

  renderBody();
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

const STRUCTURED_SECTION_RE = /【(?:参考答案|教材原文解析|教材依据|教材原文|错项排雷|顺口溜|易错提示|考点速记)】/;
const STRUCTURED_SPLIT_RE = /(?=【(?:参考答案|教材原文解析|教材依据|教材原文|错项排雷|顺口溜|易错提示|考点速记)】)/g;
const MAJOR_POINT_RE = /^(?:[（(]\d+[)）]|[一二三四五六七八九十]+[、.．]|第[一二三四五六七八九十]+[，,、：:]|【[^】]+】|(?:出处|对应章节|教材原文)[：:])/;
const SUB_POINT_RE = /^(?:[①②③④⑤⑥⑦⑧⑨⑩]|\d+[.．、]\s*|[•·]\s*)/;

function renderStructuredBody(body, renderRichFn, images) {
  const clean = String(body || '').trim();
  if (!clean) return '<div class="expSegBody"></div>';

  // Preserve multi-line fenced code blocks or display math untouched inside a single container
  if (clean.includes('```') || clean.includes('$$')) {
    return `<div class="expSegBody">${renderRichFn(clean, images)}</div>`;
  }

  const paras = clean
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (paras.length <= 1) {
    return `<div class="expSegBody">${renderRichFn(clean, images)}</div>`;
  }

  const hasMajorPoints = paras.some((p) => MAJOR_POINT_RE.test(p));
  const itemsHtml = paras
    .map((para) => {
      let cls = 'expPara';
      if (MAJOR_POINT_RE.test(para)) {
        cls += ' isPoint';
      } else if (SUB_POINT_RE.test(para)) {
        cls += hasMajorPoints ? ' isSubPoint' : ' isPoint';
      }
      return `<p class="${cls}">${renderRichFn(para, images)}</p>`;
    })
    .join('');

  return `<div class="expSegBody isParagraphs">${itemsHtml}</div>`;
}

function buildFoldSummary(foldedBlocks) {
  const labels = foldedBlocks.map((b) => b.label || '补充解析');
  if (labels.length === 1) return `展开${labels[0]}`;
  if (labels.length === 2) return `展开${labels[0]}与${labels[1]}（共 2 项）`;
  return `展开${labels.slice(0, -1).join('、')}与${labels[labels.length - 1]}（共 ${labels.length} 项）`;
}

export function formatStructuredExplanation(text, renderRichFn, images = [], opts = {}) {
  const raw = String(text || '').trim();
  if (!raw) return '';
  const expandDetails = Boolean(opts?.expandDetails);

  // Detect structured sections: 【参考答案】【教材原文解析】【教材依据】【错项排雷】【顺口溜】等
  const hasMaogaiMarkers = STRUCTURED_SECTION_RE.test(raw);
  if (hasMaogaiMarkers) {
    const blocks = raw
      .split(STRUCTURED_SPLIT_RE)
      .map((s) => s.trim())
      .filter(Boolean);

    const parsedBlocks = blocks.map((blk) => {
      const m = blk.match(/^【([^】]+)】\s*([\s\S]*)$/);
      if (!m) {
        return {
          label: '解析',
          body: blk,
          html: `<div class="expSegment">${renderStructuredBody(blk, renderRichFn, images)}</div>`
        };
      }
      const label = m[1];
      const body = m[2].trim();

      if (label === '错项排雷') {
        // Split distractor explanations by A项 / B项 / C项 / D项 / ; / ；
        const items = body
          .split(/(?:；\s*|;\s*|\n+)(?=[A-H]项|[A-H]\s*[：:.、])/)
          .map((s) => s.trim())
          .filter(Boolean);
        return {
          label,
          body,
          html: `<div class="expSegment isDistractor">
          <div class="expSegTitle">${esc(label)}</div>
          ${
            items.length > 1
              ? `<ul class="expDistractorList">${items.map((it) => `<li>${renderRichFn(it, images)}</li>`).join('')}</ul>`
              : renderStructuredBody(body, renderRichFn, images)
          }
        </div>`
        };
      }
      const cls =
        label === '参考答案'
          ? ' isAnswer'
          : label === '顺口溜' || label === '考点速记' || label === '易错提示'
            ? ' isTip'
            : label.includes('教材')
              ? ' isTextbook'
              : '';
      return {
        label,
        body,
        html: `<div class="expSegment${cls}">
        <div class="expSegTitle">${esc(label)}</div>
        ${renderStructuredBody(body, renderRichFn, images)}
      </div>`
      };
    });

    // If very long (> 420 chars) and not explicitly flattened, fold remaining segments
    // with an accurate summary built strictly from the actual folded section labels.
    if (!expandDetails && raw.length > 420 && parsedBlocks.length > 1) {
      const folded = parsedBlocks.slice(1);
      const isSingleShortTip =
        folded.length === 1 &&
        (folded[0].label === '顺口溜' || folded[0].label === '考点速记') &&
        folded[0].body.length <= 120;

      if (!isSingleShortTip) {
        return `<div class="expStructured">
        ${parsedBlocks[0].html}
        <details class="expMoreDetails">
          <summary>${esc(buildFoldSummary(folded))}</summary>
          <div class="expMoreBody">${folded.map((b) => b.html).join('')}</div>
        </details>
      </div>`;
      }
    }
    return `<div class="expStructured">${parsedBlocks.map((b) => b.html).join('')}</div>`;
  }

  // Long general explanation: lead summary sentence + expandable full explanation (preserving 100% original text)
  // Guard against splitting inside an unclosed fenced code block or $$...$$ math block.
  if (!expandDetails && raw.length > 480) {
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
