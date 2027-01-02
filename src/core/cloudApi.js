/**
 * Unified Cloud API Client for Final Exam Hub (Cloudflare Worker + D1)
 *
 * Covers:
 * - Anonymous presence heartbeat & optional public online counter
 * - Live approved wiki overrides & no-login wiki submissions
 * - One-click question errata reports
 * - Admin Console API (session-stored Bearer token)
 */
import { COMMENTS_CONFIG } from '../subjects/registry.js';

const CLIENT_ID_KEY = 'feh-presence-cid-v1';
const ADMIN_TOKEN_KEY = 'feh-admin-token-v1';

const wikiOverrideCache = new Map();
let fallbackPresenceClientId = '';

export function getApiBase() {
  const ep = String(COMMENTS_CONFIG?.endpoint || '').trim();
  if (!ep || COMMENTS_CONFIG?.provider === 'local') return '';
  return ep.replace(/\/+$/, '');
}

export function hasCloudApi() {
  return Boolean(getApiBase());
}

function generateSecureClientId() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(12);
      crypto.getRandomValues(bytes);
      const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
      return `c_${hex}`;
    }
  } catch {
    // fallback below
  }
  return `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getPresenceClientId() {
  try {
    let cid = localStorage.getItem(CLIENT_ID_KEY);
    if (cid && /^[a-zA-Z0-9_-]{8,64}$/.test(cid)) return cid;
    cid = fallbackPresenceClientId || generateSecureClientId();
    fallbackPresenceClientId = cid;
    localStorage.setItem(CLIENT_ID_KEY, cid);
    return cid;
  } catch {
    if (!fallbackPresenceClientId) {
      fallbackPresenceClientId = generateSecureClientId();
    }
    return fallbackPresenceClientId;
  }
}

export function getStoredAdminToken() {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredAdminToken(token) {
  try {
    const clean = String(token || '').trim();
    if (clean) sessionStorage.setItem(ADMIN_TOKEN_KEY, clean);
    else sessionStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    // ignore
  }
}

async function apiJson(path, { method = 'GET', body = null, admin = false, includeClientId = false } = {}) {
  const base = getApiBase();
  if (!base) {
    return { ok: false, status: 0, error: '当前未配置云端 API 服务地址' };
  }
  const headers = { 'Content-Type': 'application/json' };
  if (includeClientId || admin) {
    headers['X-Client-Id'] = getPresenceClientId();
  }
  if (admin) {
    const token = getStoredAdminToken();
    if (!token) return { ok: false, status: 401, error: '请先输入管理员口令登录' };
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
    return { ok: false, status: 0, error: '无法连接云端服务（可能处于离线状态）' };
  }
}

// ==================== Presence Heartbeat ====================
export function isLocalBrowserDevHost() {
  try {
    if (typeof window === 'undefined') return false;
    if (window.__TAURI_INTERNALS__ || window.__TAURI__) return false;
    if (typeof window.Capacitor?.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) {
      return false;
    }
    if (window.Capacitor?.isNative) return false;
    const proto = String(window.location?.protocol || '').toLowerCase();
    if (proto === 'tauri:' || proto === 'capacitor:') return false;
    const h = String(window.location?.hostname || '').toLowerCase();
    return h === 'localhost' || h === '127.0.0.1' || h === '::1';
  } catch {
    return false;
  }
}

const PRESENCE_IDLE_THRESHOLD_MS = 3 * 60 * 1000; // 3 min without interaction & without active timer/audio = idle

export async function sendPresencePing({
  subjectId = '',
  page = '',
  segmentSubjectId = undefined,
  segmentPage = undefined,
  deltaActiveMs = undefined,
  isIdle = false,
  flushReason = ''
} = {}) {
  if (!hasCloudApi() || isLocalBrowserDevHost()) return { ok: false, showPublicOnline: false, onlineCount: null };
  const body = {
    client_id: getPresenceClientId(),
    subject_id: subjectId || '',
    page: page || ''
  };
  if (segmentSubjectId !== undefined) body.segment_subject_id = segmentSubjectId || '';
  if (segmentPage !== undefined) body.segment_page = segmentPage || '';
  if (typeof deltaActiveMs === 'number' && Number.isFinite(deltaActiveMs)) {
    body.delta_active_ms = Math.max(0, Math.round(deltaActiveMs));
  }
  if (isIdle) body.is_idle = true;
  if (flushReason) body.flush_reason = flushReason;

  const res = await apiJson('/presence/ping', {
    method: 'POST',
    body
  });
  if (!res.ok) return { ok: false, showPublicOnline: false, onlineCount: null };
  return {
    ok: true,
    showPublicOnline: Boolean(res.data?.showPublicOnline),
    onlineCount: typeof res.data?.onlineCount === 'number' ? res.data.onlineCount : null
  };
}

export function sendPresenceLeave({ deltaActiveMs = undefined, segmentSubjectId = undefined, segmentPage = undefined } = {}) {
  const base = getApiBase();
  if (!base || isLocalBrowserDevHost()) return;
  const bodyObj = { client_id: getPresenceClientId() };
  if (typeof deltaActiveMs === 'number' && Number.isFinite(deltaActiveMs) && deltaActiveMs > 0) {
    bodyObj.delta_active_ms = Math.max(0, Math.round(deltaActiveMs));
  }
  if (segmentSubjectId !== undefined) bodyObj.segment_subject_id = segmentSubjectId || '';
  if (segmentPage !== undefined) bodyObj.segment_page = segmentPage || '';
  const payload = JSON.stringify(bodyObj);
  const url = `${base}/presence/leave`;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([payload], { type: 'text/plain;charset=UTF-8' });
      if (navigator.sendBeacon(url, blob)) return;
    }
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: payload,
      keepalive: true
    }).catch(() => {});
  } catch {
    // ignore unload network errors
  }
}

export function startPresenceHeartbeat({
  getContext,
  onUpdate,
  isStudyTimerActive = () => false,
  intervalMs = 60_000,
  idleThresholdMs = PRESENCE_IDLE_THRESHOLD_MS
}) {
  if (!hasCloudApi()) return { pingNow: () => {}, stop: () => {} };
  let lastSuccessAt = 0;
  let lastAttemptAt = 0;
  let lastInteractionAt = Date.now();
  let lastTickAt = Date.now();
  let pendingActiveMs = 0;
  let isCurrentlyIdle = false;

  const initCtx = getContext ? getContext() : {};
  let activeSegSub = initCtx.subjectId || '';
  let activeSegPage = initCtx.page || '';
  let lastCtxKey = `${activeSegSub}:${activeSegPage}`;

  const computeIdleNow = (now = Date.now()) => {
    try {
      if (typeof isStudyTimerActive === 'function' && isStudyTimerActive()) return false;
    } catch {
      // ignore
    }
    return now - lastInteractionAt >= idleThresholdMs;
  };

  const sampleElapsedIntoSegment = (now = Date.now()) => {
    const isHidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
    const idleNow = computeIdleNow(now);
    if (!isHidden && !isCurrentlyIdle) {
      const activeUntil = idleNow ? Math.min(now, lastInteractionAt + idleThresholdMs) : now;
      const step = Math.max(0, Math.min(activeUntil - lastTickAt, 180_000));
      pendingActiveMs = Math.min(180_000, pendingActiveMs + step);
    }
    isCurrentlyIdle = idleNow;
    lastTickAt = now;
    return idleNow;
  };

  const pingNow = async (force = false, reason = '') => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden' && reason !== 'hide') return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const now = Date.now();
    const wasIdle = isCurrentlyIdle;
    const idleNow = sampleElapsedIntoSegment(now);

    const ctx = getContext ? getContext() : {};
    const nextSub = ctx.subjectId || '';
    const nextPage = ctx.page || '';
    const ctxKey = `${nextSub}:${nextPage}`;
    const switched = ctxKey !== lastCtxKey;
    const idleTransition = wasIdle !== idleNow;
    const flushReason = reason || (switched ? 'switch' : idleTransition ? (idleNow ? 'idle' : 'resume') : 'heartbeat');

    const minGapMs = switched || idleTransition ? 1500 : 30_000;
    if (!force && !switched && !idleTransition && now - lastSuccessAt < minGapMs) return;
    if (!force && !switched && !idleTransition && now - lastAttemptAt < 4000) return;

    lastAttemptAt = now;
    const segSubToReport = activeSegSub;
    const segPageToReport = activeSegPage;
    const deltaToReport = pendingActiveMs;
    pendingActiveMs = 0;
    activeSegSub = nextSub;
    activeSegPage = nextPage;
    lastCtxKey = ctxKey;

    const status = await sendPresencePing({
      subjectId: nextSub,
      page: nextPage,
      segmentSubjectId: segSubToReport,
      segmentPage: segPageToReport,
      deltaActiveMs: deltaToReport,
      isIdle: idleNow,
      flushReason
    });
    if (status.ok) {
      lastSuccessAt = Date.now();
      if (onUpdate) onUpdate(status);
    } else {
      // Retain unconfirmed delta (capped) if network hiccuped
      pendingActiveMs = Math.min(180_000, pendingActiveMs + deltaToReport);
    }
  };

  const onUserActivity = () => {
    const now = Date.now();
    const wasIdle = isCurrentlyIdle;
    lastInteractionAt = now;
    if (wasIdle) {
      isCurrentlyIdle = false;
      lastTickAt = now;
      pingNow(true, 'resume');
    }
  };

  const idleWatchTimer = setInterval(() => {
    const now = Date.now();
    if (!isCurrentlyIdle && computeIdleNow(now)) {
      // Settle active duration immediately upon entering 3-min idle state
      pingNow(true, 'idle');
    }
  }, 15_000);

  const timer = setInterval(() => pingNow(true, 'heartbeat'), intervalMs);
  const onVis = () => {
    const now = Date.now();
    if (document.visibilityState === 'hidden') {
      sampleElapsedIntoSegment(now);
      const ctx = getContext ? getContext() : {};
      if (ctx.page !== 'admin' && pendingActiveMs >= 3000) {
        const delta = pendingActiveMs;
        pendingActiveMs = 0;
        sendPresencePing({
          subjectId: ctx.subjectId || '',
          page: ctx.page || '',
          segmentSubjectId: activeSegSub,
          segmentPage: activeSegPage,
          deltaActiveMs: delta,
          isIdle: isCurrentlyIdle,
          flushReason: 'switch'
        }).catch(() => {});
      }
      return;
    }
    if (document.visibilityState === 'visible') {
      lastInteractionAt = now;
      isCurrentlyIdle = false;
      lastTickAt = now;
      pingNow(false, 'resume');
    }
  };
  const onOnline = () => {
    lastTickAt = Date.now();
    pingNow(true, 'resume');
  };
  const onPageHide = () => {
    const now = Date.now();
    sampleElapsedIntoSegment(now);
    const ctx = getContext ? getContext() : {};
    if (ctx.page === 'admin') return;
    const delta = pendingActiveMs;
    pendingActiveMs = 0;
    sendPresenceLeave({
      deltaActiveMs: delta,
      segmentSubjectId: activeSegSub,
      segmentPage: activeSegPage
    });
  };

  const activityEvents = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
  if (typeof window !== 'undefined') {
    for (const ev of activityEvents) {
      window.addEventListener(ev, onUserActivity, { passive: true });
    }
  }
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('online', onOnline);
  window.addEventListener('pagehide', onPageHide);
  pingNow(true, 'boot');

  return {
    pingNow: (force = false) => pingNow(force, 'switch'),
    stop() {
      clearInterval(timer);
      clearInterval(idleWatchTimer);
      if (typeof window !== 'undefined') {
        for (const ev of activityEvents) {
          window.removeEventListener(ev, onUserActivity);
        }
      }
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('pagehide', onPageHide);
    }
  };
}

// ==================== Wiki Overrides & Submissions ====================
export async function fetchCloudWikiOverride(subjectId, { force = false } = {}) {
  if (!subjectId || !hasCloudApi()) return null;
  if (!force && wikiOverrideCache.has(subjectId)) return wikiOverrideCache.get(subjectId);
  const res = await apiJson(`/wiki?subject_id=${encodeURIComponent(subjectId)}`);
  if (!res.ok) return null;
  const wiki = res.data?.wiki || null;
  wikiOverrideCache.set(subjectId, wiki);
  return wiki;
}

export function invalidateWikiOverrideCache(subjectId = null) {
  if (subjectId) wikiOverrideCache.delete(subjectId);
  else wikiOverrideCache.clear();
}

export function mergeOfficialAndCloudWiki(officialWiki = {}, cloudWiki = null) {
  if (!cloudWiki || typeof cloudWiki !== 'object') return officialWiki || {};
  const base = { ...(officialWiki || {}) };
  for (const field of ['teacher', 'major', 'studyDuration', 'difficulty', 'examFormat', 'scopeSummary']) {
    if (cloudWiki[field]) base[field] = cloudWiki[field];
  }
  const officialTips = Array.isArray(base.tips) ? base.tips : [];
  const cloudTips = Array.isArray(cloudWiki.tips) ? cloudWiki.tips : [];
  const seen = new Set(officialTips.map((t) => `${t.title}|${t.content}`));
  const mergedTips = [...cloudTips.filter((t) => !seen.has(`${t.title}|${t.content}`)), ...officialTips];
  base.tips = mergedTips;
  base.contributors = [...new Set([...(cloudWiki.contributors || []), ...(base.contributors || [])])];
  if (cloudWiki.updatedAt && (!base.updatedAt || cloudWiki.updatedAt >= base.updatedAt)) {
    base.updatedAt = cloudWiki.updatedAt;
  }
  return base;
}

export async function submitWikiProposal({ subjectId, author, patch }) {
  return apiJson('/wiki/submissions', {
    method: 'POST',
    body: { subject_id: subjectId, author, patch, client_id: getPresenceClientId() }
  });
}

// ==================== Question Errata Reports ====================
export async function submitQuestionReport({
  subjectId,
  questionId,
  questionLabel = '',
  questionSnippet = '',
  category = '答案有误',
  detail,
  reporter = ''
}) {
  return apiJson('/reports', {
    method: 'POST',
    body: {
      subject_id: subjectId,
      question_id: questionId,
      question_label: questionLabel,
      question_snippet: questionSnippet,
      category,
      detail,
      reporter,
      client_id: getPresenceClientId()
    }
  });
}

// ==================== Admin Console API ====================
export const adminApi = {
  createSession: (token) =>
    apiJson('/admin/session', { method: 'POST', body: { token }, includeClientId: true }),
  destroySession: () => apiJson('/admin/session', { method: 'DELETE', admin: true }),
  getOverview: () => apiJson('/admin/overview', { admin: true }),
  updateSettings: (patch) => apiJson('/admin/settings', { method: 'PATCH', body: patch, admin: true }),
  listComments: ({ status = 'all', subjectId = '', q = '', paged = true, limit = 30, offset = 0 } = {}) => {
    const qs = new URLSearchParams({ status });
    if (subjectId) qs.set('subject_id', subjectId);
    if (q) qs.set('q', q);
    if (paged) {
      qs.set('paged', '1');
      qs.set('limit', String(limit));
      qs.set('offset', String(offset));
    }
    return apiJson(`/admin/comments?${qs.toString()}`, { admin: true });
  },
  updateComment: (id, patch) =>
    apiJson(`/admin/comments/${encodeURIComponent(id)}`, { method: 'PATCH', body: patch, admin: true }),
  deleteComment: (id) =>
    apiJson(`/admin/comments/${encodeURIComponent(id)}`, { method: 'DELETE', admin: true }),
  listWikiSubmissions: (statusOrOpts = 'pending') => {
    const opts =
      typeof statusOrOpts === 'string'
        ? { status: statusOrOpts, paged: false, limit: 30, offset: 0 }
        : { status: 'pending', paged: true, limit: 30, offset: 0, ...(statusOrOpts || {}) };
    const qs = new URLSearchParams({ status: opts.status });
    if (opts.paged) {
      qs.set('paged', '1');
      qs.set('limit', String(opts.limit));
      qs.set('offset', String(opts.offset));
    }
    return apiJson(`/admin/wiki-submissions?${qs.toString()}`, { admin: true });
  },
  reviewWikiSubmission: (id, { action, reviewNote = '' }) =>
    apiJson(`/admin/wiki-submissions/${encodeURIComponent(id)}/review`, {
      method: 'POST',
      body: { action, review_note: reviewNote },
      admin: true
    }),
  listReports: ({ status = 'open', subjectId = '', paged = true, limit = 30, offset = 0 } = {}) => {
    const qs = new URLSearchParams({ status });
    if (subjectId) qs.set('subject_id', subjectId);
    if (paged) {
      qs.set('paged', '1');
      qs.set('limit', String(limit));
      qs.set('offset', String(offset));
    }
    return apiJson(`/admin/reports?${qs.toString()}`, { admin: true });
  },
  updateReport: (id, patch) =>
    apiJson(`/admin/reports/${encodeURIComponent(id)}`, { method: 'PATCH', body: patch, admin: true }),
  deleteReport: (id) =>
    apiJson(`/admin/reports/${encodeURIComponent(id)}`, { method: 'DELETE', admin: true })
};
