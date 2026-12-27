import 'katex/dist/katex.min.css';
import './styles/main.css';
import {
  COLLEGES,
  SUBJECTS,
  HUB_THEME,
  getCollegeMeta,
  getSubjectsByCollege,
  getSubjectMeta,
  applyTheme
} from './subjects/registry.js';
import { getColorMode, setColorMode } from './core/storage.js';
import {
  loadUserProfile,
  hasUserProfile,
  formatProfileShort,
  getScopedSubjectsForCollege
} from './core/userProfile.js';
import { migrateAllStorageIfNeeded } from './core/dataMigration.js';
import { buildQuickStartTask } from './core/studyPlanner.js';
import { initImageLightbox, esc } from './core/render.js';
import { openIdentityModal } from './views/identityModal.js';
import { renderCollegeHome } from './views/collegeHome.js';
import { renderDashboardView } from './views/dashboard.js';
import { renderLobby } from './views/lobby.js';
import { renderReviewCenterView } from './views/retentionReview.js';
import { renderLearningStatsView } from './views/learningStats.js';
import { renderAchievementsView } from './views/achievements.js';
import { renderSettingsHubView } from './views/settingsHub.js';
import { renderAdminDashboard } from './views/adminDashboard.js';
import { createSubjectController } from './views/subjectApp.js';
import { openTransferModal } from './views/transferModal.js';
import { getFocusManager, clearBodyClasses } from './views/focusMode.js';
import { startPresenceHeartbeat } from './core/cloudApi.js';

// Run idempotent v1/v2 -> v3 storage migration before any view reads localStorage
migrateAllStorageIfNeeded();

const LAST_COLLEGE_KEY = 'feh-last-college-v1';

function loadLastCollegeId() {
  try {
    const v = localStorage.getItem(LAST_COLLEGE_KEY);
    if (v && getCollegeMeta(v)) return v;
  } catch {
    // ignore
  }
  return null;
}

function saveLastCollegeId(id) {
  try {
    if (id) localStorage.setItem(LAST_COLLEGE_KEY, id);
  } catch {
    // ignore
  }
}

const root = document.getElementById('root');
const navEl = document.getElementById('nav');
const backHubBtn = document.getElementById('backHubBtn');
const brandIcon = document.getElementById('brandIcon');
const brandTitle = document.getElementById('brandTitle');
const identityBtn = document.getElementById('identityBtn');
const themeToggleBtn = document.getElementById('themeToggleBtn');
const syncBtn = document.getElementById('syncBtn');
const onlineBadge = document.getElementById('onlineBadge');
const netStatus = document.getElementById('netStatus');
const noticeEl = document.getElementById('notice');

const COLOR_MODES = [
  { id: 'light', label: '☀️ 亮色' },
  { id: 'warm', label: '📜 暖纸' },
  { id: 'dark', label: '🌙 夜间' }
];

const COLLEGE_TABS = [
  { id: 'today', label: '今日学习' },
  { id: 'courses', label: '本院课程' },
  { id: 'review', label: '复习中心' },
  { id: 'stats', label: '学习统计' },
  { id: 'achievements', label: '自律与成就' },
  { id: 'settings', label: '设置与同步' }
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

function refreshIdentityBtn() {
  if (!identityBtn) return;
  const profile = loadUserProfile();
  if (hasUserProfile(profile)) {
    identityBtn.textContent = `🎓 ${formatProfileShort(profile)}`;
    identityBtn.classList.add('hasProfile');
  } else {
    identityBtn.textContent = '🎓 选择身份';
    identityBtn.classList.remove('hasProfile');
  }
}

function triggerIdentityModal() {
  openIdentityModal({
    onSaved: (profile) => {
      refreshIdentityBtn();
      if (profile.collegeId) {
        saveLastCollegeId(profile.collegeId);
        openCollege(profile.collegeId, 'today');
      } else {
        renderRoute();
      }
    },
    onCleared: () => {
      refreshIdentityBtn();
      renderRoute();
    },
    onNotify: notify
  });
}

refreshIdentityBtn();
identityBtn?.addEventListener('click', triggerIdentityModal);

const dataCache = new Map();
let activeController = null;
let activeSubjectId = null;
let activeCollegeId = loadLastCollegeId();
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

async function ensureCollegeSubjectsLoaded(collegeId, profile = loadUserProfile()) {
  const list = collegeId ? getScopedSubjectsForCollege(collegeId, profile) : SUBJECTS;
  await Promise.allSettled(list.map((s) => fetchSubjectData(s)));
  return Object.fromEntries(list.filter((s) => dataCache.has(s.id)).map((s) => [s.id, dataCache.get(s.id)]));
}

function getLoadedDataMap(collegeId = null, profile = loadUserProfile()) {
  const list = collegeId ? getScopedSubjectsForCollege(collegeId, profile) : SUBJECTS;
  return Object.fromEntries(list.filter((s) => dataCache.has(s.id)).map((s) => [s.id, dataCache.get(s.id)]));
}

function buildCollegeTheme(college) {
  if (!college?.theme) return HUB_THEME;
  return {
    ...HUB_THEME,
    brand: college.theme.brand,
    brandDark: college.theme.brandDark,
    brandSoft: college.theme.brandSoft,
    brandBorder: college.theme.brandBorder,
    heroGrad: `linear-gradient(120deg,${college.theme.brandDark} 0%,${college.theme.brand} 72%,${college.theme.brand} 100%)`
  };
}

function renderCollegeNav(collegeId, activeTabId) {
  navEl.hidden = false;
  navEl.innerHTML = COLLEGE_TABS.map((t) => {
    const hash = t.id === 'today' ? `#/college/${collegeId}` : `#/college/${collegeId}/${t.id}`;
    return `<button type="button" class="${activeTabId === t.id ? 'on' : ''}" data-hub-hash="${esc(hash)}">${esc(
      t.label
    )}</button>`;
  }).join('');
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

  if (/^#\/admin(\/|$)/i.test(pathPart)) return { view: 'admin', params };

  const subMatch = pathPart.match(/^#\/subject\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?/i);
  if (subMatch) return { view: 'subject', subjectId: subMatch[1], tab: subMatch[2] || 'overview', params };

  const colMatch = pathPart.match(/^#\/college\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?/i);
  if (colMatch) {
    const tab = COLLEGE_TABS.some((t) => t.id === colMatch[2]) ? colMatch[2] : 'today';
    return { view: 'college', collegeId: colMatch[1], tab, params };
  }

  // Legacy hub routes redirect into last visited college (or portal if none)
  if (['#/today', '#/courses', '#/review', '#/stats', '#/achievements', '#/settings'].includes(pathPart)) {
    return { view: 'legacy-hub', tab: pathPart.slice(2), params };
  }

  return { view: 'portal', params };
}

function openCollege(collegeId, tab = 'today', query = '') {
  const base = tab && tab !== 'today' ? `#/college/${collegeId}/${tab}` : `#/college/${collegeId}`;
  const target = query ? `${base}?${query}` : base;
  if (location.hash === target) renderRoute();
  else location.hash = target;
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

async function launchQuick5Flow(collegeId = activeCollegeId) {
  const map = await ensureCollegeSubjectsLoaded(collegeId);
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

  if (route.view === 'admin') {
    activeSubjectId = null;
    applyTheme(HUB_THEME);
    document.title = '管理员审查后台 · 期末自习室';
    backHubBtn.hidden = false;
    backHubBtn.textContent = '‹ 学院大厅';
    navEl.hidden = true;
    brandIcon.textContent = '管';
    brandTitle.textContent = '管理员后台 · 期末自习室';
    renderAdminDashboard(root, {
      onNotify: notify,
      onPresenceSettingChanged: updateOnlineBadge
    });
    window.scrollTo(0, 0);
    return;
  }

  if (route.view === 'legacy-hub') {
    const fallbackCollege = loadLastCollegeId() || COLLEGES[0]?.id;
    if (fallbackCollege) {
      openCollege(fallbackCollege, route.tab, route.params?.toString() || '');
      return;
    }
    location.hash = '#/';
    return;
  }

  // 1. Top-level College Entry Portal (#/)
  if (route.view === 'portal') {
    activeSubjectId = null;
    applyTheme(HUB_THEME);
    document.title = '期末自习室 · 学院入口大厅';
    backHubBtn.hidden = true;
    navEl.hidden = true;
    brandIcon.textContent = '研';
    brandTitle.textContent = '期末自习室';

    const fm = getFocusManager(notify);
    if (!fm.getSnapshot().active) clearBodyClasses();

    renderCollegeHome(root, {
      profile: loadUserProfile(),
      onOpenCollege: (cid, tab = 'today') => openCollege(cid, tab),
      onOpenSubject: (id, tab = 'overview') => openSubjectWithLaunch(id, tab),
      onOpenIdentity: triggerIdentityModal,
      onOpenSync: () => openSync(null)
    });
    window.scrollTo(0, 0);
    return;
  }

  // 2. Dedicated Per-College Workspace (#/college/<collegeId>/<tab>)
  if (route.view === 'college') {
    const college = getCollegeMeta(route.collegeId);
    if (!college) {
      notify('未找到该学院，已返回学院入口大厅');
      location.hash = '#/';
      return;
    }

    activeSubjectId = null;
    activeCollegeId = college.id;
    saveLastCollegeId(college.id);
    applyTheme(buildCollegeTheme(college));
    document.title = `${college.name} · 期末自习室`;
    backHubBtn.hidden = false;
    backHubBtn.textContent = '‹ 切换学院';
    brandIcon.textContent = college.badge;
    brandTitle.textContent = college.name;
    renderCollegeNav(college.id, route.tab);

    const fm = getFocusManager(notify);
    if (!fm.getSnapshot().active) clearBodyClasses();

    const profile = loadUserProfile();

    if (route.tab === 'courses') {
      renderLobby(root, {
        college,
        profile,
        onOpenSubject: (id, tab = 'overview') => openSubjectWithLaunch(id, tab),
        onSwitchCollege: (cid) => openCollege(cid, 'courses'),
        onBackColleges: () => {
          location.hash = '#/';
        },
        onOpenIdentity: triggerIdentityModal,
        onOpenSync: () => openSync(null),
        onNotify: notify
      });
      window.scrollTo(0, 0);
      return;
    }

    if (route.tab === 'settings') {
      renderSettingsHubView(root, {
        college,
        profile,
        onOpenIdentity: triggerIdentityModal,
        onApplyThemeMode: applyColorMode,
        onOpenSync: () => openSync(null),
        onNotify: notify
      });
      window.scrollTo(0, 0);
      return;
    }

    // Load ONLY this college's (and user's matched major's) subject JSONs
    const scopedSubjects = getScopedSubjectsForCollege(college.id, profile);
    let dataMap = getLoadedDataMap(college.id, profile);
    if (Object.keys(dataMap).length < scopedSubjects.length) {
      root.innerHTML = `<section class="loadingCard">正在加载 ${esc(college.name)} 题库与智能复习数据…</section>`;
      dataMap = await ensureCollegeSubjectsLoaded(college.id, profile);
      const nowRoute = parseRoute();
      if (nowRoute.view !== 'college' || nowRoute.collegeId !== college.id || nowRoute.tab !== route.tab) return;
    }

    if (route.tab === 'today') {
      const planParam = route.params.get('plan');
      renderDashboardView(root, {
        college,
        profile,
        subjectDataMap: dataMap,
        initialSubMode: planParam === 'tomorrow' ? 'tomorrow' : planParam === 'config' ? 'config' : 'today',
        onLaunchTask: launchPlanTaskFlow,
        onResumeSession: (sess) => openSubjectWithLaunch(sess.subjectId, 'home', { resumeSession: sess }),
        onLaunchQuick5: () => launchQuick5Flow(college.id),
        onOpenSubject: (id, tab = 'home') => openSubjectWithLaunch(id, tab),
        onOpenCourses: () => openCollege(college.id, 'courses'),
        onSwitchCollege: (cid) => openCollege(cid, 'today'),
        onBackColleges: () => {
          location.hash = '#/';
        },
        onOpenIdentity: triggerIdentityModal,
        onNotify: notify
      });
    } else if (route.tab === 'review') {
      renderReviewCenterView(root, {
        college,
        profile,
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
    } else if (route.tab === 'stats') {
      renderLearningStatsView(root, {
        college,
        profile,
        subjectDataMap: dataMap,
        onOpenSubject: (id, tab = 'home') => openSubjectWithLaunch(id, tab)
      });
    } else if (route.tab === 'achievements') {
      renderAchievementsView(root, { college, profile, subjectDataMap: dataMap });
    }

    window.scrollTo(0, 0);
    return;
  }

  // 3. Subject route: #/subject/<id>/<tab>
  const meta = getSubjectMeta(route.subjectId);
  if (!meta) {
    notify('未找到该科目模块，已返回学院入口');
    location.hash = '#/';
    return;
  }

  const subjectCollege = getCollegeMeta(meta.collegeId);
  activeSubjectId = meta.id;
  if (subjectCollege) {
    activeCollegeId = subjectCollege.id;
    saveLastCollegeId(subjectCollege.id);
  }
  applyTheme(meta.theme);
  document.title = `${meta.name} · 期末自习室`;
  backHubBtn.hidden = false;
  backHubBtn.textContent = subjectCollege ? `‹ ${subjectCollege.shortName}` : '‹ 学院大厅';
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
      subjectDataMap: getLoadedDataMap(meta.collegeId),
      onNotify: notify,
      onOpenSync: () => openSync(meta.id),
      onLaunchQuick5: () => launchQuick5Flow(meta.collegeId)
    });
    activeController.mount();
  } catch (err) {
    root.innerHTML = `<section><h2>加载失败</h2><p class="muted">${esc(err.message)}</p><button type="button" class="primary" onclick="location.hash='#/'">返回学院入口</button></section>`;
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
  const route = parseRoute();
  if (route.view === 'subject') {
    const meta = getSubjectMeta(route.subjectId);
    if (meta?.collegeId) {
      openCollege(meta.collegeId, 'courses');
      return;
    }
  }
  location.hash = '#/';
});

syncBtn.addEventListener('click', () => openSync(activeSubjectId));

function updateOnlineBadge({ showPublicOnline, onlineCount } = {}) {
  if (!onlineBadge) return;
  if (showPublicOnline && typeof onlineCount === 'number' && onlineCount > 0) {
    onlineBadge.textContent = `${onlineCount} 人在线`;
    onlineBadge.hidden = false;
  } else {
    onlineBadge.hidden = true;
  }
}

const presenceHandle = startPresenceHeartbeat({
  getContext: () => {
    const r = parseRoute();
    return {
      subjectId: r.view === 'subject' ? r.subjectId : '',
      page: r.view === 'subject' ? r.tab : r.view
    };
  },
  onUpdate: updateOnlineBadge
});

window.addEventListener('hashchange', () => {
  renderRoute();
  presenceHandle.pingNow(false);
});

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
