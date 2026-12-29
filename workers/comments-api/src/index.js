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

const ALLOWED_TAGS = new Set(['经验分享', '老师评价', '复习答疑', '题库勘误', '回复']);
const ALLOWED_REPORT_CATS = new Set(['答案有误', '解析笔误', '题干/图片有误', '公式渲染异常', '其他建议']);
const ALLOWED_COMMENT_STATUS = new Set(['approved', 'pending', 'hidden']);
const ALLOWED_REPORT_STATUS = new Set(['open', 'resolved', 'ignored']);
const SUBJECT_ID_RE = /^[a-z0-9-]{1,48}$/;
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
const ONLINE_WINDOW_MS = 4 * 60 * 1000; // Active within last 4 minutes = online
const PRESENCE_DB_WRITE_INTERVAL_MS = 90 * 1000; // Coalesce D1 presence writes per client within 90s
const SETTINGS_CACHE_TTL_MS = 15 * 1000;
const ONLINE_COUNT_CACHE_TTL_MS = 15 * 1000;
const PRESENCE_RETENTION_MS = 48 * 60 * 60 * 1000;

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
      onlineCountCache: null
    };
    isolateStates.set(key, st);
  }
  return st;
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

function isAllowedOrigin(origin) {
  if (!origin) return false;
  if (origin === 'https://wengqidaifeng-code.github.io') return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true;
  return false;
}

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const allowOrigin = isAllowedOrigin(origin) ? origin : 'https://wengqidaifeng-code.github.io';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Delete-Token, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin'
  };
}

function jsonResponse(request, data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders(request)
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

function requireAdmin(request, env) {
  const expected = String(env.ADMIN_TOKEN || '').trim();
  if (!expected) {
    return { ok: false, status: 503, error: '管理员密钥未配置（请在 Worker 设置 ADMIN_TOKEN）' };
  }
  const auth = request.headers.get('Authorization') || '';
  const m = auth.match(/^Bearer\s+(.+)$/i);
  const supplied = m ? m[1].trim() : '';
  if (!timingSafeEqual(expected, supplied)) {
    return { ok: false, status: 401, error: '管理员口令错误或未登录' };
  }
  return { ok: true };
}

function getChinaDayKey(ms = Date.now()) {
  const d = new Date(ms + 8 * 3600 * 1000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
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
    show_public_online: true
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

async function getCachedPublicOnlineCount(env, now = Date.now()) {
  const state = getIsolateState(env);
  if (state.onlineCountCache && now - state.onlineCountCache.at < ONLINE_COUNT_CACHE_TTL_MS) {
    return state.onlineCountCache.count;
  }
  const row = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM active_presence WHERE last_seen >= ?')
    .bind(now - ONLINE_WINDOW_MS)
    .first();
  const count = Number(row?.cnt || 0);
  state.onlineCountCache = { count, at: now };
  return count;
}

async function getOnlineSummary(env, now = Date.now()) {
  const cutoff = now - ONLINE_WINDOW_MS;
  const todayKey = getChinaDayKey(now);
  const totalRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM active_presence WHERE last_seen >= ?')
    .bind(cutoff)
    .first();
  const dauRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM active_presence WHERE day_key = ?')
    .bind(todayKey)
    .first();
  const { results: bySub } = await env.DB.prepare(
    `SELECT COALESCE(NULLIF(subject_id, ''), '_hub') AS subject_id, COUNT(*) AS cnt
     FROM active_presence
     WHERE last_seen >= ?
     GROUP BY COALESCE(NULLIF(subject_id, ''), '_hub')
     ORDER BY cnt DESC`
  )
    .bind(cutoff)
    .all();

  return {
    onlineTotal: Number(totalRow?.cnt || 0),
    dauToday: Number(dauRow?.cnt || 0),
    onlineBySubject: (bySub || []).map((r) => ({ subject_id: r.subject_id, count: Number(r.cnt || 0) }))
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
        const row = await env.DB.prepare(
          'SELECT payload, revision, updated_at, byte_size FROM sync_vaults WHERE vault_hash = ?'
        )
          .bind(vaultId)
          .first();
        if (!row) {
          return jsonResponse(request, { exists: false, revision: 0, payload: null, updated_at: 0 });
        }
        return jsonResponse(request, {
          exists: true,
          revision: Number(row.revision || 1),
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

        const prevClient = isoState.presenceClients.get(clientId);
        const shouldWritePresence =
          !prevClient ||
          now - prevClient.lastDbWriteAt >= PRESENCE_DB_WRITE_INTERVAL_MS ||
          prevClient.subjectId !== subjectId ||
          prevClient.dayKey !== dayKey;

        if (shouldWritePresence) {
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

          if (isoState.presenceClients.size > 5000) {
            for (const [cid, info] of isoState.presenceClients.entries()) {
              if (now - info.lastDbWriteAt > ONLINE_WINDOW_MS) isoState.presenceClients.delete(cid);
            }
          }
          isoState.presenceClients.set(clientId, { lastDbWriteAt: now, subjectId, dayKey });
          if (!prevClient) {
            isoState.onlineCountCache = null;
          }

          // Opportunistic cleanup of stale presence rows (>48h old)
          if (Math.random() < 0.02) {
            await env.DB.prepare('DELETE FROM active_presence WHERE last_seen < ?')
              .bind(now - PRESENCE_RETENTION_MS)
              .run();
          }
        }

        const settings = await getSiteSettings(env);
        let onlineCount = null;
        if (settings.show_public_online) {
          onlineCount = await getCachedPublicOnlineCount(env, now);
        }
        return jsonResponse(request, {
          ok: true,
          showPublicOnline: settings.show_public_online,
          onlineCount
        });
      }

      if (request.method === 'GET' && path === '/presence/public') {
        const settings = await getSiteSettings(env);
        if (!settings.show_public_online) {
          return jsonResponse(request, { showPublicOnline: false, onlineCount: null });
        }
        const onlineCount = await getCachedPublicOnlineCount(env);
        return jsonResponse(request, {
          showPublicOnline: true,
          onlineCount
        });
      }

      // ==================== Public Comments ====================
      if (request.method === 'GET' && path === '/comments') {
        const subjectId = (url.searchParams.get('subject_id') || '').trim();
        if (!SUBJECT_ID_RE.test(subjectId)) {
          return jsonResponse(request, { error: 'Invalid subject_id' }, 400);
        }
        const { results } = await env.DB.prepare(
          `SELECT id, subject_id, parent_id, reply_to, author, tag, body, likes, pinned, created_at
           FROM course_comments
           WHERE subject_id = ? AND status = 'approved'
           ORDER BY pinned DESC, created_at DESC
           LIMIT 200`
        )
          .bind(subjectId)
          .all();
        return jsonResponse(request, results || []);
      }

      if (request.method === 'POST' && path === '/comments') {
        const parsed = await readJsonLimited(request);
        if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
        const payload = parsed.data || {};

        const subjectId = String(payload.subject_id || '').trim();
        if (!SUBJECT_ID_RE.test(subjectId)) {
          return jsonResponse(request, { error: 'Invalid subject_id' }, 400);
        }

        const body = String(payload.body || '').trim();
        if (!body || body.length > 1500) {
          return jsonResponse(request, { error: '评论内容需为 1–1500 字' }, 400);
        }

        const author = String(payload.author || '').trim().slice(0, 24) || '匿名同学';
        const rawTag = String(payload.tag || '经验分享').trim();
        const tag = ALLOWED_TAGS.has(rawTag) ? rawTag : '经验分享';
        const parentId = payload.parent_id ? String(payload.parent_id).trim().slice(0, 64) : null;
        const replyTo = String(payload.reply_to || '').trim().slice(0, 24);

        const allowed = await checkRateLimit(env, request, 'comment', 20);
        if (!allowed) {
          return jsonResponse(request, { error: '发言过于频繁，请稍后再试' }, 429);
        }

        if (parentId) {
          const parentRow = await env.DB.prepare(
            "SELECT id FROM course_comments WHERE id = ? AND subject_id = ? AND status = 'approved'"
          )
            .bind(parentId, subjectId)
            .first();
          if (!parentRow) {
            return jsonResponse(request, { error: '回复的主评论不存在' }, 404);
          }
        }

        const settings = await getSiteSettings(env);
        const status = settings.comment_moderation_mode === 'pre_review' ? 'pending' : 'approved';
        const id = crypto.randomUUID();
        const deleteToken = crypto.randomUUID();
        const createdAt = new Date().toISOString();

        await env.DB.prepare(
          `INSERT INTO course_comments
            (id, subject_id, parent_id, reply_to, author, tag, body, likes, delete_token, status, pinned, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 0, ?)`
        )
          .bind(id, subjectId, parentId, replyTo, author, tag, body, deleteToken, status, createdAt)
          .run();

        console.log(JSON.stringify({ event: 'comment_created', subjectId, status, hasParent: Boolean(parentId) }));

        return jsonResponse(
          request,
          {
            id,
            subject_id: subjectId,
            parent_id: parentId,
            reply_to: replyTo,
            author,
            tag,
            body,
            likes: 0,
            pinned: 0,
            status,
            pending: status === 'pending',
            created_at: createdAt,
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
          return jsonResponse(request, { subject_id: subjectId, wiki: null, updated_at: null });
        }
        let wiki = null;
        try {
          wiki = JSON.parse(row.wiki_json);
        } catch {
          wiki = null;
        }
        return jsonResponse(request, { subject_id: subjectId, wiki, updated_at: row.updated_at });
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

        await env.DB.prepare(
          `INSERT INTO wiki_submissions (id, subject_id, author, payload_json, status, review_note, created_at, reviewed_at)
           VALUES (?, ?, ?, ?, 'pending', '', ?, '')`
        )
          .bind(id, subjectId, author, JSON.stringify(patch), createdAt)
          .run();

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

        await env.DB.prepare(
          `INSERT INTO question_reports
            (id, subject_id, question_id, question_label, question_snippet, category, detail, reporter, status, review_note, created_at, reviewed_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open', '', ?, '')`
        )
          .bind(id, subjectId, questionId, questionLabel, questionSnippet, category, detail, reporter, createdAt)
          .run();

        console.log(JSON.stringify({ event: 'report_created', subjectId, questionId, category }));
        return jsonResponse(request, { ok: true, id, status: 'open', created_at: createdAt }, 201);
      }

      // ==================== Admin Console Routes (/admin/*) ====================
      if (path.startsWith('/admin')) {
        // Enforce failed-login lockout BEFORE validating credentials so locked-out IPs cannot keep guessing
        let adminLocked = false;
        try {
          adminLocked = await isRateLimited(env, request, 'admin_fail', ADMIN_FAIL_RATE_MAX);
        } catch {
          // Keep auth behavior intact if DB is unavailable or minimally mocked in tests
        }
        if (adminLocked) {
          return jsonResponse(request, { error: '口令尝试次数过多，请 10 分钟后再试' }, 429);
        }

        const auth = requireAdmin(request, env);
        if (!auth.ok) {
          if (auth.status === 401) {
            try {
              await checkRateLimit(env, request, 'admin_fail', ADMIN_FAIL_RATE_MAX);
            } catch {
              // Keep 401 behavior intact if DB is unavailable or mocked in tests
            }
          }
          return jsonResponse(request, { error: auth.error }, auth.status);
        }

        // GET /admin/overview
        if (request.method === 'GET' && path === '/admin/overview') {
          const [presence, settings, cStat, wStat, rStat] = await Promise.all([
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
            ).first()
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
              reportsOpen: Number(rStat?.open_cnt || 0)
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
          const settings = await getSiteSettings(env);
          console.log(JSON.stringify({ event: 'admin_settings_updated', settings }));
          return jsonResponse(request, { ok: true, settings });
        }

        // GET /admin/comments
        if (request.method === 'GET' && path === '/admin/comments') {
          const status = (url.searchParams.get('status') || 'all').trim();
          const subjectId = (url.searchParams.get('subject_id') || '').trim();
          const q = (url.searchParams.get('q') || '').trim();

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
            `SELECT id, subject_id, parent_id, reply_to, author, tag, body, likes, status, pinned, created_at
             FROM course_comments
             ${whereSql}
             ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, pinned DESC, created_at DESC
             LIMIT 200`
          )
            .bind(...binds)
            .all();
          return jsonResponse(request, results || []);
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

        // GET /admin/wiki-submissions
        if (request.method === 'GET' && path === '/admin/wiki-submissions') {
          const status = (url.searchParams.get('status') || 'pending').trim();
          const whereSql =
            status !== 'all' && ['pending', 'approved', 'rejected'].includes(status) ? 'WHERE status = ?' : '';
          const stmt = env.DB.prepare(
            `SELECT id, subject_id, author, payload_json, status, review_note, created_at, reviewed_at
             FROM wiki_submissions
             ${whereSql}
             ORDER BY created_at DESC
             LIMIT 100`
          );
          const { results } = whereSql ? await stmt.bind(status).all() : await stmt.all();
          const items = (results || []).map((r) => {
            let patch = {};
            try {
              patch = JSON.parse(r.payload_json || '{}');
            } catch {
              patch = {};
            }
            return { ...r, patch };
          });
          return jsonResponse(request, items);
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

        // GET /admin/reports
        if (request.method === 'GET' && path === '/admin/reports') {
          const status = (url.searchParams.get('status') || 'open').trim();
          const subjectId = (url.searchParams.get('subject_id') || '').trim();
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
             LIMIT 200`
          )
            .bind(...binds)
            .all();
          return jsonResponse(request, results || []);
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

        return jsonResponse(request, { error: 'Admin endpoint not found' }, 404);
      }

      return jsonResponse(request, { error: 'Not found' }, 404);
    } catch (err) {
      console.error(JSON.stringify({ event: 'worker_error', message: String(err?.message || err) }));
      return jsonResponse(request, { error: 'Internal server error' }, 500);
    }
  }
};
