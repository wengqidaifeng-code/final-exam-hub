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

async function apiJson(path, { method = 'GET', body = null, admin = false } = {}) {
  const base = getApiBase();
  if (!base) {
    return { ok: false, status: 0, error: '当前未配置云端 API 服务地址' };
  }
  const headers = { 'Content-Type': 'application/json' };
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
function isLocalDevHost() {
  try {
    const h = String(window.location?.hostname || '').toLowerCase();
    return h === 'localhost' || h === '127.0.0.1' || h === '::1';
  } catch {
    return false;
  }
}

export async function sendPresencePing({ subjectId = '', page = '' } = {}) {
  if (!hasCloudApi() || isLocalDevHost()) return { ok: false, showPublicOnline: false, onlineCount: null };
  const res = await apiJson('/presence/ping', {
    method: 'POST',
    body: {
      client_id: getPresenceClientId(),
      subject_id: subjectId || '',
      page: page || ''
    }
  });
  if (!res.ok) return { ok: false, showPublicOnline: false, onlineCount: null };
  return {
    ok: true,
    showPublicOnline: Boolean(res.data?.showPublicOnline),
    onlineCount: typeof res.data?.onlineCount === 'number' ? res.data.onlineCount : null
  };
}

export function sendPresenceLeave() {
  const base = getApiBase();
  if (!base || isLocalDevHost()) return;
  const payload = JSON.stringify({ client_id: getPresenceClientId() });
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

export function startPresenceHeartbeat({ getContext, onUpdate, intervalMs = 60_000 }) {
  if (!hasCloudApi()) return { pingNow: () => {}, stop: () => {} };
  let lastSuccessAt = 0;
  let lastAttemptAt = 0;
  let lastCtxKey = '';

  const pingNow = async (force = false) => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const now = Date.now();
    const ctx = getContext ? getContext() : {};
    const ctxKey = `${ctx.subjectId || ''}:${ctx.page || ''}`;
    const minGapMs = ctxKey !== lastCtxKey ? 5000 : 30_000;
    if (!force && now - lastSuccessAt < minGapMs) return;
    if (!force && now - lastAttemptAt < 5000) return;
    lastAttemptAt = now;
    const status = await sendPresencePing(ctx);
    if (status.ok) {
      lastSuccessAt = Date.now();
      lastCtxKey = ctxKey;
      if (onUpdate) onUpdate(status);
    }
  };

  const timer = setInterval(() => pingNow(true), intervalMs);
  const onVis = () => {
    if (document.visibilityState === 'visible') pingNow(false);
  };
  const onOnline = () => {
    pingNow(true);
  };
  const onPageHide = () => {
    const ctx = getContext ? getContext() : {};
    if (ctx.page === 'admin') return;
    sendPresenceLeave();
  };
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('online', onOnline);
  window.addEventListener('pagehide', onPageHide);
  pingNow(true);

  return {
    pingNow,
    stop() {
      clearInterval(timer);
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
  getOverview: () => apiJson('/admin/overview', { admin: true }),
  updateSettings: (patch) => apiJson('/admin/settings', { method: 'PATCH', body: patch, admin: true }),
  listComments: ({ status = 'all', subjectId = '', q = '' } = {}) => {
    const qs = new URLSearchParams({ status });
    if (subjectId) qs.set('subject_id', subjectId);
    if (q) qs.set('q', q);
    return apiJson(`/admin/comments?${qs.toString()}`, { admin: true });
  },
  updateComment: (id, patch) =>
    apiJson(`/admin/comments/${encodeURIComponent(id)}`, { method: 'PATCH', body: patch, admin: true }),
  deleteComment: (id) =>
    apiJson(`/admin/comments/${encodeURIComponent(id)}`, { method: 'DELETE', admin: true }),
  listWikiSubmissions: (status = 'pending') =>
    apiJson(`/admin/wiki-submissions?status=${encodeURIComponent(status)}`, { admin: true }),
  reviewWikiSubmission: (id, { action, reviewNote = '' }) =>
    apiJson(`/admin/wiki-submissions/${encodeURIComponent(id)}/review`, {
      method: 'POST',
      body: { action, review_note: reviewNote },
      admin: true
    }),
  listReports: ({ status = 'open', subjectId = '' } = {}) => {
    const qs = new URLSearchParams({ status });
    if (subjectId) qs.set('subject_id', subjectId);
    return apiJson(`/admin/reports?${qs.toString()}`, { admin: true });
  },
  updateReport: (id, patch) =>
    apiJson(`/admin/reports/${encodeURIComponent(id)}`, { method: 'PATCH', body: patch, admin: true }),
  deleteReport: (id) =>
    apiJson(`/admin/reports/${encodeURIComponent(id)}`, { method: 'DELETE', admin: true })
};
