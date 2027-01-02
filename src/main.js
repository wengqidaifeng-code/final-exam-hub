import 'katex/dist/katex.min.css';
import './styles/main.css';
import './styles/redesign.css';
import './styles/studyGroups.css';
import './styles/studyPanels.css';
import './styles/course.css';
import './styles/motivationSkins.css';
import './styles/scratchpad.css';
import './styles/scicalc.css';
import './styles/wordPopover.css';
import './styles/pwaAndAnnouncements.css';
import {
  COLLEGES,
  SUBJECTS,
  HUB_THEME,
  getCollegeMeta,
  getSubjectsByCollege,
  getSubjectMeta,
  applyTheme
} from './subjects/registry.js';
import { getColorMode, setColorMode, getExamDate } from './core/storage.js';
import {
  LAST_COLLEGE_KEY,
  loadUserProfile,
  hasUserProfile,
  formatProfileShort,
  formatProfileFull,
  getScopedSubjectsForCollege,
  getPlanScopeId
} from './core/userProfile.js';
import { migrateAllStorageIfNeeded, safeGetItem, safeSetItem } from './core/dataMigration.js';
import { startAutoIdbMirror } from './core/idbBackup.js';
import { findResumableSessionForTask, loadActiveSession } from './core/studySession.js';
import { esc } from './core/escape.js';
import { initImageLightbox } from './core/lightbox.js';
import {
  BRAND_LOGO_SVG,
  svgIcon,
  titleIconSvg,
  getReadFontSize,
  applyReadFontSize,
  openReadingSettingsModal
} from './core/uiAssets.js';
import { getFocusManager, clearBodyClasses } from './views/focusMode.js';
import { startPresenceHeartbeat } from './core/cloudApi.js';
import {
  isChunkLoadError,
  stripCacheBustParam,
  loadLazyModule,
  forceFreshReload,
  installVitePreloadErrorHandler
} from './core/chunkRecovery.js';
import {
  startAutoCloudSync,
  getSyncStatusSnapshot,
  onSyncStateChange,
  requestPersistentStorage,
  getLocalBackupProgressSummary,
  generateSyncPassphrase,
  bindSyncPassphrase
} from './core/cloudSync.js';
import {
  detectDomainMode,
  shouldAutoOpenNoticeModal,
  markNoticeModalAcked
} from './core/domainNotice.js';
import {
  renderDomainNoticeBanner,
  openDomainNoticeModal
} from './views/domainNoticeUI.js';
import {
  applySkinToDocument,
  loadCosmeticsState,
  getActiveRenderedSkin,
  getSkinMeta,
  getTitleMeta,
  onSkinChange,
  equipSkin,
  cancelSkinPreview
} from './core/skinsAndTitles.js';
import {
  startMotivationEngine,
  onMotivationSnapshot,
  onStudyCheer,
  onStudyCheckinRequired,
  getCachedMotivationSnapshot,
  sendStudyCheer,
  updateMotivationProfile,
  reconcileReportedLedgerAfterSync
} from './core/motivationApi.js';
import {
  renderBeaconBar,
  openMotivationModal,
  showAmbientCheerToast
} from './views/motivationBeacon.js';
import {
  initPwaInstallCapture,
  getPwaInstallState,
  onPwaInstallStateChange
} from './core/pwaInstall.js';
import { initNativeAppRuntime, isNativeClient } from './core/nativeApp.js';
import { startClientUpdates } from './core/nativeUpdates.js';
import { openPwaInstallModal } from './views/pwaInstallUI.js';
import {
  getLatestAnnouncement,
  hasUnreadAnnouncement,
  shouldAutoOpenAnnouncementModal
} from './core/announcements.js';
import { openAnnouncementsModal } from './views/announcementsUI.js';
import {
  getTotalUnreadGroupMessages,
  fetchJoinedGroupsSummaries,
  loadJoinedGroups
} from './core/studyGroups.js';

// Clean one-time cache-bust query param after chunk recovery reload & guard Vite preload errors
window.dispatchEvent(new Event('feh:boot'));
stripCacheBustParam();
installVitePreloadErrorHandler();

// Run idempotent v1/v2 -> v3 storage migration before any view reads localStorage
migrateAllStorageIfNeeded();

let triggerAutoOfflineSync = () => {};

function loadLastCollegeId() {
  try {
    const v = safeGetItem(LAST_COLLEGE_KEY);
    if (v && getCollegeMeta(v)) return v;
  } catch {
    // ignore
  }
  return null;
}

function saveLastCollegeId(id) {
  if (!id) return;
  if (safeGetItem(LAST_COLLEGE_KEY) === id) return;
  safeSetItem(LAST_COLLEGE_KEY, id);
}

const root = document.getElementById('root');
const navEl = document.getElementById('nav');
const globalNavEl = document.getElementById('globalNav');
const mobileBottomNavEl = document.getElementById('mobileBottomNav');
const backHubBtn = document.getElementById('backHubBtn');
const brandLink = document.getElementById('brandLink');
const brandIcon = document.getElementById('brandIcon');
const brandTitle = document.getElementById('brandTitle');
const calcToggleBtn = document.getElementById('calcToggleBtn');
const calcEdgeTab = document.getElementById('calcEdgeTab');
const readSettingsBtn = document.getElementById('readSettingsBtn');
const syncStatusBtn = document.getElementById('syncStatusBtn');
const installAppBtn = document.getElementById('installAppBtn');
const groupsNavBtn = document.getElementById('groupsNavBtn');
const announcementsBtn = document.getElementById('announcementsBtn');
const identityBtn = document.getElementById('identityBtn');
const onlineBadge = document.getElementById('onlineBadge');
const netStatus = document.getElementById('netStatus');
const domainNoticeHost = document.getElementById('domainNoticeHost');
const backupNudgeHost = document.getElementById('backupNudgeHost');
const beaconBarHost = document.getElementById('beaconBarHost');
const noticeEl = document.getElementById('notice');

const BACKUP_NUDGE_DISMISS_KEY = 'feh-sync-nudge-dismissed-v1';
const BACKUP_NUDGE_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

const COLOR_MODES = [
  { id: 'light', label: '明亮纸面' },
  { id: 'warm', label: '暖纸护眼' },
  { id: 'dark', label: '夜间星空' }
];

const COLLEGE_TABS = [
  { id: 'today', label: '今日学习', icon: 'home' },
  { id: 'courses', label: '本院课程', icon: 'book' },
  { id: 'review', label: '复习中心', icon: 'mark' },
  { id: 'stats', label: '学习统计', icon: 'chart' },
  { id: 'achievements', label: '自律与成就', icon: 'shield' },
  { id: 'settings', label: '设置与同步', icon: 'settings' }
];

function syncAppearanceBtnUi() {
  if (!readSettingsBtn) return;
  const activeSkinId = getActiveRenderedSkin();
  const isCustomSkin = Boolean(activeSkinId && activeSkinId !== 'default');
  const isDark = document.documentElement.dataset.colorMode === 'dark';
  const curMode = getColorMode();
  const modeInfo = COLOR_MODES.find((m) => m.id === curMode) || COLOR_MODES[0];
  const tip = isCustomSkin
    ? `外观主题与字号（当前皮肤：${getSkinMeta(activeSkinId).name}）`
    : `外观主题与字号（当前：${modeInfo.label}）`;
  readSettingsBtn.innerHTML = svgIcon('type');
  readSettingsBtn.setAttribute('title', tip);
  readSettingsBtn.setAttribute('aria-label', tip);
  readSettingsBtn.classList.toggle('isActive', isDark || isCustomSkin);
}

function applyColorMode(mode) {
  const safe = COLOR_MODES.some((m) => m.id === mode) ? mode : 'light';
  document.documentElement.dataset.colorMode = safe;
  document.documentElement.dataset.theme = safe;
  const themeColor = safe === 'dark' ? '#151829' : safe === 'warm' ? '#f7f4ec' : '#f7f8fc';
  const meta = document.getElementById('themeColorMeta');
  if (meta) meta.setAttribute('content', themeColor);
  syncAppearanceBtnUi();
}

// Initialize brand logo, reading typography size, and theme mode
if (brandIcon) brandIcon.innerHTML = BRAND_LOGO_SVG;
if (calcToggleBtn) calcToggleBtn.innerHTML = svgIcon('calculator');
if (calcEdgeTab) {
  calcEdgeTab.innerHTML = `${svgIcon('calculator', false, 'ic-sm')}<span class="scEdgeLabel">计算器</span>`;
}
function refreshGroupsNavBtn() {
  if (!groupsNavBtn) return;
  const unread = getTotalUnreadGroupMessages();
  groupsNavBtn.innerHTML = `${svgIcon('users', false, 'ic-sm')}<span class="headerPillLabel">学习群</span>${
    unread > 0 ? `<span class="sgUnreadDot" aria-label="${unread} 条未读消息">${unread > 99 ? '99+' : unread}</span>` : ''
  }`;
}
refreshGroupsNavBtn();
window.addEventListener('feh:groups-unread-updated', refreshGroupsNavBtn);
setTimeout(() => {
  if (loadJoinedGroups().length > 0 && parseRoute().view !== 'groups') {
    fetchJoinedGroupsSummaries().then(refreshGroupsNavBtn).catch(() => {});
  }
}, 3500);
applyReadFontSize(getReadFontSize());
applyColorMode(getColorMode());
applySkinToDocument();
syncAppearanceBtnUi();

function syncGlobalNavOverflowCue() {
  if (!globalNavEl || globalNavEl.hidden) return;
  const maxScroll = Math.max(0, globalNavEl.scrollWidth - globalNavEl.clientWidth);
  globalNavEl.classList.toggle('hasOverflowLeft', globalNavEl.scrollLeft > 4);
  globalNavEl.classList.toggle('hasOverflowRight', maxScroll - globalNavEl.scrollLeft > 4);
}

if (globalNavEl) {
  globalNavEl.addEventListener(
    'wheel',
    (e) => {
      if (globalNavEl.scrollWidth <= globalNavEl.clientWidth) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        globalNavEl.scrollLeft += e.deltaY;
      }
    },
    { passive: false }
  );
  globalNavEl.addEventListener('scroll', syncGlobalNavOverflowCue, { passive: true });
  window.addEventListener('resize', syncGlobalNavOverflowCue, { passive: true });
}

let sciCalcBusy = false;
function syncSciCalcLauncherState(open) {
  const isOpen = Boolean(open);
  calcToggleBtn?.classList.toggle('isActive', isOpen);
  calcToggleBtn?.setAttribute('aria-expanded', String(isOpen));
  calcEdgeTab?.classList.toggle('isActive', isOpen);
  calcEdgeTab?.setAttribute('aria-expanded', String(isOpen));
  document.body?.classList?.toggle('scicalc-open', isOpen);
}

function toggleSciCalc() {
  if (sciCalcBusy) return;
  sciCalcBusy = true;
  loadLazyModule(() => import('./views/scicalcDrawer.js'))
    .then(({ getSciCalcDrawer }) => {
      const drawer = getSciCalcDrawer({
        onOpenChange: syncSciCalcLauncherState,
        onNotify: notify
      });
      drawer.toggle();
    })
    .catch((err) => {
      notify(err?.message ? `计算器加载失败：${err.message}` : '计算器加载失败，请重试');
    })
    .finally(() => {
      sciCalcBusy = false;
    });
}

calcToggleBtn?.addEventListener('click', toggleSciCalc);
calcEdgeTab?.addEventListener('click', toggleSciCalc);

document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || !e.shiftKey) return;
  if (e.key !== 'K' && e.key !== 'k') return;
  if (document.querySelector('dialog[open]')) return;
  const active = document.activeElement;
  if (active && (['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName) || active.isContentEditable)) {
    return;
  }
  e.preventDefault();
  toggleSciCalc();
});

groupsNavBtn?.addEventListener('click', () => {
  location.hash = '#/groups';
});

let hasPendingSwUpdate = false;

initNativeAppRuntime();
startClientUpdates();
initPwaInstallCapture();

function refreshInstallAppBtn() {
  if (!installAppBtn) return;
  const st = getPwaInstallState();
  if (st.standalone || isNativeClient()) {
    installAppBtn.hidden = true;
    return;
  }
  installAppBtn.hidden = false;
  const label = '客户端';
  installAppBtn.innerHTML = `${svgIcon('download', false, 'ic-sm')}<span class="installAppLabel">${esc(label)}</span>`;
  installAppBtn.setAttribute(
    'title',
    '下载 Windows / macOS / Android 独立客户端，或安装到主屏幕'
  );
}

function openPwaInstallCenter() {
  openPwaInstallModal({
    onNotify: notify,
    onInstalled: () => refreshInstallAppBtn()
  });
}

installAppBtn?.addEventListener('click', openPwaInstallCenter);
onPwaInstallStateChange(() => refreshInstallAppBtn());
refreshInstallAppBtn();

function refreshAnnouncementsBtn() {
  const unread = hasUnreadAnnouncement() || hasPendingSwUpdate;
  const latest = getLatestAnnouncement();
  if (announcementsBtn) {
    announcementsBtn.innerHTML = `${svgIcon('bell')}${unread ? '<span class="annUnreadDot" aria-hidden="true"></span>' : ''}`;
    announcementsBtn.setAttribute(
      'title',
      unread && latest
        ? `有新更新公告（${latest.version}）：${latest.title}`
        : '查看版本更新公告与快捷操作'
    );
    announcementsBtn.classList.toggle('isActive', unread);
  }
  const mobMoreDot = mobileBottomNavEl?.querySelector('#mobMoreUnreadDot');
  if (mobMoreDot) mobMoreDot.hidden = !unread;
}

async function executeAnnouncementAction(action) {
  if (!action || typeof action !== 'object') return;
  switch (action.type) {
    case 'install_pwa':
      openPwaInstallCenter();
      break;
    case 'reload_latest': {
      const nextUrl = new URL(location.href);
      nextUrl.searchParams.set('_v', String(Date.now()));
      location.replace(nextUrl.toString());
      break;
    }
    case 'navigate':
      if (action.target) location.hash = action.target;
      break;
    case 'open_scicalc':
      toggleSciCalc();
      break;
    case 'open_sync':
      openSync(activeSubjectId);
      break;
    case 'open_domain_notice':
      openDomainNoticeCenter();
      break;
    case 'precache_offline':
      try {
        notify('正在后台更新全站离线资源包…');
        const { precacheAllResources } = await loadLazyModule(() => import('./core/offlineCache.js'));
        const res = await precacheAllResources();
        notify(`✓ 离线资源包已更新（共缓存 ${res.cached} 项）`);
      } catch (err) {
        notify(err?.message ? `离线包更新失败：${err.message}` : '离线包更新失败，请稍后重试');
      }
      break;
    default:
      break;
  }
}

function openAnnouncementsCenter() {
  openAnnouncementsModal({
    hasPendingSwUpdate,
    onAction: executeAnnouncementAction,
    onMarkedRead: () => refreshAnnouncementsBtn()
  });
}

announcementsBtn?.addEventListener('click', openAnnouncementsCenter);
refreshAnnouncementsBtn();

function refreshSyncStatusBtn() {
  if (!syncStatusBtn) return;
  const st = getSyncStatusSnapshot();
  const route = parseRoute();
  if (!st.hasCloudApi || route.view === 'admin') {
    syncStatusBtn.hidden = true;
    return;
  }
  syncStatusBtn.hidden = false;
  syncStatusBtn.classList.remove('isSynced', 'isSyncing', 'isDirty', 'isUnbound', 'isError');

  let cls = 'isUnbound';
  let label = '未云备份';
  let title = '当前仅存本机，切换域名或清缓存可能丢失数据；点击开启免费加密云同步';

  if (st.syncing) {
    cls = 'isSyncing';
    label = '同步中…';
    title = '正在加密同步学习进度与学习群';
  } else if (!st.enabled) {
    cls = 'isUnbound';
    label = '未云备份';
  } else if (st.lastError) {
    cls = 'isError';
    label = '同步重试';
    title = `上次云同步失败：${st.lastError}（点击查看或手动重试）`;
  } else if (st.dirty) {
    cls = 'isDirty';
    label = '待同步';
    title = '本地有最新改动，将在几秒内自动加密上传云端（离开页面也会自动保存）';
  } else {
    cls = 'isSynced';
    label = '已同步';
    const timeTip = st.lastSyncAt ? `上次同步：${new Date(st.lastSyncAt).toLocaleTimeString()}` : '已开启自动云同步';
    title = `${timeTip}（点击管理跨设备同步与备份）`;
  }

  syncStatusBtn.classList.add(cls);
  syncStatusBtn.setAttribute('title', title);
  syncStatusBtn.setAttribute('aria-label', `云同步状态：${label}`);
  if (cls === 'isSynced') {
    syncStatusBtn.innerHTML = `${svgIcon('cloud', false, 'ic-sm')}<span class="syncStatusDot" aria-hidden="true"></span><span class="syncStatusLabel srOnly">${esc(label)}</span>`;
  } else {
    syncStatusBtn.innerHTML = `<span class="syncStatusDot" aria-hidden="true"></span><span class="syncStatusLabel">${esc(label)}</span>`;
  }
}

syncStatusBtn?.addEventListener('click', () => {
  openSync(activeSubjectId);
});

function refreshDomainNoticeBanner(routeView = parseRoute().view) {
  if (!domainNoticeHost) return false;
  const { visible } = renderDomainNoticeBanner(domainNoticeHost, {
    routeView,
    onOpenSync: (opts = {}) => openSync(activeSubjectId, opts),
    onNotify: notify,
    onStateChanged: () => refreshBackupNudgeBanner()
  });
  return visible;
}

function openDomainNoticeCenter(opts = {}) {
  openDomainNoticeModal({
    onOpenSync: (syncOpts = {}) => openSync(activeSubjectId, syncOpts),
    onNotify: notify,
    onStateChanged: () => {
      refreshDomainNoticeBanner();
      refreshBackupNudgeBanner();
    },
    ...opts
  });
}

let oneClickBackupBusy = false;
function refreshBackupNudgeBanner() {
  if (!backupNudgeHost) return;
  if (domainNoticeHost && !domainNoticeHost.hidden) {
    backupNudgeHost.hidden = true;
    return;
  }
  const route = parseRoute();
  if (route.view === 'admin' || route.view === 'sync') {
    backupNudgeHost.hidden = true;
    return;
  }
  const st = getSyncStatusSnapshot();
  if (!st.hasCloudApi || st.enabled) {
    backupNudgeHost.hidden = true;
    backupNudgeHost.innerHTML = '';
    return;
  }
  const dismissedAt = Number(safeGetItem(BACKUP_NUDGE_DISMISS_KEY) || 0);
  if (dismissedAt && Date.now() - dismissedAt < BACKUP_NUDGE_COOLDOWN_MS) {
    backupNudgeHost.hidden = true;
    return;
  }
  const prog = getLocalBackupProgressSummary();
  if (!prog.hasMeaningfulProgress) {
    backupNudgeHost.hidden = true;
    return;
  }

  const parts = [];
  if (prog.answeredQuestions > 0) parts.push(`已累计作答 ${prog.answeredQuestions} 题`);
  if (prog.joinedGroups > 0) parts.push(`加入 ${prog.joinedGroups} 个私密学习群`);

  backupNudgeHost.hidden = false;
  backupNudgeHost.innerHTML = `
    <div class="backupNudgeBar" role="region" aria-label="云同步防丢失提醒">
      <div class="backupNudgeText">
        ${svgIcon('cloud')}
        <span>你${esc(parts.join('、'))}，当前仅存在本机浏览器。开启免费端到端加密云同步，换设备或清缓存永不丢失。</span>
      </div>
      <div class="backupNudgeActions">
        <button type="button" class="miniBtn primary" id="btnOneClickCloudBackup" ${oneClickBackupBusy ? 'disabled' : ''}>${
          oneClickBackupBusy ? '正在生成口令并备份…' : '一键开启云备份'
        }</button>
        <button type="button" class="miniBtn" id="btnDismissBackupNudge">7天内不再提醒</button>
      </div>
    </div>
  `;

  backupNudgeHost.querySelector('#btnOneClickCloudBackup')?.addEventListener('click', async () => {
    if (oneClickBackupBusy) return;
    oneClickBackupBusy = true;
    refreshBackupNudgeBanner();
    try {
      const key = generateSyncPassphrase();
      const res = await bindSyncPassphrase(key);
      if (res.ok) {
        notify('已一键开启加密云同步并完成首次备份，请保存你的同步口令！');
        refreshSyncStatusBtn();
        refreshBackupNudgeBanner();
        openSync(activeSubjectId);
      } else {
        notify(res.error || '云同步开启失败，请稍后重试');
      }
    } finally {
      oneClickBackupBusy = false;
      refreshBackupNudgeBanner();
    }
  });

  backupNudgeHost.querySelector('#btnDismissBackupNudge')?.addEventListener('click', () => {
    safeSetItem(BACKUP_NUDGE_DISMISS_KEY, String(Date.now()));
    backupNudgeHost.hidden = true;
  });
}

refreshSyncStatusBtn();
onSyncStateChange(() => {
  refreshSyncStatusBtn();
  refreshBackupNudgeBanner();
});
window.addEventListener('feh-storage-mutated', () => {
  refreshBackupNudgeBanner();
});

function resetSkinToBaseColorMode(nextMode) {
  const curSkin = getActiveRenderedSkin();
  const prevSkinName = curSkin && curSkin !== 'default' ? getSkinMeta(curSkin).name : '';
  cancelSkinPreview({ restore: false });
  if (loadCosmeticsState().equippedSkin && loadCosmeticsState().equippedSkin !== 'default') {
    equipSkin('default');
    updateMotivationProfile({ equipped_skin: 'default' }).catch(() => {});
  }
  const safe = setColorMode(nextMode);
  applyColorMode(safe);
  return { mode: safe, exitedSkinName: prevSkinName };
}

function openAppearanceCenter() {
  const activeSkinId = getActiveRenderedSkin();
  const activeSkin = activeSkinId && activeSkinId !== 'default' ? getSkinMeta(activeSkinId) : null;
  openReadingSettingsModal({
    activeSkin,
    onColorModeChange: (next) => {
      const { mode, exitedSkinName } = resetSkinToBaseColorMode(next);
      const info = COLOR_MODES.find((m) => m.id === mode);
      notify(
        exitedSkinName
          ? `已退回默认外观并切换至${info?.label || mode}`
          : `已切换至${info?.label || mode}`
      );
    },
    onFontSizeChange: (px) => {
      const sel = document.getElementById('selSgReadSize');
      if (sel) sel.value = String(px);
      notify(`题目与精读字号已调整为 ${px} px`);
    },
    onOpenWardrobe: openWardrobeView
  });
}

readSettingsBtn?.addEventListener('click', openAppearanceCenter);

function openWardrobeView() {
  const profile = loadUserProfile();
  const colId = activeCollegeId || profile.collegeId || loadLastCollegeId() || COLLEGES[0]?.id;
  if (colId) {
    openCollege(colId, 'achievements');
    setTimeout(() => {
      document.getElementById('wardrobeSkinsSection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 220);
  }
}

function refreshBeaconBar(snap = getCachedMotivationSnapshot()) {
  if (!beaconBarHost) return;
  const route = parseRoute();
  const curSubjectId = route.view === 'subject' ? route.subjectId : '';
  const curSubjectName = curSubjectId ? getSubjectMeta(curSubjectId)?.shortName || '' : '';
  renderBeaconBar(beaconBarHost, {
    snapshot: snap,
    subjectId: curSubjectId,
    subjectName: curSubjectName,
    routeView: route.view,
    onOpenModal: (initialTab = 'board') => {
      openMotivationModal({
        initialTab,
        snapshot: getCachedMotivationSnapshot(),
        subjectId: curSubjectId,
        onOpenWardrobe: openWardrobeView,
        onNotify: notify,
        onSnapshotUpdated: (nextSnap) => refreshBeaconBar(nextSnap)
      });
    },
    onOpenWardrobe: openWardrobeView,
    onSendCheer: async (kind = 'spark') => {
      const res = await sendStudyCheer({ subjectId: curSubjectId, kind });
      notify(res.ok ? '已向正在自习的同学送出一束加油微光' : res.error || '送出微光失败');
    }
  });
}

function refreshIdentityBtn() {
  if (!identityBtn) return;
  const profile = loadUserProfile();
  const hasId = hasUserProfile(profile);
  const cos = loadCosmeticsState();
  const titleMeta = getTitleMeta(cos.equippedTitle);
  const titleBadge = titleMeta
    ? `<span class="headerTitleTag" title="佩戴称号：${esc(titleMeta.name)}">${titleIconSvg(titleMeta.id, 'ic-xs')}<span class="headerTitleText">${esc(titleMeta.name)}</span></span>`
    : '';
  const label = hasId ? formatProfileShort(profile) : activeCollegeId ? getCollegeMeta(activeCollegeId)?.shortName || '选择身份' : '选择身份';
  identityBtn.innerHTML = `<span class="identityBubble">${svgIcon('hat')}</span>${titleBadge}<span class="identityText">${esc(label)}</span>${svgIcon('down')}`;
  identityBtn.classList.toggle('hasProfile', hasId);
  identityBtn.setAttribute('aria-label', `身份与工作区：${label}`);
}

onSkinChange(() => {
  syncAppearanceBtnUi();
  refreshIdentityBtn();
  refreshBeaconBar();
});

async function triggerIdentityModal() {
  try {
    const { openIdentityModal } = await loadLazyModule(() => import('./views/identityModal.js'));
    openIdentityModal({
      onSaved: (profile) => {
        refreshIdentityBtn();
        refreshSyncStatusBtn();
        triggerAutoOfflineSync(2000, false);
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
  } catch (err) {
    notify(isChunkLoadError(err) ? '站点已更新，请刷新页面后再打开身份设置' : '身份设置模块加载失败，请检查网络后重试');
  }
}

function openWorkspaceMenuModal() {
  const existing = document.getElementById('workspaceMenuDialog');
  if (existing) existing.remove();

  const profile = loadUserProfile();
  const hasId = hasUserProfile(profile);
  const currentColId = activeCollegeId || profile.collegeId || COLLEGES[0]?.id;
  const currentCol = getCollegeMeta(currentColId);

  const dlg = document.createElement('dialog');
  dlg.id = 'workspaceMenuDialog';
  dlg.className = 'cleanDialog';

  dlg.innerHTML = `
    <div class="between" style="margin-bottom:14px">
      <h2 style="margin:0;font-size:20px">身份与学习空间</h2>
      <button type="button" class="iconBtn" id="wmCloseBtn" aria-label="关闭">${svgIcon('close')}</button>
    </div>

    <div class="wmIdentityCard">
      <div class="wmIdentityTop">
        <span class="identityBubble lg">${svgIcon('hat')}</span>
        <div>
          <strong>${hasId ? esc(formatProfileFull(profile)) : '尚未绑定年级与专业'}</strong>
          <small class="muted">${
            hasId
              ? '自动匹配本专业必修与通用课，并隔离每日计划'
              : '绑定后可过滤无关专业课程，生成专属每日学习计划'
          }</small>
        </div>
      </div>
      <button type="button" class="primary" id="wmEditIdentity" style="width:100%;margin-top:12px">${
        hasId ? '修改年级 / 学院 / 专业' : '选择我的年级与专业'
      }</button>
    </div>

    <div class="wmSection">
      <div class="wmSectionLabel">切换学院空间</div>
      <div class="wmList">
        ${COLLEGES.map((c) => {
          const cnt = getSubjectsByCollege(c.id).length;
          const isCur = c.id === currentColId;
          return `<button type="button" class="wmRowBtn ${isCur ? 'isCurrent' : ''}" data-wm-college="${esc(c.id)}">
            <span><strong>${esc(c.name)}</strong><small class="muted">${cnt} 门课程 · 大二上</small></span>
            ${isCur ? '<span class="tag">当前</span>' : svgIcon('next')}
          </button>`;
        }).join('')}
        <button type="button" class="wmRowBtn" id="wmPortalBtn">
          <span><strong>返回学院入口大厅</strong><small class="muted">总览全站学院与共建说明</small></span>
          ${svgIcon('next')}
        </button>
      </div>
    </div>

    <div class="wmSection">
      <div class="wmSectionLabel">同步与快捷工具</div>
      <div class="wmList">
        <button type="button" class="wmRowBtn" id="wmGroupsBtn">
          <span class="row" style="gap:10px">${svgIcon('users')}<span><strong>私密学习群</strong><small class="muted">邀请码建群 · 互甩错题卡片与错题单</small></span></span>
          ${svgIcon('next')}
        </button>
        <button type="button" class="wmRowBtn" id="wmSyncBtn">
          <span class="row" style="gap:10px">${svgIcon('sync')}<span><strong>跨设备进度同步</strong><small class="muted">云端自动同步 · 6 位短码 · 离线备份</small></span></span>
          ${svgIcon('next')}
        </button>
        <button type="button" class="wmRowBtn" id="wmAppearanceBtn">
          <span class="row" style="gap:10px">${svgIcon('palette')}<span><strong>外观主题与阅读字号</strong><small class="muted">明亮 / 暖纸 / 夜间 · 专属皮肤与字号</small></span></span>
          ${svgIcon('next')}
        </button>
        <button type="button" class="wmRowBtn" id="wmCalcBtn">
          <span class="row" style="gap:10px">${svgIcon('calculator')}<span><strong>科学计算器</strong><small class="muted">卡西欧 fx-991CN X 侧边抽屉 (Shift+K)</small></span></span>
          ${svgIcon('next')}
        </button>
        <button type="button" class="wmRowBtn" id="wmAnnouncementsBtn">
          <span class="row" style="gap:10px">${svgIcon('bell')}<span><strong>版本更新公告</strong><small class="muted">${
            hasUnreadAnnouncement() || hasPendingSwUpdate ? '有新版本公告与快捷操作待查看' : '查看近期功能更新与快捷操作'
          }</small></span></span>
          ${hasUnreadAnnouncement() || hasPendingSwUpdate ? '<span class="tag">新</span>' : svgIcon('next')}
        </button>
        ${
          !(getPwaInstallState().standalone || isNativeClient())
            ? `<button type="button" class="wmRowBtn" id="wmInstallAppBtn">
                <span class="row" style="gap:10px">${svgIcon('download')}<span><strong>下载独立客户端</strong><small class="muted">Windows / macOS / Android 客户端直连下载</small></span></span>
                ${svgIcon('next')}
              </button>`
            : ''
        }
        <button type="button" class="wmRowBtn" id="wmDomainNoticeBtn">
          <span class="row" style="gap:10px">${svgIcon('flag')}<span><strong>域名升级公告与记录迁移</strong><small class="muted">查看 20268686.xyz 新域名说明、复制群通知或迁回旧站记录</small></span></span>
          ${svgIcon('next')}
        </button>
        ${
          currentCol
            ? `<button type="button" class="wmRowBtn" id="wmSettingsBtn">
                <span class="row" style="gap:10px">${svgIcon('settings')}<span><strong>设置与离线缓存</strong><small class="muted">考试日期、主题、离线包与存储健康</small></span></span>
                ${svgIcon('next')}
              </button>`
            : ''
        }
      </div>
    </div>
  `;

  dlg.querySelector('#wmCloseBtn')?.addEventListener('click', () => dlg.close());
  dlg.querySelector('#wmEditIdentity')?.addEventListener('click', () => {
    dlg.close();
    triggerIdentityModal();
  });
  dlg.querySelectorAll('[data-wm-college]').forEach((b) => {
    b.addEventListener('click', () => {
      const cid = b.dataset.wmCollege;
      dlg.close();
      openCollege(cid, 'today');
    });
  });
  dlg.querySelector('#wmPortalBtn')?.addEventListener('click', () => {
    dlg.close();
    location.hash = '#/';
  });
  dlg.querySelector('#wmGroupsBtn')?.addEventListener('click', () => {
    dlg.close();
    location.hash = '#/groups';
  });
  dlg.querySelector('#wmSyncBtn')?.addEventListener('click', () => {
    dlg.close();
    openSync(activeSubjectId);
  });
  dlg.querySelector('#wmAppearanceBtn')?.addEventListener('click', () => {
    dlg.close();
    openAppearanceCenter();
  });
  dlg.querySelector('#wmCalcBtn')?.addEventListener('click', () => {
    dlg.close();
    toggleSciCalc();
  });
  dlg.querySelector('#wmAnnouncementsBtn')?.addEventListener('click', () => {
    dlg.close();
    openAnnouncementsCenter();
  });
  dlg.querySelector('#wmInstallAppBtn')?.addEventListener('click', () => {
    dlg.close();
    openPwaInstallCenter();
  });
  dlg.querySelector('#wmDomainNoticeBtn')?.addEventListener('click', () => {
    dlg.close();
    openDomainNoticeCenter();
  });
  dlg.querySelector('#wmSettingsBtn')?.addEventListener('click', () => {
    dlg.close();
    if (currentCol) openCollege(currentCol.id, 'settings');
  });
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
  dlg.addEventListener('close', () => dlg.remove());

  document.body.append(dlg);
  dlg.showModal();
}

function openMobileMoreSheet(collegeId, activeTabId) {
  const existing = document.getElementById('mobileMoreDialog');
  if (existing) existing.remove();

  const dlg = document.createElement('dialog');
  dlg.id = 'mobileMoreDialog';
  dlg.className = 'cleanDialog mobileSheetDialog';

  const moreItems = [
    { id: 'stats', label: '学习统计', desc: '有效时长、独立正确率与每周复盘', icon: 'chart' },
    { id: 'achievements', label: '自律与成就', desc: '自律挑战、热力图与真实成就墙', icon: 'shield' },
    { id: 'settings', label: '设置与同步', desc: '考试日期、外观、跨设备同步与离线包', icon: 'settings' }
  ];

  const unreadAnn = hasUnreadAnnouncement() || hasPendingSwUpdate;
  const showInstallItem = !(getPwaInstallState().standalone || isNativeClient());

  dlg.innerHTML = `
    <div class="between" style="margin-bottom:12px">
      <h2 style="margin:0;font-size:19px">更多学习模块</h2>
      <button type="button" class="iconBtn" id="mmCloseBtn" aria-label="关闭">${svgIcon('close')}</button>
    </div>
    <div class="wmList">
      ${moreItems
        .map(
          (item) => `<button type="button" class="wmRowBtn ${activeTabId === item.id ? 'isCurrent' : ''}" data-mm-tab="${esc(item.id)}">
            <span class="row" style="gap:10px">${svgIcon(item.icon)}<span><strong>${esc(item.label)}</strong><small class="muted">${esc(item.desc)}</small></span></span>
            ${svgIcon('next')}
          </button>`
        )
        .join('')}
      <button type="button" class="wmRowBtn" id="mmCalcBtn">
        <span class="row" style="gap:10px">${svgIcon('calculator')}<span><strong>科学计算器</strong><small class="muted">卡西欧 fx-991CN X 科学计算器抽屉</small></span></span>
        ${svgIcon('next')}
      </button>
      <button type="button" class="wmRowBtn" id="mmAnnouncementsBtn">
        <span class="row" style="gap:10px">${svgIcon('bell')}<span><strong>版本更新公告</strong><small class="muted">${
          unreadAnn ? '有新版本公告与快捷操作待查看' : '查看近期版本功能与更新说明'
        }</small></span></span>
        ${unreadAnn ? '<span class="tag">新</span>' : svgIcon('next')}
      </button>
      ${
        showInstallItem
          ? `<button type="button" class="wmRowBtn" id="mmInstallAppBtn">
              <span class="row" style="gap:10px">${svgIcon('download')}<span><strong>下载独立客户端</strong><small class="muted">Android / Windows / macOS 客户端与主屏幕安装</small></span></span>
              ${svgIcon('next')}
            </button>`
          : ''
      }
      <button type="button" class="wmRowBtn" id="mmSyncBtn">
        <span class="row" style="gap:10px">${svgIcon('sync')}<span><strong>跨设备进度同步</strong><small class="muted">云端自动同步 · 6 位短码 · 离线备份</small></span></span>
        ${svgIcon('next')}
      </button>
      <button type="button" class="wmRowBtn" id="mmDomainNoticeBtn">
        <span class="row" style="gap:10px">${svgIcon('flag')}<span><strong>域名升级公告与迁移</strong><small class="muted">查看 20268686.xyz 公告与旧站记录迁回</small></span></span>
        ${svgIcon('next')}
      </button>
      <button type="button" class="wmRowBtn" id="mmWorkspaceBtn">
        <span class="row" style="gap:10px">${svgIcon('hat')}<span><strong>切换学院与学生身份</strong><small class="muted">调整年级、学院与专业</small></span></span>
        ${svgIcon('next')}
      </button>
    </div>
  `;

  dlg.querySelector('#mmCloseBtn')?.addEventListener('click', () => dlg.close());
  dlg.querySelectorAll('[data-mm-tab]').forEach((b) => {
    b.addEventListener('click', () => {
      const targetTab = b.dataset.mmTab;
      dlg.close();
      openCollege(collegeId, targetTab);
    });
  });
  dlg.querySelector('#mmCalcBtn')?.addEventListener('click', () => {
    dlg.close();
    toggleSciCalc();
  });
  dlg.querySelector('#mmAnnouncementsBtn')?.addEventListener('click', () => {
    dlg.close();
    openAnnouncementsCenter();
  });
  dlg.querySelector('#mmInstallAppBtn')?.addEventListener('click', () => {
    dlg.close();
    openPwaInstallCenter();
  });
  dlg.querySelector('#mmSyncBtn')?.addEventListener('click', () => {
    dlg.close();
    openSync(null);
  });
  dlg.querySelector('#mmDomainNoticeBtn')?.addEventListener('click', () => {
    dlg.close();
    openDomainNoticeCenter();
  });
  dlg.querySelector('#mmWorkspaceBtn')?.addEventListener('click', () => {
    dlg.close();
    openWorkspaceMenuModal();
  });
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
  dlg.addEventListener('close', () => dlg.remove());

  document.body.append(dlg);
  dlg.showModal();
}

const dataCache = new Map();
const metaDataCache = new Map();
let inflightMetaFetch = null;
const SUBJECTS_META_URL = './data/subjects-meta.json';
let activeController = null;
let activeGroupHandle = null;
let activeSubjectId = null;
let activeCollegeId = loadLastCollegeId();
let pendingLaunch = null;
let toastTimer = null;
let lastNavHash = location.hash || '#/';

refreshIdentityBtn();
identityBtn?.addEventListener('click', openWorkspaceMenuModal);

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
  document.body.classList.remove('in-practice-view', 'in-exam-view', 'has-scratchpad-split', 'scratchpad-fullscreen');
  if (activeController) {
    activeController.destroy();
    activeController = null;
  }
  if (activeGroupHandle) {
    activeGroupHandle.destroy();
    activeGroupHandle = null;
  }
}

const failedLoadIds = new Set();
const inflightSubjectFetches = new Map();

async function fetchSubjectData(meta, { forceRetry = false } = {}) {
  if (!forceRetry && dataCache.has(meta.id)) return dataCache.get(meta.id);
  if (!forceRetry && inflightSubjectFetches.has(meta.id)) {
    return inflightSubjectFetches.get(meta.id);
  }
  const task = (async () => {
    const res = await fetch(meta.dataUrl, forceRetry ? { cache: 'no-cache' } : undefined);
    if (!res.ok) {
      failedLoadIds.add(meta.id);
      throw new Error(`加载科目数据失败（HTTP ${res.status}）`);
    }
    const json = await res.json();
    failedLoadIds.delete(meta.id);
    dataCache.set(meta.id, json);
    return json;
  })();
  inflightSubjectFetches.set(meta.id, task);
  try {
    return await task;
  } finally {
    if (inflightSubjectFetches.get(meta.id) === task) {
      inflightSubjectFetches.delete(meta.id);
    }
  }
}

async function fetchSubjectsMeta({ forceRetry = false } = {}) {
  if (!forceRetry && metaDataCache.size >= SUBJECTS.length) {
    return metaDataCache;
  }
  if (!forceRetry && inflightMetaFetch) {
    return inflightMetaFetch;
  }
  const task = (async () => {
    const res = await fetch(SUBJECTS_META_URL, forceRetry ? { cache: 'no-cache' } : undefined);
    if (!res.ok) throw new Error(`加载科目轻量索引失败（HTTP ${res.status}）`);
    const json = await res.json();
    const map = json?.subjects && typeof json.subjects === 'object' ? json.subjects : {};
    for (const [sid, entry] of Object.entries(map)) {
      if (entry && Array.isArray(entry.questions)) {
        metaDataCache.set(sid, { ...entry, _isMetaOnly: true });
        failedLoadIds.delete(sid);
      }
    }
    return metaDataCache;
  })();
  inflightMetaFetch = task;
  try {
    return await task;
  } finally {
    if (inflightMetaFetch === task) inflightMetaFetch = null;
  }
}

async function ensureCollegeSubjectsLoaded(collegeId, profile = loadUserProfile(), { forceRetry = false } = {}) {
  const list = collegeId ? getScopedSubjectsForCollege(collegeId, profile) : SUBJECTS;
  await Promise.allSettled(list.map((s) => fetchSubjectData(s, { forceRetry })));
  return Object.fromEntries(list.filter((s) => dataCache.has(s.id)).map((s) => [s.id, dataCache.get(s.id)]));
}

/**
 * Fast hub loader: fetches a single lightweight subjects-meta.json (~20 KB gzipped) instead of
 * blocking on megabytes of full subject question banks. Falls back to full JSON fetch if unavailable.
 */
async function ensureCollegeSubjectsMetaLoaded(collegeId, profile = loadUserProfile(), { forceRetry = false } = {}) {
  const list = collegeId ? getScopedSubjectsForCollege(collegeId, profile) : SUBJECTS;
  const current = getLoadedDataMap(collegeId, profile);
  if (!forceRetry && Object.keys(current).length >= list.length) {
    return current;
  }
  try {
    await fetchSubjectsMeta({ forceRetry });
  } catch {
    // Graceful fallback to legacy per-subject fetch if subjects-meta.json is absent
    return ensureCollegeSubjectsLoaded(collegeId, profile, { forceRetry });
  }
  const missing = list.filter((s) => !dataCache.has(s.id) && !metaDataCache.has(s.id));
  if (missing.length) {
    await Promise.allSettled(missing.map((s) => fetchSubjectData(s, { forceRetry })));
  }
  return getLoadedDataMap(collegeId, profile);
}

function getFailedSubjectIdsForCollege(collegeId, profile = loadUserProfile()) {
  const list = collegeId ? getScopedSubjectsForCollege(collegeId, profile) : SUBJECTS;
  return list.filter((s) => failedLoadIds.has(s.id) && !dataCache.has(s.id) && !metaDataCache.has(s.id)).map((s) => s.id);
}

function getLoadedDataMap(collegeId = null, profile = loadUserProfile()) {
  const list = collegeId ? getScopedSubjectsForCollege(collegeId, profile) : SUBJECTS;
  return Object.fromEntries(
    list
      .filter((s) => dataCache.has(s.id) || metaDataCache.has(s.id))
      .map((s) => [s.id, dataCache.get(s.id) || metaDataCache.get(s.id)])
  );
}

function buildCollegeTheme(college) {
  if (!college?.theme) return HUB_THEME;
  return {
    ...HUB_THEME,
    brand: college.theme.brand,
    brandDark: college.theme.brandDark,
    brandSoft: college.theme.brandSoft,
    brandBorder: college.theme.brandBorder
  };
}

function renderCollegeNav(collegeId, activeTabId) {
  navEl.hidden = true;
  if (globalNavEl) {
    globalNavEl.hidden = false;
    globalNavEl.innerHTML = COLLEGE_TABS.map((t) => {
      const hash = t.id === 'today' ? `#/college/${collegeId}` : `#/college/${collegeId}/${t.id}`;
      const isOn = activeTabId === t.id;
      return `<button type="button" class="${isOn ? 'on' : ''}" ${isOn ? 'aria-current="page"' : ''} data-hub-hash="${esc(
        hash
      )}">${esc(t.label)}</button>`;
    }).join('');
    globalNavEl.querySelectorAll('[data-hub-hash]').forEach((b) => {
      b.addEventListener('click', () => {
        location.hash = b.dataset.hubHash;
      });
    });
    requestAnimationFrame(() => {
      const activeBtn = globalNavEl.querySelector('button.on');
      if (activeBtn && globalNavEl.scrollWidth > globalNavEl.clientWidth) {
        activeBtn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
      syncGlobalNavOverflowCue();
    });
  }

  if (mobileBottomNavEl) {
    const moreActive = ['stats', 'achievements', 'settings'].includes(activeTabId);
    const unreadAnn = hasUnreadAnnouncement() || hasPendingSwUpdate;
    mobileBottomNavEl.hidden = false;
    document.body.classList.add('hasBottomNav');
    mobileBottomNavEl.innerHTML = `
      <button type="button" class="${activeTabId === 'today' ? 'on' : ''}" ${activeTabId === 'today' ? 'aria-current="page"' : ''} data-mob-tab="today">${svgIcon('home')}<span>今日学习</span></button>
      <button type="button" class="${activeTabId === 'courses' ? 'on' : ''}" ${activeTabId === 'courses' ? 'aria-current="page"' : ''} data-mob-tab="courses">${svgIcon('book')}<span>本院课程</span></button>
      <button type="button" class="${activeTabId === 'review' ? 'on' : ''}" ${activeTabId === 'review' ? 'aria-current="page"' : ''} data-mob-tab="review">${svgIcon('mark')}<span>复习中心</span></button>
      <button type="button" class="${moreActive ? 'on' : ''} mobMoreBtn" id="mobMoreTabBtn" aria-haspopup="dialog"><span class="mobMoreIconWrap">${svgIcon('more')}<span class="annUnreadDot" id="mobMoreUnreadDot" aria-hidden="true" ${unreadAnn ? '' : 'hidden'}></span></span><span>更多</span></button>
    `;
    mobileBottomNavEl.querySelectorAll('[data-mob-tab]').forEach((b) => {
      b.addEventListener('click', () => openCollege(collegeId, b.dataset.mobTab));
    });
    mobileBottomNavEl.querySelector('#mobMoreTabBtn')?.addEventListener('click', () => {
      openMobileMoreSheet(collegeId, activeTabId);
    });
  }
}

function hideGlobalCollegeNavs() {
  if (globalNavEl) globalNavEl.hidden = true;
  if (mobileBottomNavEl) mobileBottomNavEl.hidden = true;
  document.body.classList.remove('hasBottomNav');
}

function parseRoute() {
  const hash = location.hash || '#/';
  const [pathPart, queryPart = ''] = hash.split('?');
  const params = new URLSearchParams(queryPart);

  if (/^#\/admin(\/|$)/i.test(pathPart)) return { view: 'admin', params };
  if (/^#\/groups(\/|$)/i.test(pathPart)) return { view: 'groups', params };
  if (/^#\/sync(\/|$)/i.test(pathPart)) return { view: 'sync', params };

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

async function launchQuick5Flow(collegeId = activeCollegeId, opts = {}) {
  const profile = loadUserProfile();
  const scopedList = collegeId ? getScopedSubjectsForCollege(collegeId, profile) : SUBJECTS;
  const [map, { buildQuickStartTask }] = await Promise.all([
    ensureCollegeSubjectsMetaLoaded(collegeId, profile),
    loadLazyModule(() => import('./core/studyPlanner.js'))
  ]);
  const q5 = buildQuickStartTask({
    subjectDataMap: map,
    excludeIds: opts.excludeIds || [],
    allowWrongRetry: Boolean(opts.allowWrongRetry),
    scopeSubjectIds: scopedList.map((s) => s.id)
  });
  if (!q5.queueIds.length) {
    notify(q5.insufficientReason || '暂无可用快速启动题目，请进入任意科目刷题');
    return q5;
  }
  if (q5.insufficientReason) notify(q5.insufficientReason);
  else notify(`5 分钟快速启动：${q5.summary}`);
  openSubjectWithLaunch(q5.subjectId, 'home', {
    queueIds: q5.queueIds,
    mode: 'quick5',
    isQuick5: true,
    taskId: q5.id,
    taskTitle: `5 分钟快速启动 · ${q5.subjectName}`
  });
  return q5;
}

async function launchPlanTaskFlow(task, { collegeId = activeCollegeId, profile = loadUserProfile() } = {}) {
  if (!task) return;
  const scopeId = getPlanScopeId(collegeId, profile);
  const dataMap = getLoadedDataMap(collegeId, profile);
  const { loadSavedDailyPlan } = await loadLazyModule(() => import('./core/studyPlanner.js'));
  const plan = loadSavedDailyPlan(scopeId);

  // Unified resume check (T01): top hero button, task row, resume card, and subject home
  // MUST all restore the exact same valid session & draft instead of rebuilding a shortened queue!
  const matched = findResumableSessionForTask(task, {
    scopeId,
    collegeId,
    majorId: profile?.majorId || '',
    subjectDataMap: dataMap,
    getExamDateFn: getExamDate,
    plan
  });
  if (matched?.session) {
    if (matched.validation?.reason) notify(matched.validation.reason);
    openSubjectWithLaunch(matched.session.subjectId, matched.session.originTab || 'home', {
      resumeSession: matched.session
    });
    return;
  }

  // If another different task has an active draft, let student know it was preserved in stash
  const prevActive = loadActiveSession();
  if (prevActive && prevActive.taskId && prevActive.taskId !== task.id && !prevActive.isQuick5) {
    notify('原任务的暂存草稿已自动保留，随时可返回继续');
  }

  const doneSet = new Set(task.completedIds || []);

  if (task.stage === 'retention' && Array.isArray(task.queueItems) && task.queueItems.length) {
    const pendingItems = task.queueItems.filter((x) => !doneSet.has(`${x.subjectId}:${x.itemId}`));
    const pool = pendingItems.length ? pendingItems : task.queueItems;
    const firstSid = pool[0].subjectId;
    const sameSubIds = pool.filter((x) => x.subjectId === firstSid).map((x) => x.itemId);
    const remainingOtherSubs = [...new Set(pool.filter((x) => x.subjectId !== firstSid).map((x) => x.subjectId))];
    if (remainingOtherSubs.length) {
      const curName = getSubjectMeta(firstSid)?.shortName || firstSid;
      const nextName = getSubjectMeta(remainingOtherSubs[0])?.shortName || remainingOtherSubs[0];
      notify(`跨科复测：先测 ${curName}（${sameSubIds.length} 题），完成后继续 ${nextName}`);
    }
    openSubjectWithLaunch(firstSid, 'home', {
      queueIds: sameSubIds,
      mode: 'retention',
      isRetention: true,
      taskId: task.id,
      taskTitle: remainingOtherSubs.length
        ? `${getSubjectMeta(firstSid)?.shortName || ''} · 跨科闭卷复测（第 1 科）`
        : task.title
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

async function launchRemediationFlow(remediation, { collegeId = activeCollegeId, profile = loadUserProfile() } = {}) {
  if (!remediation || !remediation.subjectId || !remediation.pickedIds?.length) return;
  const scopeId = getPlanScopeId(collegeId, profile);
  const dataMap = getLoadedDataMap(collegeId, profile);
  const { reallocateBudgetForRemediation } = await loadLazyModule(() => import('./core/studyPlanner.js'));
  const reallocation = reallocateBudgetForRemediation({
    scopeId,
    minutesNeeded: remediation.estMinutes || 3,
    subjectDataMap: dataMap
  });
  if (reallocation.adjusted && reallocation.message) {
    notify(reallocation.message);
  }
  openSubjectWithLaunch(remediation.subjectId, 'home', {
    queueIds: remediation.pickedIds,
    mode: 'remediation',
    isRemediation: true,
    remediationMeta: { ...remediation, reallocation },
    taskId: null,
    taskTitle: `${remediation.subjectName} · ${remediation.shortChapterName} 短订正`
  });
}

let routeSeq = 0;

function renderRouteLoadError(title, err, fallbackHash = '#/') {
  const chunkErr = isChunkLoadError(err);
  const msg = chunkErr
    ? '站点刚刚发布了新版本，或当前处于离线/弱网状态导致页面脚本未能加载。请点击下方「刷新获取最新版」（不会丢失本地学习进度）。'
    : esc(err?.message || '当前处于离线状态或网络波动，请联网重试（或在设置中下载完整离线包）');
  root.innerHTML = `<section><h2>${esc(title)}</h2><p class="muted">${msg}</p><div class="row" style="gap:10px;margin-top:12px;flex-wrap:wrap">${
    chunkErr
      ? '<button type="button" class="primary" id="btnRefreshLatestRoute">刷新获取最新版</button><button type="button" id="btnRetryLazyRoute">重试加载</button>'
      : '<button type="button" class="primary" id="btnRetryLazyRoute">重试加载</button><button type="button" id="btnRefreshLatestRoute">刷新页面</button>'
  }<button type="button" id="btnFallbackLazyRoute">返回上级</button></div></section>`;
  root.querySelector('#btnRefreshLatestRoute')?.addEventListener('click', () => forceFreshReload());
  root.querySelector('#btnRetryLazyRoute')?.addEventListener('click', () => renderRoute());
  root.querySelector('#btnFallbackLazyRoute')?.addEventListener('click', () => {
    location.hash = fallbackHash;
  });
}

async function renderRoute() {
  const seq = ++routeSeq;
  lastNavHash = location.hash || '#/';
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  const route = parseRoute();
  document.body.classList.toggle('isGroupsView', route.view === 'groups');
  if (groupsNavBtn) groupsNavBtn.hidden = route.view === 'groups';
  refreshSyncStatusBtn();
  refreshDomainNoticeBanner(route.view);
  refreshBackupNudgeBanner();

  // Reuse active subject controller on in-subject tab/practice/back navigation so
  // filter state, scroll position, and practice progress stay intact without flashing.
  if (route.view === 'subject' && activeController && activeSubjectId === route.subjectId) {
    const launchOptions = pendingLaunch && pendingLaunch.subjectId === route.subjectId ? pendingLaunch.options : null;
    pendingLaunch = null;
    activeController.syncRoute?.(route.tab, route.params, { launchOptions });
    return;
  }

  cleanupController();

  if (route.view === 'admin') {
    activeSubjectId = null;
    applyTheme(HUB_THEME);
    hideGlobalCollegeNavs();
    document.title = '管理员审查后台 · 期末自习室';
    backHubBtn.hidden = false;
    backHubBtn.innerHTML = `${svgIcon('back')}<span>返回</span>`;
    navEl.hidden = true;
    brandTitle.textContent = '管理员后台';
    if (brandLink) brandLink.setAttribute('href', '#/');
    root.innerHTML = '<section class="loadingCard">正在加载管理员后台…</section>';
    try {
      const { renderAdminDashboard } = await loadLazyModule(() => import('./views/adminDashboard.js'));
      if (seq !== routeSeq) return;
      renderAdminDashboard(root, {
        onNotify: notify,
        onPresenceSettingChanged: updateOnlineBadge
      });
    } catch (err) {
      if (seq !== routeSeq) return;
      renderRouteLoadError('管理员后台加载失败', err, '#/');
    }
    window.scrollTo(0, 0);
    return;
  }

  if (route.view === 'groups') {
    activeSubjectId = null;
    applyTheme(HUB_THEME);
    hideGlobalCollegeNavs();
    document.title = '私密学习群 · 期末自习室';
    backHubBtn.hidden = false;
    backHubBtn.innerHTML = `${svgIcon('back')}<span>返回</span>`;
    navEl.hidden = true;
    brandTitle.textContent = '私密学习群';
    if (brandLink) brandLink.setAttribute('href', activeCollegeId ? `#/college/${activeCollegeId}` : '#/');
    refreshIdentityBtn();
    root.innerHTML = '<section class="loadingCard">正在加载私密学习群…</section>';
    try {
      const { renderStudyGroupsView } = await loadLazyModule(() => import('./views/studyGroupsView.js'));
      if (seq !== routeSeq) return;
      activeGroupHandle = renderStudyGroupsView(root, {
        initialJoinCode: route.params.get('join') || '',
        initialRoomId: route.params.get('room') || '',
        fetchSubjectData,
        onLaunchPractice: (subjectId, queueIds, taskTitle) => {
          openSubjectWithLaunch(subjectId, 'errors', {
            queueIds,
            mode: 'group_share',
            taskTitle
          });
        },
        onNotify: notify
      });
    } catch (err) {
      if (seq !== routeSeq) return;
      renderRouteLoadError('私密学习群加载失败', err, '#/');
    }
    window.scrollTo(0, 0);
    return;
  }

  if (route.view === 'sync') {
    const initialRelay = route.params.get('relay') || '';
    const initialKey = route.params.get('key') || '';
    const fromLegacy = route.params.get('from') === 'legacy';
    initialDomainNoticeChecked = true;
    if (fromLegacy && detectDomainMode() === 'new') {
      markNoticeModalAcked('new');
    }
    const fallbackCollege = loadLastCollegeId();
    const targetHash = fallbackCollege ? `#/college/${fallbackCollege}/today` : '#/';
    try {
      history.replaceState(null, '', targetHash);
      lastNavHash = targetHash;
    } catch {
      location.hash = targetHash;
    }
    await renderRoute();
    openSync(null, { initialRelay, initialKey, fromLegacy });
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
    hideGlobalCollegeNavs();
    document.title = '期末自习室 · 学院入口大厅';
    backHubBtn.hidden = true;
    navEl.hidden = true;
    brandTitle.textContent = '期末自习室';
    if (brandLink) brandLink.setAttribute('href', '#/');
    refreshIdentityBtn();

    const fm = getFocusManager(notify);
    if (!fm.getSnapshot().active) clearBodyClasses();

    try {
      const { renderCollegeHome } = await loadLazyModule(() => import('./views/collegeHome.js'));
      if (seq !== routeSeq) return;
      renderCollegeHome(root, {
        profile: loadUserProfile(),
        onOpenCollege: (cid, tab = 'today') => openCollege(cid, tab),
        onOpenSubject: (id, tab = 'overview') => openSubjectWithLaunch(id, tab),
        onOpenIdentity: triggerIdentityModal,
        onOpenSync: () => openSync(null)
      });
    } catch (err) {
      if (seq !== routeSeq) return;
      renderRouteLoadError('学院入口大厅加载失败', err, '#/');
    }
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
    backHubBtn.hidden = true;
    brandTitle.textContent = '期末自习室';
    if (brandLink) brandLink.setAttribute('href', `#/college/${college.id}`);
    refreshIdentityBtn();
    renderCollegeNav(college.id, route.tab);

    const fm = getFocusManager(notify);
    if (!fm.getSnapshot().active) clearBodyClasses();

    const profile = loadUserProfile();

    if (route.tab === 'courses') {
      try {
        const { renderLobby } = await loadLazyModule(() => import('./views/lobby.js'));
        if (seq !== routeSeq) return;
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
      } catch (err) {
        if (seq !== routeSeq) return;
        renderRouteLoadError('课程目录加载失败', err, `#/college/${college.id}/today`);
      }
      window.scrollTo(0, 0);
      return;
    }

    if (route.tab === 'settings') {
      root.innerHTML = '<section class="loadingCard">正在加载设置中心…</section>';
      try {
        const { renderSettingsHubView } = await loadLazyModule(() => import('./views/settingsHub.js'));
        if (seq !== routeSeq) return;
        renderSettingsHubView(root, {
          college,
          profile,
          onOpenIdentity: triggerIdentityModal,
          onApplyThemeMode: (nextMode) => {
            resetSkinToBaseColorMode(nextMode);
          },
          onOpenWardrobe: openWardrobeView,
          onOpenBeacon: () => {
            openMotivationModal({
              initialTab: 'profile',
              snapshot: getCachedMotivationSnapshot(),
              subjectId: activeSubjectId || '',
              onOpenWardrobe: openWardrobeView,
              onNotify: notify,
              onSnapshotUpdated: (nextSnap) => refreshBeaconBar(nextSnap)
            });
          },
          onOpenSync: () => openSync(null),
          onOpenDomainNotice: () => openDomainNoticeCenter(),
          onOpenPwaInstall: () => openPwaInstallCenter(),
          onOpenAnnouncements: () => openAnnouncementsCenter(),
          onNotify: notify
        });
      } catch (err) {
        if (seq !== routeSeq) return;
        renderRouteLoadError('设置中心加载失败', err, `#/college/${college.id}/today`);
      }
      window.scrollTo(0, 0);
      return;
    }

    // Load lightweight subjects-meta.json (1 small request instead of blocking on MBs of full banks)
    const scopedSubjects = getScopedSubjectsForCollege(college.id, profile);
    let dataMap = getLoadedDataMap(college.id, profile);
    if (Object.keys(dataMap).length < scopedSubjects.length) {
      root.innerHTML = `<section class="loadingCard">正在加载 ${esc(college.name)} 智能复习索引…</section>`;
      dataMap = await ensureCollegeSubjectsMetaLoaded(college.id, profile);
      const nowRoute = parseRoute();
      if (seq !== routeSeq || nowRoute.view !== 'college' || nowRoute.collegeId !== college.id || nowRoute.tab !== route.tab) return;
    }

    if (route.tab === 'today') {
      try {
        const { renderDashboardView } = await loadLazyModule(() => import('./views/dashboard.js'));
        if (seq !== routeSeq) return;
        const planParam = route.params.get('plan');
        renderDashboardView(root, {
          college,
          profile,
          subjectDataMap: dataMap,
          failedSubjectIds: getFailedSubjectIdsForCollege(college.id, profile),
          initialSubMode: planParam === 'tomorrow' ? 'tomorrow' : planParam === 'config' ? 'config' : 'today',
          ensureFullSubjectData: async (sid) => {
            const subMeta = getSubjectMeta(sid);
            if (!subMeta) return null;
            return fetchSubjectData(subMeta);
          },
          onLaunchTask: (task) => launchPlanTaskFlow(task, { collegeId: college.id, profile }),
          onLaunchRemediation: (rem) => launchRemediationFlow(rem, { collegeId: college.id, profile }),
          onLaunchDrill: (subjectId, qIds, title) => {
            const dedupIds = [...new Set((qIds || []).filter(Boolean))];
            if (!subjectId || !dedupIds.length) return;
            const prevActive = loadActiveSession();
            if (prevActive && !prevActive.isQuick5) {
              notify('原任务的暂存草稿已自动保留，正在进入诊断补弱练习');
            }
            openSubjectWithLaunch(subjectId, 'home', {
              queueIds: dedupIds,
              mode: 'diagnostic_remediation',
              taskTitle: title || '闭卷诊断补弱'
            });
          },
          onResumeSession: (sess) => openSubjectWithLaunch(sess.subjectId, sess.originTab || 'home', { resumeSession: sess }),
          onLaunchQuick5: (opts) => launchQuick5Flow(college.id, opts),
          onReloadSubjects: async () => {
            await ensureCollegeSubjectsMetaLoaded(college.id, profile, { forceRetry: true });
            renderRoute();
          },
          onOpenSubject: (id, tab = 'home', opts = null) => openSubjectWithLaunch(id, tab, opts),
          onOpenCourses: () => openCollege(college.id, 'courses'),
          onOpenReview: () => openCollege(college.id, 'review'),
          onSwitchCollege: (cid) => openCollege(cid, 'today'),
          onBackColleges: () => {
            location.hash = '#/';
          },
          onOpenIdentity: triggerIdentityModal,
          onNotify: notify
        });
      } catch (err) {
        if (seq !== routeSeq) return;
        renderRouteLoadError('今日学习加载失败', err, '#/');
      }
    } else if (route.tab === 'review') {
      try {
        const { renderReviewCenterView } = await loadLazyModule(() => import('./views/retentionReview.js'));
        if (seq !== routeSeq) return;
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
      } catch (err) {
        if (seq !== routeSeq) return;
        renderRouteLoadError('复习中心加载失败', err, `#/college/${college.id}/today`);
      }
    } else if (route.tab === 'stats') {
      try {
        const { renderLearningStatsView } = await loadLazyModule(() => import('./views/learningStats.js'));
        if (seq !== routeSeq) return;
        renderLearningStatsView(root, {
          college,
          profile,
          subjectDataMap: dataMap,
          onOpenSubject: (id, tab = 'home') => openSubjectWithLaunch(id, tab)
        });
      } catch (err) {
        if (seq !== routeSeq) return;
        renderRouteLoadError('学习统计加载失败', err, `#/college/${college.id}/today`);
      }
    } else if (route.tab === 'achievements') {
      try {
        const { renderAchievementsView } = await loadLazyModule(() => import('./views/achievements.js'));
        if (seq !== routeSeq) return;
        renderAchievementsView(root, { college, profile, subjectDataMap: dataMap, onNotify: notify });
      } catch (err) {
        if (seq !== routeSeq) return;
        renderRouteLoadError('自律与成就加载失败', err, `#/college/${college.id}/today`);
      }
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
  hideGlobalCollegeNavs();
  document.title = `${meta.name} · 期末自习室`;
  const updateSubjectHeaderBack = (practiceState = {}) => {
    const practicing = Boolean(practiceState.inPractice || practiceState.inSummary);
    document.body.classList.toggle('in-practice-view', practicing);
    if (practicing) {
      backHubBtn.hidden = false;
      backHubBtn.setAttribute('aria-label', '返回上一层');
      backHubBtn.innerHTML = `${svgIcon('back')}<span>${esc(practiceState.tabLabel || '返回')}</span>`;
      return;
    }
    backHubBtn.hidden = false;
    backHubBtn.setAttribute('aria-label', '返回上级');
    backHubBtn.innerHTML = `${svgIcon('back')}<span>${esc(subjectCollege ? '今日学习' : '大厅')}</span>`;
  };
  updateSubjectHeaderBack();
  navEl.hidden = false;
  brandTitle.textContent = meta.shortName;
  if (brandLink) brandLink.setAttribute('href', subjectCollege ? `#/college/${subjectCollege.id}` : '#/');
  refreshIdentityBtn();
  root.innerHTML = `<section class="loadingCard">正在加载 ${esc(meta.name)} 题库与知识点…</section>`;

  try {
    const [data, { createSubjectController }] = await Promise.all([
      fetchSubjectData(meta),
      loadLazyModule(() => import('./views/subjectApp.js'))
    ]);
    if (seq !== routeSeq || parseRoute().subjectId !== meta.id) return;

    const launchOptions = pendingLaunch && pendingLaunch.subjectId === meta.id ? pendingLaunch.options : null;
    pendingLaunch = null;

    activeController = createSubjectController({
      root,
      navEl,
      meta,
      data,
      initialTab: route.tab,
      initialMode: route.params.get('mode') || '',
      launchOptions,
      subjectDataMap: getLoadedDataMap(meta.collegeId),
      onNotify: notify,
      onOpenSync: () => openSync(meta.id),
      onOpenWardrobe: openWardrobeView,
      onLaunchQuick5: (opts) => launchQuick5Flow(meta.collegeId, opts),
      onHashSynced: (h) => {
        lastNavHash = h;
      },
      onPracticeStateChange: updateSubjectHeaderBack
    });
    activeController.mount();
  } catch (err) {
    if (seq !== routeSeq) return;
    renderRouteLoadError(
      `${meta.name} 加载失败`,
      err,
      subjectCollege ? `#/college/${subjectCollege.id}` : '#/'
    );
  }
}

async function openSync(subjectId = activeSubjectId, extraOptions = {}) {
  try {
    const { openTransferModal } = await loadLazyModule(() => import('./views/transferModal.js'));
    openTransferModal({
      subjectId,
      ...extraOptions,
      onMerged: () => {
        reconcileReportedLedgerAfterSync();
        const syncedProfile = loadUserProfile();
        if (syncedProfile.collegeId) {
          activeCollegeId = syncedProfile.collegeId;
          saveLastCollegeId(syncedProfile.collegeId);
        }
        applySkinToDocument();
        syncAppearanceBtnUi();
        refreshIdentityBtn();
        refreshSyncStatusBtn();
        refreshBeaconBar();
        triggerAutoOfflineSync(2000, false);
        notify('学习进度已合并更新');
        if (activeController) {
          activeController.reloadFromStorage();
        } else {
          renderRoute();
        }
      }
    });
  } catch (err) {
    notify(isChunkLoadError(err) ? '站点已更新，请刷新页面后再打开同步面板' : '跨设备同步模块加载失败，请检查网络后重试');
  }
}

backHubBtn?.addEventListener('click', () => {
  if (activeController && activeController.isInPractice?.()) {
    activeController.exitPractice?.({ notifyUser: true });
    return;
  }
  const route = parseRoute();
  if (route.view === 'subject') {
    const meta = getSubjectMeta(route.subjectId);
    if (meta?.collegeId) {
      openCollege(meta.collegeId, 'today');
      return;
    }
  }
  location.hash = '#/';
});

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
      page:
        r.view === 'subject'
          ? r.tab
          : r.view === 'college'
            ? `college:${r.tab || 'today'}`
            : r.view
    };
  },
  isStudyTimerActive: () =>
    Boolean(
      getFocusManager(notify)?.getSnapshot()?.active ||
        document.body?.classList?.contains?.('audio-recite-playing')
    ),
  onUpdate: updateOnlineBadge
});

const motivationHandle = startMotivationEngine({
  getContext: () => {
    const r = parseRoute();
    return {
      subjectId: r.view === 'subject' ? r.subjectId : '',
      page: r.view === 'subject' ? r.tab : r.view
    };
  }
});

onMotivationSnapshot((snap, evalRes) => {
  refreshBeaconBar(snap);
  refreshIdentityBtn();
  syncAppearanceBtnUi();
  if (evalRes?.newlyUnlockedSkins?.length) {
    notify(`🎨 新皮肤解锁：「${evalRes.newlyUnlockedSkins[0].name}」，可前往自律与成就衣柜穿戴！`);
  } else if (evalRes?.newlyUnlockedTitles?.length) {
    const t = evalRes.newlyUnlockedTitles[0];
    notify(`🏅 新称号解锁：${t.icon} ${t.name}！`);
  }
});

onStudyCheer((evt) => {
  if (document.body?.classList?.contains?.('in-exam-view')) return;
  showAmbientCheerToast(evt, {
    onCheerBack: async (kind) => {
      const r = parseRoute();
      const res = await sendStudyCheer({ subjectId: r.view === 'subject' ? r.subjectId : '', kind });
      if (res.ok) notify('👏 已回敬隔空击掌！');
    }
  });
});

onStudyCheckinRequired(() => {
  if (document.getElementById('fehStudyCheckinToast')) return;
  const el = document.createElement('div');
  el.id = 'fehStudyCheckinToast';
  el.className = 'cheerToast';
  el.setAttribute('role', 'status');
  el.innerHTML = `
    <span style="font-size:20px;line-height:1">🍅</span>
    <div style="flex:1;min-width:0">
      <div style="font-weight:600;font-size:13px">已连续专注 90 分钟未作答</div>
      <div class="muted" style="font-size:12.5px">为防挂机误计，点一下确认即可继续累计灯塔榜时长</div>
    </div>
    <button type="button" class="miniBtn primary" id="btnAckStudyCheckin" style="min-height:30px;padding:0 10px;font-size:12px">仍在学习 ✓</button>
  `;
  el.querySelector('#btnAckStudyCheckin')?.addEventListener('click', async () => {
    el.remove();
    await motivationHandle.flushNow({ checkinAck: true });
    notify('✓ 已确认专注状态，灯塔榜继续为你计分');
  });
  document.body.append(el);
});

startAutoCloudSync({
  onRemoteMerged: () => {
    reconcileReportedLedgerAfterSync();
    const syncedProfile = loadUserProfile();
    if (syncedProfile.collegeId) {
      activeCollegeId = syncedProfile.collegeId;
      saveLastCollegeId(syncedProfile.collegeId);
    }
    applySkinToDocument();
    syncAppearanceBtnUi();
    refreshIdentityBtn();
    refreshSyncStatusBtn();
    refreshBeaconBar();
    triggerAutoOfflineSync(2500, false);
    notify('已自动同步另一台设备的最新进度');
    if (activeController) {
      activeController.reloadFromStorage();
    } else {
      renderRoute();
    }
  }
});
function handleBrowserNavigation() {
  const currentHash = location.hash || '#/';
  if (currentHash === lastNavHash) return;
  lastNavHash = currentHash;
  renderRoute();
  refreshBeaconBar();
  presenceHandle.pingNow(false);
  motivationHandle.refreshNow();
}

window.addEventListener('popstate', handleBrowserNavigation);
window.addEventListener('hashchange', handleBrowserNavigation);

function initOfflineIndicator() {
  if (!netStatus) return;
  const syncNetUi = () => {
    if (!navigator.onLine) {
      netStatus.textContent = '离线模式';
      netStatus.classList.add('isOffline');
      netStatus.hidden = false;
    } else {
      netStatus.textContent = '';
      netStatus.classList.remove('isOffline');
      netStatus.hidden = true;
    }
  };
  syncNetUi();
  window.addEventListener('offline', syncNetUi);

  let swReg = null;
  let lastSwUpdateCheck = 0;
  const checkSwUpdate = () => {
    if (!swReg || !navigator.onLine) return;
    const now = Date.now();
    if (now - lastSwUpdateCheck < 60 * 1000) return;
    lastSwUpdateCheck = now;
    swReg.update().catch(() => {});
  };

  const scheduleAutoOfflineSync = (delayMs = 6000, force = false) => {
    if (!navigator.onLine || location.protocol === 'file:') return;
    const run = () => {
      loadLazyModule(() => import('./core/offlineCache.js'))
        .then(({ autoSyncOfflineResources }) =>
          autoSyncOfflineResources({ force, collegeId: activeCollegeId })
        )
        .catch(() => {});
    };
    if (typeof window.requestIdleCallback === 'function') {
      setTimeout(() => window.requestIdleCallback(run, { timeout: 6000 }), delayMs);
    } else {
      setTimeout(run, delayMs);
    }
  };
  triggerAutoOfflineSync = scheduleAutoOfflineSync;

  window.addEventListener('online', () => {
    syncNetUi();
    checkSwUpdate();
    scheduleAutoOfflineSync(2500, false);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && navigator.onLine) {
      checkSwUpdate();
      scheduleAutoOfflineSync(4000, false);
    }
  });

  if (!isNativeClient() && location.protocol !== 'file:' && 'serviceWorker' in navigator) {
    const showAppUpdateToast = () => {
      hasPendingSwUpdate = true;
      refreshAnnouncementsBtn();
      if (document.getElementById('fehAppUpdateToast')) return;
      const el = document.createElement('div');
      el.id = 'fehAppUpdateToast';
      el.className = 'cheerToast';
      el.setAttribute('role', 'status');
      el.innerHTML = `
        <span style="font-size:18px;line-height:1">✨</span>
        <div style="flex:1;min-width:0">
          <div style="font-weight:600;font-size:13px">已同步到最新版本</div>
          <div class="muted" style="font-size:12.5px">点击立即刷新加载新版，或先查看本次更新公告</div>
        </div>
        <button type="button" class="miniBtn" id="btnViewAppAnnouncement" style="min-height:30px;padding:0 10px;font-size:12px">看公告</button>
        <button type="button" class="miniBtn primary" id="btnReloadAppUpdate" style="min-height:30px;padding:0 10px;font-size:12px">立即刷新</button>
      `;
      el.querySelector('#btnViewAppAnnouncement')?.addEventListener('click', () => {
        openAnnouncementsCenter();
      });
      el.querySelector('#btnReloadAppUpdate')?.addEventListener('click', () => {
        const nextUrl = new URL(location.href);
        nextUrl.searchParams.set('_v', String(Date.now()));
        location.replace(nextUrl.toString());
      });
      document.body.append(el);
    };

    navigator.serviceWorker.addEventListener('message', (ev) => {
      if (ev?.data?.type === 'FEH_APP_UPDATED') {
        showAppUpdateToast();
      }
    });

    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        swReg = reg;
        checkSwUpdate();
        scheduleAutoOfflineSync(6000, false);
      })
      .catch(() => {
        scheduleAutoOfflineSync(6000, false);
      });
  } else {
    scheduleAutoOfflineSync(6000, false);
  }
}

const bootRoute = parseRoute();
const hasIncomingSyncParam = Boolean(
  bootRoute.view === 'sync' ||
    bootRoute.params?.get('relay') ||
    bootRoute.params?.get('key') ||
    bootRoute.params?.get('from') === 'legacy'
);
let initialDomainNoticeChecked = hasIncomingSyncParam;

function maybeShowInitialDomainNoticeModal() {
  if (initialDomainNoticeChecked) return;
  initialDomainNoticeChecked = true;
  const mode = detectDomainMode();
  const route = parseRoute();
  if (
    shouldAutoOpenNoticeModal({ mode, routeView: route.view, hasIncomingSyncParam }) &&
    !document.querySelector('dialog[open]')
  ) {
    openDomainNoticeCenter({ mode });
    return;
  }
  if (
    shouldAutoOpenAnnouncementModal({
      routeView: route.view,
      inExamView: document.body?.classList?.contains?.('in-exam-view'),
      hasOpenDialog: Boolean(document.querySelector('dialog[open]')),
      hasIncomingSyncParam
    })
  ) {
    openAnnouncementsCenter();
  }
}

requestPersistentStorage();
startAutoIdbMirror({
  onRestored: (res) => {
    migrateAllStorageIfNeeded();
    reconcileReportedLedgerAfterSync();
    applySkinToDocument();
    syncAppearanceBtnUi();
    refreshIdentityBtn();
    refreshSyncStatusBtn();
    refreshBeaconBar();
    refreshDomainNoticeBanner();
    refreshBackupNudgeBanner();
    notify(`已从本机安全镜像自动恢复 ${res.count} 项学习记录`);
    if (activeController) {
      activeController.reloadFromStorage();
    } else {
      renderRoute();
    }
  }
});
initImageLightbox();
initOfflineIndicator();
refreshBeaconBar();
renderRoute().finally(() => {
  refreshBeaconBar();
  setTimeout(maybeShowInitialDomainNoticeModal, 180);
});
