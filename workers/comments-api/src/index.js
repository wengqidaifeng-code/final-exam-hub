/**
 * Cloudflare Worker + D1 Comments API for Final Exam Hub
 * Zero-login, zero-GitHub shared comments with likes, threaded replies,
 * per-author delete tokens, CORS allowlist, and per-IP rate limiting.
 */

const ALLOWED_TAGS = new Set(['经验分享', '老师评价', '复习答疑', '题库勘误', '回复']);
const SUBJECT_ID_RE = /^[a-z0-9-]{1,48}$/;
const MAX_BODY_BYTES = 16 * 1024;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_POSTS = 20;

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
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Delete-Token',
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

async function readJsonLimited(request) {
  const len = Number(request.headers.get('Content-Length') || 0);
  if (len > MAX_BODY_BYTES) return { error: 'Payload too large', status: 413 };
  const buf = await request.arrayBuffer();
  if (buf.byteLength > MAX_BODY_BYTES) return { error: 'Payload too large', status: 413 };
  try {
    const text = new TextDecoder().decode(buf);
    return { data: JSON.parse(text || '{}') };
  } catch {
    return { error: 'Invalid JSON body', status: 400 };
  }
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

async function checkRateLimit(env, request) {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const ipHash = await sha256Hex(`feh-rl:${ip}`);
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
    return true;
  }

  if (Number(row.count) >= RATE_MAX_POSTS) {
    return false;
  }

  await env.DB.prepare('UPDATE rate_limits SET count = count + 1 WHERE ip_hash = ?')
    .bind(ipHash)
    .run();
  return true;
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
        return jsonResponse(request, { ok: true, service: 'final-exam-hub-comments' });
      }

      // GET /comments?subject_id=xxx
      if (request.method === 'GET' && path === '/comments') {
        const subjectId = (url.searchParams.get('subject_id') || '').trim();
        if (!SUBJECT_ID_RE.test(subjectId)) {
          return jsonResponse(request, { error: 'Invalid subject_id' }, 400);
        }
        const { results } = await env.DB.prepare(
          `SELECT id, subject_id, parent_id, reply_to, author, tag, body, likes, created_at
           FROM course_comments
           WHERE subject_id = ?
           ORDER BY created_at DESC
           LIMIT 200`
        )
          .bind(subjectId)
          .all();
        return jsonResponse(request, results || []);
      }

      // POST /comments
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

        const allowed = await checkRateLimit(env, request);
        if (!allowed) {
          return jsonResponse(request, { error: '发言过于频繁，请稍后再试' }, 429);
        }

        if (parentId) {
          const parentRow = await env.DB.prepare(
            'SELECT id FROM course_comments WHERE id = ? AND subject_id = ?'
          )
            .bind(parentId, subjectId)
            .first();
          if (!parentRow) {
            return jsonResponse(request, { error: '回复的主评论不存在' }, 404);
          }
        }

        const id = crypto.randomUUID();
        const deleteToken = crypto.randomUUID();
        const createdAt = new Date().toISOString();

        await env.DB.prepare(
          `INSERT INTO course_comments
            (id, subject_id, parent_id, reply_to, author, tag, body, likes, delete_token, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
        )
          .bind(id, subjectId, parentId, replyTo, author, tag, body, deleteToken, createdAt)
          .run();

        console.log(JSON.stringify({ event: 'comment_created', subjectId, hasParent: Boolean(parentId) }));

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
            created_at: createdAt,
            delete_token: deleteToken
          },
          201
        );
      }

      // POST /comments/:id/like
      const likeMatch = path.match(/^\/comments\/([a-zA-Z0-9-]+)\/like$/);
      if (request.method === 'POST' && likeMatch) {
        const id = likeMatch[1];
        const parsed = await readJsonLimited(request);
        if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
        const step = Number(parsed.data?.delta) < 0 ? -1 : 1;

        const updated = await env.DB.prepare(
          `UPDATE course_comments
           SET likes = MAX(0, likes + ?)
           WHERE id = ?
           RETURNING id, likes`
        )
          .bind(step, id)
          .first();

        if (!updated) {
          return jsonResponse(request, { error: '评论不存在' }, 404);
        }
        return jsonResponse(request, updated);
      }

      // DELETE /comments/:id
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

      return jsonResponse(request, { error: 'Not found' }, 404);
    } catch (err) {
      console.error(JSON.stringify({ event: 'worker_error', message: String(err?.message || err) }));
      return jsonResponse(request, { error: 'Internal server error' }, 500);
    }
  }
};
