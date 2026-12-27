import 'katex/dist/katex.min.css';
import './styles/main.css';
import { HUB_THEME, getSubjectMeta, applyTheme } from './subjects/registry.js';
import { getColorMode, setColorMode } from './core/storage.js';
import { initImageLightbox } from './core/render.js';
import { renderLobby } from './views/lobby.js';
import { createSubjectController } from './views/subjectApp.js';
import { openTransferModal } from './views/transferModal.js';

const root = document.getElementById('root');
const navEl = document.getElementById('nav');
const backHubBtn = document.getElementById('backHubBtn');
const brandIcon = document.getElementById('brandIcon');
const brandTitle = document.getElementById('brandTitle');
const themeToggleBtn = document.getElementById('themeToggleBtn');
const syncBtn = document.getElementById('syncBtn');
const netStatus = document.getElementById('netStatus');
const noticeEl = document.getElementById('notice');

const COLOR_MODES = [
  { id: 'light', label: '☀️ 亮色' },
  { id: 'warm', label: '📜 暖纸' },
  { id: 'dark', label: '🌙 夜间' }
];

function applyColorMode(mode) {
  const safe = COLOR_MODES.some((m) => m.id === mode) ? mode : 'light';
  document.documentElement.dataset.colorMode = safe;
  if (themeToggleBtn) {
    const info = COLOR_MODES.find((m) => m.id === safe);
    themeToggleBtn.textContent = info.label;
  }
}

applyColorMode(getColorMode());
themeToggleBtn?.addEventListener('click', () => {
  const cur = getColorMode();
  const nextIdx = (COLOR_MODES.findIndex((m) => m.id === cur) + 1) % COLOR_MODES.length;
  const next = setColorMode(COLOR_MODES[nextIdx].id);
  applyColorMode(next);
  notify(`已切换至${COLOR_MODES[nextIdx].label}模式`);
});

const dataCache = new Map();
let activeController = null;
let activeSubjectId = null;
let toastTimer = null;

function notify(msg) {
  noticeEl.textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    noticeEl.textContent = '';
  }, 3600);
}

function cleanupController() {
  if (activeController) {
    activeController.destroy();
    activeController = null;
  }
}

async function fetchSubjectData(meta) {
  if (dataCache.has(meta.id)) return dataCache.get(meta.id);
  const res = await fetch(meta.dataUrl, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`加载科目数据失败（HTTP ${res.status}）`);
  const json = await res.json();
  dataCache.set(meta.id, json);
  return json;
}

function parseRoute() {
  const hash = location.hash || '#/';
  const m = hash.match(/^#\/subject\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?/i);
  if (m) return { view: 'subject', subjectId: m[1], tab: m[2] || 'overview' };
  return { view: 'lobby' };
}

async function renderRoute() {
  const route = parseRoute();
  cleanupController();

  if (route.view === 'lobby') {
    activeSubjectId = null;
    applyTheme(HUB_THEME);
    document.title = '期末自习室 · Final Exam Hub';
    backHubBtn.hidden = true;
    navEl.hidden = true;
    navEl.innerHTML = '';
    brandIcon.textContent = '研';
    brandTitle.textContent = '期末自习室';
    renderLobby(root, {
      onOpenSubject: (id, tab = 'overview') => {
        location.hash = tab && tab !== 'overview' ? `#/subject/${id}/${tab}` : `#/subject/${id}`;
      },
      onOpenSync: () => openSync(),
      onNotify: notify
    });
    window.scrollTo(0, 0);
    return;
  }

  const meta = getSubjectMeta(route.subjectId);
  if (!meta) {
    notify('未找到该科目模块，已返回大厅');
    location.hash = '#/';
    return;
  }

  activeSubjectId = meta.id;
  applyTheme(meta.theme);
  document.title = `${meta.name} · 期末自习室`;
  backHubBtn.hidden = false;
  navEl.hidden = false;
  brandIcon.textContent = meta.badge;
  brandTitle.textContent = `${meta.shortName} · 期末自习室`;
  root.innerHTML = `<section class="loadingCard">正在加载 ${meta.name} 题库与知识点…</section>`;

  try {
    const data = await fetchSubjectData(meta);
    // Abort if route changed during async fetch
    if (parseRoute().subjectId !== meta.id) return;
    activeController = createSubjectController({
      root,
      navEl,
      meta,
      data,
      initialTab: route.tab,
      onNotify: notify,
      onOpenSync: () => openSync(meta.id)
    });
    activeController.mount();
  } catch (err) {
    root.innerHTML = `<section><h2>加载失败</h2><p class="muted">${err.message}</p><button type="button" class="primary" onclick="location.hash='#/'">返回大厅</button></section>`;
  }
}

function openSync(subjectId = activeSubjectId) {
  openTransferModal({
    subjectId,
    onMerged: () => {
      notify('学习进度已合并更新');
      if (activeController) {
        activeController.reloadFromStorage();
      } else {
        renderRoute();
      }
    }
  });
}

backHubBtn.addEventListener('click', () => {
  location.hash = '#/';
});

syncBtn.addEventListener('click', () => openSync(activeSubjectId));

window.addEventListener('hashchange', renderRoute);

function initOfflineIndicator() {
  if (location.protocol === 'file:') {
    netStatus.textContent = '本地离线';
    return;
  }
  const updateOnline = () => {
    if (!navigator.onLine) netStatus.textContent = '离线刷题中';
  };
  window.addEventListener('offline', updateOnline);
  window.addEventListener('online', () => {
    netStatus.textContent = '离线已就绪';
  });

  if ('serviceWorker' in navigator) {
    netStatus.textContent = '准备离线缓存…';
    navigator.serviceWorker
      .register('./sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then(() => {
        netStatus.textContent = navigator.onLine ? '离线已就绪' : '离线刷题中';
      })
      .catch(() => {
        netStatus.textContent = '在线学习';
      });
  } else {
    netStatus.textContent = '在线学习';
  }
}

initImageLightbox();
initOfflineIndicator();
renderRoute();
