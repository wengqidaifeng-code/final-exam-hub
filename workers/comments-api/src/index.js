/**
 * Cloudflare Worker + D1 API for Final Exam Hub
 *
 * Features:
 * - Course comments (likes, threaded replies, author delete tokens, moderation status & pinning)
 * - Real-time online presence heartbeats & per-subject activity breakdown
 * - No-login course wiki submissions & live approved wiki overrides
 * - One-click practice question errata reports
 * - Secret-protected Admin Review Console (/admin/*) with live site settings
 */

import { handleGroupRoutes } from './groups.js';
import { handleMotivationRoutes } from './motivation.js';
import { handleDownloadRoutes } from './downloads.js';
import { RealtimeHub, broadcastToChannel } from './realtimeHub.js';
import { validateCommentAuthor, validateCommentBody } from './contentFilter.js';

export { RealtimeHub };

const ALLOWED_TAGS = new Set([
  '经验分享',
  '老师评价',
  '复习答疑',
  '题库勘误',
  '巧记口诀',
  '解题思路',
  '避坑提醒',
  '回复'
]);
const ALLOWED_REPORT_CATS = new Set(['答案有误', '解析笔误', '题干/图片有误', '公式渲染异常', '其他建议']);
const ALLOWED_COMMENT_STATUS = new Set(['approved', 'pending', 'hidden']);
const ALLOWED_REPORT_STATUS = new Set(['open', 'resolved', 'ignored']);
const SUBJECT_ID_RE = /^[a-z0-9-]{1,48}$/;
const QUESTION_ID_RE = /^[a-zA-Z0-9._:-]{1,64}$/;
const CLIENT_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;
const VAULT_ID_RE = /^[a-f0-9]{64}$/;
const RELAY_CODE_RE = /^\d{6}$/;
const MAX_BODY_BYTES = 24 * 1024;
const MAX_SYNC_BODY_BYTES = 512 * 1024;
const MAX_SYNC_PAYLOAD_CHARS = 500 * 1024;
const RELAY_TTL_MS = 10 * 60 * 1000;
const SYNC_VAULT_RATE_MAX = 120;
const SYNC_RELAY_CREATE_RATE_MAX = 20;
const SYNC_RELAY_CLAIM_RATE_MAX = 15;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_POSTS = 25;
const ONLINE_WINDOW_MS = 3 * 60 * 1000; // Active within last 3 minutes = online
const RECENT_ACTIVE_WINDOW_MS = 15 * 60 * 1000; // Active within last 15 minutes
const SESSION_GAP_MS = 10 * 60 * 1000; // Gap > 10 minutes starts a new study session
const MAX_PING_DELTA_MS = 3 * 60 * 1000; // Cap per-ping duration accumulation to 3 minutes
const PRESENCE_DB_WRITE_INTERVAL_MS = 60 * 1000; // Coalesce D1 presence writes per client within 60s
const PEAK_SAMPLE_INTERVAL_MS = 30 * 1000; // Sample real-time online peak every 30s regardless of public badge toggle
const SETTINGS_CACHE_TTL_MS = 15 * 1000;
const ONLINE_COUNT_CACHE_TTL_MS = 15 * 1000;
const PRESENCE_RETENTION_MS = 8 * 24 * 60 * 60 * 1000; // Keep 8 days in active_presence
const DAILY_DETAIL_RETENTION_MS = 60 * 24 * 60 * 60 * 1000; // Keep 60 days in presence_daily_users & presence_daily_subjects
const ADMIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12h admin session token TTL
const ADMIN_SESSION_TOKEN_RE = /^adm_[a-f0-9]{64}$/;

const isolateStates = new WeakMap();
const fallbackIsolateKey = {};

function getIsolateState(env) {
  const key = (env && typeof env.DB === 'object' && env.DB) || fallbackIsolateKey;
  let st = isolateStates.get(key);
  if (!st) {
    st = {
      rateLimits: new Map(),
      presenceClients: new Map(),
      settingsCache: null,
      onlineCountCache: null,
      dailyPeakCache: { dayKey: '', peak: 0 },
      lastPeakSampleAt: 0,
      lastRetentionCleanDay: ''
    };
    isolateStates.set(key, st);
  }
  return st;
}

async function runBatchStatements(db, stmts) {
  if (!stmts || !stmts.length) return;
  if (typeof db?.batch === 'function') {
    await db.batch(stmts);
    return;
  }
  for (const s of stmts) {
    await s.run();
  }
}

function checkMemoryRateLimit(state, scope, subject, maxCount, now = Date.now()) {
  const rlKey = `${scope}:${subject}`;
  const row = state.rateLimits.get(rlKey);
  if (!row || now - row.windowStart > RATE_WINDOW_MS) {
    if (state.rateLimits.size > 4000) {
      for (const [k, v] of state.rateLimits.entries()) {
        if (now - v.windowStart > RATE_WINDOW_MS) state.rateLimits.delete(k);
      }
    }
    state.rateLimits.set(rlKey, { windowStart: now, count: 1 });
    return true;
  }
  if (row.count >= maxCount) return false;
  row.count += 1;
  return true;
}

const requestEnvMap = new WeakMap();

function isAllowedOrigin(origin, env = null) {
  if (!origin) return false;
  if (origin === 'https://wengqidaifeng-code.github.io') return true;
  if (/^https:\/\/([a-z0-9-]+\.)?20268686\.xyz$/i.test(origin)) return true;
  if (/^https:\/\/[a-z0-9-]+\.(github\.io|pages\.dev)$/i.test(origin)) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true;
  if (/^https?:\/\/tauri\.localhost(:\d+)?$/i.test(origin)) return true;
  if (/^(tauri|capacitor):\/\/localhost$/i.test(origin)) return true;
  if (/^https:\/\/localhost(:\d+)?$/i.test(origin)) return true;
  if (/^http:\/\/(192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d+)?$/i.test(origin)) {
    return true;
  }
  const extraRaw = String(env?.ALLOWED_ORIGINS || '').trim();
  if (extraRaw) {
    const extras = extraRaw.split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean);
    if (extras.includes(origin.replace(/\/+$/, ''))) return true;
  }
  return false;
}

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const env = requestEnvMap.get(request) || null;
  const allowOrigin = isAllowedOrigin(origin, env) ? origin : 'https://wengqidaifeng-code.github.io';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Delete-Token, X-Group-Token, X-Client-Id, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin'
  };
}

function jsonResponse(request, data, status = 200, extraHeaders = null) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders(request),
      ...(extraHeaders || {})
    }
  });
}

async function readJsonLimited(request, maxBytes = MAX_BODY_BYTES) {
  const len = Number(request.headers.get('Content-Length') || 0);
  if (len > maxBytes) return { error: 'Payload too large', status: 413 };
  const buf = await request.arrayBuffer();
  if (buf.byteLength > maxBytes) return { error: 'Payload too large', status: 413 };
  try {
    const text = new TextDecoder().decode(buf);
    return { data: JSON.parse(text || '{}') };
  } catch {
    return { error: 'Invalid JSON body', status: 400 };
  }
}

function generateSixDigitCode() {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(arr[0] % 1_000_000).padStart(6, '0');
}

function isValidSyncPayload(str) {
  if (typeof str !== 'string') return false;
  const s = str.trim();
  if (!s || s.length > MAX_SYNC_PAYLOAD_CHARS) return false;
  return /^(ENC[12]\.|FEZ\.|FE1\.)/.test(s);
}

async function sha256Hex(input) {
  const bytes = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqual(a, b) {
  const enc = new TextEncoder();
  const ab = enc.encode(String(a || ''));
  const bb = enc.encode(String(b || ''));
  if (ab.length !== bb.length || ab.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) diff |= ab[i] ^ bb[i];
  return diff === 0;
}

function extractBearerToken(request) {
  const auth = request.headers.get('Authorization') || '';
  const m = auth.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : '';
}

function generateAdminSessionToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return `adm_${[...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
}

function requireAdmin(request, env, explicitToken = null) {
  const expected = String(env.ADMIN_TOKEN || '').trim();
  if (!expected) {
    return { ok: false, status: 503, error: '管理员密钥未配置（请在 Worker 设置 ADMIN_TOKEN）' };
  }
  const supplied = explicitToken !== null ? String(explicitToken || '').trim() : extractBearerToken(request);
  if (!timingSafeEqual(expected, supplied)) {
    return { ok: false, status: 401, error: '管理员口令错误或未登录' };
  }
  return { ok: true };
}

/**
 * Campus-NAT-safe admin authentication:
 * - High-entropy issued `adm_<64hex>` session tokens are verified against `admin_sessions`
 *   so an already-authenticated admin is never locked out by classmates on the same campus NAT IP.
 * - Raw `ADMIN_TOKEN` checks enforce failed-login rate limiting BEFORE credential verification
 *   (scoped by IP+clientId when X-Client-Id is present plus an IP ceiling, or pure IP otherwise).
 */
async function authenticateAdminRequest(request, env, { now = Date.now() } = {}) {
  const expected = String(env.ADMIN_TOKEN || '').trim();
  if (!expected) {
    return { ok: false, status: 503, error: '管理员密钥未配置（请在 Worker 设置 ADMIN_TOKEN）' };
  }
  const supplied = extractBearerToken(request);
  if (ADMIN_SESSION_TOKEN_RE.test(supplied)) {
    try {
      const tokenHash = await sha256Hex(supplied);
      const sess = await env.DB.prepare(
        'SELECT token_hash, last_seen_at, expires_at FROM admin_sessions WHERE token_hash = ?'
      )
        .bind(tokenHash)
        .first();
      if (sess && Number(sess.expires_at) > now) {
        if (now - Number(sess.last_seen_at || 0) > 60_000) {
          env.DB.prepare('UPDATE admin_sessions SET last_seen_at = ? WHERE token_hash = ?')
            .bind(now, tokenHash)
            .run()
            .catch(() => {});
        }
        return { ok: true, viaSession: true, tokenHash };
      }
      return { ok: false, status: 401, error: '管理员会话已过期，请重新输入口令登录' };
    } catch {
      return { ok: false, status: 401, error: '管理员会话无效，请重新输入口令登录' };
    }
  }

  const rawCid = String(request.headers.get('X-Client-Id') || '').trim();
  const hasCid = CLIENT_ID_RE.test(rawCid);
  const ipAddr = request.headers.get('CF-Connecting-IP') || 'unknown';
  const scopedKey = hasCid ? `${ipAddr}:${rawCid}` : null;

  let locked = false;
  try {
    if (hasCid) {
      const [clientLocked, ipCeilingLocked] = await Promise.all([
        isRateLimited(env, request, 'admin_fail_cid', 8, scopedKey),
        isRateLimited(env, request, 'admin_fail_ip_cap', 45, ipAddr)
      ]);
      locked = clientLocked || ipCeilingLocked;
    } else {
      locked = await isRateLimited(env, request, 'admin_fail', ADMIN_FAIL_RATE_MAX);
    }
  } catch {
    // Keep auth behavior intact if DB is minimally mocked
  }
  if (locked) {
    return { ok: false, status: 429, error: '口令尝试次数过多，请 10 分钟后再试' };
  }

  const check = requireAdmin(request, env, supplied);
  if (!check.ok) {
    if (check.status === 401) {
      try {
        if (hasCid) {
          await Promise.all([
            checkRateLimit(env, request, 'admin_fail_cid', 8, scopedKey),
            checkRateLimit(env, request, 'admin_fail_ip_cap', 45, ipAddr)
          ]);
        } else {
          await checkRateLimit(env, request, 'admin_fail', ADMIN_FAIL_RATE_MAX);
        }
      } catch {
        // ignore on minimal mock
      }
    }
    return check;
  }
  return { ok: true, viaSession: false };
}

function getChinaDayKey(ms = Date.now()) {
  const d = new Date(ms + 8 * 3600 * 1000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getChinaDayStartMs(ms = Date.now()) {
  const shifted = ms + 8 * 3600 * 1000;
  return shifted - (shifted % 86400000) - 8 * 3600 * 1000;
}

const PRESENCE_CLIENT_RATE_MAX = 40;
const PRESENCE_IP_RATE_MAX = 1200;
const ADMIN_FAIL_RATE_MAX = 15;

async function getRateLimitKey(request, scope, keyPart = null) {
  const subject = keyPart != null ? keyPart : request.headers.get('CF-Connecting-IP') || 'unknown';
  return sha256Hex(`feh-rl:${scope}:${subject}`);
}

async function isRateLimited(env, request, scope = 'post', maxCount = RATE_MAX_POSTS, keyPart = null) {
  const ipHash = await getRateLimitKey(request, scope, keyPart);
  const now = Date.now();
  const row = await env.DB.prepare('SELECT window_start, count FROM rate_limits WHERE ip_hash = ?')
    .bind(ipHash)
    .first();
  if (!row || now - Number(row.window_start) > RATE_WINDOW_MS) {
    return false;
  }
  return Number(row.count) >= maxCount;
}

async function checkRateLimit(env, request, scope = 'post', maxCount = RATE_MAX_POSTS, keyPart = null) {
  const ipHash = await getRateLimitKey(request, scope, keyPart);
  const now = Date.now();
  const row = await env.DB.prepare('SELECT window_start, count FROM rate_limits WHERE ip_hash = ?')
    .bind(ipHash)
    .first();

  if (!row || now - Number(row.window_start) > RATE_WINDOW_MS) {
    await env.DB.prepare(
      'INSERT INTO rate_limits (ip_hash, window_start, count) VALUES (?, ?, 1) ON CONFLICT(ip_hash) DO UPDATE SET window_start = excluded.window_start, count = 1'
    )
      .bind(ipHash, now)
      .run();
    if (Math.random() < 0.05) {
      await env.DB.prepare('DELETE FROM rate_limits WHERE window_start < ?')
        .bind(now - RATE_WINDOW_MS * 2)
        .run();
    }
    return true;
  }

  if (Number(row.count) >= maxCount) {
    return false;
  }

  await env.DB.prepare('UPDATE rate_limits SET count = count + 1 WHERE ip_hash = ?')
    .bind(ipHash)
    .run();
  return true;
}

async function getSiteSettings(env, { bypassCache = false } = {}) {
  const state = getIsolateState(env);
  const now = Date.now();
  if (!bypassCache && state.settingsCache && now - state.settingsCache.at < SETTINGS_CACHE_TTL_MS) {
    return { ...state.settingsCache.val };
  }
  const defaults = {
    comment_moderation_mode: 'post_review', // 'post_review' | 'pre_review'
    show_public_online: true,
    show_study_beacon: true,
    daily_pool_target_min: 6000
  };
  try {
    const { results } = await env.DB.prepare('SELECT key, value FROM site_settings').all();
    for (const row of results || []) {
      if (row.key === 'comment_moderation_mode' && ['post_review', 'pre_review'].includes(row.value)) {
        defaults.comment_moderation_mode = row.value;
      }
      if (row.key === 'show_public_online') {
        defaults.show_public_online = row.value === 'true';
      }
      if (row.key === 'show_study_beacon') {
        defaults.show_study_beacon = row.value !== 'false';
      }
      if (row.key === 'daily_pool_target_min') {
        const n = Number(row.value);
        if (Number.isFinite(n) && n >= 60 && n <= 100000) defaults.daily_pool_target_min = Math.round(n);
      }
    }
    state.settingsCache = { val: { ...defaults }, at: now };
  } catch {
    // Graceful fallback if table not yet migrated
  }
  return defaults;
}

async function setSiteSetting(env, key, value) {
  const nowIso = new Date().toISOString();
  await env.DB.prepare(
    'INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at'
  )
    .bind(key, String(value), nowIso)
    .run();
  const state = getIsolateState(env);
  state.settingsCache = null;
}

async function recordDailyPeakIfHigher(env, dayKey, onlineCount, now = Date.now()) {
  if (onlineCount <= 0) return;
  const state = getIsolateState(env);
  if (state.dailyPeakCache.dayKey === dayKey && onlineCount <= state.dailyPeakCache.peak) {
    return;
  }
  state.dailyPeakCache = { dayKey, peak: onlineCount };
  try {
    await env.DB.prepare(
      `INSERT INTO presence_daily_stats (day_key, peak_online, peak_at, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(day_key) DO UPDATE SET
         peak_online = CASE WHEN excluded.peak_online > presence_daily_stats.peak_online THEN excluded.peak_online ELSE presence_daily_stats.peak_online END,
         peak_at = CASE WHEN excluded.peak_online > presence_daily_stats.peak_online THEN excluded.peak_at ELSE presence_daily_stats.peak_at END,
         updated_at = excluded.updated_at`
    )
      .bind(dayKey, onlineCount, now, now)
      .run();
  } catch {
    // Graceful fallback if presence_daily_stats not yet migrated
  }
}

async function queryLiveOnlineCount(env, now = Date.now()) {
  let row;
  try {
    row = await env.DB.prepare(
      `SELECT COUNT(*) AS cnt FROM active_presence
       WHERE last_seen >= ? AND is_online = 1 AND page != 'admin'`
    )
      .bind(now - ONLINE_WINDOW_MS)
      .first();
  } catch {
    row = await env.DB.prepare(
      `SELECT COUNT(*) AS cnt FROM active_presence WHERE last_seen >= ? AND page != 'admin'`
    )
      .bind(now - ONLINE_WINDOW_MS)
      .first();
  }
  return Number(row?.cnt || 0);
}

/**
 * Sample live online count & persist daily aggregate stats into `presence_daily_stats`
 * regardless of `show_public_online`, preventing overnight DAU/duration loss when admin console isn't opened.
 */
async function sampleOnlineAndPersistDailyStats(env, now = Date.now(), { force = false } = {}) {
  const state = getIsolateState(env);
  if (!force && state.lastPeakSampleAt > 0 && now - state.lastPeakSampleAt < PEAK_SAMPLE_INTERVAL_MS) {
    return state.onlineCountCache?.count ?? null;
  }
  state.lastPeakSampleAt = now;
  const dayKey = getChinaDayKey(now);
  const count = await queryLiveOnlineCount(env, now);
  state.onlineCountCache = { count, at: now };

  let agg = null;
  try {
    const pduAgg = await env.DB.prepare(
      `SELECT COUNT(*) AS dau,
              COALESCE(SUM(active_ms), 0) AS total_ms,
              COALESCE(SUM(sessions), 0) AS total_sess
       FROM presence_daily_users
       WHERE day_key = ?`
    )
      .bind(dayKey)
      .first();
    if (pduAgg && Number(pduAgg.dau || 0) > 0) {
      agg = {
        dau: Number(pduAgg.dau || 0),
        totalMs: Math.round(Number(pduAgg.total_ms || 0)),
        totalSess: Math.max(1, Number(pduAgg.total_sess || 0))
      };
    }
  } catch {
    // Fallback before 0009 migration
  }

  if (agg) {
    state.dailyPeakCache = {
      dayKey,
      peak: state.dailyPeakCache.dayKey === dayKey ? Math.max(state.dailyPeakCache.peak, count) : count
    };
    try {
      await env.DB.prepare(
        `INSERT INTO presence_daily_stats (day_key, peak_online, peak_at, dau, total_active_ms, total_sessions, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(day_key) DO UPDATE SET
           peak_online = CASE WHEN excluded.peak_online > presence_daily_stats.peak_online THEN excluded.peak_online ELSE presence_daily_stats.peak_online END,
           peak_at = CASE WHEN excluded.peak_online > presence_daily_stats.peak_online THEN excluded.peak_at ELSE presence_daily_stats.peak_at END,
           dau = MAX(presence_daily_stats.dau, excluded.dau),
           total_active_ms = MAX(presence_daily_stats.total_active_ms, excluded.total_active_ms),
           total_sessions = MAX(presence_daily_stats.total_sessions, excluded.total_sessions),
           updated_at = excluded.updated_at`
      )
        .bind(dayKey, count, count > 0 ? now : 0, agg.dau, agg.totalMs, agg.totalSess, now)
        .run();
      return count;
    } catch {
      // Fallback below
    }
  }

  if (count > 0) {
    await recordDailyPeakIfHigher(env, dayKey, count, now);
  }
  return count;
}

async function getCachedPublicOnlineCount(env, now = Date.now()) {
  const state = getIsolateState(env);
  if (state.onlineCountCache && now - state.onlineCountCache.at < ONLINE_COUNT_CACHE_TTL_MS) {
    return state.onlineCountCache.count;
  }
  const count = await queryLiveOnlineCount(env, now);
  state.onlineCountCache = { count, at: now };
  if (count > 0) {
    await recordDailyPeakIfHigher(env, getChinaDayKey(now), count, now);
  }
  return count;
}

async function getOnlineSummary(env, now = Date.now()) {
  const cutoff = now - ONLINE_WINDOW_MS;
  const recent15mCutoff = now - RECENT_ACTIVE_WINDOW_MS;
  const wauCutoff = now - 7 * 24 * 60 * 60 * 1000;
  const wauStartDayKey = getChinaDayKey(now - 6 * 24 * 60 * 60 * 1000);
  const todayKey = getChinaDayKey(now);
  const todayStartMs = getChinaDayStartMs(now);

  let schemaUpgraded = true;
  let detailTablesReady = false;
  let todayRows = [];
  try {
    const res = await env.DB.prepare(
      `SELECT client_id, subject_id, page, first_seen, last_seen, session_started_at, today_active_ms, today_sessions, is_online
       FROM active_presence
       WHERE day_key = ? AND page != 'admin'`
    )
      .bind(todayKey)
      .all();
    todayRows = res.results || [];
  } catch {
    schemaUpgraded = false;
    const res = await env.DB.prepare(
      `SELECT client_id, subject_id, page, first_seen, last_seen
       FROM active_presence
       WHERE day_key = ? AND page != 'admin'`
    )
      .bind(todayKey)
      .all();
    todayRows = (res.results || []).map((r) => ({
      ...r,
      session_started_at: r.first_seen,
      today_active_ms: Math.max(0, Math.min(Number(r.last_seen || 0) - Number(r.first_seen || 0), 4 * 3600 * 1000)),
      today_sessions: 1,
      is_online: 1
    }));
  }

  let pduRows = [];
  let pdsRows = [];
  if (schemaUpgraded) {
    try {
      const [uRes, sRes] = await Promise.all([
        env.DB.prepare(
          `SELECT client_id, first_seen_at, last_seen_at, active_ms, sessions, is_new_user, last_subject_id, last_page
           FROM presence_daily_users
           WHERE day_key = ?`
        )
          .bind(todayKey)
          .all(),
        env.DB.prepare(
          `SELECT subject_id, page, client_id, active_ms, visit_count
           FROM presence_daily_subjects
           WHERE day_key = ?`
        )
          .bind(todayKey)
          .all()
      ]);
      pduRows = uRes?.results || [];
      pdsRows = sRes?.results || [];
      detailTablesReady = true;
    } catch {
      detailTablesReady = false;
    }
  }

  const isoState = getIsolateState(env);
  let onlineTotal = 0;
  let active15m = 0;
  let newUsersToday = 0;
  let totalSessionsToday = 0;
  let totalActiveMsToday = 0;
  let onlineElapsedTotalMs = 0;

  const onlineSubMap = new Map();
  const todaySubMap = new Map(); // subject_id -> { clients: Set, totalMs: number }
  const todayPageMap = new Map(); // page -> { clients: Set, totalMs: number }
  const durationsSec = [];
  const buckets = [
    { key: 'lt1m', label: '< 1 分钟', count: 0 },
    { key: '1_5m', label: '1–5 分钟', count: 0 },
    { key: '5_15m', label: '5–15 分钟', count: 0 },
    { key: '15_30m', label: '15–30 分钟', count: 0 },
    { key: 'gt30m', label: '30+ 分钟', count: 0 }
  ];

  const apByClient = new Map();
  for (let idx = 0; idx < todayRows.length; idx++) {
    const r = todayRows[idx];
    const cid = r.client_id ? String(r.client_id) : `__anon_${idx}`;
    apByClient.set(cid, r);

    const lastSeen = Number(r.last_seen || 0);
    const isOnlineFlag = Number(r.is_online ?? 1) === 1;
    const isLive = isOnlineFlag && lastSeen >= cutoff;
    const isRecent15m = lastSeen >= recent15mCutoff;
    const subKey = r.subject_id ? String(r.subject_id) : '_hub';

    if (isLive) {
      onlineTotal += 1;
      onlineSubMap.set(subKey, (onlineSubMap.get(subKey) || 0) + 1);
      const memInfo = isoState.presenceClients.get(cid);
      const isIdle = Boolean(memInfo?.isIdle);
      const sessStart = Number(r.session_started_at || 0) || lastSeen;
      const rawSessionElapsed = Math.max(0, Math.min(now - sessStart, 6 * 3600 * 1000));
      const rowActiveCap = Math.max(0, Number(r.today_active_ms || 0)) + (isIdle ? 0 : Math.min(Math.max(0, now - lastSeen), MAX_PING_DELTA_MS));
      // Bound current session elapsed when idle/disconnected gaps occurred
      onlineElapsedTotalMs += rowActiveCap > 0 ? Math.min(rawSessionElapsed, Math.max(rowActiveCap, Math.min(rawSessionElapsed, SESSION_GAP_MS))) : Math.min(rawSessionElapsed, MAX_PING_DELTA_MS);
    }
    if (isRecent15m) active15m += 1;
  }

  // Merge presence_daily_users + active_presence so both 0009 detail rows and mid-day/legacy rows are 100% preserved
  const mergedUsers = new Map();
  for (const u of pduRows) {
    if (!u.client_id) continue;
    mergedUsers.set(String(u.client_id), {
      clientId: String(u.client_id),
      isNew: Number(u.is_new_user || 0) === 1 || Number(u.first_seen_at || 0) >= todayStartMs,
      sessions: Math.max(1, Number(u.sessions || 1)),
      activeMs: Math.max(0, Number(u.active_ms || 0)),
      lastSeen: Number(u.last_seen_at || 0),
      fallbackSub: u.last_subject_id ? String(u.last_subject_id) : '_hub',
      fallbackPage: u.last_page ? String(u.last_page) : 'hub'
    });
  }
  for (const [cid, r] of apByClient.entries()) {
    const prev = mergedUsers.get(cid);
    const apActive = Math.max(0, Number(r.today_active_ms || 0));
    const apSessions = Math.max(1, Number(r.today_sessions || 1));
    const apFirst = Number(r.first_seen || 0);
    const apLast = Number(r.last_seen || 0);
    const isOnlineFlag = Number(r.is_online ?? 1) === 1;
    const isLive = isOnlineFlag && apLast >= cutoff;
    const isIdle = Boolean(isoState.presenceClients.get(cid)?.isIdle);
    const liveTailMs = isLive && schemaUpgraded && !isIdle ? Math.min(Math.max(0, now - apLast), MAX_PING_DELTA_MS) : 0;

    if (!prev) {
      mergedUsers.set(cid, {
        clientId: cid,
        isNew: apFirst >= todayStartMs,
        sessions: apSessions,
        activeMs: apActive + liveTailMs,
        lastSeen: apLast,
        fallbackSub: r.subject_id ? String(r.subject_id) : '_hub',
        fallbackPage: r.page ? String(r.page) : 'hub'
      });
    } else {
      prev.activeMs = Math.max(prev.activeMs, apActive) + liveTailMs;
      prev.sessions = Math.max(prev.sessions, apSessions);
      prev.lastSeen = Math.max(prev.lastSeen, apLast);
    }
  }

  for (const u of mergedUsers.values()) {
    if (u.isNew) newUsersToday += 1;
    totalSessionsToday += u.sessions;
    totalActiveMsToday += u.activeMs;
    const durSec = Math.round(u.activeMs / 1000);
    durationsSec.push(durSec);
    if (durSec < 60) buckets[0].count += 1;
    else if (durSec < 300) buckets[1].count += 1;
    else if (durSec < 900) buckets[2].count += 1;
    else if (durSec < 1800) buckets[3].count += 1;
    else buckets[4].count += 1;
  }

  // Per-subject & per-module breakdown from `presence_daily_subjects` (with seamless fallback for clients only in active_presence)
  const clientsInDetailSubjects = new Set();
  for (const s of pdsRows) {
    const cid = String(s.client_id || '');
    if (!cid || s.page === 'admin') continue;
    clientsInDetailSubjects.add(cid);
    const subKey = s.subject_id ? String(s.subject_id) : '_hub';
    const pageKey = s.page ? String(s.page) : 'hub';
    const ms = Math.max(0, Number(s.active_ms || 0));

    let subEntry = todaySubMap.get(subKey);
    if (!subEntry) {
      subEntry = { clients: new Set(), totalMs: 0 };
      todaySubMap.set(subKey, subEntry);
    }
    subEntry.clients.add(cid);
    subEntry.totalMs += ms;

    let pageEntry = todayPageMap.get(pageKey);
    if (!pageEntry) {
      pageEntry = { clients: new Set(), totalMs: 0 };
      todayPageMap.set(pageKey, pageEntry);
    }
    pageEntry.clients.add(cid);
    pageEntry.totalMs += ms;
  }

  for (const u of mergedUsers.values()) {
    if (clientsInDetailSubjects.has(u.clientId)) continue;
    let subEntry = todaySubMap.get(u.fallbackSub);
    if (!subEntry) {
      subEntry = { clients: new Set(), totalMs: 0 };
      todaySubMap.set(u.fallbackSub, subEntry);
    }
    subEntry.clients.add(u.clientId);
    subEntry.totalMs += u.activeMs;

    let pageEntry = todayPageMap.get(u.fallbackPage);
    if (!pageEntry) {
      pageEntry = { clients: new Set(), totalMs: 0 };
      todayPageMap.set(u.fallbackPage, pageEntry);
    }
    pageEntry.clients.add(u.clientId);
    pageEntry.totalMs += u.activeMs;
  }

  // Also include cross-midnight online users whose day_key might still be yesterday
  try {
    const crossMidnight = await env.DB.prepare(
      `SELECT subject_id, COUNT(*) AS cnt FROM active_presence
       WHERE last_seen >= ? AND day_key != ? AND is_online = 1 AND page != 'admin'
       GROUP BY subject_id`
    )
      .bind(cutoff, todayKey)
      .all();
    for (const r of crossMidnight.results || []) {
      const c = Number(r.cnt || 0);
      if (c > 0) {
        onlineTotal += c;
        const sk = r.subject_id ? String(r.subject_id) : '_hub';
        onlineSubMap.set(sk, (onlineSubMap.get(sk) || 0) + c);
      }
    }
  } catch {
    // ignore on legacy schema
  }

  const dauToday = mergedUsers.size;
  const returningUsersToday = Math.max(0, dauToday - newUsersToday);
  const avgDurationSec = dauToday > 0 ? Math.round(totalActiveMsToday / dauToday / 1000) : 0;
  const avgSessionDurationSec =
    totalSessionsToday > 0 ? Math.round(totalActiveMsToday / totalSessionsToday / 1000) : 0;
  const currentOnlineAvgSec = onlineTotal > 0 ? Math.round(onlineElapsedTotalMs / onlineTotal / 1000) : 0;
  const totalStudyMinutesToday = Math.round(totalActiveMsToday / 60000);
  const avgSessionsPerUser = dauToday > 0 ? Number((totalSessionsToday / dauToday).toFixed(1)) : 0;

  durationsSec.sort((a, b) => a - b);
  let medianDurationSec = 0;
  if (durationsSec.length > 0) {
    const mid = Math.floor(durationsSec.length / 2);
    medianDurationSec =
      durationsSec.length % 2 === 1
        ? durationsSec[mid]
        : Math.round((durationsSec[mid - 1] + durationsSec[mid]) / 2);
  }

  // WAU (7 days): prefer exact distinct count across 60-day `presence_daily_users` + fallback to `active_presence`
  let wau7d = dauToday;
  try {
    const [apWau, pduWau] = await Promise.all([
      env.DB.prepare(`SELECT COUNT(*) AS cnt FROM active_presence WHERE last_seen >= ? AND page != 'admin'`)
        .bind(wauCutoff)
        .first(),
      detailTablesReady
        ? env.DB.prepare(`SELECT COUNT(DISTINCT client_id) AS cnt FROM presence_daily_users WHERE day_key >= ?`)
            .bind(wauStartDayKey)
            .first()
            .catch(() => null)
        : Promise.resolve(null)
    ]);
    wau7d = Math.max(dauToday, Number(apWau?.cnt || 0), Number(pduWau?.cnt || 0));
  } catch {
    // ignore
  }

  // Also query verified anti-AFK effective study totals from `daily_study_leaderboard` for side-by-side comparison
  let effectiveStudyToday = null;
  try {
    const effRow = await env.DB.prepare(
      `SELECT COALESCE(SUM(effective_sec), 0) AS eff_sec,
              COALESCE(SUM(answered_count), 0) AS ans_cnt,
              COUNT(*) AS learners
       FROM daily_study_leaderboard
       WHERE day_key = ? AND effective_sec > 0`
    )
      .bind(todayKey)
      .first();
    if (effRow && effRow.learners != null) {
      effectiveStudyToday = {
        totalMinutes: Math.round(Number(effRow.eff_sec || 0) / 60),
        totalSec: Number(effRow.eff_sec || 0),
        answeredCount: Number(effRow.ans_cnt || 0),
        learnersCount: Number(effRow.learners || 0)
      };
    }
  } catch {
    effectiveStudyToday = null;
  }

  // Snapshot today's stats & fetch 7-day trend from presence_daily_stats
  let peakOnlineToday = onlineTotal;
  let peakOnlineAt = onlineTotal > 0 ? now : 0;
  let dailyTrend = [];
  try {
    await env.DB.prepare(
      `INSERT INTO presence_daily_stats (day_key, peak_online, peak_at, dau, total_active_ms, total_sessions, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(day_key) DO UPDATE SET
         peak_online = CASE WHEN excluded.peak_online > presence_daily_stats.peak_online THEN excluded.peak_online ELSE presence_daily_stats.peak_online END,
         peak_at = CASE WHEN excluded.peak_online > presence_daily_stats.peak_online THEN excluded.peak_at ELSE presence_daily_stats.peak_at END,
         dau = MAX(presence_daily_stats.dau, excluded.dau),
         total_active_ms = MAX(presence_daily_stats.total_active_ms, excluded.total_active_ms),
         total_sessions = MAX(presence_daily_stats.total_sessions, excluded.total_sessions),
         updated_at = excluded.updated_at`
    )
      .bind(todayKey, onlineTotal, onlineTotal > 0 ? now : 0, dauToday, Math.round(totalActiveMsToday), totalSessionsToday, now)
      .run();

    const { results: trendRows } = await env.DB.prepare(
      `SELECT day_key, peak_online, peak_at, dau, total_active_ms, total_sessions
       FROM presence_daily_stats
       ORDER BY day_key DESC
       LIMIT 7`
    ).all();

    dailyTrend = (trendRows || [])
      .map((r) => {
        const d = Number(r.dau || 0);
        const ms = Number(r.total_active_ms || 0);
        if (r.day_key === todayKey) {
          peakOnlineToday = Math.max(onlineTotal, Number(r.peak_online || 0));
          peakOnlineAt = Number(r.peak_at || 0);
        }
        return {
          day_key: r.day_key,
          dau: d,
          peak_online: Number(r.peak_online || 0),
          avgDurationSec: d > 0 ? Math.round(ms / d / 1000) : 0,
          totalStudyMinutes: Math.round(ms / 60000)
        };
      })
      .reverse();
  } catch {
    // Graceful fallback if presence_daily_stats not yet migrated
    dailyTrend = [
      {
        day_key: todayKey,
        dau: dauToday,
        peak_online: peakOnlineToday,
        avgDurationSec,
        totalStudyMinutes: totalStudyMinutesToday
      }
    ];
  }

  const onlineBySubject = [...onlineSubMap.entries()]
    .map(([subject_id, count]) => ({ subject_id, count }))
    .sort((a, b) => b.count - a.count);

  const todayBySubject = [...todaySubMap.entries()]
    .map(([subject_id, info]) => {
      const d = info.clients.size;
      return {
        subject_id,
        dau: d,
        totalActiveSec: Math.round(info.totalMs / 1000),
        avgDurationSec: d > 0 ? Math.round(info.totalMs / d / 1000) : 0
      };
    })
    .sort((a, b) => b.dau - a.dau || b.totalActiveSec - a.totalActiveSec);

  const todayByPage = [...todayPageMap.entries()]
    .map(([page, info]) => ({
      page,
      count: info.clients.size,
      totalActiveSec: Math.round(info.totalMs / 1000)
    }))
    .sort((a, b) => b.count - a.count || b.totalActiveSec - a.totalActiveSec);

  return {
    onlineTotal,
    active15m,
    dauToday,
    wau7d,
    newUsersToday,
    returningUsersToday,
    avgDurationSec,
    medianDurationSec,
    avgSessionDurationSec,
    currentOnlineAvgSec,
    totalStudyMinutesToday,
    effectiveStudyToday,
    avgSessionsPerUser,
    peakOnlineToday,
    peakOnlineAt,
    peakSamplingSec: Math.round(PEAK_SAMPLE_INTERVAL_MS / 1000),
    onlineWindowMinutes: Math.round(ONLINE_WINDOW_MS / 60000),
    durationBuckets: buckets,
    onlineBySubject,
    todayBySubject,
    todayByPage,
    dailyTrend,
    schemaUpgraded,
    detailTablesReady
  };
}

function sanitizeWikiPatch(raw) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const cleanStr = (v, max = 1200) => String(v || '').trim().slice(0, max);
  const out = {
    teacher: cleanStr(obj.teacher, 120),
    major: cleanStr(obj.major, 120),
    studyDuration: cleanStr(obj.studyDuration, 120),
    difficulty: cleanStr(obj.difficulty, 160),
    examFormat: cleanStr(obj.examFormat, 600),
    scopeSummary: cleanStr(obj.scopeSummary, 1200)
  };
  if (obj.newTip && typeof obj.newTip === 'object' && String(obj.newTip.content || '').trim()) {
    out.newTip = {
      title: cleanStr(obj.newTip.title, 80) || '复习经验分享',
      tag: cleanStr(obj.newTip.tag, 24) || '学长学姐经验',
      content: cleanStr(obj.newTip.content, 2000),
      author: cleanStr(obj.newTip.author, 32) || '匿名同学',
      date: cleanStr(obj.newTip.date, 16) || getChinaDayKey()
    };
  }
  return out;
}

function mergeWikiOverride(existing, patch, author) {
  const base = existing && typeof existing === 'object' ? { ...existing } : {};
  for (const field of ['teacher', 'major', 'studyDuration', 'difficulty', 'examFormat', 'scopeSummary']) {
    if (patch[field]) base[field] = patch[field];
  }
  const tips = Array.isArray(base.tips) ? [...base.tips] : [];
  if (patch.newTip && patch.newTip.content) {
    tips.unshift(patch.newTip);
  }
  base.tips = tips.slice(0, 50);
  const contributors = new Set(Array.isArray(base.contributors) ? base.contributors : []);
  if (author && author !== '匿名同学') contributors.add(author);
  base.contributors = [...contributors].slice(0, 50);
  base.updatedAt = getChinaDayKey();
  return base;
}

export default {
  async fetch(request, env) {
    if (env) requestEnvMap.set(request, env);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    try {
      if (request.method === 'GET' && path === '/health') {
        return jsonResponse(request, { ok: true, service: 'final-exam-hub-comments', version: 3 });
      }

      // ==================== Cloud Sync Vault (Long-Term Passphrase Sync) ====================
      if (request.method === 'POST' && path === '/sync/vault/pull') {
        const allowed = await checkRateLimit(env, request, 'sync_vault_pull', SYNC_VAULT_RATE_MAX);
        if (!allowed) {
          return jsonResponse(request, { error: '同步请求过于频繁，请稍后再试' }, 429);
        }
        const parsed = await readJsonLimited(request, 8 * 1024);
        if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
        const vaultId = String(parsed.data?.vault_id || '').trim().toLowerCase();
        if (!VAULT_ID_RE.test(vaultId)) {
          return jsonResponse(request, { error: '无效的同步空间标识' }, 400);
        }
        const knownRevision = Number(parsed.data?.known_revision || 0);
        const row = await env.DB.prepare(
          'SELECT payload, revision, updated_at, byte_size FROM sync_vaults WHERE vault_hash = ?'
        )
          .bind(vaultId)
          .first();
        if (!row) {
          return jsonResponse(request, { exists: false, revision: 0, payload: null, updated_at: 0 });
        }
        const currentRev = Number(row.revision || 1);
        if (knownRevision > 0 && currentRev === knownRevision) {
          return jsonResponse(request, {
            exists: true,
            unchanged: true,
            revision: currentRev,
            payload: null,
            updated_at: Number(row.updated_at || 0),
            byte_size: Number(row.byte_size || 0)
          });
        }
        return jsonResponse(request, {
          exists: true,
          unchanged: false,
          revision: currentRev,
          payload: row.payload,
          updated_at: Number(row.updated_at || 0),
          byte_size: Number(row.byte_size || 0)
        });
      }

      if (request.method === 'POST' && path === '/sync/vault/push') {
        const allowed = await checkRateLimit(env, request, 'sync_vault_push', SYNC_VAULT_RATE_MAX);
        if (!allowed) {
          return jsonResponse(request, { error: '同步上传过于频繁，请稍后再试' }, 429);
        }
        const parsed = await readJsonLimited(request, MAX_SYNC_BODY_BYTES);
        if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
        const data = parsed.data || {};
        const vaultId = String(data.vault_id || '').trim().toLowerCase();
        if (!VAULT_ID_RE.test(vaultId)) {
          return jsonResponse(request, { error: '无效的同步空间标识' }, 400);
        }
        const payload = typeof data.payload === 'string' ? data.payload.trim() : '';
        if (!isValidSyncPayload(payload)) {
          return jsonResponse(request, { error: '同步数据格式无效或超出大小限制（500 KB）' }, 400);
        }
        const hasBaseRev = data.base_revision !== undefined && data.base_revision !== null;
        const baseRevision = hasBaseRev ? Number(data.base_revision) : null;
        const existing = await env.DB.prepare(
          'SELECT payload, revision, updated_at FROM sync_vaults WHERE vault_hash = ?'
        )
          .bind(vaultId)
          .first();

        if (existing && hasBaseRev && Number(existing.revision) !== baseRevision) {
          return jsonResponse(
            request,
            {
              error: '云端存在更新版本，需先拉取合并',
              conflict: true,
              revision: Number(existing.revision),
              payload: existing.payload,
              updated_at: Number(existing.updated_at || 0)
            },
            409
          );
        }

        const now = Date.now();
        const nextRevision = existing ? Number(existing.revision || 0) + 1 : 1;
        await env.DB.prepare(
          `INSERT INTO sync_vaults (vault_hash, payload, revision, byte_size, updated_at, created_at)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(vault_hash) DO UPDATE SET
             payload = excluded.payload,
             revision = excluded.revision,
             byte_size = excluded.byte_size,
             updated_at = excluded.updated_at`
        )
          .bind(vaultId, payload, nextRevision, payload.length, now, now)
          .run();

        return jsonResponse(request, {
          ok: true,
          revision: nextRevision,
          updated_at: now,
          byte_size: payload.length
        });
      }

      if (request.method === 'POST' && path === '/sync/vault/delete') {
        const allowed = await checkRateLimit(env, request, 'sync_vault_del', 30);
        if (!allowed) {
          return jsonResponse(request, { error: '操作过于频繁，请稍后再试' }, 429);
        }
        const parsed = await readJsonLimited(request, 8 * 1024);
        if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
        const vaultId = String(parsed.data?.vault_id || '').trim().toLowerCase();
        if (!VAULT_ID_RE.test(vaultId)) {
          return jsonResponse(request, { error: '无效的同步空间标识' }, 400);
        }
        await env.DB.prepare('DELETE FROM sync_vaults WHERE vault_hash = ?').bind(vaultId).run();
        return jsonResponse(request, { ok: true });
      }

      // ==================== One-Time 6-Digit Sync Relay ====================
      if (request.method === 'POST' && path === '/sync/relay') {
        const allowed = await checkRateLimit(env, request, 'sync_relay_create', SYNC_RELAY_CREATE_RATE_MAX);
        if (!allowed) {
          return jsonResponse(request, { error: '生成短码过于频繁，请稍后再试' }, 429);
        }
        const parsed = await readJsonLimited(request, MAX_SYNC_BODY_BYTES);
        if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
        const data = parsed.data || {};
        const payload = typeof data.payload === 'string' ? data.payload.trim() : '';
        if (!isValidSyncPayload(payload)) {
          return jsonResponse(request, { error: '同步数据格式无效或超出大小限制（500 KB）' }, 400);
        }
        const maxUses = Math.min(5, Math.max(1, Number(data.max_uses) || 1));
        const now = Date.now();
        const expiresAt = now + RELAY_TTL_MS;

        // Clean up expired relays opportunistically
        await env.DB.prepare('DELETE FROM sync_relays WHERE expires_at <= ?').bind(now).run();

        let code = '';
        for (let attempt = 0; attempt < 6; attempt++) {
          const candidate = generateSixDigitCode();
          const clash = await env.DB.prepare('SELECT code FROM sync_relays WHERE code = ? AND expires_at > ?')
            .bind(candidate, now)
            .first();
          if (!clash) {
            code = candidate;
            break;
          }
        }
        if (!code) {
          return jsonResponse(request, { error: '暂时无法分配短码，请重试' }, 503);
        }

        await env.DB.prepare(
          `INSERT INTO sync_relays (code, payload, byte_size, created_at, expires_at, remaining_uses)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(code) DO UPDATE SET
             payload = excluded.payload,
             byte_size = excluded.byte_size,
             created_at = excluded.created_at,
             expires_at = excluded.expires_at,
             remaining_uses = excluded.remaining_uses`
        )
          .bind(code, payload, payload.length, now, expiresAt, maxUses)
          .run();

        return jsonResponse(request, {
          ok: true,
          code,
          expires_at: expiresAt,
          ttl_sec: Math.round(RELAY_TTL_MS / 1000),
          max_uses: maxUses
        });
      }

      if (request.method === 'POST' && path === '/sync/relay/claim') {
        const allowed = await checkRateLimit(env, request, 'sync_relay_claim', SYNC_RELAY_CLAIM_RATE_MAX);
        if (!allowed) {
          return jsonResponse(request, { error: '尝试次数过多，请 10 分钟后再试' }, 429);
        }
        const parsed = await readJsonLimited(request, 4 * 1024);
        if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
        const code = String(parsed.data?.code || '').replace(/\s+/g, '');
        if (!RELAY_CODE_RE.test(code)) {
          return jsonResponse(request, { error: '请输入 6 位数字同步短码' }, 400);
        }
        const now = Date.now();
        const row = await env.DB.prepare(
          'SELECT code, payload, created_at, expires_at, remaining_uses FROM sync_relays WHERE code = ?'
        )
          .bind(code)
          .first();

        if (!row || Number(row.expires_at) <= now || Number(row.remaining_uses) <= 0) {
          if (row) {
            await env.DB.prepare('DELETE FROM sync_relays WHERE code = ?').bind(code).run();
          }
          return jsonResponse(request, { error: '短码不存在或已过期（有效期 10 分钟，用完即失效）' }, 404);
        }

        const nextUses = Math.max(0, Number(row.remaining_uses) - 1);
        if (nextUses === 0) {
          await env.DB.prepare('DELETE FROM sync_relays WHERE code = ?').bind(code).run();
        } else {
          await env.DB.prepare('UPDATE sync_relays SET remaining_uses = ? WHERE code = ?')
            .bind(nextUses, code)
            .run();
        }

        return jsonResponse(request, {
          ok: true,
          payload: row.payload,
          created_at: Number(row.created_at || 0),
          remaining_uses: nextUses
        });
      }

      // ==================== Presence (Online Heartbeat) ====================
      if (request.method === 'POST' && path === '/presence/ping') {
        const now = Date.now();
        const isoState = getIsolateState(env);
        const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
        const ipAllowed = checkMemoryRateLimit(isoState, 'presence_ip', clientIp, PRESENCE_IP_RATE_MAX, now);
        if (!ipAllowed) {
          return jsonResponse(request, { error: '心跳请求过于频繁，请稍后再试' }, 429);
        }
        const parsed = await readJsonLimited(request);
        if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
        const payload = parsed.data || {};
        const clientId = String(payload.client_id || '').trim();
        if (!CLIENT_ID_RE.test(clientId)) {
          return jsonResponse(request, { error: 'Invalid client_id' }, 400);
        }
        const clientAllowed = checkMemoryRateLimit(
          isoState,
          'presence_client',
          clientId,
          PRESENCE_CLIENT_RATE_MAX,
          now
        );
        if (!clientAllowed) {
          return jsonResponse(request, { error: '心跳请求过于频繁，请稍后再试' }, 429);
        }
        const rawSub = String(payload.subject_id || '').trim();
        const subjectId = rawSub && SUBJECT_ID_RE.test(rawSub) ? rawSub : '';
        const page = String(payload.page || '').trim().slice(0, 64);
        const dayKey = getChinaDayKey(now);

        const origin = request.headers.get('Origin') || '';
        const isLocalOrigin = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
        if (isLocalOrigin) {
          const settings = await getSiteSettings(env);
          const onlineCount = settings.show_public_online ? await getCachedPublicOnlineCount(env, now) : null;
          return jsonResponse(request, {
            ok: true,
            showPublicOnline: settings.show_public_online,
            onlineCount
          });
        }

        // Exclude admin console visits from student presence / DAU metrics
        if (page === 'admin') {
          isoState.presenceClients.delete(clientId);
          isoState.onlineCountCache = null;
          try {
            await env.DB.prepare('UPDATE active_presence SET is_online = 0 WHERE client_id = ? AND is_online = 1')
              .bind(clientId)
              .run();
          } catch {
            // ignore on legacy schema
          }
          const settings = await getSiteSettings(env);
          const onlineCount = settings.show_public_online ? await getCachedPublicOnlineCount(env, now) : null;
          return jsonResponse(request, {
            ok: true,
            showPublicOnline: settings.show_public_online,
            onlineCount
          });
        }

        const prevClient = isoState.presenceClients.get(clientId);
        const isIdle = Boolean(payload.is_idle);
        const flushReason = String(payload.flush_reason || '').trim();
        const hasExplicitDelta = typeof payload.delta_active_ms === 'number' && Number.isFinite(payload.delta_active_ms);
        const shouldWritePresence =
          !prevClient ||
          now - prevClient.lastDbWriteAt >= PRESENCE_DB_WRITE_INTERVAL_MS ||
          prevClient.subjectId !== subjectId ||
          prevClient.page !== page ||
          prevClient.dayKey !== dayKey ||
          Boolean(prevClient.isIdle) !== isIdle ||
          ['switch', 'idle', 'resume'].includes(flushReason);

        if (shouldWritePresence) {
          const todayStartMs = getChinaDayStartMs(now);
          let prevDbRow = null;
          try {
            prevDbRow = await env.DB.prepare(
              'SELECT subject_id, page, first_seen, last_seen, day_key, is_online FROM active_presence WHERE client_id = ?'
            )
              .bind(clientId)
              .first();
          } catch {
            prevDbRow = null;
          }

          let creditedDeltaMs = 0;
          let isNewUserToday = 1;
          let isNewSession = true;
          if (prevDbRow) {
            const prevFirst = Number(prevDbRow.first_seen || now);
            const prevLast = Number(prevDbRow.last_seen || now);
            const wasOnline = Number(prevDbRow.is_online ?? 1) === 1;
            const wallGapMs = Math.max(0, now - prevLast);
            isNewUserToday = prevFirst >= todayStartMs ? 1 : 0;
            isNewSession = !wasOnline || wallGapMs > SESSION_GAP_MS;

            if (hasExplicitDelta) {
              const wallCap = isNewSession
                ? Math.min(60_000, MAX_PING_DELTA_MS)
                : Math.min(MAX_PING_DELTA_MS, wallGapMs + 5000);
              creditedDeltaMs = Math.max(0, Math.min(Math.round(payload.delta_active_ms), wallCap));
            } else {
              const wasIdle = Boolean(prevClient?.isIdle);
              creditedDeltaMs =
                isNewSession || wasIdle || isIdle ? 0 : Math.min(wallGapMs, MAX_PING_DELTA_MS);
            }
          } else if (hasExplicitDelta && payload.delta_active_ms > 0) {
            creditedDeltaMs = Math.min(30_000, Math.max(0, Math.round(payload.delta_active_ms)));
          }

          const rawSegSub =
            payload.segment_subject_id !== undefined
              ? String(payload.segment_subject_id || '').trim()
              : String(prevDbRow?.subject_id ?? prevClient?.subjectId ?? subjectId ?? '').trim();
          const segSub = rawSegSub && SUBJECT_ID_RE.test(rawSegSub) ? rawSegSub : '_hub';
          const rawSegPage =
            payload.segment_page !== undefined
              ? String(payload.segment_page || '').trim().slice(0, 64)
              : String(prevDbRow?.page ?? prevClient?.page ?? page ?? 'portal').trim().slice(0, 64);
          const segPage = rawSegPage || 'portal';
          const curSub = subjectId || '_hub';
          const curPage = page || 'portal';

          const segStartMs = now - creditedDeltaMs;
          const yesterdayMs =
            creditedDeltaMs > 0 && segStartMs < todayStartMs
              ? Math.min(creditedDeltaMs, todayStartMs - segStartMs)
              : 0;
          const todayMs = Math.max(0, creditedDeltaMs - yesterdayMs);
          const resetSessStart = isIdle || Boolean(prevClient?.isIdle) || isNewSession;

          try {
            if (hasExplicitDelta || isIdle || Boolean(prevClient?.isIdle)) {
              await env.DB.prepare(
                `INSERT INTO active_presence (
                   client_id, subject_id, page, first_seen, last_seen, day_key,
                   session_started_at, today_active_ms, today_sessions, is_online
                 )
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 1)
                 ON CONFLICT(client_id) DO UPDATE SET
                   subject_id = excluded.subject_id,
                   page = excluded.page,
                   today_active_ms = CASE
                     WHEN active_presence.day_key != excluded.day_key THEN ?
                     ELSE active_presence.today_active_ms + ?
                   END,
                   today_sessions = CASE
                     WHEN active_presence.day_key != excluded.day_key THEN 1
                     WHEN (excluded.last_seen - active_presence.last_seen) > ? OR active_presence.is_online = 0 THEN active_presence.today_sessions + 1
                     ELSE active_presence.today_sessions
                   END,
                   session_started_at = CASE
                     WHEN active_presence.day_key != excluded.day_key
                       OR active_presence.session_started_at = 0
                       OR ? = 1
                     THEN excluded.last_seen
                     ELSE active_presence.session_started_at
                   END,
                   last_seen = excluded.last_seen,
                   day_key = excluded.day_key,
                   is_online = 1`
              )
                .bind(
                  clientId,
                  subjectId,
                  page,
                  now,
                  now,
                  dayKey,
                  now,
                  todayMs,
                  todayMs,
                  todayMs,
                  SESSION_GAP_MS,
                  resetSessStart ? 1 : 0
                )
                .run();
            } else {
              await env.DB.prepare(
                `INSERT INTO active_presence (
                   client_id, subject_id, page, first_seen, last_seen, day_key,
                   session_started_at, today_active_ms, today_sessions, is_online
                 )
                 VALUES (?, ?, ?, ?, ?, ?, ?, 0, 1, 1)
                 ON CONFLICT(client_id) DO UPDATE SET
                   subject_id = excluded.subject_id,
                   page = excluded.page,
                   today_active_ms = CASE
                     WHEN active_presence.day_key != excluded.day_key THEN 0
                     WHEN active_presence.is_online = 0 OR (excluded.last_seen - active_presence.last_seen) > ? THEN active_presence.today_active_ms
                     ELSE active_presence.today_active_ms + MIN(MAX(0, excluded.last_seen - active_presence.last_seen), ?)
                   END,
                   today_sessions = CASE
                     WHEN active_presence.day_key != excluded.day_key THEN 1
                     WHEN (excluded.last_seen - active_presence.last_seen) > ? THEN active_presence.today_sessions + 1
                     ELSE active_presence.today_sessions
                   END,
                   session_started_at = CASE
                     WHEN active_presence.day_key != excluded.day_key
                       OR active_presence.session_started_at = 0
                       OR (excluded.last_seen - active_presence.last_seen) > ?
                     THEN excluded.last_seen
                     ELSE active_presence.session_started_at
                   END,
                   last_seen = excluded.last_seen,
                   day_key = excluded.day_key,
                   is_online = 1`
              )
                .bind(
                  clientId,
                  subjectId,
                  page,
                  now,
                  now,
                  dayKey,
                  now,
                  SESSION_GAP_MS,
                  MAX_PING_DELTA_MS,
                  SESSION_GAP_MS,
                  SESSION_GAP_MS
                )
                .run();
            }
          } catch {
            await env.DB.prepare(
              `INSERT INTO active_presence (client_id, subject_id, page, first_seen, last_seen, day_key)
               VALUES (?, ?, ?, ?, ?, ?)
               ON CONFLICT(client_id) DO UPDATE SET
                 subject_id = excluded.subject_id,
                 page = excluded.page,
                 last_seen = excluded.last_seen,
                 day_key = excluded.day_key`
            )
              .bind(clientId, subjectId, page, now, now, dayKey)
              .run();
          }

          // Batch-persist 60-day daily user & per-subject/module breakdown tables
          try {
            const detailStmts = [];
            if (yesterdayMs > 0 && segPage !== 'admin') {
              const yesterdayKey = getChinaDayKey(todayStartMs - 1000);
              detailStmts.push(
                env.DB.prepare(
                  `INSERT INTO presence_daily_users
                    (day_key, client_id, first_seen_at, last_seen_at, active_ms, sessions, is_new_user, last_subject_id, last_page, updated_at)
                   VALUES (?, ?, ?, ?, ?, 1, 0, ?, ?, ?)
                   ON CONFLICT(day_key, client_id) DO UPDATE SET
                     active_ms = presence_daily_users.active_ms + excluded.active_ms,
                     last_seen_at = MAX(presence_daily_users.last_seen_at, excluded.last_seen_at),
                     updated_at = excluded.updated_at`
                ).bind(yesterdayKey, clientId, segStartMs, todayStartMs - 1, yesterdayMs, segSub, segPage, now),
                env.DB.prepare(
                  `INSERT INTO presence_daily_subjects
                    (day_key, subject_id, page, client_id, active_ms, visit_count, last_seen_at)
                   VALUES (?, ?, ?, ?, ?, 1, ?)
                   ON CONFLICT(day_key, subject_id, page, client_id) DO UPDATE SET
                     active_ms = presence_daily_subjects.active_ms + excluded.active_ms,
                     last_seen_at = MAX(presence_daily_subjects.last_seen_at, excluded.last_seen_at)`
                ).bind(yesterdayKey, segSub, segPage, clientId, yesterdayMs, todayStartMs - 1)
              );
            }

            const sessionInc = prevDbRow && prevDbRow.day_key === dayKey && isNewSession ? 1 : 0;
            detailStmts.push(
              env.DB.prepare(
                `INSERT INTO presence_daily_users
                  (day_key, client_id, first_seen_at, last_seen_at, active_ms, sessions, is_new_user, last_subject_id, last_page, updated_at)
                 VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?)
                 ON CONFLICT(day_key, client_id) DO UPDATE SET
                   active_ms = presence_daily_users.active_ms + excluded.active_ms,
                   sessions = presence_daily_users.sessions + ?,
                   last_seen_at = excluded.last_seen_at,
                   last_subject_id = excluded.last_subject_id,
                   last_page = excluded.last_page,
                   updated_at = excluded.updated_at`
              ).bind(dayKey, clientId, now, now, todayMs, isNewUserToday, curSub, curPage, now, sessionInc)
            );

            if (todayMs > 0 && segPage !== 'admin' && (segSub !== curSub || segPage !== curPage)) {
              detailStmts.push(
                env.DB.prepare(
                  `INSERT INTO presence_daily_subjects
                    (day_key, subject_id, page, client_id, active_ms, visit_count, last_seen_at)
                   VALUES (?, ?, ?, ?, ?, 1, ?)
                   ON CONFLICT(day_key, subject_id, page, client_id) DO UPDATE SET
                     active_ms = presence_daily_subjects.active_ms + excluded.active_ms,
                     last_seen_at = excluded.last_seen_at`
                ).bind(dayKey, segSub, segPage, clientId, todayMs, now)
              );
              detailStmts.push(
                env.DB.prepare(
                  `INSERT INTO presence_daily_subjects
                    (day_key, subject_id, page, client_id, active_ms, visit_count, last_seen_at)
                   VALUES (?, ?, ?, ?, 0, 1, ?)
                   ON CONFLICT(day_key, subject_id, page, client_id) DO UPDATE SET
                     visit_count = presence_daily_subjects.visit_count + 1,
                     last_seen_at = excluded.last_seen_at`
                ).bind(dayKey, curSub, curPage, clientId, now)
              );
            } else if (curPage !== 'admin') {
              const visitInc = !prevClient || prevClient.subjectId !== subjectId || prevClient.page !== page ? 1 : 0;
              detailStmts.push(
                env.DB.prepare(
                  `INSERT INTO presence_daily_subjects
                    (day_key, subject_id, page, client_id, active_ms, visit_count, last_seen_at)
                   VALUES (?, ?, ?, ?, ?, 1, ?)
                   ON CONFLICT(day_key, subject_id, page, client_id) DO UPDATE SET
                     active_ms = presence_daily_subjects.active_ms + excluded.active_ms,
                     visit_count = presence_daily_subjects.visit_count + ?,
                     last_seen_at = excluded.last_seen_at`
                ).bind(dayKey, curSub, curPage, clientId, todayMs, now, visitInc)
              );
            }

            await runBatchStatements(env.DB, detailStmts);
          } catch {
            // Graceful fallback before 0009 migration
          }

          if (isoState.presenceClients.size > 5000) {
            for (const [cid, info] of isoState.presenceClients.entries()) {
              if (now - info.lastDbWriteAt > ONLINE_WINDOW_MS) isoState.presenceClients.delete(cid);
            }
          }
          isoState.presenceClients.set(clientId, {
            lastDbWriteAt: now,
            subjectId,
            page,
            dayKey,
            isIdle
          });
          if (!prevClient) {
            isoState.onlineCountCache = null;
          }

          // Tiered retention cleanup: 8 days for active_presence, 60 days for daily detail tables
          if (Math.random() < 0.02) {
            await env.DB.prepare('DELETE FROM active_presence WHERE last_seen < ?')
              .bind(now - PRESENCE_RETENTION_MS)
              .run();
          }
          if (isoState.lastRetentionCleanDay !== dayKey) {
            isoState.lastRetentionCleanDay = dayKey;
            const cutoff60dKey = getChinaDayKey(now - DAILY_DETAIL_RETENTION_MS);
            Promise.all([
              env.DB.prepare('DELETE FROM presence_daily_users WHERE day_key < ?').bind(cutoff60dKey).run(),
              env.DB.prepare('DELETE FROM presence_daily_subjects WHERE day_key < ?').bind(cutoff60dKey).run(),
              env.DB.prepare('DELETE FROM admin_sessions WHERE expires_at <= ?').bind(now).run()
            ]).catch(() => {});
          }
        }

        // All-weather 30s peak sampling & daily aggregate persistence (runs even when show_public_online is false)
        const sampledCount = await sampleOnlineAndPersistDailyStats(env, now, { force: !prevClient });

        const settings = await getSiteSettings(env);
        let onlineCount = null;
        if (settings.show_public_online) {
          onlineCount = typeof sampledCount === 'number' ? sampledCount : await getCachedPublicOnlineCount(env, now);
        }
        return jsonResponse(request, {
          ok: true,
          showPublicOnline: settings.show_public_online,
          onlineCount
        });
      }

      if (request.method === 'POST' && path === '/presence/leave') {
        const origin = request.headers.get('Origin') || '';
        if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
          return jsonResponse(request, { ok: true });
        }
        const now = Date.now();
        const isoState = getIsolateState(env);
        const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
        const ipAllowed = checkMemoryRateLimit(isoState, 'presence_ip', clientIp, PRESENCE_IP_RATE_MAX, now);
        if (!ipAllowed) {
          return jsonResponse(request, { ok: false }, 429);
        }
        const parsed = await readJsonLimited(request);
        if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
        const clientId = String(parsed.data?.client_id || '').trim();
        if (!CLIENT_ID_RE.test(clientId)) {
          return jsonResponse(request, { error: 'Invalid client_id' }, 400);
        }
        const dayKey = getChinaDayKey(now);
        const todayStartMs = getChinaDayStartMs(now);
        const prevMem = isoState.presenceClients.get(clientId);
        isoState.presenceClients.delete(clientId);
        isoState.onlineCountCache = null;

        let prevRow = null;
        try {
          prevRow = await env.DB.prepare(
            'SELECT subject_id, page, last_seen, day_key, is_online FROM active_presence WHERE client_id = ?'
          )
            .bind(clientId)
            .first();
        } catch {
          prevRow = null;
        }

        const hasExplicitDelta =
          typeof parsed.data?.delta_active_ms === 'number' && Number.isFinite(parsed.data.delta_active_ms);
        let leaveDeltaMs = 0;
        if (prevRow && Number(prevRow.is_online ?? 1) === 1) {
          const wallGap = Math.max(0, now - Number(prevRow.last_seen || now));
          if (hasExplicitDelta) {
            leaveDeltaMs = Math.max(0, Math.min(Math.round(parsed.data.delta_active_ms), Math.min(MAX_PING_DELTA_MS, wallGap + 5000)));
          } else if (!prevMem?.isIdle) {
            leaveDeltaMs = Math.min(wallGap, MAX_PING_DELTA_MS);
          }
        }

        try {
          if (hasExplicitDelta) {
            await env.DB.prepare(
              `UPDATE active_presence
               SET
                 today_active_ms = CASE
                   WHEN day_key = ? AND is_online = 1
                   THEN today_active_ms + ?
                   ELSE today_active_ms
                 END,
                 last_seen = ?,
                 is_online = 0
               WHERE client_id = ?`
            )
              .bind(dayKey, Math.min(leaveDeltaMs, Math.max(0, now - todayStartMs)), now, clientId)
              .run();
          } else {
            await env.DB.prepare(
              `UPDATE active_presence
               SET
                 today_active_ms = CASE
                   WHEN day_key = ? AND is_online = 1
                   THEN today_active_ms + MIN(MAX(0, ? - last_seen), ?)
                   ELSE today_active_ms
                 END,
                 last_seen = ?,
                 is_online = 0
               WHERE client_id = ?`
            )
              .bind(dayKey, now, MAX_PING_DELTA_MS, now, clientId)
              .run();
          }
        } catch {
          // Graceful fallback on legacy schema
        }

        if (leaveDeltaMs > 0) {
          const rawSegSub =
            parsed.data?.segment_subject_id !== undefined
              ? String(parsed.data.segment_subject_id || '').trim()
              : String(prevRow?.subject_id || '').trim();
          const segSub = rawSegSub && SUBJECT_ID_RE.test(rawSegSub) ? rawSegSub : '_hub';
          const rawSegPage =
            parsed.data?.segment_page !== undefined
              ? String(parsed.data.segment_page || '').trim().slice(0, 64)
              : String(prevRow?.page || 'portal').trim().slice(0, 64);
          const segPage = rawSegPage || 'portal';
          if (segPage !== 'admin') {
            const segStart = now - leaveDeltaMs;
            const yMs = segStart < todayStartMs ? Math.min(leaveDeltaMs, todayStartMs - segStart) : 0;
            const tMs = Math.max(0, leaveDeltaMs - yMs);
            try {
              const stmts = [];
              if (yMs > 0) {
                const yKey = getChinaDayKey(todayStartMs - 1000);
                stmts.push(
                  env.DB.prepare(
                    `UPDATE presence_daily_users SET active_ms = active_ms + ?, last_seen_at = MAX(last_seen_at, ?), updated_at = ?
                     WHERE day_key = ? AND client_id = ?`
                  ).bind(yMs, todayStartMs - 1, now, yKey, clientId),
                  env.DB.prepare(
                    `UPDATE presence_daily_subjects SET active_ms = active_ms + ?, last_seen_at = MAX(last_seen_at, ?)
                     WHERE day_key = ? AND subject_id = ? AND page = ? AND client_id = ?`
                  ).bind(yMs, todayStartMs - 1, yKey, segSub, segPage, clientId)
                );
              }
              if (tMs > 0) {
                stmts.push(
                  env.DB.prepare(
                    `UPDATE presence_daily_users SET active_ms = active_ms + ?, last_seen_at = ?, updated_at = ?
                     WHERE day_key = ? AND client_id = ?`
                  ).bind(tMs, now, now, dayKey, clientId),
                  env.DB.prepare(
                    `UPDATE presence_daily_subjects SET active_ms = active_ms + ?, last_seen_at = ?
                     WHERE day_key = ? AND subject_id = ? AND page = ? AND client_id = ?`
                  ).bind(tMs, now, dayKey, segSub, segPage, clientId)
                );
              }
              await runBatchStatements(env.DB, stmts);
              await sampleOnlineAndPersistDailyStats(env, now, { force: true });
            } catch {
              // ignore before 0009 migration
            }
          }
        }
        return jsonResponse(request, { ok: true });
      }

      if (request.method === 'GET' && path === '/presence/public') {
        const settings = await getSiteSettings(env);
        const cacheHdr = { 'Cache-Control': 'public, max-age=10, stale-while-revalidate=30' };
        if (!settings.show_public_online) {
          return jsonResponse(request, { showPublicOnline: false, onlineCount: null }, 200, cacheHdr);
        }
        const onlineCount = await getCachedPublicOnlineCount(env);
        return jsonResponse(
          request,
          {
            showPublicOnline: true,
            onlineCount
          },
          200,
          cacheHdr
        );
      }

      // ==================== Public Comments ====================
      if (request.method === 'GET' && path === '/comments/counts') {
        const subjectId = (url.searchParams.get('subject_id') || '').trim();
        if (!SUBJECT_ID_RE.test(subjectId)) {
          return jsonResponse(request, { error: 'Invalid subject_id' }, 400);
        }
        const { results } = await env.DB.prepare(
          `SELECT COALESCE(question_id, '') AS question_id, COUNT(*) AS cnt
           FROM course_comments
           WHERE subject_id = ? AND status = 'approved'
           GROUP BY COALESCE(question_id, '')`
        )
          .bind(subjectId)
          .all();
        const byQuestion = {};
        let total = 0;
        let courseCount = 0;
        let questionTotal = 0;
        for (const r of results || []) {
          const cnt = Number(r.cnt || 0);
          total += cnt;
          const qid = String(r.question_id || '').trim();
          if (qid) {
            byQuestion[qid] = cnt;
            questionTotal += cnt;
          } else {
            courseCount += cnt;
          }
        }
        return jsonResponse(
          request,
          {
            subject_id: subjectId,
            total,
            courseCount,
            questionTotal,
            byQuestion
          },
          200,
          { 'Cache-Control': 'public, max-age=15, stale-while-revalidate=60' }
        );
      }

      if (request.method === 'GET' && path === '/comments') {
        const subjectId = (url.searchParams.get('subject_id') || '').trim();
        if (!SUBJECT_ID_RE.test(subjectId)) {
          return jsonResponse(request, { error: 'Invalid subject_id' }, 400);
        }
        const rawQuestionId = (url.searchParams.get('question_id') || '').trim();
        const scope = (url.searchParams.get('scope') || 'all').trim();

        if (rawQuestionId && !QUESTION_ID_RE.test(rawQuestionId)) {
          return jsonResponse(request, { error: 'Invalid question_id' }, 400);
        }

        let sql = `SELECT id, subject_id, COALESCE(question_id, '') AS question_id, COALESCE(question_label, '') AS question_label,
                          parent_id, reply_to, author, tag, body, likes, pinned, created_at
                   FROM course_comments
                   WHERE subject_id = ? AND status = 'approved'`;
        const binds = [subjectId];

        if (rawQuestionId) {
          sql += ' AND question_id = ?';
          binds.push(rawQuestionId);
        } else if (scope === 'course') {
          sql += " AND COALESCE(question_id, '') = ''";
        } else if (scope === 'questions') {
          sql += " AND COALESCE(question_id, '') != ''";
        }

        sql += ' ORDER BY pinned DESC, created_at DESC LIMIT 200';
        const { results } = await env.DB.prepare(sql).bind(...binds).all();
        return jsonResponse(request, results || [], 200, {
          'Cache-Control': 'public, max-age=5, stale-while-revalidate=30'
        });
      }

      if (request.method === 'POST' && path === '/comments') {
        const parsed = await readJsonLimited(request);
        if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
        const payload = parsed.data || {};

        const subjectId = String(payload.subject_id || '').trim();
        if (!SUBJECT_ID_RE.test(subjectId)) {
          return jsonResponse(request, { error: 'Invalid subject_id' }, 400);
        }

        let questionId = String(payload.question_id || '').trim();
        if (questionId && !QUESTION_ID_RE.test(questionId)) {
          return jsonResponse(request, { error: 'Invalid question_id' }, 400);
        }
        let questionLabel = String(payload.question_label || '').trim().slice(0, 80);

        const bodyChk = validateCommentBody(String(payload.body || ''));
        if (!bodyChk.ok) {
          return jsonResponse(request, { error: bodyChk.error }, 400);
        }
        const body = bodyChk.body;

        const authorChk = validateCommentAuthor(String(payload.author || ''));
        if (!authorChk.ok) {
          return jsonResponse(request, { error: authorChk.error }, 400);
        }
        const author = authorChk.author;
        const rawTag = String(payload.tag || (questionId ? '巧记口诀' : '经验分享')).trim();
        const tag = ALLOWED_TAGS.has(rawTag) ? rawTag : questionId ? '巧记口诀' : '经验分享';
        const parentId = payload.parent_id ? String(payload.parent_id).trim().slice(0, 64) : null;
        const replyTo = String(payload.reply_to || '').trim().slice(0, 24);

        const allowed = await checkRateLimit(env, request, 'comment', 20);
        if (!allowed) {
          return jsonResponse(request, { error: '发言过于频繁，请稍后再试' }, 429);
        }

        if (parentId) {
          const parentRow = await env.DB.prepare(
            "SELECT id, COALESCE(question_id, '') AS question_id, COALESCE(question_label, '') AS question_label FROM course_comments WHERE id = ? AND subject_id = ? AND status = 'approved'"
          )
            .bind(parentId, subjectId)
            .first();
          if (!parentRow) {
            return jsonResponse(request, { error: '回复的主评论不存在' }, 404);
          }
          if (!questionId && parentRow.question_id) {
            questionId = String(parentRow.question_id);
          }
          if (!questionLabel && parentRow.question_label) {
            questionLabel = String(parentRow.question_label);
          }
        }

        const settings = await getSiteSettings(env);
        const status = settings.comment_moderation_mode === 'pre_review' ? 'pending' : 'approved';
        const id = crypto.randomUUID();
        const deleteToken = crypto.randomUUID();
        const createdAt = new Date().toISOString();
        const rawCid = String(payload.client_id || '').trim();
        const commentClientId = CLIENT_ID_RE.test(rawCid) ? rawCid : '';

        if (commentClientId) {
          try {
            await env.DB.prepare(
              `INSERT INTO course_comments
                (id, subject_id, question_id, question_label, parent_id, reply_to, author, tag, body, likes, delete_token, status, pinned, created_at, client_id)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 0, ?, ?)`
            )
              .bind(id, subjectId, questionId, questionLabel, parentId, replyTo, author, tag, body, deleteToken, status, createdAt, commentClientId)
              .run();
          } catch {
            await env.DB.prepare(
              `INSERT INTO course_comments
                (id, subject_id, question_id, question_label, parent_id, reply_to, author, tag, body, likes, delete_token, status, pinned, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 0, ?)`
            )
              .bind(id, subjectId, questionId, questionLabel, parentId, replyTo, author, tag, body, deleteToken, status, createdAt)
              .run();
          }
        } else {
          await env.DB.prepare(
            `INSERT INTO course_comments
              (id, subject_id, question_id, question_label, parent_id, reply_to, author, tag, body, likes, delete_token, status, pinned, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 0, ?)`
          )
            .bind(id, subjectId, questionId, questionLabel, parentId, replyTo, author, tag, body, deleteToken, status, createdAt)
            .run();
        }

        console.log(
          JSON.stringify({
            event: 'comment_created',
            subjectId,
            questionId: questionId || null,
            status,
            hasParent: Boolean(parentId)
          })
        );

        const createdComment = {
          id,
          subject_id: subjectId,
          question_id: questionId,
          question_label: questionLabel,
          parent_id: parentId,
          reply_to: replyTo,
          author,
          tag,
          body,
          likes: 0,
          pinned: 0,
          status,
          pending: status === 'pending',
          created_at: createdAt
        };

        if (status === 'approved') {
          await broadcastToChannel(
            env,
            `subject:${subjectId}`,
            {
              type: 'comment:created',
              subject_id: subjectId,
              question_id: questionId,
              comment: createdComment
            },
            { filterQuestionId: questionId || null }
          );
        }

        return jsonResponse(
          request,
          {
            ...createdComment,
            delete_token: deleteToken
          },
          201
        );
      }

      const likeMatch = path.match(/^\/comments\/([a-zA-Z0-9-]+)\/like$/);
      if (request.method === 'POST' && likeMatch) {
        const allowed = await checkRateLimit(env, request, 'like', 40);
        if (!allowed) {
          return jsonResponse(request, { error: '点赞操作过于频繁，请稍后再试' }, 429);
        }
        const id = likeMatch[1];
        const parsed = await readJsonLimited(request);
        if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
        const step = Number(parsed.data?.delta) < 0 ? -1 : 1;

        const updated = await env.DB.prepare(
          `UPDATE course_comments
           SET likes = MAX(0, likes + ?)
           WHERE id = ? AND status = 'approved'
           RETURNING id, likes`
        )
          .bind(step, id)
          .first();

        if (!updated) {
          return jsonResponse(request, { error: '评论不存在' }, 404);
        }
        return jsonResponse(request, updated);
      }

      const delMatch = path.match(/^\/comments\/([a-zA-Z0-9-]+)$/);
      if (request.method === 'DELETE' && delMatch) {
        const id = delMatch[1];
        const token = request.headers.get('X-Delete-Token') || '';
        const row = await env.DB.prepare('SELECT delete_token FROM course_comments WHERE id = ?')
          .bind(id)
          .first();
        if (!row) {
          return jsonResponse(request, { error: '评论不存在' }, 404);
        }
        if (!timingSafeEqual(row.delete_token, token)) {
          return jsonResponse(request, { error: '无权删除该评论' }, 403);
        }
        await env.DB.prepare('DELETE FROM course_comments WHERE id = ? OR parent_id = ?')
          .bind(id, id)
          .run();
        console.log(JSON.stringify({ event: 'comment_deleted', id }));
        return jsonResponse(request, { ok: true, id });
      }

      // ==================== Public Wiki Overrides & Submissions ====================
      if (request.method === 'GET' && path === '/wiki') {
        const subjectId = (url.searchParams.get('subject_id') || '').trim();
        if (!SUBJECT_ID_RE.test(subjectId)) {
          return jsonResponse(request, { error: 'Invalid subject_id' }, 400);
        }
        const row = await env.DB.prepare('SELECT subject_id, wiki_json, updated_at FROM wiki_overrides WHERE subject_id = ?')
          .bind(subjectId)
          .first();
        if (!row) {
          return jsonResponse(
            request,
            { subject_id: subjectId, wiki: null, updated_at: null },
            200,
            { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=300' }
          );
        }
        let wiki = null;
        try {
          wiki = JSON.parse(row.wiki_json);
        } catch {
          wiki = null;
        }
        return jsonResponse(
          request,
          { subject_id: subjectId, wiki, updated_at: row.updated_at },
          200,
          { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=300' }
        );
      }

      if (request.method === 'POST' && path === '/wiki/submissions') {
        const parsed = await readJsonLimited(request);
        if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
        const payload = parsed.data || {};
        const subjectId = String(payload.subject_id || '').trim();
        if (!SUBJECT_ID_RE.test(subjectId)) {
          return jsonResponse(request, { error: 'Invalid subject_id' }, 400);
        }

        const patch = sanitizeWikiPatch(payload.patch);
        const hasAnyContent =
          patch.teacher ||
          patch.major ||
          patch.studyDuration ||
          patch.difficulty ||
          patch.examFormat ||
          patch.scopeSummary ||
          patch.newTip?.content;
        if (!hasAnyContent) {
          return jsonResponse(request, { error: '请至少填写一项课程百科信息或经验内容' }, 400);
        }

        const allowed = await checkRateLimit(env, request, 'wiki', 15);
        if (!allowed) {
          return jsonResponse(request, { error: '提交过于频繁，请稍后再试' }, 429);
        }

        const id = crypto.randomUUID();
        const author = String(payload.author || '').trim().slice(0, 32) || '匿名同学';
        const createdAt = new Date().toISOString();
        const rawWikiCid = String(payload.client_id || '').trim();
        const wikiClientId = CLIENT_ID_RE.test(rawWikiCid) ? rawWikiCid : '';

        if (wikiClientId) {
          try {
            await env.DB.prepare(
              `INSERT INTO wiki_submissions (id, subject_id, author, payload_json, status, review_note, created_at, reviewed_at, client_id)
               VALUES (?, ?, ?, ?, 'pending', '', ?, '', ?)`
            )
              .bind(id, subjectId, author, JSON.stringify(patch), createdAt, wikiClientId)
              .run();
          } catch {
            await env.DB.prepare(
              `INSERT INTO wiki_submissions (id, subject_id, author, payload_json, status, review_note, created_at, reviewed_at)
               VALUES (?, ?, ?, ?, 'pending', '', ?, '')`
            )
              .bind(id, subjectId, author, JSON.stringify(patch), createdAt)
              .run();
          }
        } else {
          await env.DB.prepare(
            `INSERT INTO wiki_submissions (id, subject_id, author, payload_json, status, review_note, created_at, reviewed_at)
             VALUES (?, ?, ?, ?, 'pending', '', ?, '')`
          )
            .bind(id, subjectId, author, JSON.stringify(patch), createdAt)
            .run();
        }

        console.log(JSON.stringify({ event: 'wiki_submitted', subjectId, id }));
        return jsonResponse(request, { ok: true, id, status: 'pending', created_at: createdAt }, 201);
      }

      // ==================== Public Question Errata Reports ====================
      if (request.method === 'POST' && path === '/reports') {
        const parsed = await readJsonLimited(request);
        if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
        const payload = parsed.data || {};
        const subjectId = String(payload.subject_id || '').trim();
        const questionId = String(payload.question_id || '').trim().slice(0, 64);
        const detail = String(payload.detail || '').trim().slice(0, 1200);
        if (!SUBJECT_ID_RE.test(subjectId) || !questionId) {
          return jsonResponse(request, { error: '缺少有效的科目或题目编号' }, 400);
        }
        if (detail.length < 2) {
          return jsonResponse(request, { error: '请简要描述发现的问题（至少 2 个字）' }, 400);
        }

        const allowed = await checkRateLimit(env, request, 'report', 20);
        if (!allowed) {
          return jsonResponse(request, { error: '提交过于频繁，请稍后再试' }, 429);
        }

        const rawCat = String(payload.category || '答案有误').trim();
        const category = ALLOWED_REPORT_CATS.has(rawCat) ? rawCat : '其他建议';
        const questionLabel = String(payload.question_label || '').trim().slice(0, 80);
        const questionSnippet = String(payload.question_snippet || '').trim().slice(0, 180);
        const reporter = String(payload.reporter || '').trim().slice(0, 24) || '匿名同学';
        const id = crypto.randomUUID();
        const createdAt = new Date().toISOString();
        const rawRepCid = String(payload.client_id || '').trim();
        const repClientId = CLIENT_ID_RE.test(rawRepCid) ? rawRepCid : '';

        if (repClientId) {
          try {
            await env.DB.prepare(
              `INSERT INTO question_reports
                (id, subject_id, question_id, question_label, question_snippet, category, detail, reporter, status, review_note, created_at, reviewed_at, client_id)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open', '', ?, '', ?)`
            )
              .bind(id, subjectId, questionId, questionLabel, questionSnippet, category, detail, reporter, createdAt, repClientId)
              .run();
          } catch {
            await env.DB.prepare(
              `INSERT INTO question_reports
                (id, subject_id, question_id, question_label, question_snippet, category, detail, reporter, status, review_note, created_at, reviewed_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open', '', ?, '')`
            )
              .bind(id, subjectId, questionId, questionLabel, questionSnippet, category, detail, reporter, createdAt)
              .run();
          }
        } else {
          await env.DB.prepare(
            `INSERT INTO question_reports
              (id, subject_id, question_id, question_label, question_snippet, category, detail, reporter, status, review_note, created_at, reviewed_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open', '', ?, '')`
          )
            .bind(id, subjectId, questionId, questionLabel, questionSnippet, category, detail, reporter, createdAt)
            .run();
        }

        console.log(JSON.stringify({ event: 'report_created', subjectId, questionId, category }));
        return jsonResponse(request, { ok: true, id, status: 'open', created_at: createdAt }, 201);
      }

      // ==================== Admin Console Routes (/admin/*) ====================
      if (path.startsWith('/admin')) {
        // POST /admin/session: exchange ADMIN_TOKEN for a 12h campus-NAT-safe admin session token
        if (request.method === 'POST' && path === '/admin/session') {
          const parsed = await readJsonLimited(request, 4 * 1024);
          if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
          const candidateToken = String(parsed.data?.token || extractBearerToken(request) || '').trim();
          const fakeReq = new Request(request.url, {
            method: 'POST',
            headers: {
              ...Object.fromEntries(request.headers.entries()),
              Authorization: candidateToken ? `Bearer ${candidateToken}` : ''
            }
          });
          const auth = await authenticateAdminRequest(fakeReq, env);
          if (!auth.ok) {
            return jsonResponse(request, { error: auth.error }, auth.status);
          }
          if (auth.viaSession) {
            return jsonResponse(request, { ok: true, session_token: candidateToken, via_session: true });
          }
          const now = Date.now();
          const sessionToken = generateAdminSessionToken();
          const expiresAt = now + ADMIN_SESSION_TTL_MS;
          try {
            const tokenHash = await sha256Hex(sessionToken);
            const ipHint = String(request.headers.get('CF-Connecting-IP') || '').slice(0, 48);
            await env.DB.prepare(
              `INSERT INTO admin_sessions (token_hash, created_at, last_seen_at, expires_at, ip_hint)
               VALUES (?, ?, ?, ?, ?)`
            )
              .bind(tokenHash, now, now, expiresAt, ipHint)
              .run();
            return jsonResponse(request, {
              ok: true,
              session_token: sessionToken,
              expires_at: expiresAt,
              ttl_sec: Math.round(ADMIN_SESSION_TTL_MS / 1000)
            });
          } catch {
            // Graceful fallback if 0009 migration not yet applied on D1
            return jsonResponse(request, {
              ok: true,
              session_token: candidateToken,
              legacy_token: true,
              expires_at: expiresAt
            });
          }
        }

        if (request.method === 'DELETE' && path === '/admin/session') {
          const supplied = extractBearerToken(request);
          if (ADMIN_SESSION_TOKEN_RE.test(supplied)) {
            try {
              const tokenHash = await sha256Hex(supplied);
              await env.DB.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').bind(tokenHash).run();
            } catch {
              // ignore
            }
          }
          return jsonResponse(request, { ok: true });
        }

        const auth = await authenticateAdminRequest(request, env);
        if (!auth.ok) {
          return jsonResponse(request, { error: auth.error }, auth.status);
        }

        // GET /admin/overview
        if (request.method === 'GET' && path === '/admin/overview') {
          const safeCountQuery = async (sql) => {
            try {
              return await env.DB.prepare(sql).first();
            } catch {
              return null;
            }
          };
          const [presence, settings, cStat, wStat, rStat, nickStat, roomStat, vaultStat, acctStat] = await Promise.all([
            getOnlineSummary(env),
            getSiteSettings(env),
            env.DB.prepare(
              `SELECT
                 COUNT(*) AS total,
                 SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
                 SUM(CASE WHEN status = 'hidden' THEN 1 ELSE 0 END) AS hidden
               FROM course_comments`
            ).first(),
            env.DB.prepare(
              `SELECT
                 COUNT(*) AS total,
                 SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending
               FROM wiki_submissions`
            ).first(),
            env.DB.prepare(
              `SELECT
                 COUNT(*) AS total,
                 SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) AS open_cnt
               FROM question_reports`
            ).first(),
            safeCountQuery(
              `SELECT
                 COUNT(*) AS total,
                 SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) AS open_cnt
               FROM nickname_reports`
            ),
            safeCountQuery('SELECT COUNT(*) AS total FROM study_rooms'),
            safeCountQuery('SELECT COUNT(*) AS total FROM sync_vaults'),
            safeCountQuery('SELECT COUNT(*) AS total FROM user_accounts')
          ]);

          return jsonResponse(request, {
            ok: true,
            serverTime: new Date().toISOString(),
            ...presence,
            settings,
            counts: {
              commentsTotal: Number(cStat?.total || 0),
              commentsPending: Number(cStat?.pending || 0),
              commentsHidden: Number(cStat?.hidden || 0),
              wikiTotal: Number(wStat?.total || 0),
              wikiPending: Number(wStat?.pending || 0),
              reportsTotal: Number(rStat?.total || 0),
              reportsOpen: Number(rStat?.open_cnt || 0),
              nicknameReportsTotal: Number(nickStat?.total || 0),
              nicknameReportsOpen: Number(nickStat?.open_cnt || 0),
              studyRoomsTotal: Number(roomStat?.total || 0),
              syncVaultsTotal: Number(vaultStat?.total || 0),
              userAccountsTotal: Number(acctStat?.total || 0)
            }
          });
        }

        // PATCH /admin/settings
        if (request.method === 'PATCH' && path === '/admin/settings') {
          const parsed = await readJsonLimited(request);
          if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
          const payload = parsed.data || {};
          if (payload.comment_moderation_mode != null) {
            const mode = String(payload.comment_moderation_mode);
            if (!['post_review', 'pre_review'].includes(mode)) {
              return jsonResponse(request, { error: '无效的评论审核模式' }, 400);
            }
            await setSiteSetting(env, 'comment_moderation_mode', mode);
          }
          if (payload.show_public_online != null) {
            await setSiteSetting(env, 'show_public_online', Boolean(payload.show_public_online) ? 'true' : 'false');
          }
          if (payload.show_study_beacon != null) {
            await setSiteSetting(env, 'show_study_beacon', Boolean(payload.show_study_beacon) ? 'true' : 'false');
          }
          if (payload.daily_pool_target_min != null) {
            const mins = Math.max(60, Math.min(100000, Math.round(Number(payload.daily_pool_target_min) || 6000)));
            await setSiteSetting(env, 'daily_pool_target_min', String(mins));
          }
          const settings = await getSiteSettings(env, { bypassCache: true });
          console.log(JSON.stringify({ event: 'admin_settings_updated', settings }));
          return jsonResponse(request, { ok: true, settings });
        }

        // GET /admin/comments (supports server-side pagination via ?paged=1&limit=30&offset=0)
        if (request.method === 'GET' && path === '/admin/comments') {
          const status = (url.searchParams.get('status') || 'all').trim();
          const subjectId = (url.searchParams.get('subject_id') || '').trim();
          const q = (url.searchParams.get('q') || '').trim();
          const isPaged = url.searchParams.get('paged') === '1';
          const limit = isPaged
            ? Math.max(1, Math.min(100, Math.round(Number(url.searchParams.get('limit')) || 30)))
            : 200;
          const offset = isPaged ? Math.max(0, Math.round(Number(url.searchParams.get('offset')) || 0)) : 0;

          const wheres = [];
          const binds = [];
          if (status !== 'all' && ALLOWED_COMMENT_STATUS.has(status)) {
            wheres.push('status = ?');
            binds.push(status);
          }
          if (subjectId && SUBJECT_ID_RE.test(subjectId)) {
            wheres.push('subject_id = ?');
            binds.push(subjectId);
          }
          if (q) {
            wheres.push('(body LIKE ? OR author LIKE ?)');
            binds.push(`%${q}%`, `%${q}%`);
          }
          const whereSql = wheres.length ? `WHERE ${wheres.join(' AND ')}` : '';
          const { results } = await env.DB.prepare(
            `SELECT id, subject_id, COALESCE(question_id, '') AS question_id, COALESCE(question_label, '') AS question_label,
                    parent_id, reply_to, author, tag, body, likes, status, pinned, created_at
             FROM course_comments
             ${whereSql}
             ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, pinned DESC, created_at DESC
             LIMIT ? OFFSET ?`
          )
            .bind(...binds, limit, offset)
            .all();
          const items = results || [];
          if (!isPaged) return jsonResponse(request, items);

          const cntRow = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM course_comments ${whereSql}`)
            .bind(...binds)
            .first();
          const total = Math.max(items.length, Number(cntRow?.cnt || 0));
          return jsonResponse(request, {
            ok: true,
            items,
            total,
            limit,
            offset,
            hasMore: offset + items.length < total
          });
        }

        // PATCH /admin/comments/:id
        const adminCommentMatch = path.match(/^\/admin\/comments\/([a-zA-Z0-9-]+)$/);
        if (request.method === 'PATCH' && adminCommentMatch) {
          const id = adminCommentMatch[1];
          const parsed = await readJsonLimited(request);
          if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
          const payload = parsed.data || {};
          const existing = await env.DB.prepare('SELECT id, status, pinned FROM course_comments WHERE id = ?')
            .bind(id)
            .first();
          if (!existing) return jsonResponse(request, { error: '评论不存在' }, 404);

          const nextStatus =
            payload.status != null && ALLOWED_COMMENT_STATUS.has(String(payload.status))
              ? String(payload.status)
              : existing.status;
          const nextPinned = payload.pinned != null ? (payload.pinned ? 1 : 0) : Number(existing.pinned || 0);

          await env.DB.prepare('UPDATE course_comments SET status = ?, pinned = ? WHERE id = ?')
            .bind(nextStatus, nextPinned, id)
            .run();
          console.log(JSON.stringify({ event: 'admin_comment_updated', id, nextStatus, nextPinned }));
          return jsonResponse(request, { ok: true, id, status: nextStatus, pinned: nextPinned });
        }

        // DELETE /admin/comments/:id
        if (request.method === 'DELETE' && adminCommentMatch) {
          const id = adminCommentMatch[1];
          await env.DB.prepare('DELETE FROM course_comments WHERE id = ? OR parent_id = ?')
            .bind(id, id)
            .run();
          console.log(JSON.stringify({ event: 'admin_comment_deleted', id }));
          return jsonResponse(request, { ok: true, id });
        }

        // GET /admin/wiki-submissions (supports ?paged=1&limit=30&offset=0)
        if (request.method === 'GET' && path === '/admin/wiki-submissions') {
          const status = (url.searchParams.get('status') || 'pending').trim();
          const isPaged = url.searchParams.get('paged') === '1';
          const limit = isPaged
            ? Math.max(1, Math.min(100, Math.round(Number(url.searchParams.get('limit')) || 30)))
            : 100;
          const offset = isPaged ? Math.max(0, Math.round(Number(url.searchParams.get('offset')) || 0)) : 0;
          const hasFilter = status !== 'all' && ['pending', 'approved', 'rejected'].includes(status);
          const whereSql = hasFilter ? 'WHERE status = ?' : '';
          const binds = hasFilter ? [status] : [];
          const { results } = await env.DB.prepare(
            `SELECT id, subject_id, author, payload_json, status, review_note, created_at, reviewed_at
             FROM wiki_submissions
             ${whereSql}
             ORDER BY created_at DESC
             LIMIT ? OFFSET ?`
          )
            .bind(...binds, limit, offset)
            .all();
          const items = (results || []).map((r) => {
            let patch = {};
            try {
              patch = JSON.parse(r.payload_json || '{}');
            } catch {
              patch = {};
            }
            return { ...r, patch };
          });
          if (!isPaged) return jsonResponse(request, items);

          const cntRow = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM wiki_submissions ${whereSql}`)
            .bind(...binds)
            .first();
          const total = Math.max(items.length, Number(cntRow?.cnt || 0));
          return jsonResponse(request, {
            ok: true,
            items,
            total,
            limit,
            offset,
            hasMore: offset + items.length < total
          });
        }

        // POST /admin/wiki-submissions/:id/review
        const adminWikiMatch = path.match(/^\/admin\/wiki-submissions\/([a-zA-Z0-9-]+)\/review$/);
        if (request.method === 'POST' && adminWikiMatch) {
          const id = adminWikiMatch[1];
          const parsed = await readJsonLimited(request);
          if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
          const payload = parsed.data || {};
          const action = String(payload.action || '').trim();
          if (!['approve', 'reject'].includes(action)) {
            return jsonResponse(request, { error: 'action 必须为 approve 或 reject' }, 400);
          }

          const sub = await env.DB.prepare(
            'SELECT id, subject_id, author, payload_json, status FROM wiki_submissions WHERE id = ?'
          )
            .bind(id)
            .first();
          if (!sub) return jsonResponse(request, { error: '投稿不存在' }, 404);
          if (sub.status !== 'pending') {
            return jsonResponse(
              request,
              { error: `该投稿已审核（当前状态：${sub.status}），请勿重复操作` },
              409
            );
          }

          const nowIso = new Date().toISOString();
          const reviewNote = String(payload.review_note || '').trim().slice(0, 300);

          if (action === 'approve') {
            let patch = {};
            try {
              patch = JSON.parse(sub.payload_json || '{}');
            } catch {
              patch = {};
            }
            const existingRow = await env.DB.prepare('SELECT wiki_json FROM wiki_overrides WHERE subject_id = ?')
              .bind(sub.subject_id)
              .first();
            let existingWiki = null;
            if (existingRow?.wiki_json) {
              try {
                existingWiki = JSON.parse(existingRow.wiki_json);
              } catch {
                existingWiki = null;
              }
            }
            const nextWiki = mergeWikiOverride(existingWiki, patch, sub.author);
            await env.DB.prepare(
              `INSERT INTO wiki_overrides (subject_id, wiki_json, updated_at)
               VALUES (?, ?, ?)
               ON CONFLICT(subject_id) DO UPDATE SET wiki_json = excluded.wiki_json, updated_at = excluded.updated_at`
            )
              .bind(sub.subject_id, JSON.stringify(nextWiki), nowIso)
              .run();
          }

          const nextStatus = action === 'approve' ? 'approved' : 'rejected';
          await env.DB.prepare(
            'UPDATE wiki_submissions SET status = ?, review_note = ?, reviewed_at = ? WHERE id = ?'
          )
            .bind(nextStatus, reviewNote, nowIso, id)
            .run();

          console.log(JSON.stringify({ event: 'admin_wiki_reviewed', id, subjectId: sub.subject_id, nextStatus }));
          return jsonResponse(request, { ok: true, id, status: nextStatus });
        }

        // GET /admin/reports (supports ?paged=1&limit=30&offset=0)
        if (request.method === 'GET' && path === '/admin/reports') {
          const status = (url.searchParams.get('status') || 'open').trim();
          const subjectId = (url.searchParams.get('subject_id') || '').trim();
          const isPaged = url.searchParams.get('paged') === '1';
          const limit = isPaged
            ? Math.max(1, Math.min(100, Math.round(Number(url.searchParams.get('limit')) || 30)))
            : 200;
          const offset = isPaged ? Math.max(0, Math.round(Number(url.searchParams.get('offset')) || 0)) : 0;
          const wheres = [];
          const binds = [];
          if (status !== 'all' && ALLOWED_REPORT_STATUS.has(status)) {
            wheres.push('status = ?');
            binds.push(status);
          }
          if (subjectId && SUBJECT_ID_RE.test(subjectId)) {
            wheres.push('subject_id = ?');
            binds.push(subjectId);
          }
          const whereSql = wheres.length ? `WHERE ${wheres.join(' AND ')}` : '';
          const { results } = await env.DB.prepare(
            `SELECT id, subject_id, question_id, question_label, question_snippet, category, detail, reporter, status, review_note, created_at, reviewed_at
             FROM question_reports
             ${whereSql}
             ORDER BY CASE WHEN status = 'open' THEN 0 ELSE 1 END, created_at DESC
             LIMIT ? OFFSET ?`
          )
            .bind(...binds, limit, offset)
            .all();
          const items = results || [];
          if (!isPaged) return jsonResponse(request, items);

          const cntRow = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM question_reports ${whereSql}`)
            .bind(...binds)
            .first();
          const total = Math.max(items.length, Number(cntRow?.cnt || 0));
          return jsonResponse(request, {
            ok: true,
            items,
            total,
            limit,
            offset,
            hasMore: offset + items.length < total
          });
        }

        // PATCH /admin/reports/:id
        const adminReportMatch = path.match(/^\/admin\/reports\/([a-zA-Z0-9-]+)$/);
        if (request.method === 'PATCH' && adminReportMatch) {
          const id = adminReportMatch[1];
          const parsed = await readJsonLimited(request);
          if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
          const payload = parsed.data || {};
          const existing = await env.DB.prepare('SELECT id, status, review_note FROM question_reports WHERE id = ?')
            .bind(id)
            .first();
          if (!existing) return jsonResponse(request, { error: '勘误记录不存在' }, 404);

          const nextStatus =
            payload.status != null && ALLOWED_REPORT_STATUS.has(String(payload.status))
              ? String(payload.status)
              : existing.status;
          const nextNote =
            payload.review_note != null ? String(payload.review_note).trim().slice(0, 300) : existing.review_note;
          const nowIso = new Date().toISOString();

          await env.DB.prepare(
            'UPDATE question_reports SET status = ?, review_note = ?, reviewed_at = ? WHERE id = ?'
          )
            .bind(nextStatus, nextNote, nowIso, id)
            .run();
          console.log(JSON.stringify({ event: 'admin_report_updated', id, nextStatus }));
          return jsonResponse(request, { ok: true, id, status: nextStatus, review_note: nextNote });
        }

        // DELETE /admin/reports/:id
        if (request.method === 'DELETE' && adminReportMatch) {
          const id = adminReportMatch[1];
          await env.DB.prepare('DELETE FROM question_reports WHERE id = ?').bind(id).run();
          console.log(JSON.stringify({ event: 'admin_report_deleted', id }));
          return jsonResponse(request, { ok: true, id });
        }

        if (path === '/admin/motivation' || path === '/admin/motivation/moderate') {
          const motRes = await handleMotivationRoutes(request, env, url, path, {
            jsonResponse,
            readJsonLimited,
            checkRateLimit,
            checkMemoryRateLimit,
            getIsolateState,
            sha256Hex,
            getSiteSettings,
            setSiteSetting,
            requireAdmin,
            adminAuthed: true
          });
          if (motRes) return motRes;
        }

        return jsonResponse(request, { error: 'Admin endpoint not found' }, 404);
      }

      // ==================== Real-Time WebSocket Upgrades (Durable Objects) ====================
      if (request.method === 'GET' && path.startsWith('/ws/')) {
        if (!env?.REALTIME_HUB) {
          return jsonResponse(request, { error: '实时推送服务未启用' }, 503);
        }
        const upgradeHeader = request.headers.get('Upgrade') || '';
        if (upgradeHeader.toLowerCase() !== 'websocket') {
          return jsonResponse(request, { error: 'Expected WebSocket upgrade' }, 426);
        }

        const wsGroupMatch = path.match(/^\/ws\/group\/([a-zA-Z0-9-]{8,64})$/);
        if (wsGroupMatch) {
          const roomId = wsGroupMatch[1];
          const token = String(url.searchParams.get('token') || request.headers.get('X-Group-Token') || '').trim();
          if (!token || token.length < 16 || token.length > 128) {
            return jsonResponse(request, { error: '缺少群聊鉴权令牌' }, 403);
          }
          const tokenHash = await sha256Hex(token);
          const member = await env.DB.prepare(
            'SELECT id, nickname, role FROM room_members WHERE room_id = ? AND member_token_hash = ?'
          )
            .bind(roomId, tokenHash)
            .first();
          if (!member) {
            return jsonResponse(request, { error: '无权连接该群聊实时通道' }, 403);
          }

          const stub = env.REALTIME_HUB.get(env.REALTIME_HUB.idFromName(`group:${roomId}`));
          const doUrl = new URL('https://do.internal/ws');
          doUrl.searchParams.set('channel_type', 'group');
          doUrl.searchParams.set('member_id', member.id);
          doUrl.searchParams.set('nickname', member.nickname || '匿名同学');
          doUrl.searchParams.set('role', member.role || 'member');
          return stub.fetch(new Request(doUrl.toString(), { headers: request.headers }));
        }

        const wsSubjectMatch = path.match(/^\/ws\/subject\/([a-z0-9-]{1,48})$/);
        if (wsSubjectMatch) {
          const subjectId = wsSubjectMatch[1];
          const qid = String(url.searchParams.get('question_id') || '').trim();
          const stub = env.REALTIME_HUB.get(env.REALTIME_HUB.idFromName(`subject:${subjectId}`));
          const doUrl = new URL('https://do.internal/ws');
          doUrl.searchParams.set('channel_type', 'subject');
          if (qid && QUESTION_ID_RE.test(qid)) doUrl.searchParams.set('question_id', qid);
          return stub.fetch(new Request(doUrl.toString(), { headers: request.headers }));
        }

        if (path === '/ws/global') {
          const stub = env.REALTIME_HUB.get(env.REALTIME_HUB.idFromName('global:study'));
          const doUrl = new URL('https://do.internal/ws');
          doUrl.searchParams.set('channel_type', 'global');
          return stub.fetch(new Request(doUrl.toString(), { headers: request.headers }));
        }

        return jsonResponse(request, { error: 'Unknown WebSocket channel' }, 404);
      }

      // ==================== Direct Native Client Downloads ====================
      if (path.startsWith('/downloads/')) {
        const dlRes = await handleDownloadRoutes(request, env, url, path, {
          jsonResponse,
          corsHeaders
        });
        if (dlRes) return dlRes;
      }

      // ==================== Study Motivation, Leaderboard & Cheers ====================
      if (path.startsWith('/motivation')) {
        const motRes = await handleMotivationRoutes(request, env, url, path, {
          jsonResponse,
          readJsonLimited,
          checkRateLimit,
          checkMemoryRateLimit,
          getIsolateState,
          sha256Hex,
          getSiteSettings,
          setSiteSetting,
          requireAdmin
        });
        if (motRes) return motRes;
      }

      // ==================== Private Study Groups & Mistake Sharing ====================
      if (path.startsWith('/groups')) {
        const groupRes = await handleGroupRoutes(request, env, url, path, {
          jsonResponse,
          readJsonLimited,
          checkRateLimit,
          sha256Hex,
          timingSafeEqual
        });
        if (groupRes) return groupRes;
      }

      return jsonResponse(request, { error: 'Not found' }, 404);
    } catch (err) {
      console.error(JSON.stringify({ event: 'worker_error', message: String(err?.message || err) }));
      return jsonResponse(request, { error: 'Internal server error' }, 500);
    }
  }
};
