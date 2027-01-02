/**
 * Group Social Extensions for Cloudflare Worker + D1 (+ optional R2):
 * - Timed Quiz PK Rooms (/groups/:roomId/pk/*) with live leaderboard & per-question fatality rate
 * - Cloud Co-Study Focus Desk (/groups/:roomId/focus/*) with live active co-studiers & completion report card
 * - Group Image Sharing (/groups/:roomId/images & GET /groups/images/:imageId) with R2 or D1 fallback
 */

import { broadcastToChannel } from './realtimeHub.js';

const SUBJECT_ID_RE = /^[a-z0-9-]{1,48}$/;
const UUID_RE = /^[a-f0-9-]{16,64}$/i;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/webp', 'image/png']);
const MAX_IMAGE_BASE64_LEN = 360 * 1024; // ~260 KB binary after client-side compression
const MAX_PK_QUESTIONS = 25;
const PK_SUBMIT_GRACE_MS = 15 * 1000; // Allow 15s network grace for 00:00 countdown auto-submits

function decodeBase64ToBytes(b64) {
  const clean = String(b64 || '').replace(/\s+/g, '');
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function buildPkReport(pkRow, subRows, now = Date.now(), viewerMemberId = '') {
  let questionIds = [];
  try {
    questionIds = JSON.parse(pkRow.question_ids_json || '[]');
  } catch {
    questionIds = [];
  }
  const ended = pkRow.status === 'ended' || now >= Number(pkRow.ends_at || 0);
  const perQuestion = {};
  for (const qid of questionIds) {
    perQuestion[qid] = { question_id: qid, attempts: 0, wrong: 0, wrong_rate: 0 };
  }

  let mySubmission = null;
  const leaderboard = (subRows || []).map((s, idx) => {
    let results = {};
    try {
      results = JSON.parse(s.results_json || '{}');
    } catch {
      results = {};
    }
    for (const qid of questionIds) {
      if (Object.prototype.hasOwnProperty.call(results, qid)) {
        perQuestion[qid].attempts += 1;
        if (!results[qid]) perQuestion[qid].wrong += 1;
      }
    }
    const entry = {
      rank: idx + 1,
      member_id: s.member_id,
      nickname: s.nickname,
      correct_count: Number(s.correct_count || 0),
      total_count: Number(s.total_count || questionIds.length),
      score: Number(s.score || 0),
      elapsed_sec: Number(s.elapsed_sec || 0),
      submitted_at: Number(s.submitted_at || 0)
    };
    if (viewerMemberId && s.member_id === viewerMemberId) {
      mySubmission = {
        ...entry,
        results
      };
    }
    return entry;
  });

  const questionStats = questionIds.map((qid) => {
    const st = perQuestion[qid];
    const wrongRate = st.attempts > 0 ? Math.round((st.wrong / st.attempts) * 100) : 0;
    return { ...st, wrong_rate: wrongRate };
  });

  const hardest = [...questionStats]
    .filter((q) => q.attempts > 0 && q.wrong > 0)
    .sort((a, b) => b.wrong_rate - a.wrong_rate || b.wrong - a.wrong);

  return {
    id: pkRow.id,
    room_id: pkRow.room_id,
    creator_member_id: pkRow.creator_member_id,
    creator_name: pkRow.creator_name,
    title: pkRow.title,
    subject_id: pkRow.subject_id,
    subject_name: pkRow.subject_name,
    question_ids: questionIds,
    duration_sec: Number(pkRow.duration_sec || 300),
    status: ended ? 'ended' : 'active',
    started_at: Number(pkRow.started_at),
    ends_at: Number(pkRow.ends_at),
    remaining_sec: Math.max(0, Math.ceil((Number(pkRow.ends_at) - now) / 1000)),
    participant_count: leaderboard.length,
    leaderboard,
    my_submission: mySubmission,
    question_stats: questionStats,
    hardest_question: hardest[0] || null
  };
}

/**
 * Public unauthenticated image serve (protected by unguessable 128-bit UUIDv4)
 */
export async function handlePublicGroupImage(request, env, path) {
  const m = path.match(/^\/groups\/images\/([a-f0-9-]{16,64})$/i);
  if (request.method !== 'GET' || !m) return null;
  const imageId = m[1];

  // 1. Prefer R2 if bound
  if (env.IMAGES_R2 && typeof env.IMAGES_R2.get === 'function') {
    const obj = await env.IMAGES_R2.get(`group-img/${imageId}`);
    if (obj) {
      return new Response(obj.body, {
        status: 200,
        headers: {
          'Content-Type': obj.httpMetadata?.contentType || 'image/jpeg',
          'Cache-Control': 'public, max-age=31536000, immutable',
          'Access-Control-Allow-Origin': '*'
        }
      });
    }
  }

  // 2. D1 fallback
  try {
    const row = await env.DB.prepare('SELECT content_type, data_base64 FROM room_images WHERE id = ?')
      .bind(imageId)
      .first();
    if (!row) return new Response('Not found', { status: 404 });
    const bytes = decodeBase64ToBytes(row.data_base64);
    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': row.content_type || 'image/jpeg',
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Access-Control-Allow-Origin': '*'
      }
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}

export function prepareRoomSocialSummaryStmts(env, roomId, now = Date.now()) {
  const focusStmt = env.DB.prepare(
    `SELECT member_id, nickname, subject_id, subject_name, duration_min, started_at, ends_at
       FROM room_focus_sessions
       WHERE room_id = ? AND ends_at > ?
       ORDER BY started_at ASC
       LIMIT 30`
  ).bind(roomId, now);

  const pkStmt = env.DB.prepare(
    `SELECT p.*, (SELECT COUNT(*) FROM room_pk_submissions s WHERE s.pk_id = p.id) AS participant_count
       FROM room_pk_sessions p
       WHERE p.room_id = ?
       ORDER BY p.started_at DESC
       LIMIT 5`
  ).bind(roomId);

  return { focusStmt, pkStmt };
}

export function formatRoomSocialSummary(focusRows, pkRows, now = Date.now()) {
  const activeFocus = (focusRows || []).map((f) => ({
    member_id: f.member_id,
    nickname: f.nickname,
    subject_id: f.subject_id || '',
    subject_name: f.subject_name || '自主复习',
    duration_min: Number(f.duration_min || 25),
    started_at: Number(f.started_at),
    ends_at: Number(f.ends_at),
    remaining_sec: Math.max(0, Math.ceil((Number(f.ends_at) - now) / 1000))
  }));

  const activePks = (pkRows || []).map((p) => {
    let qCount = 0;
    try {
      qCount = JSON.parse(p.question_ids_json || '[]').length;
    } catch {
      qCount = 0;
    }
    const ended = p.status === 'ended' || now >= Number(p.ends_at || 0);
    return {
      id: p.id,
      title: p.title,
      subject_id: p.subject_id,
      subject_name: p.subject_name,
      creator_name: p.creator_name,
      question_count: qCount,
      duration_sec: Number(p.duration_sec || 300),
      status: ended ? 'ended' : 'active',
      started_at: Number(p.started_at),
      ends_at: Number(p.ends_at),
      remaining_sec: Math.max(0, Math.ceil((Number(p.ends_at) - now) / 1000)),
      participant_count: Number(p.participant_count || 0)
    };
  });

  return { activeFocus, activePks };
}

export async function fetchRoomSocialSummary(env, roomId, now = Date.now()) {
  const { focusStmt, pkStmt } = prepareRoomSocialSummaryStmts(env, roomId, now);
  let focusRows = [];
  let pkRows = [];
  if (typeof env.DB?.batch === 'function') {
    try {
      const [focusRes, pkRes] = await env.DB.batch([focusStmt, pkStmt]);
      focusRows = focusRes?.results || [];
      pkRows = pkRes?.results || [];
      return formatRoomSocialSummary(focusRows, pkRows, now);
    } catch {
      // Fallback below for partial/unmigrated schemas
    }
  }
  const [fRes, pRes] = await Promise.all([
    focusStmt.all().catch(() => ({ results: [] })),
    pkStmt.all().catch(() => ({ results: [] }))
  ]);
  return formatRoomSocialSummary(fRes?.results || [], pRes?.results || [], now);
}

export async function cleanupRoomSocialData(env, roomId) {
  try {
    await env.DB.prepare('DELETE FROM room_pk_submissions WHERE room_id = ?').bind(roomId).run();
    await env.DB.prepare('DELETE FROM room_pk_sessions WHERE room_id = ?').bind(roomId).run();
    await env.DB.prepare('DELETE FROM room_focus_sessions WHERE room_id = ?').bind(roomId).run();
    await env.DB.prepare('DELETE FROM room_images WHERE room_id = ?').bind(roomId).run();
  } catch {
    // ignore if migration 0007 not yet applied
  }
}

export async function handleGroupExtraRoutes(request, env, room, member, subPath, helpers) {
  const { jsonResponse, readJsonLimited, checkRateLimit, formatMessageRow } = helpers;
  const roomId = room.id;

  // ==================== 1. Group Image Upload ====================
  if (request.method === 'POST' && subPath === 'images') {
    const allowed = await checkRateLimit(env, request, `group_img:${roomId}`, 20);
    if (!allowed) return jsonResponse(request, { error: '上传图片过于频繁，请稍后再试' }, 429);

    const parsed = await readJsonLimited(request, 420 * 1024);
    if (parsed.error) return jsonResponse(request, { error: '图片过大，请控制在 250 KB 以内' }, parsed.status);
    const data = parsed.data || {};

    const contentType = String(data.content_type || '').trim().toLowerCase();
    if (!ALLOWED_IMAGE_TYPES.has(contentType)) {
      return jsonResponse(request, { error: '仅支持 JPG / PNG / WebP 图片' }, 400);
    }
    const rawB64 = String(data.data_base64 || '')
      .replace(/^data:image\/[a-z0-9.+-]+;base64,/i, '')
      .replace(/\s+/g, '');
    if (!rawB64 || rawB64.length > MAX_IMAGE_BASE64_LEN) {
      return jsonResponse(request, { error: '图片体积超出限制（最大 260 KB）' }, 400);
    }

    let byteSize = 0;
    let bytes = null;
    try {
      bytes = decodeBase64ToBytes(rawB64);
      byteSize = bytes.byteLength;
    } catch {
      return jsonResponse(request, { error: '图片数据格式无效' }, 400);
    }
    if (byteSize < 64 || byteSize > 270 * 1024) {
      return jsonResponse(request, { error: '图片体积无效或超出 260 KB 限制' }, 400);
    }

    const imageId = crypto.randomUUID();
    const now = Date.now();

    if (env.IMAGES_R2 && typeof env.IMAGES_R2.put === 'function') {
      await env.IMAGES_R2.put(`group-img/${imageId}`, bytes, {
        httpMetadata: { contentType }
      });
    } else {
      await env.DB.prepare(
        `INSERT INTO room_images (id, room_id, member_id, content_type, data_base64, byte_size, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(imageId, roomId, member.id, contentType, rawB64, byteSize, now)
        .run();
    }

    return jsonResponse(
      request,
      {
        ok: true,
        id: imageId,
        url: `/groups/images/${imageId}`,
        byte_size: byteSize
      },
      201
    );
  }

  // ==================== 2. Cloud Co-Study Focus Desk ====================
  if (request.method === 'POST' && subPath === 'focus/start') {
    const allowed = await checkRateLimit(env, request, `group_focus:${roomId}`, 30);
    if (!allowed) return jsonResponse(request, { error: '操作过于频繁，请稍后再试' }, 429);

    const parsed = await readJsonLimited(request, 4 * 1024);
    if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
    const data = parsed.data || {};

    const rawSub = String(data.subject_id || '').trim();
    const subjectId = rawSub && SUBJECT_ID_RE.test(rawSub) ? rawSub : '';
    const subjectName = String(data.subject_name || '自主复习').trim().slice(0, 32) || '自主复习';
    const durationMin = Math.min(90, Math.max(5, Math.round(Number(data.duration_min) || 25)));
    const now = Date.now();
    const endsAt = now + durationMin * 60 * 1000;
    const FOCUS_SETTLE_GRACE_MS = 30 * 60 * 1000;

    await env.DB.prepare('DELETE FROM room_focus_sessions WHERE room_id = ? AND ends_at <= ?')
      .bind(roomId, now - FOCUS_SETTLE_GRACE_MS)
      .run();
    await env.DB.prepare(
      `INSERT INTO room_focus_sessions
        (room_id, member_id, nickname, subject_id, subject_name, duration_min, started_at, ends_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(room_id, member_id) DO UPDATE SET
         nickname = excluded.nickname,
         subject_id = excluded.subject_id,
         subject_name = excluded.subject_name,
         duration_min = excluded.duration_min,
         started_at = excluded.started_at,
         ends_at = excluded.ends_at`
    )
      .bind(roomId, member.id, member.nickname, subjectId, subjectName, durationMin, now, endsAt)
      .run();

    const summary = await fetchRoomSocialSummary(env, roomId, now);
    await broadcastToChannel(env, `group:${roomId}`, {
      type: 'group:focus_updated',
      room_id: roomId,
      active_focus: summary.activeFocus
    });
    return jsonResponse(request, {
      ok: true,
      session: {
        member_id: member.id,
        nickname: member.nickname,
        subject_id: subjectId,
        subject_name: subjectName,
        duration_min: durationMin,
        started_at: now,
        ends_at: endsAt
      },
      active_focus: summary.activeFocus
    });
  }

  if (request.method === 'POST' && subPath === 'focus/finish') {
    const parsed = await readJsonLimited(request, 4 * 1024);
    if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
    const data = parsed.data || {};
    const now = Date.now();

    const existing = await env.DB.prepare(
      'SELECT subject_id, subject_name, duration_min, started_at FROM room_focus_sessions WHERE room_id = ? AND member_id = ?'
    )
      .bind(roomId, member.id)
      .first();

    await env.DB.prepare('DELETE FROM room_focus_sessions WHERE room_id = ? AND member_id = ?')
      .bind(roomId, member.id)
      .run();

    let reportMessage = null;
    if (data.completed !== false) {
      const subjectId = String(data.subject_id || existing?.subject_id || '').trim();
      const subjectName = String(data.subject_name || existing?.subject_name || '自主复习').trim().slice(0, 32);
      const actualMin = Math.min(
        180,
        Math.max(
          1,
          Math.round(
            Number(data.actual_min) ||
              (existing?.started_at ? (now - Number(existing.started_at)) / 60000 : Number(existing?.duration_min || 25))
          )
        )
      );
      const doneDelta = Math.min(500, Math.max(0, Math.floor(Number(data.done_delta) || 0)));
      const masteredDelta = Math.min(500, Math.max(0, Math.floor(Number(data.mastered_delta) || 0)));
      const note = String(data.note || '').trim().slice(0, 160);

      const payload = {
        subjectId: SUBJECT_ID_RE.test(subjectId) ? subjectId : '',
        subjectName,
        actualMin,
        doneDelta,
        masteredDelta
      };
      const body = note || `完成了 ${actualMin} 分钟「${subjectName}」云端自习`;

      const inserted = await env.DB.prepare(
        `INSERT INTO room_messages
          (room_id, member_id, author_name, author_role, msg_type, body, payload_json, reply_to_id, reply_preview, pinned, reactions_json, deleted, created_at)
         VALUES (?, ?, ?, ?, 'focus_report', ?, ?, NULL, '', 0, '{}', 0, ?)
         RETURNING *`
      )
        .bind(roomId, member.id, member.nickname, member.role, body, JSON.stringify(payload), now)
        .first();

      if (inserted) reportMessage = formatMessageRow(inserted, member.id);
    }

    const summary = await fetchRoomSocialSummary(env, roomId, now);
    await broadcastToChannel(env, `group:${roomId}`, {
      type: 'group:focus_updated',
      room_id: roomId,
      active_focus: summary.activeFocus,
      message: reportMessage ? { ...reportMessage, my_reactions: [] } : null
    });
    return jsonResponse(request, {
      ok: true,
      message: reportMessage,
      active_focus: summary.activeFocus
    });
  }

  // ==================== 3. Timed Quiz PK Rooms ====================
  if (request.method === 'POST' && subPath === 'pk') {
    const allowed = await checkRateLimit(env, request, `group_pk:${roomId}`, 12);
    if (!allowed) return jsonResponse(request, { error: '发起 PK 过于频繁，请稍后再试' }, 429);

    const parsed = await readJsonLimited(request, 12 * 1024);
    if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
    const data = parsed.data || {};

    const subjectId = String(data.subject_id || '').trim();
    if (!SUBJECT_ID_RE.test(subjectId)) return jsonResponse(request, { error: '无效的科目 ID' }, 400);
    const subjectName = String(data.subject_name || subjectId).trim().slice(0, 40);
    const title = String(data.title || `${subjectName} 限时刷题 PK`).trim().slice(0, 60);
    const durationSec = Math.min(1800, Math.max(60, Math.round(Number(data.duration_sec) || 300)));

    const rawIds = Array.isArray(data.question_ids) ? data.question_ids : [];
    const questionIds = [...new Set(rawIds.map((x) => String(x || '').trim().slice(0, 80)).filter(Boolean))].slice(
      0,
      MAX_PK_QUESTIONS
    );
    if (questionIds.length < 2) {
      return jsonResponse(request, { error: 'PK 至少需要 2 道题目' }, 400);
    }

    const now = Date.now();
    const endsAt = now + durationSec * 1000;
    const pkId = crypto.randomUUID();
    const pkPayload = {
      pkId,
      title,
      subjectId,
      subjectName,
      questionCount: questionIds.length,
      durationSec,
      startedAt: now,
      endsAt
    };

    const insertedMsg = await env.DB.prepare(
      `INSERT INTO room_messages
        (room_id, member_id, author_name, author_role, msg_type, body, payload_json, reply_to_id, reply_preview, pinned, reactions_json, deleted, created_at)
       VALUES (?, ?, ?, ?, 'pk', ?, ?, NULL, '', 0, '{}', 0, ?)
       RETURNING *`
    )
      .bind(
        roomId,
        member.id,
        member.nickname,
        member.role,
        `发起了限时刷题 PK：${title}（${questionIds.length} 题 · ${Math.round(durationSec / 60)} 分钟）`,
        JSON.stringify(pkPayload),
        now
      )
      .first();

    await env.DB.prepare(
      `INSERT INTO room_pk_sessions
        (id, room_id, creator_member_id, creator_name, title, subject_id, subject_name, question_ids_json, duration_sec, status, started_at, ends_at, message_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)`
    )
      .bind(
        pkId,
        roomId,
        member.id,
        member.nickname,
        title,
        subjectId,
        subjectName,
        JSON.stringify(questionIds),
        durationSec,
        now,
        endsAt,
        insertedMsg ? Number(insertedMsg.id) : null
      )
      .run();

    const pkReport = buildPkReport(
      {
        id: pkId,
        room_id: roomId,
        creator_member_id: member.id,
        creator_name: member.nickname,
        title,
        subject_id: subjectId,
        subject_name: subjectName,
        question_ids_json: JSON.stringify(questionIds),
        duration_sec: durationSec,
        status: 'active',
        started_at: now,
        ends_at: endsAt
      },
      [],
      now
    );
    const pkMsg = insertedMsg ? formatMessageRow(insertedMsg, member.id) : null;
    await broadcastToChannel(env, `group:${roomId}`, {
      type: 'group:pk_updated',
      room_id: roomId,
      pk: pkReport,
      message: pkMsg ? { ...pkMsg, my_reactions: [] } : null
    });

    return jsonResponse(
      request,
      {
        ok: true,
        pk: pkReport,
        message: pkMsg
      },
      201
    );
  }

  const pkGetMatch = subPath.match(/^pk\/([a-f0-9-]{16,64})$/i);
  if (request.method === 'GET' && pkGetMatch) {
    const pkId = pkGetMatch[1];
    if (!UUID_RE.test(pkId)) return jsonResponse(request, { error: '无效的 PK ID' }, 400);

    const pkRow = await env.DB.prepare('SELECT * FROM room_pk_sessions WHERE id = ? AND room_id = ?')
      .bind(pkId, roomId)
      .first();
    if (!pkRow) return jsonResponse(request, { error: 'PK 场次不存在' }, 404);

    const { results: subRows } = await env.DB.prepare(
      'SELECT * FROM room_pk_submissions WHERE pk_id = ? ORDER BY score DESC, elapsed_sec ASC, submitted_at ASC'
    )
      .bind(pkId)
      .all();

    return jsonResponse(request, {
      ok: true,
      pk: buildPkReport(pkRow, subRows || [], Date.now(), member.id)
    });
  }

  const pkSubmitMatch = subPath.match(/^pk\/([a-f0-9-]{16,64})\/submit$/i);
  if (request.method === 'POST' && pkSubmitMatch) {
    const pkId = pkSubmitMatch[1];
    const pkRow = await env.DB.prepare('SELECT * FROM room_pk_sessions WHERE id = ? AND room_id = ?')
      .bind(pkId, roomId)
      .first();
    if (!pkRow) return jsonResponse(request, { error: 'PK 场次不存在' }, 404);

    const now = Date.now();
    const { results: existingRows } = await env.DB.prepare(
      'SELECT * FROM room_pk_submissions WHERE pk_id = ? ORDER BY score DESC, elapsed_sec ASC, submitted_at ASC'
    )
      .bind(pkId)
      .all();

    if (pkRow.status === 'ended' || now > Number(pkRow.ends_at || 0) + PK_SUBMIT_GRACE_MS) {
      return jsonResponse(
        request,
        {
          error: '本场 PK 已结束，无法继续交卷',
          pk: buildPkReport({ ...pkRow, status: 'ended' }, existingRows || [], now, member.id)
        },
        409
      );
    }

    if ((existingRows || []).some((r) => r.member_id === member.id)) {
      return jsonResponse(
        request,
        {
          error: '你已完成本场 PK 交卷，不能重复刷榜',
          pk: buildPkReport(pkRow, existingRows || [], now, member.id)
        },
        409
      );
    }

    const parsed = await readJsonLimited(request, 12 * 1024);
    if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
    const data = parsed.data || {};

    let questionIds = [];
    try {
      questionIds = JSON.parse(pkRow.question_ids_json || '[]');
    } catch {
      questionIds = [];
    }
    const rawResults = data.results && typeof data.results === 'object' ? data.results : {};
    const cleanResults = {};
    let correctCount = 0;
    for (const qid of questionIds) {
      if (Object.prototype.hasOwnProperty.call(rawResults, qid)) {
        const ok = Boolean(rawResults[qid]);
        cleanResults[qid] = ok;
        if (ok) correctCount += 1;
      }
    }

    const totalCount = questionIds.length;
    const maxWallSec = Math.max(1, Math.ceil((now - Number(pkRow.started_at || now)) / 1000) + 5);
    const claimedElapsed = Math.min(3600, Math.max(1, Math.round(Number(data.elapsed_sec) || 1)));
    const elapsedSec = Math.min(claimedElapsed, maxWallSec);
    const accuracyScore = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
    const speedBonus = Math.max(0, Math.round(((Number(pkRow.duration_sec) - elapsedSec) / Math.max(1, Number(pkRow.duration_sec))) * 15));
    const score = accuracyScore * 10 + (correctCount > 0 ? speedBonus : 0);
    const subId = crypto.randomUUID();

    await env.DB.prepare(
      `INSERT OR IGNORE INTO room_pk_submissions
        (id, pk_id, room_id, member_id, nickname, correct_count, total_count, score, elapsed_sec, results_json, submitted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        subId,
        pkId,
        roomId,
        member.id,
        member.nickname,
        correctCount,
        totalCount,
        score,
        elapsedSec,
        JSON.stringify(cleanResults),
        now
      )
      .run();

    const { results: subRows } = await env.DB.prepare(
      'SELECT * FROM room_pk_submissions WHERE pk_id = ? ORDER BY score DESC, elapsed_sec ASC, submitted_at ASC'
    )
      .bind(pkId)
      .all();

    const broadcastPk = buildPkReport(pkRow, subRows || [], now);
    await broadcastToChannel(env, `group:${roomId}`, {
      type: 'group:pk_updated',
      room_id: roomId,
      pk: broadcastPk
    });

    return jsonResponse(request, {
      ok: true,
      pk: buildPkReport(pkRow, subRows || [], now, member.id)
    });
  }

  const pkEndMatch = subPath.match(/^pk\/([a-f0-9-]{16,64})\/end$/i);
  if (request.method === 'POST' && pkEndMatch) {
    const pkId = pkEndMatch[1];
    const pkRow = await env.DB.prepare('SELECT * FROM room_pk_sessions WHERE id = ? AND room_id = ?')
      .bind(pkId, roomId)
      .first();
    if (!pkRow) return jsonResponse(request, { error: 'PK 场次不存在' }, 404);
    if (member.role !== 'owner' && pkRow.creator_member_id !== member.id) {
      return jsonResponse(request, { error: '只有群主或发起人可以提前结束 PK' }, 403);
    }

    const now = Date.now();
    await env.DB.prepare("UPDATE room_pk_sessions SET status = 'ended', ends_at = MIN(ends_at, ?) WHERE id = ?")
      .bind(now, pkId)
      .run();

    const { results: subRows } = await env.DB.prepare(
      'SELECT * FROM room_pk_submissions WHERE pk_id = ? ORDER BY score DESC, elapsed_sec ASC, submitted_at ASC'
    )
      .bind(pkId)
      .all();

    const endedRow = { ...pkRow, status: 'ended', ends_at: Math.min(Number(pkRow.ends_at), now) };
    await broadcastToChannel(env, `group:${roomId}`, {
      type: 'group:pk_updated',
      room_id: roomId,
      pk: buildPkReport(endedRow, subRows || [], now)
    });

    return jsonResponse(request, {
      ok: true,
      pk: buildPkReport(endedRow, subRows || [], now, member.id)
    });
  }

  return null;
}
