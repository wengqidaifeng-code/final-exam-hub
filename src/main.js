import 'katex/dist/katex.min.css';
import './styles/main.css';
import { SUBJECTS, HUB_THEME, getSubjectMeta, applyTheme } from './subjects/registry.js';
import { getColorMode, setColorMode } from './core/storage.js';
import { migrateAllStorageIfNeeded } from './core/dataMigration.js';
import { buildQuickStartTask } from './core/studyPlanner.js';
import { initImageLightbox, esc } from './core/render.js';
import { renderDashboardView } from './views/dashboard.js';
import { renderLobby } from './views/lobby.js';
import { renderReviewCenterView } from './views/retentionReview.js';
import { renderLearningStatsView } from './views/learningStats.js';
import { renderAchievementsView } from './views/achievements.js';
import { renderSettingsHubView } from './views/settingsHub.js';
import { createSubjectController } from './views/subjectApp.js';
import { openTransferModal } from './views/transferModal.js';
import { getFocusManager, clearBodyClasses } from './views/focusMode.js';

// Run idempotent v1/v2 -> v3 storage migration before any view reads localStorage
migrateAllStorageIfNeeded();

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

const HUB_TABS = [
  { id: 'today', hash: '#/', label: '今日学习' },
  { id: 'courses', hash: '#/courses', label: '全部课程' },
  { id: 'review', hash: '#/review', label: '复习中心' },
  { id: 'stats', hash: '#/stats', label: '学习统计' },
  { id: 'achievements', hash: '#/achievements', label: '自律与成就' },
  { id: 'settings', hash: '#/settings', label: '设置与同步' }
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
let allDataPromise = null;
let activeController = null;
let activeSubjectId = null;
let pendingLaunch = null;
let toastTimer = null;

function notify(msg) {
  noticeEl.textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    noticeEl.textContent = '';
  }, 3600);
}

// Initialize global focus timer manager so active focus timer survives page reloads
getFocusManager(notify);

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

async function ensureAllSubjectsLoaded() {
  if (SUBJECTS.every((s) => dataCache.has(s.id))) {
    return Object.fromEntries(SUBJECTS.map((s) => [s.id, dataCache.get(s.id)]));
  }
  if (!allDataPromise) {
    allDataPromise = Promise.allSettled(SUBJECTS.map((s) => fetchSubjectData(s))).then(() => {
      allDataPromise = null;
      return Object.fromEntries(SUBJECTS.filter((s) => dataCache.has(s.id)).map((s) => [s.id, dataCache.get(s.id)]));
    });
  }
  return allDataPromise;
}

function getLoadedDataMap() {
  return Object.fromEntries(SUBJECTS.filter((s) => dataCache.has(s.id)).map((s) => [s.id, dataCache.get(s.id)]));
}

function renderHubNav(activeTabId) {
  navEl.hidden = false;
  navEl.innerHTML = HUB_TABS.map(
    (t) => `<button type="button" class="${activeTabId === t.id ? 'on' : ''}" data-hub-hash="${esc(t.hash)}">${esc(t.label)}</button>`
  ).join('');
  navEl.querySelectorAll('[data-hub-hash]').forEach((b) => {
    b.addEventListener('click', () => {
      location.hash = b.dataset.hubHash;
    });
  });
}

function parseRoute() {
  const hash = location.hash || '#/';
  const [pathPart, queryPart = ''] = hash.split('?');
  const params = new URLSearchParams(queryPart);

  const subMatch = pathPart.match(/^#\/subject\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?/i);
  if (subMatch) return { view: 'subject', subjectId: subMatch[1], tab: subMatch[2] || 'overview', params };

  if (pathPart === '#/courses') return { view: 'hub', hubTab: 'courses', params };
  if (pathPart === '#/review') return { view: 'hub', hubTab: 'review', params };
  if (pathPart === '#/stats') return { view: 'hub', hubTab: 'stats', params };
  if (pathPart === '#/achievements') return { view: 'hub', hubTab: 'achievements', params };
  if (pathPart === '#/settings') return { view: 'hub', hubTab: 'settings', params };
  return { view: 'hub', hubTab: 'today', params };
}

function openSubjectWithLaunch(subjectId, tab = 'home', options = null) {
  pendingLaunch = options ? { subjectId, options } : null;
  const targetHash = tab && tab !== 'overview' ? `#/subject/${subjectId}/${tab}` : `#/subject/${subjectId}`;
  if (location.hash === targetHash) {
    renderRoute();
  } else {
    location.hash = targetHash;
  }
}

async function launchQuick5Flow() {
  const map = await ensureAllSubjectsLoaded();
  const q5 = buildQuickStartTask({ subjectDataMap: map });
  if (!q5.queueIds.length) {
    notify('暂无可用快速启动题目，请进入任意科目刷题');
    return;
  }
  notify(`⚡ 5 分钟快速启动：${q5.summary}`);
  openSubjectWithLaunch(q5.subjectId, 'home', {
    queueIds: q5.queueIds,
    mode: 'quick5',
    isQuick5: true,
    taskId: q5.id,
    taskTitle: `5 分钟快速启动 · ${q5.subjectName}`
  });
}

function launchPlanTaskFlow(task) {
  if (!task) return;
  const doneSet = new Set(task.completedIds || []);

  // Defect #3 Fix: Filter pending items for multi-subject retention tasks so clicking "继续"
  // advances cleanly to the remaining subject(s) and reaches 100% completion!
  if (task.stage === 'retention' && Array.isArray(task.queueItems) && task.queueItems.length) {
    const pendingItems = task.queueItems.filter((x) => !doneSet.has(`${x.subjectId}:${x.itemId}`));
    const pool = pendingItems.length ? pendingItems : task.queueItems;
    const firstSid = pool[0].subjectId;
    const sameSubIds = pool.filter((x) => x.subjectId === firstSid).map((x) => x.itemId);
    openSubjectWithLaunch(firstSid, 'home', {
      queueIds: sameSubIds,
      mode: 'retention',
      isRetention: true,
      taskId: task.id,
      taskTitle: task.title
    });
    return;
  }
  const sid = task.subjectId;
  if (!sid || sid === 'multi') return;
  const remainingIds = (task.queueIds || []).filter((id) => !doneSet.has(`${sid}:${id}`));
  const qIds = remainingIds.length ? remainingIds : task.queueIds || [];
  openSubjectWithLaunch(sid, 'home', {
    queueIds: qIds,
    mode: 'daily',
    taskId: task.id,
    taskTitle: task.title,
    cardMode: Boolean(task.isCardTask)
  });
}

async function renderRoute() {
  const route = parseRoute();
  cleanupController();

  if (route.view === 'hub') {
    activeSubjectId = null;
    applyTheme(HUB_THEME);
    document.title = '期末自习室 · Final Exam Hub v3.0';
    backHubBtn.hidden = true;
    brandIcon.textContent = '研';
    brandTitle.textContent = '期末自习室';
    renderHubNav(route.hubTab);

    // Ensure focus strict class doesn't trap hub views
    const fm = getFocusManager(notify);
    if (!fm.getSnapshot().active) clearBodyClasses();

    if (route.hubTab === 'courses') {
      renderLobby(root, {
        onOpenSubject: (id, tab = 'overview') => openSubjectWithLaunch(id, tab),
        onOpenSync: () => openSync(null),
        onNotify: notify
      });
      window.scrollTo(0, 0);
      return;
    }

    if (route.hubTab === 'settings') {
      renderSettingsHubView(root, {
        onApplyThemeMode: applyColorMode,
        onOpenSync: () => openSync(null),
        onNotify: notify
      });
      window.scrollTo(0, 0);
      return;
    }

    // Tabs needing real cross-subject data (today / review / stats / achievements)
    let dataMap = getLoadedDataMap();
    if (Object.keys(dataMap).length < SUBJECTS.length) {
      root.innerHTML = `<section class="loadingCard">正在加载全科题库与智能复习数据…</section>`;
      dataMap = await ensureAllSubjectsLoaded();
      // Abort if user switched route while fetching
      const nowRoute = parseRoute();
      if (nowRoute.view !== 'hub' || nowRoute.hubTab !== route.hubTab) return;
    }

    if (route.hubTab === 'today') {
      const planParam = route.params.get('plan');
      renderDashboardView(root, {
        subjectDataMap: dataMap,
        initialSubMode: planParam === 'tomorrow' ? 'tomorrow' : planParam === 'config' ? 'config' : 'today',
        onLaunchTask: launchPlanTaskFlow,
        onResumeSession: (sess) => openSubjectWithLaunch(sess.subjectId, 'home', { resumeSession: sess }),
        onLaunchQuick5: launchQuick5Flow,
        onOpenSubject: (id, tab = 'home') => openSubjectWithLaunch(id, tab),
        onNotify: notify
      });
    } else if (route.hubTab === 'review') {
      renderReviewCenterView(root, {
        subjectDataMap: dataMap,
        onStartRetention: (sid, items) =>
          openSubjectWithLaunch(sid, 'home', {
            queueIds: items.map((x) => x.itemId),
            mode: 'retention',
            isRetention: true,
            taskTitle: '隔日闭卷复测'
          }),
        onStartKnowledgeDrill: (node) =>
          openSubjectWithLaunch(node.subjectId, 'home', {
            queueIds: node.drillQueueIds,
            mode: 'practice',
            taskTitle: `薄弱专项 · ${node.subjectName} ${node.code}`
          }),
        onStartMistakeDrill: (subjectId, queueIds, title, opts = {}) =>
          openSubjectWithLaunch(subjectId, 'home', {
            queueIds,
            mode: 'practice',
            cardMode: Boolean(opts.cardMode),
            taskTitle: title
          }),
        onOpenSubject: (id, tab = 'home') => openSubjectWithLaunch(id, tab),
        onNotify: notify
      });
    } else if (route.hubTab === 'stats') {
      renderLearningStatsView(root, {
        subjectDataMap: dataMap,
        onOpenSubject: (id, tab = 'home') => openSubjectWithLaunch(id, tab)
      });
    } else if (route.hubTab === 'achievements') {
      renderAchievementsView(root, { subjectDataMap: dataMap });
    }

    window.scrollTo(0, 0);
    return;
  }

  // Subject route: #/subject/<id>/<tab>
  const meta = getSubjectMeta(route.subjectId);
  if (!meta) {
    notify('未找到该科目模块，已返回首页');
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
  root.innerHTML = `<section class="loadingCard">正在加载 ${esc(meta.name)} 题库与知识点…</section>`;

  try {
    const data = await fetchSubjectData(meta);
    if (parseRoute().subjectId !== meta.id) return;

    const launchOptions = pendingLaunch && pendingLaunch.subjectId === meta.id ? pendingLaunch.options : null;
    pendingLaunch = null;

    activeController = createSubjectController({
      root,
      navEl,
      meta,
      data,
      initialTab: route.tab,
      launchOptions,
      subjectDataMap: getLoadedDataMap(),
      onNotify: notify,
      onOpenSync: () => openSync(meta.id),
      onLaunchQuick5: launchQuick5Flow
    });
    activeController.mount();
  } catch (err) {
    root.innerHTML = `<section><h2>加载失败</h2><p class="muted">${esc(err.message)}</p><button type="button" class="primary" onclick="location.hash='#/'">返回首页</button></section>`;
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
