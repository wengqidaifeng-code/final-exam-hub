/**
 * Frontend Client & Automatic Verified-Delta Reporter for the Study Motivation System.
 *
 * - Syncs verified effective study deltas (from `studyEvents` & `focusTimer`, NEVER raw tab idle)
 *   to `/motivation/heartbeat` with an in-flight mutex & cross-device sync baseline guard.
 * - Sends `client_id` via `X-Client-Id` header (never leaks in URL query strings).
 * - Subscribes to `RealtimeHub` WebSocket for ambient zero-text cheers ("送微光"), suppressing self-echoes
 *   and disconnecting cleanly when navigating to `#/admin`.
 * - Gracefully degrades offline (all local titles/skins/contracts keep working 100% locally).
 */
import { getApiBase, hasCloudApi, getPresenceClientId, getStoredAdminToken } from './cloudApi.js';
import { getTodaySummary } from './studyEvents.js';
import { getLocalDateKey } from './dateUtils.js';
import { safeGetItem, safeSetItem, safeParseJson } from './dataMigration.js';
import { connectRealtimeSocket } from './realtimeClient.js';
import {
  loadCosmeticsState,
  saveCosmeticsState,
  evaluateSkinsAndTitles,
  equipSkin,
  isSkinPreviewActive
} from './skinsAndTitles.js';

export const REPORTED_LEDGER_KEY = 'feh-motivation-reported-v1';
const CROWN_AUTO_EQUIP_DAY_KEY = 'feh-crown-auto-equipped-day-v1';

let latestSnapshot = null;
let myCheerRef = '';
let inFlightFlush = null;
const snapshotListeners = new Set();
const cheerListeners = new Set();
const checkinListeners = new Set();

function isLocalDevHost() {
  try {
    const h = String(window.location?.hostname || '').toLowerCase();
    return h === 'localhost' || h === '127.0.0.1' || h === '::1';
  } catch {
    return false;
  }
}

async function motFetch(path, { method = 'GET', body = null, admin = false, includeClientId = false } = {}) {
  const base = getApiBase();
  if (!base) return { ok: false, status: 0, error: '未配置云端 API 服务' };
  const headers = { 'Content-Type': 'application/json' };
  if (includeClientId) {
    headers['X-Client-Id'] = getPresenceClientId();
  }
  if (admin) {
    const token = getStoredAdminToken();
    if (!token) return { ok: false, status: 401, error: '请先登录管理员后台' };
    headers.Authorization = `Bearer ${token}`;
  }
  try {
    const res = await fetch(`${base}${path}`, {
      method,
      headers,
      body: body != null ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, status: res.status, error: data.error || `请求失败（HTTP ${res.status}）`, data };
    }
    return { ok: true, status: res.status, data };
  } catch {
    return { ok: false, status: 0, error: '当前处于离线状态或云端暂不可达' };
  }
}

export function getCachedMotivationSnapshot() {
  return latestSnapshot;
}

export function onMotivationSnapshot(fn) {
  snapshotListeners.add(fn);
  if (latestSnapshot) {
    try {
      fn(latestSnapshot);
    } catch {
      // ignore
    }
  }
  return () => snapshotListeners.delete(fn);
}

export function onStudyCheer(fn) {
  cheerListeners.add(fn);
  return () => cheerListeners.delete(fn);
}

export function onStudyCheckinRequired(fn) {
  checkinListeners.add(fn);
  return () => checkinListeners.delete(fn);
}

function publishSnapshot(snap) {
  if (!snap || typeof snap !== 'object' || snap.schemaReady === false) return;
  latestSnapshot = snap;
  if (snap.me?.cheerRef) {
    myCheerRef = String(snap.me.cheerRef);
  }
  const evalRes = evaluateSkinsAndTitles({ cloudSnapshot: snap });
  // Auto-activate Gilded Library once per day when holding the #1 Beacon Crown on default skin
  if (
    snap.me?.isCrown &&
    !isSkinPreviewActive() &&
    evalRes.state.equippedSkin === 'default' &&
    evalRes.state.unlockedSkins['gilded-library']
  ) {
    const dayKey = String(snap.dayKey || getLocalDateKey());
    if (safeGetItem(CROWN_AUTO_EQUIP_DAY_KEY) !== dayKey) {
      safeSetItem(CROWN_AUTO_EQUIP_DAY_KEY, dayKey);
      const eq = equipSkin('gilded-library');
      if (eq.ok) {
        updateMotivationProfile({ equipped_skin: 'gilded-library' }).catch(() => {});
      }
    }
  }
  for (const fn of snapshotListeners) {
    try {
      fn(snap, evalRes);
    } catch {
      // ignore
    }
  }
}

export async function fetchMotivationSnapshot({ subjectId = '' } = {}) {
  if (!hasCloudApi() || isLocalDevHost()) return { ok: false, data: null };
  const qs = new URLSearchParams();
  if (subjectId) qs.set('subject_id', subjectId);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  const res = await motFetch(`/motivation/snapshot${suffix}`, { includeClientId: true });
  if (res.ok && res.data?.ok && res.data.schemaReady !== false) {
    publishSnapshot(res.data);
  }
  return res;
}

export async function updateMotivationProfile(patch = {}) {
  const local = loadCosmeticsState();
  const nextLocal = {
    ...local,
    displayMode: patch.display_mode ?? local.displayMode,
    anonAlias: patch.anon_alias ?? local.anonAlias,
    nickname: patch.nickname !== undefined ? patch.nickname : local.nickname,
    mottoMode: patch.motto_mode ?? local.mottoMode,
    mottoId: patch.motto_id ?? local.mottoId,
    customMotto: patch.custom_motto !== undefined ? patch.custom_motto : local.customMotto,
    equippedTitle: patch.equipped_title ?? local.equippedTitle,
    equippedSkin: patch.equipped_skin ?? local.equippedSkin
  };

  if (!hasCloudApi() || isLocalDevHost()) {
    saveCosmeticsState(nextLocal);
    return { ok: true, offline: true, data: latestSnapshot };
  }

  const res = await motFetch('/motivation/profile', {
    method: 'POST',
    includeClientId: true,
    body: {
      client_id: getPresenceClientId(),
      ...patch
    }
  });
  if (res.ok && res.data?.ok) {
    // Persist authoritative server-normalized profile fields without letting stale defaults clobber local unlocks
    const srvProf = res.data.me?.profile;
    saveCosmeticsState(
      srvProf
        ? {
            ...nextLocal,
            displayMode: srvProf.displayMode,
            anonAlias: srvProf.anonAlias,
            nickname: srvProf.nickname,
            mottoMode: srvProf.mottoMode ?? nextLocal.mottoMode,
            mottoId: srvProf.mottoId,
            customMotto: srvProf.customMotto !== undefined ? srvProf.customMotto : nextLocal.customMotto,
            equippedTitle:
              patch.equipped_title !== undefined
                ? srvProf.equippedTitle
                : nextLocal.equippedTitle || srvProf.equippedTitle,
            equippedSkin:
              patch.equipped_skin !== undefined
                ? srvProf.equippedSkin
                : nextLocal.equippedSkin !== 'default'
                  ? nextLocal.equippedSkin
                  : srvProf.equippedSkin
          }
        : nextLocal
    );
    publishSnapshot(res.data);
  }
  return res;
}

export async function sendStudyCheer({ subjectId = '', kind = 'spark' } = {}) {
  const state = loadCosmeticsState();
  if (!hasCloudApi() || isLocalDevHost()) {
    state.localCheersSent = (state.localCheersSent || 0) + 1;
    saveCosmeticsState(state);
    evaluateSkinsAndTitles({ cloudSnapshot: latestSnapshot });
    return { ok: true, offline: true, data: { ok: true, kind, cooldownSec: 180 } };
  }

  const res = await motFetch('/motivation/cheer', {
    method: 'POST',
    includeClientId: true,
    body: {
      client_id: getPresenceClientId(),
      subject_id: subjectId || '',
      kind
    }
  });
  if (res.ok) {
    if (res.data?.senderRef) myCheerRef = String(res.data.senderRef);
    state.localCheersSent = (state.localCheersSent || 0) + 1;
    saveCosmeticsState(state);
    evaluateSkinsAndTitles({ cloudSnapshot: latestSnapshot });
  }
  return res;
}

export async function reportLeaderboardNickname({ publicRef, reason = '疑似违规昵称' } = {}) {
  if (!hasCloudApi() || isLocalDevHost()) {
    return { ok: false, error: '当前离线，无法提交举报' };
  }
  return motFetch('/motivation/report-nickname', {
    method: 'POST',
    includeClientId: true,
    body: {
      client_id: getPresenceClientId(),
      public_ref: publicRef,
      reason
    }
  });
}

export const adminMotivationApi = {
  getBoardAndReports: () => motFetch('/admin/motivation', { admin: true }),
  moderate: (payload) => motFetch('/admin/motivation/moderate', { method: 'POST', body: payload, admin: true })
};

// ==================== Automatic Verified Study Delta Sync ====================
export function loadReportedLedger(todayKey = getLocalDateKey()) {
  const raw = safeParseJson(safeGetItem(REPORTED_LEDGER_KEY), null);
  if (raw && raw.dayKey === todayKey) {
    return {
      dayKey: todayKey,
      effectiveSec: Math.max(0, Number(raw.effectiveSec) || 0),
      answered: Math.max(0, Number(raw.answered) || 0),
      conquered: Math.max(0, Number(raw.conquered) || 0)
    };
  }
  return { dayKey: todayKey, effectiveSec: 0, answered: 0, conquered: 0 };
}

function saveReportedLedger(ledger) {
  safeSetItem(REPORTED_LEDGER_KEY, ledger);
}

/**
 * Call immediately after Cloud Sync / transfer bundle merge so study time imported
 * from Device A is NEVER double-reported by Device B under a second client_id.
 */
export function reconcileReportedLedgerAfterSync(todayKey = getLocalDateKey()) {
  const sum = getTodaySummary(todayKey);
  const prev = loadReportedLedger(todayKey);
  saveReportedLedger({
    dayKey: todayKey,
    effectiveSec: Math.max(prev.effectiveSec, Math.round(sum.effectiveSec || 0)),
    answered: Math.max(prev.answered, Math.round(sum.answered || 0)),
    conquered: Math.max(prev.conquered, Math.round(sum.conqueredWrong || 0))
  });
}

/**
 * Flush newly verified local study progress (`effectiveSec`, `answered`, `conqueredWrong`)
 * to `/motivation/heartbeat` with an in-flight mutex (prevents concurrent double-sends).
 */
export async function syncVerifiedStudyDelta({ subjectId = '', checkinAck = false } = {}) {
  if (!hasCloudApi() || isLocalDevHost()) return { ok: false, skipped: true };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, skipped: true };
  if (inFlightFlush) return inFlightFlush;

  const task = (async () => {
    const todayKey = getLocalDateKey();
    const sum = getTodaySummary(todayKey);
    const reported = loadReportedLedger(todayKey);

    const deltaEff = Math.max(0, Math.round((sum.effectiveSec || 0) - reported.effectiveSec));
    const deltaAns = Math.max(0, Math.round((sum.answered || 0) - reported.answered));
    const deltaConq = Math.max(0, Math.round((sum.conqueredWrong || 0) - reported.conquered));

    if (deltaEff < 5 && deltaAns === 0 && deltaConq === 0 && !checkinAck) {
      return { ok: true, skipped: true };
    }

    const sendEff = Math.min(85, deltaEff);
    const sendAns = Math.min(25, deltaAns);
    const sendConq = Math.min(15, deltaConq);

    const res = await motFetch('/motivation/heartbeat', {
      method: 'POST',
      includeClientId: true,
      body: {
        client_id: getPresenceClientId(),
        subject_id: subjectId || '',
        delta_effective_sec: sendEff,
        delta_answered: sendAns,
        delta_conquered: sendConq,
        checkin_ack: checkinAck
      }
    });

    if (res.ok && res.data?.ok && res.data.schemaReady !== false) {
      // Re-read ledger fresh after await to avoid clobbering concurrent sync baseline updates
      const latestLedger = loadReportedLedger(todayKey);
      const credited = Math.max(0, Number(res.data.creditedSec ?? 0));
      saveReportedLedger({
        dayKey: todayKey,
        effectiveSec: Math.max(latestLedger.effectiveSec, reported.effectiveSec + credited),
        answered: Math.max(latestLedger.answered, reported.answered + sendAns),
        conquered: Math.max(latestLedger.conquered, reported.conquered + sendConq)
      });
      publishSnapshot(res.data);
      if (res.data.needsCheckin) {
        for (const fn of checkinListeners) {
          try {
            fn();
          } catch {
            // ignore
          }
        }
      }
    }
    return res;
  })();

  inFlightFlush = task;
  try {
    return await task;
  } finally {
    if (inFlightFlush === task) inFlightFlush = null;
  }
}

/**
 * Start background motivation engine:
 * - Periodically refreshes snapshot & flushes verified effective study deltas
 * - Connects lightweight `RealtimeHub` WebSocket for instant ambient cheers
 */
export function startMotivationEngine({ getContext = () => ({}) } = {}) {
  if (!hasCloudApi() || isLocalDevHost()) {
    return {
      refreshNow: () => Promise.resolve(),
      flushNow: () => Promise.resolve({ ok: false, skipped: true }),
      stop: () => {}
    };
  }

  let wsHandle = null;
  let currentChannelPath = '';

  const teardownSocket = () => {
    if (wsHandle) {
      wsHandle.destroy();
      wsHandle = null;
    }
    currentChannelPath = '';
  };

  const ensureCheerSocket = () => {
    const ctx = getContext() || {};
    if (ctx.page === 'admin') {
      teardownSocket();
      return;
    }
    const nextPath = ctx.subjectId ? `/ws/subject/${encodeURIComponent(ctx.subjectId)}` : '/ws/global';
    if (nextPath === currentChannelPath && wsHandle) return;
    teardownSocket();
    currentChannelPath = nextPath;
    wsHandle = connectRealtimeSocket(nextPath, {
      onEvent(evt) {
        if (evt?.type === 'study:cheer') {
          // Suppress self-cheer echo toast
          if (myCheerRef && evt.sender_ref && String(evt.sender_ref) === myCheerRef) return;
          for (const fn of cheerListeners) {
            try {
              fn(evt);
            } catch {
              // ignore
            }
          }
        }
      }
    });
  };

  const refreshNow = async () => {
    const ctx = getContext() || {};
    if (ctx.page === 'admin') {
      teardownSocket();
      return;
    }
    ensureCheerSocket();
    await fetchMotivationSnapshot({ subjectId: ctx.subjectId || '' });
  };

  const flushNow = async (opts = {}) => {
    const ctx = getContext() || {};
    if (ctx.page === 'admin') {
      teardownSocket();
      return { ok: false, skipped: true };
    }
    return await syncVerifiedStudyDelta({ subjectId: ctx.subjectId || '', ...opts });
  };

  const timer = setInterval(() => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    flushNow().then((r) => {
      if (r?.skipped) refreshNow();
    });
  }, 55_000);

  const onVis = () => {
    if (document.visibilityState === 'visible') {
      flushNow().then((r) => {
        if (r?.skipped) refreshNow();
      });
    }
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVis);
  }

  setTimeout(() => {
    refreshNow();
    flushNow();
  }, 900);

  return {
    refreshNow,
    flushNow,
    stop() {
      clearInterval(timer);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVis);
      }
      teardownSocket();
    }
  };
}
