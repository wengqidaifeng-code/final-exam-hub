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
import {
  getApiBase,
  hasCloudApi,
  getPresenceClientId,
  getStoredAdminToken,
  isLocalBrowserDevHost
} from './cloudApi.js';
import { getTodaySummary } from './studyEvents.js';
import { getLocalDateKey } from './dateUtils.js';
import { safeGetItem, safeSetItem, safeParseJson } from './dataMigration.js';
import { connectRealtimeSocket } from './realtimeClient.js';
import {
  loadCosmeticsState,
  saveCosmeticsState,
  evaluateSkinsAndTitles,
  applySkinToDocument
} from './skinsAndTitles.js';

export const REPORTED_LEDGER_KEY = 'feh-motivation-reported-v1';
const CHEER_LOCAL_COOLDOWN_MS = 180 * 1000;

let latestSnapshot = null;
let myCheerRef = '';
let inFlightFlush = null;
let lastHeartbeatSuccessAt = 0;
let catchupTimer = null;
let nextCheerAvailableAt = 0;
const snapshotListeners = new Set();
const cheerListeners = new Set();
const checkinListeners = new Set();

function getChinaDateKey(ms = Date.now()) {
  const d = new Date(ms + 8 * 3600 * 1000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getMotivationDayKey(ms = Date.now()) {
  return getChinaDateKey(ms);
}

export function getCheerCooldownRemainingSec(now = Date.now()) {
  if (!nextCheerAvailableAt || now >= nextCheerAvailableAt) return 0;
  return Math.max(0, Math.ceil((nextCheerAvailableAt - now) / 1000));
}

async function motFetch(
  path,
  { method = 'GET', body = null, admin = false, includeClientId = false, keepalive = false } = {}
) {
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
      body: body != null ? JSON.stringify(body) : undefined,
      keepalive: Boolean(keepalive)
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
  if (snap.me?.isCrown && evalRes.state.equippedSkin === 'default' && evalRes.state.unlockedSkins['gilded-library']) {
    applySkinToDocument();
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
  if (!hasCloudApi() || isLocalBrowserDevHost()) return { ok: false, data: null };
  const qs = new URLSearchParams();
  if (subjectId) qs.set('subject_id', subjectId);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  const res = await motFetch(`/motivation/snapshot${suffix}`, { includeClientId: true });
  if (res.ok && res.data?.ok && res.data.schemaReady !== false) {
    publishSnapshot(res.data);
  }
  return res;
}

export async function fetchMotivationHistory({ range = '7d' } = {}) {
  if (!hasCloudApi() || isLocalBrowserDevHost()) return { ok: false, data: null };
  const safeRange = range === 'yesterday' ? 'yesterday' : '7d';
  return motFetch(`/motivation/history?range=${safeRange}`, { includeClientId: true });
}

export async function updateMotivationProfile(patch = {}, { subjectId = '' } = {}) {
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

  if (!hasCloudApi() || isLocalBrowserDevHost()) {
    saveCosmeticsState(nextLocal);
    return { ok: true, offline: true, data: latestSnapshot };
  }

  const effectiveSubId = String(subjectId || patch.subject_id || '').trim();
  const res = await motFetch('/motivation/profile', {
    method: 'POST',
    includeClientId: true,
    body: {
      client_id: getPresenceClientId(),
      ...(effectiveSubId ? { subject_id: effectiveSubId } : {}),
      ...patch
    }
  });
  if (res.ok && res.data?.ok) {
    // Persist authoritative server-normalized profile fields to avoid local/cloud drift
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
            equippedTitle: srvProf.equippedTitle,
            equippedSkin: srvProf.equippedSkin
          }
        : nextLocal
    );
    publishSnapshot(res.data);
  }
  return res;
}

export async function sendStudyCheer({ subjectId = '', kind = 'spark' } = {}) {
  const rem = getCheerCooldownRemainingSec();
  if (rem > 0) {
    return {
      ok: false,
      status: 429,
      retryAfterSec: rem,
      error: `刚送出过微光，${rem} 秒后可再次传递加油`
    };
  }
  const state = loadCosmeticsState();
  if (!hasCloudApi() || isLocalBrowserDevHost()) {
    nextCheerAvailableAt = Date.now() + CHEER_LOCAL_COOLDOWN_MS;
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
    const cdSec = Math.max(10, Number(res.data?.cooldownSec || 180));
    nextCheerAvailableAt = Date.now() + cdSec * 1000;
    if (res.data?.senderRef) myCheerRef = String(res.data.senderRef);
    state.localCheersSent = (state.localCheersSent || 0) + 1;
    saveCosmeticsState(state);
    evaluateSkinsAndTitles({ cloudSnapshot: latestSnapshot });
  } else if (res.status === 429 && Number(res.data?.retryAfterSec) > 0) {
    nextCheerAvailableAt = Date.now() + Number(res.data.retryAfterSec) * 1000;
  }
  return res;
}

export async function reportLeaderboardNickname({ publicRef, reason = '疑似违规昵称' } = {}) {
  if (!hasCloudApi() || isLocalBrowserDevHost()) {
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
  getBoardAndReports: ({ rStatus = 'all', rLimit = 30, rOffset = 0, bLimit = 30, bOffset = 0 } = {}) => {
    const qs = new URLSearchParams({
      r_status: rStatus,
      r_limit: String(rLimit),
      r_offset: String(rOffset),
      b_limit: String(bLimit),
      b_offset: String(bOffset)
    });
    return motFetch(`/admin/motivation?${qs.toString()}`, { admin: true });
  },
  moderate: (payload) => motFetch('/admin/motivation/moderate', { method: 'POST', body: payload, admin: true })
};

// ==================== Automatic Verified Study Delta Sync ====================
function sanitizeSubjectSecMap(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  for (const [sid, sec] of Object.entries(raw)) {
    const n = Math.max(0, Math.round(Number(sec) || 0));
    if (sid && n > 0) out[sid] = n;
  }
  return out;
}

export function loadReportedLedger(todayKey = getMotivationDayKey(), { localDateKey = '' } = {}) {
  const raw = safeParseJson(safeGetItem(REPORTED_LEDGER_KEY), null);
  if (raw && typeof raw === 'object') {
    const rawLocal = String(raw.localDateKey || raw.dayKey || '');
    if (raw.dayKey === todayKey) {
      if (localDateKey && rawLocal && rawLocal !== localDateKey) {
        // User's local calendar rolled over while China dayKey is still the same:
        // fresh local summary starts at 0, so reset local-summary baseline to 0.
        return {
          dayKey: todayKey,
          localDateKey,
          effectiveSec: 0,
          answered: 0,
          conquered: 0,
          subjectSec: {}
        };
      }
      return {
        dayKey: todayKey,
        localDateKey: localDateKey || rawLocal || todayKey,
        effectiveSec: Math.max(0, Number(raw.effectiveSec) || 0),
        answered: Math.max(0, Number(raw.answered) || 0),
        conquered: Math.max(0, Number(raw.conquered) || 0),
        subjectSec: sanitizeSubjectSecMap(raw.subjectSec)
      };
    }
    if (localDateKey && rawLocal === localDateKey) {
      // China midnight rolled over while non-UTC+8 local calendar date is still the same:
      // preserve already-reported baseline of `localDateKey` so yesterday's local study is NEVER re-reported today.
      return {
        dayKey: todayKey,
        localDateKey,
        effectiveSec: Math.max(0, Number(raw.effectiveSec) || 0),
        answered: Math.max(0, Number(raw.answered) || 0),
        conquered: Math.max(0, Number(raw.conquered) || 0),
        subjectSec: sanitizeSubjectSecMap(raw.subjectSec)
      };
    }
  }
  return {
    dayKey: todayKey,
    localDateKey: localDateKey || todayKey,
    effectiveSec: 0,
    answered: 0,
    conquered: 0,
    subjectSec: {}
  };
}

function saveReportedLedger(ledger) {
  safeSetItem(REPORTED_LEDGER_KEY, ledger);
}

/**
 * Call immediately after Cloud Sync / transfer bundle merge so study time imported
 * from Device A is NEVER double-reported by Device B under a second client_id.
 */
export function reconcileReportedLedgerAfterSync(explicitDayKey = '') {
  const now = Date.now();
  const hasExplicitKey = typeof explicitDayKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(explicitDayKey);
  const localTodayKey = hasExplicitKey ? explicitDayKey : getLocalDateKey(now);
  const ledgerKey = hasExplicitKey ? explicitDayKey : getMotivationDayKey(now);
  const sum = getTodaySummary(localTodayKey);
  const prev = loadReportedLedger(ledgerKey, { localDateKey: localTodayKey });
  const mergedSubSec = { ...(prev.subjectSec || {}) };
  for (const [sid, sec] of Object.entries(sum.subjectSec || {})) {
    const n = Math.max(0, Math.round(Number(sec) || 0));
    if (n > (mergedSubSec[sid] || 0)) mergedSubSec[sid] = n;
  }
  saveReportedLedger({
    dayKey: ledgerKey,
    localDateKey: localTodayKey,
    effectiveSec: Math.max(prev.effectiveSec, Math.round(sum.effectiveSec || 0)),
    answered: Math.max(prev.answered, Math.round(sum.answered || 0)),
    conquered: Math.max(prev.conquered, Math.round(sum.conqueredWrong || 0)),
    subjectSec: mergedSubSec
  });
}

function computePerSubjectDeltas(sumSubSec = {}, reportedSubSec = {}, maxTotal = 85) {
  const rawEntries = [];
  let rawSum = 0;
  for (const [sid, total] of Object.entries(sumSubSec || {})) {
    if (!sid || sid === 'hub' || sid === 'unknown') continue;
    const d = Math.max(0, Math.round((Number(total) || 0) - (Number(reportedSubSec?.[sid]) || 0)));
    if (d > 0) {
      rawEntries.push([sid, d]);
      rawSum += d;
    }
  }
  if (!rawEntries.length || maxTotal <= 0) return {};
  rawEntries.sort((a, b) => b[1] - a[1]);
  if (rawSum <= maxTotal) {
    return Object.fromEntries(rawEntries);
  }
  const scaled = {};
  let left = maxTotal;
  for (let i = 0; i < rawEntries.length && left > 0; i++) {
    const [sid, d] = rawEntries[i];
    const share =
      i === rawEntries.length - 1 ? Math.min(left, d) : Math.min(left, Math.max(1, Math.round((maxTotal * d) / rawSum)));
    if (share > 0) {
      scaled[sid] = share;
      left -= share;
    }
  }
  return scaled;
}

/**
 * Flush newly verified local study progress (`effectiveSec`, `answered`, `conqueredWrong`)
 * to `/motivation/heartbeat` with an in-flight mutex (prevents concurrent double-sends).
 */
export async function syncVerifiedStudyDelta({ subjectId = '', checkinAck = false, keepalive = false } = {}) {
  if (!hasCloudApi() || isLocalBrowserDevHost()) return { ok: false, skipped: true };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, skipped: true };
  if (inFlightFlush) return inFlightFlush;

  const task = (async () => {
    const now = Date.now();
    // Pair local summary date with China leaderboard dayKey so non-UTC+8 timezones never lose or double-report study time
    const localTodayKey = getLocalDateKey(now);
    const ledgerKey = getMotivationDayKey(now);
    const sum = getTodaySummary(localTodayKey);
    const reported = loadReportedLedger(ledgerKey, { localDateKey: localTodayKey });

    const deltaEff = Math.max(0, Math.round((sum.effectiveSec || 0) - reported.effectiveSec));
    const deltaAns = Math.max(0, Math.round((sum.answered || 0) - reported.answered));
    const deltaConq = Math.max(0, Math.round((sum.conqueredWrong || 0) - reported.conquered));

    if (deltaEff < 5 && deltaAns === 0 && deltaConq === 0 && !checkinAck) {
      return { ok: true, skipped: true };
    }

    // Align claimed time with server MIN_HEARTBEAT_GAP_SEC (5s) & wall-clock elapsed so rapid triggers never waste claims
    const gapSec = lastHeartbeatSuccessAt > 0 ? Math.max(0, Math.floor((now - lastHeartbeatSuccessAt) / 1000)) : 65;
    if (gapSec < 6 && deltaAns === 0 && deltaConq === 0 && !checkinAck) {
      return { ok: true, skipped: true };
    }
    const maxClaimableSec = lastHeartbeatSuccessAt > 0 ? (gapSec < 6 ? 0 : Math.min(85, gapSec)) : 65;
    const sendEff = Math.min(maxClaimableSec, deltaEff);
    const sendAns = Math.min(25, deltaAns);
    const sendConq = Math.min(15, deltaConq);

    if (sendEff === 0 && sendAns === 0 && sendConq === 0 && !checkinAck) {
      return { ok: true, skipped: true };
    }

    const subjectDeltas = computePerSubjectDeltas(sum.subjectSec, reported.subjectSec, sendEff);
    const primaryDeltaSid = Object.keys(subjectDeltas)[0] || '';
    const effectiveSubjectId = subjectId || primaryDeltaSid;

    const res = await motFetch('/motivation/heartbeat', {
      method: 'POST',
      includeClientId: true,
      keepalive,
      body: {
        client_id: getPresenceClientId(),
        subject_id: effectiveSubjectId,
        subject_deltas: Object.keys(subjectDeltas).length ? subjectDeltas : undefined,
        delta_effective_sec: sendEff,
        delta_answered: sendAns,
        delta_conquered: sendConq,
        checkin_ack: checkinAck
      }
    });

    if (res.ok && res.data?.ok && res.data.schemaReady !== false) {
      const writeApplied = res.data.writeApplied !== false;
      if (writeApplied) {
        lastHeartbeatSuccessAt = Date.now();
      }
      // Re-read ledger fresh after await to avoid clobbering concurrent sync baseline updates
      const latestLedger = loadReportedLedger(ledgerKey, { localDateKey: localTodayKey });
      const credited = writeApplied ? Math.max(0, Number(res.data.creditedSec ?? 0)) : 0;
      const creditedAns = writeApplied ? Math.max(0, Number(res.data.creditedAnswered ?? sendAns)) : 0;
      const creditedConq = writeApplied ? Math.max(0, Number(res.data.creditedConquered ?? sendConq)) : 0;

      const nextSubSec = { ...(latestLedger.subjectSec || {}) };
      if (credited > 0 && Object.keys(subjectDeltas).length > 0) {
        const subTotal = Object.values(subjectDeltas).reduce((a, b) => a + b, 0) || 1;
        let rem = credited;
        const entries = Object.entries(subjectDeltas);
        for (let i = 0; i < entries.length && rem > 0; i++) {
          const [sid, v] = entries[i];
          const share =
            i === entries.length - 1 ? Math.min(rem, v) : Math.min(rem, Math.max(1, Math.round((credited * v) / subTotal)));
          const baseVal = Number(reported.subjectSec?.[sid] || 0);
          nextSubSec[sid] = Math.max(Number(nextSubSec[sid] || 0), baseVal + share);
          rem -= share;
        }
      } else if (credited > 0 && effectiveSubjectId) {
        const baseVal = Number(reported.subjectSec?.[effectiveSubjectId] || 0);
        nextSubSec[effectiveSubjectId] = Math.max(Number(nextSubSec[effectiveSubjectId] || 0), baseVal + credited);
      }

      saveReportedLedger({
        dayKey: ledgerKey,
        localDateKey: localTodayKey,
        effectiveSec: Math.max(latestLedger.effectiveSec, reported.effectiveSec + credited),
        answered: Math.max(latestLedger.answered, reported.answered + creditedAns),
        conquered: Math.max(latestLedger.conquered, reported.conquered + creditedConq),
        subjectSec: nextSubSec
      });
      publishSnapshot(res.data);

      // If offline / multi-minute question backlog remains (>= 15s) and not blocked on AFK check-in, drain smoothly
      const remainingEff = Math.max(0, deltaEff - credited);
      if (remainingEff >= 15 && !res.data.needsCheckin && !catchupTimer) {
        catchupTimer = setTimeout(() => {
          catchupTimer = null;
          if (typeof document === 'undefined' || document.visibilityState !== 'hidden') {
            syncVerifiedStudyDelta({ subjectId: effectiveSubjectId }).catch(() => {});
          }
        }, 16_000);
      }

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
  if (!hasCloudApi() || isLocalBrowserDevHost()) {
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
    } else if (document.visibilityState === 'hidden') {
      flushNow({ keepalive: true }).catch(() => {});
    }
  };
  const onPageHide = () => {
    flushNow({ keepalive: true }).catch(() => {});
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVis);
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', onPageHide);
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
      if (catchupTimer) {
        clearTimeout(catchupTimer);
        catchupTimer = null;
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVis);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('pagehide', onPageHide);
      }
      teardownSocket();
    }
  };
}
