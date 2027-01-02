/**
 * Private Study Groups & Mistake Sharing API for Cloudflare Worker + D1
 *
 * Privacy-first design:
 * - No public room directory or listing endpoint.
 * - Rooms are accessible strictly via random 8-char invite codes (+ optional salted passcode).
 * - Member authentication uses per-room opaque X-Group-Token stored only as SHA-256 hash in D1.
 * - Supports text chat, structured single-question mistake cards, multi-question mistake packs,
 *   quoted replies, reactions, pinning, member management, invite code rotation, and dissolution.
 */

import {
  handlePublicGroupImage,
  fetchRoomSocialSummary,
  prepareRoomSocialSummaryStmts,
  formatRoomSocialSummary,
  cleanupRoomSocialData,
  handleGroupExtraRoutes
} from './groupExtras.js';
import { broadcastToChannel } from './realtimeHub.js';

const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const INVITE_CODE_RE = /^[A-Z0-9]{6,12}$/;
const ROOM_ID_RE = /^[a-zA-Z0-9-]{8,64}$/;
const SUBJECT_ID_RE = /^[a-z0-9-]{1,48}$/;
const ALLOWED_MSG_TYPES = new Set(['text', 'question', 'mistake_pack', 'image']);
const ALLOWED_REACTIONS = new Set(['👍', '🔥', '💡', '❓']);
const GROUP_ONLINE_WINDOW_MS = 3 * 60 * 1000;
const MEMBER_SEEN_WRITE_GAP_MS = 45 * 1000;
const MAX_PINNED_MESSAGES = 5;
const MAX_PACK_QUESTIONS = 60;
const MAX_ROOM_MESSAGES_PER_SYNC = 120;

function generateInviteCode(len = 8) {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < len; i++) {
    out += INVITE_ALPHABET[bytes[i] % INVITE_ALPHABET.length];
  }
  return out;
}

function generateMemberToken() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function normalizeInviteCode(raw) {
  return String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 12);
}

function sanitizeNickname(raw) {
  const clean = String(raw || '').trim().replace(/\s+/g, ' ').slice(0, 20);
  return clean || '匿名同学';
}

function sanitizeProfileTag(raw) {
  return String(raw || '').trim().replace(/\s+/g, ' ').slice(0, 32);
}

function sanitizeRoomName(raw) {
  return String(raw || '').trim().replace(/\s+/g, ' ').slice(0, 40);
}

function sanitizeDescription(raw) {
  return String(raw || '').trim().slice(0, 300);
}

function sanitizePasscode(raw) {
  return String(raw || '').trim().slice(0, 24);
}

async function hashPasscode(passcode, salt, sha256Hex) {
  return sha256Hex(`feh-room-pass:v1:${salt}:${passcode}`);
}

async function allocateInviteCode(env) {
  for (let i = 0; i < 8; i++) {
    const candidate = generateInviteCode(8);
    const clash = await env.DB.prepare('SELECT id FROM study_rooms WHERE invite_code = ?')
      .bind(candidate)
      .first();
    if (!clash) return candidate;
  }
  return null;
}

function sanitizeMessagePayload(msgType, rawPayload) {
  if (msgType === 'text') return { ok: true, json: '' };
  if (!rawPayload || typeof rawPayload !== 'object') {
    return { ok: false, error: '错题分享内容格式无效' };
  }

  const subjectId = String(rawPayload.subjectId || rawPayload.subject_id || '').trim();
  if (!SUBJECT_ID_RE.test(subjectId)) {
    return { ok: false, error: '无效的科目 ID' };
  }
  const subjectName = String(rawPayload.subjectName || rawPayload.subject_name || subjectId).trim().slice(0, 40);

  if (msgType === 'question') {
    const questionId = String(rawPayload.questionId || rawPayload.question_id || '').trim().slice(0, 80);
    if (!questionId) return { ok: false, error: '缺少题目 ID' };
    const clean = {
      subjectId,
      subjectName,
      questionId,
      questionLabel: String(rawPayload.questionLabel || '').trim().slice(0, 60),
      questionType: String(rawPayload.questionType || '').trim().slice(0, 24),
      questionPreview: String(rawPayload.questionPreview || '').trim().slice(0, 220),
      reason: String(rawPayload.reason || '').trim().slice(0, 32),
      note: String(rawPayload.note || '').trim().slice(0, 400)
    };
    return { ok: true, json: JSON.stringify(clean) };
  }

  if (msgType === 'mistake_pack') {
    const rawIds = Array.isArray(rawPayload.questionIds) ? rawPayload.questionIds : [];
    const seen = new Set();
    const questionIds = [];
    for (const id of rawIds) {
      const s = String(id || '').trim().slice(0, 80);
      if (s && !seen.has(s)) {
        seen.add(s);
        questionIds.push(s);
      }
      if (questionIds.length >= MAX_PACK_QUESTIONS) break;
    }
    if (!questionIds.length) {
      return { ok: false, error: '错题包至少需要包含 1 道题目' };
    }
    const rawNotes = rawPayload.notesMap && typeof rawPayload.notesMap === 'object' ? rawPayload.notesMap : {};
    const notesMap = {};
    for (const qid of questionIds) {
      const n = String(rawNotes[qid] || '').trim().slice(0, 240);
      if (n) notesMap[qid] = n;
    }
    const rawPreviews = Array.isArray(rawPayload.previews) ? rawPayload.previews : [];
    const previews = rawPreviews
      .slice(0, 5)
      .map((p) => String(p || '').trim().slice(0, 100))
      .filter(Boolean);

    const clean = {
      subjectId,
      subjectName,
      title: String(rawPayload.title || `${subjectName} 错题单`).trim().slice(0, 50),
      questionIds,
      count: questionIds.length,
      notesMap,
      noteCount: Object.keys(notesMap).length,
      previews
    };
    return { ok: true, json: JSON.stringify(clean) };
  }

  if (msgType === 'image') {
    const imageId = String(rawPayload.imageId || rawPayload.id || '').trim().slice(0, 64);
    const url = String(rawPayload.url || '').trim().slice(0, 200);
    if (!imageId || !url.startsWith('/groups/images/')) {
      return { ok: false, error: '无效的图片消息载荷' };
    }
    const clean = {
      imageId,
      url,
      width: Math.max(0, Math.min(4096, Math.round(Number(rawPayload.width) || 0))),
      height: Math.max(0, Math.min(4096, Math.round(Number(rawPayload.height) || 0))),
      caption: String(rawPayload.caption || '').trim().slice(0, 200)
    };
    return { ok: true, json: JSON.stringify(clean) };
  }

  return { ok: false, error: '不支持的消息类型' };
}

function parseReactionsMap(rawJson) {
  try {
    const parsed = JSON.parse(rawJson || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out = {};
    for (const [emoji, members] of Object.entries(parsed)) {
      if (!ALLOWED_REACTIONS.has(emoji)) continue;
      if (Array.isArray(members)) {
        out[emoji] = [...new Set(members.map((m) => String(m)).filter(Boolean))].slice(0, 200);
      }
    }
    return out;
  } catch {
    return {};
  }
}

function formatMessageRow(row, viewerMemberId) {
  let payload = null;
  if (row.payload_json && !row.deleted) {
    try {
      payload = JSON.parse(row.payload_json);
    } catch {
      payload = null;
    }
  }
  const reactionsMap = row.deleted ? {} : parseReactionsMap(row.reactions_json);
  const reactions = {};
  const myReactions = [];
  for (const [emoji, list] of Object.entries(reactionsMap)) {
    if (list.length > 0) {
      reactions[emoji] = list.length;
      if (viewerMemberId && list.includes(viewerMemberId)) {
        myReactions.push(emoji);
      }
    }
  }
  return {
    id: Number(row.id),
    room_id: row.room_id,
    member_id: row.member_id,
    author_name: row.author_name,
    author_role: row.author_role,
    msg_type: row.deleted ? 'text' : row.msg_type,
    body: row.deleted ? '该消息已撤回' : row.body,
    payload: row.deleted ? null : payload,
    reply_to_id: row.reply_to_id != null ? Number(row.reply_to_id) : null,
    reply_preview: row.reply_preview || '',
    pinned: Boolean(row.pinned) && !row.deleted,
    reactions,
    my_reactions: myReactions,
    deleted: Boolean(row.deleted),
    created_at: Number(row.created_at)
  };
}

function formatRoomPublic(room) {
  return {
    id: room.id,
    invite_code: room.invite_code,
    name: room.name,
    description: room.description || '',
    subject_id: room.subject_id || '',
    has_passcode: Boolean(room.passcode_hash),
    max_members: Number(room.max_members || 50),
    owner_member_id: room.owner_member_id,
    created_at: Number(room.created_at),
    updated_at: Number(room.updated_at)
  };
}

async function authenticateMember(request, env, roomId, sha256Hex) {
  const token = String(request.headers.get('X-Group-Token') || '').trim();
  if (!token || token.length < 16 || token.length > 128) return null;
  const tokenHash = await sha256Hex(token);
  const memberStmt = env.DB.prepare(
    'SELECT id, room_id, nickname, role, profile_tag, joined_at, last_seen_at FROM room_members WHERE room_id = ? AND member_token_hash = ?'
  ).bind(roomId, tokenHash);
  const roomStmt = env.DB.prepare('SELECT * FROM study_rooms WHERE id = ?').bind(roomId);

  let member = null;
  let room = null;
  if (typeof env.DB?.batch === 'function') {
    const [memberRes, roomRes] = await env.DB.batch([memberStmt, roomStmt]);
    member = memberRes?.results?.[0] || null;
    room = roomRes?.results?.[0] || null;
  } else {
    [member, room] = await Promise.all([memberStmt.first(), roomStmt.first()]);
  }
  if (!member || !room) return null;
  return { room, member };
}

async function insertSystemMessage(env, roomId, text, now = Date.now()) {
  await env.DB.prepare(
    `INSERT INTO room_messages
      (room_id, member_id, author_name, author_role, msg_type, body, payload_json, reply_to_id, reply_preview, pinned, reactions_json, deleted, created_at)
     VALUES (?, 'system', '系统', 'system', 'system', ?, '', NULL, '', 0, '{}', 0, ?)`
  )
    .bind(roomId, String(text).slice(0, 200), now)
    .run();
}

export async function handleGroupRoutes(request, env, url, path, helpers) {
  if (!path.startsWith('/groups')) return null;

  const publicImgRes = await handlePublicGroupImage(request, env, path);
  if (publicImgRes) return publicImgRes;

  const { jsonResponse, readJsonLimited, checkRateLimit, sha256Hex, timingSafeEqual } = helpers;

  // 1. POST /groups -> Create a new private study room
  if (request.method === 'POST' && path === '/groups') {
    const allowed = await checkRateLimit(env, request, 'group_create', 10);
    if (!allowed) {
      return jsonResponse(request, { error: '创建群聊过于频繁，请稍后再试' }, 429);
    }
    const parsed = await readJsonLimited(request, 16 * 1024);
    if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
    const data = parsed.data || {};

    const name = sanitizeRoomName(data.name);
    if (!name) return jsonResponse(request, { error: '请填写群聊名称（1–40 字）' }, 400);

    const description = sanitizeDescription(data.description);
    const rawSub = String(data.subject_id || '').trim();
    const subjectId = rawSub && SUBJECT_ID_RE.test(rawSub) ? rawSub : '';
    const nickname = sanitizeNickname(data.nickname);
    const profileTag = sanitizeProfileTag(data.profile_tag);
    const passcode = sanitizePasscode(data.passcode);
    if (passcode && passcode.length < 4) {
      return jsonResponse(request, { error: '入群口令至少需要 4 个字符（或留空不设口令）' }, 400);
    }

    const inviteCode = await allocateInviteCode(env);
    if (!inviteCode) {
      return jsonResponse(request, { error: '暂时无法分配邀请码，请重试' }, 503);
    }

    const now = Date.now();
    const roomId = crypto.randomUUID();
    const ownerMemberId = crypto.randomUUID();
    const memberToken = generateMemberToken();
    const memberTokenHash = await sha256Hex(memberToken);
    let passcodeSalt = '';
    let passcodeHash = '';
    if (passcode) {
      passcodeSalt = generateMemberToken().slice(0, 16);
      passcodeHash = await hashPasscode(passcode, passcodeSalt, sha256Hex);
    }

    await env.DB.prepare(
      `INSERT INTO study_rooms
        (id, invite_code, name, description, subject_id, passcode_hash, passcode_salt, max_members, owner_member_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 50, ?, ?, ?)`
    )
      .bind(roomId, inviteCode, name, description, subjectId, passcodeHash, passcodeSalt, ownerMemberId, now, now)
      .run();

    await env.DB.prepare(
      `INSERT INTO room_members
        (id, room_id, member_token_hash, nickname, role, profile_tag, joined_at, last_seen_at)
       VALUES (?, ?, ?, ?, 'owner', ?, ?, ?)`
    )
      .bind(ownerMemberId, roomId, memberTokenHash, nickname, profileTag, now, now)
      .run();

    await insertSystemMessage(env, roomId, `${nickname} 创建了私密学习群「${name}」`, now);

    return jsonResponse(
      request,
      {
        ok: true,
        room: formatRoomPublic({
          id: roomId,
          invite_code: inviteCode,
          name,
          description,
          subject_id: subjectId,
          passcode_hash: passcodeHash,
          max_members: 50,
          owner_member_id: ownerMemberId,
          created_at: now,
          updated_at: now
        }),
        member: {
          id: ownerMemberId,
          nickname,
          role: 'owner',
          profile_tag: profileTag
        },
        member_token: memberToken
      },
      201
    );
  }

  // 2. POST /groups/join -> Join an existing private room by invite_code (+ optional passcode)
  if (request.method === 'POST' && path === '/groups/join') {
    const allowed = await checkRateLimit(env, request, 'group_join', 20);
    if (!allowed) {
      return jsonResponse(request, { error: '尝试入群过于频繁，请稍后再试' }, 429);
    }
    const parsed = await readJsonLimited(request, 8 * 1024);
    if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
    const data = parsed.data || {};

    const inviteCode = normalizeInviteCode(data.invite_code);
    if (!INVITE_CODE_RE.test(inviteCode)) {
      return jsonResponse(request, { error: '邀请码格式无效（需 6–12 位字母数字）' }, 400);
    }

    const room = await env.DB.prepare('SELECT * FROM study_rooms WHERE invite_code = ?')
      .bind(inviteCode)
      .first();
    if (!room) {
      return jsonResponse(request, { error: '未找到该学习群（邀请码可能已重置或群已解散）' }, 404);
    }

    // If caller already has a valid token for this room, resume seamlessly without passcode check
    const existingToken = String(data.member_token || request.headers.get('X-Group-Token') || '').trim();
    if (existingToken && existingToken.length >= 16) {
      const existingHash = await sha256Hex(existingToken);
      const existingMember = await env.DB.prepare(
        'SELECT id, nickname, role, profile_tag FROM room_members WHERE room_id = ? AND member_token_hash = ?'
      )
        .bind(room.id, existingHash)
        .first();
      if (existingMember) {
        return jsonResponse(request, {
          ok: true,
          rejoined: true,
          room: formatRoomPublic(room),
          member: existingMember,
          member_token: existingToken
        });
      }
    }

    if (room.passcode_hash) {
      const supplied = sanitizePasscode(data.passcode);
      if (!supplied) {
        return jsonResponse(
          request,
          {
            error: '该私密群需要输入入群口令',
            need_passcode: true,
            room_name: room.name
          },
          403
        );
      }
      const computed = await hashPasscode(supplied, room.passcode_salt, sha256Hex);
      if (!timingSafeEqual(room.passcode_hash, computed)) {
        return jsonResponse(request, { error: '入群口令不正确', need_passcode: true, room_name: room.name }, 403);
      }
    }

    const countRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM room_members WHERE room_id = ?')
      .bind(room.id)
      .first();
    const memberCount = Number(countRow?.cnt || 0);
    if (memberCount >= Number(room.max_members || 50)) {
      return jsonResponse(request, { error: `该群已满员（上限 ${room.max_members || 50} 人）` }, 409);
    }

    const now = Date.now();
    const nickname = sanitizeNickname(data.nickname);
    const profileTag = sanitizeProfileTag(data.profile_tag);
    const memberId = crypto.randomUUID();
    const memberToken = generateMemberToken();
    const memberTokenHash = await sha256Hex(memberToken);

    await env.DB.prepare(
      `INSERT INTO room_members
        (id, room_id, member_token_hash, nickname, role, profile_tag, joined_at, last_seen_at)
       VALUES (?, ?, ?, ?, 'member', ?, ?, ?)`
    )
      .bind(memberId, room.id, memberTokenHash, nickname, profileTag, now, now)
      .run();

    await insertSystemMessage(env, room.id, `${nickname} 加入了学习群`, now);
    await broadcastToChannel(env, `group:${room.id}`, {
      type: 'group:room_updated',
      reason: 'member_joined',
      room_id: room.id
    });

    return jsonResponse(
      request,
      {
        ok: true,
        room: formatRoomPublic(room),
        member: {
          id: memberId,
          nickname,
          role: 'member',
          profile_tag: profileTag
        },
        member_token: memberToken
      },
      201
    );
  }

  // 2b. POST /groups/summaries -> Batch per-room unread counts & latest message preview for joined rooms
  if (request.method === 'POST' && path === '/groups/summaries') {
    const allowed = await checkRateLimit(env, request, 'group_summaries', 60);
    if (!allowed) {
      return jsonResponse(request, { error: '请求过于频繁，请稍后再试' }, 429);
    }
    const parsed = await readJsonLimited(request, 16 * 1024);
    if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
    const rawRooms = Array.isArray(parsed.data?.rooms) ? parsed.data.rooms.slice(0, 15) : [];
    const now = Date.now();
    const onlineCutoff = now - GROUP_ONLINE_WINDOW_MS;
    const summaries = [];

    for (const item of rawRooms) {
      const rId = String(item?.room_id || '').trim();
      const tok = String(item?.member_token || '').trim();
      const afterId = Math.max(0, Math.floor(Number(item?.after_id) || 0));
      if (!ROOM_ID_RE.test(rId) || tok.length < 16 || tok.length > 128) continue;

      const tokenHash = await sha256Hex(tok);
      const memberRow = await env.DB.prepare(
        'SELECT id, nickname, role FROM room_members WHERE room_id = ? AND member_token_hash = ?'
      )
        .bind(rId, tokenHash)
        .first();
      const roomRow = memberRow
        ? await env.DB.prepare('SELECT * FROM study_rooms WHERE id = ?').bind(rId).first()
        : null;

      if (!memberRow || !roomRow) {
        summaries.push({ room_id: rId, valid: false });
        continue;
      }

      const [unreadRow, latestRowsRes, membersRes, social] = await Promise.all([
        env.DB.prepare(
          'SELECT COUNT(*) AS cnt FROM room_messages WHERE room_id = ? AND id > ? AND deleted = 0 AND member_id != ?'
        )
          .bind(rId, afterId, memberRow.id)
          .first()
          .catch(() => ({ cnt: 0 })),
        env.DB.prepare(
          `SELECT * FROM (
             SELECT * FROM room_messages
             WHERE room_id = ?
             ORDER BY id DESC
             LIMIT ?
           ) ORDER BY id ASC`
        )
          .bind(rId, 1)
          .all()
          .catch(() => ({ results: [] })),
        env.DB.prepare(
          'SELECT id, nickname, role, profile_tag, joined_at, last_seen_at FROM room_members WHERE room_id = ?'
        )
          .bind(rId)
          .all()
          .catch(() => ({ results: [] })),
        fetchRoomSocialSummary(env, rId, now).catch(() => ({ activeFocus: [], activePks: [] }))
      ]);

      const lastRow = latestRowsRes?.results?.[0] || null;
      let lastPreview = '';
      if (lastRow) {
        if (lastRow.deleted) {
          lastPreview = `${lastRow.author_name}：撤回了一条消息`;
        } else if (lastRow.msg_type === 'system') {
          lastPreview = String(lastRow.body || '').slice(0, 60);
        } else {
          const snippet =
            lastRow.msg_type === 'question'
              ? `[错题] ${lastRow.body || '分享了一道错题'}`
              : lastRow.msg_type === 'mistake_pack'
                ? `[错题单] ${lastRow.body || '分享了一套错题单'}`
                : lastRow.msg_type === 'image'
                  ? `[图片] ${lastRow.body || '分享了一张图片'}`
                  : lastRow.msg_type === 'pk'
                    ? `[限时PK] ${lastRow.body || '发起了限时刷题 PK'}`
                    : lastRow.msg_type === 'focus_report'
                      ? `[自习战报] ${lastRow.body || '完成了云端自习'}`
                      : String(lastRow.body || '');
          lastPreview = `${lastRow.author_name}：${snippet}`.slice(0, 64);
        }
      }

      const memberList = membersRes?.results || [];
      const onlineCount = memberList.filter((m) => Number(m.last_seen_at || 0) >= onlineCutoff).length;
      const activePkCount = (social.activePks || []).filter((p) => p.status === 'active').length;

      summaries.push({
        room_id: rId,
        valid: true,
        name: roomRow.name,
        description: roomRow.description || '',
        invite_code: roomRow.invite_code,
        subject_id: roomRow.subject_id || '',
        has_passcode: Boolean(roomRow.passcode_hash),
        role: memberRow.role,
        nickname: memberRow.nickname,
        latest_id: lastRow ? Number(lastRow.id) : afterId,
        unread_count: Math.max(0, Number(unreadRow?.cnt || 0)),
        member_count: memberList.length,
        online_count: onlineCount,
        active_focus_count: (social.activeFocus || []).length,
        active_pk_count: activePkCount,
        last_message_preview: lastPreview,
        last_message_at: lastRow ? Number(lastRow.created_at || 0) : 0
      });
    }

    return jsonResponse(request, { ok: true, summaries, server_time: now });
  }

  // Room-scoped routes: /groups/:roomId/...
  const roomRouteMatch = path.match(/^\/groups\/([a-zA-Z0-9-]+)(?:\/(.*))?$/);
  if (!roomRouteMatch) {
    return jsonResponse(request, { error: 'Group endpoint not found' }, 404);
  }
  const roomId = roomRouteMatch[1];
  const subPath = roomRouteMatch[2] || '';
  if (!ROOM_ID_RE.test(roomId)) {
    return jsonResponse(request, { error: '无效的群聊 ID' }, 400);
  }

  const auth = await authenticateMember(request, env, roomId, sha256Hex);
  if (!auth) {
    return jsonResponse(request, { error: '无权访问该群聊（可能已被移出或群已解散）' }, 403);
  }
  const { room, member } = auth;

  // 3. GET /groups/:roomId/sync?after_id=0
  if (request.method === 'GET' && subPath === 'sync') {
    const afterId = Math.max(0, Number(url.searchParams.get('after_id') || 0) || 0);
    const limit = Math.min(MAX_ROOM_MESSAGES_PER_SYNC, Math.max(20, Number(url.searchParams.get('limit') || 80) || 80));
    const now = Date.now();

    const shouldTouchSeen = now - Number(member.last_seen_at || 0) >= MEMBER_SEEN_WRITE_GAP_MS;
    const touchSeenStmt = shouldTouchSeen
      ? env.DB.prepare('UPDATE room_members SET last_seen_at = ? WHERE id = ?').bind(now, member.id)
      : null;

    const msgStmt =
      afterId > 0
        ? env.DB.prepare(
            `SELECT * FROM room_messages
         WHERE room_id = ? AND id > ?
         ORDER BY id ASC
         LIMIT ?`
          ).bind(roomId, afterId, limit)
        : env.DB.prepare(
            `SELECT * FROM (
           SELECT * FROM room_messages
           WHERE room_id = ?
           ORDER BY id DESC
           LIMIT ?
         ) ORDER BY id ASC`
          ).bind(roomId, limit);

    const pinnedStmt = env.DB.prepare(
      `SELECT * FROM room_messages
       WHERE room_id = ? AND pinned = 1 AND deleted = 0
       ORDER BY id DESC
       LIMIT ?`
    ).bind(roomId, MAX_PINNED_MESSAGES);

    const membersStmt = env.DB.prepare(
      `SELECT id, nickname, role, profile_tag, joined_at, last_seen_at
       FROM room_members
       WHERE room_id = ?
       ORDER BY CASE WHEN role = 'owner' THEN 0 ELSE 1 END, last_seen_at DESC`
    ).bind(roomId);

    const { focusStmt, pkStmt } = prepareRoomSocialSummaryStmts(env, roomId, now);

    let msgRows = [];
    let pinnedRows = [];
    let memberRows = [];
    let activeFocus = [];
    let activePks = [];

    if (typeof env.DB?.batch === 'function') {
      // Single D1 round-trip for last_seen update + messages + pinned + members + social summary
      try {
        const batchStmts = touchSeenStmt
          ? [touchSeenStmt, msgStmt, pinnedStmt, membersStmt, focusStmt, pkStmt]
          : [msgStmt, pinnedStmt, membersStmt, focusStmt, pkStmt];
        const batchRes = await env.DB.batch(batchStmts);
        const offset = touchSeenStmt ? 1 : 0;
        if (shouldTouchSeen) member.last_seen_at = now;
        msgRows = batchRes[offset]?.results || [];
        pinnedRows = batchRes[offset + 1]?.results || [];
        memberRows = batchRes[offset + 2]?.results || [];
        const social = formatRoomSocialSummary(
          batchRes[offset + 3]?.results || [],
          batchRes[offset + 4]?.results || [],
          now
        );
        activeFocus = social.activeFocus;
        activePks = social.activePks;
      } catch {
        // Fallback when optional migration 0007 tables are not yet created
        const coreStmts = touchSeenStmt
          ? [touchSeenStmt, msgStmt, pinnedStmt, membersStmt]
          : [msgStmt, pinnedStmt, membersStmt];
        const coreRes = await env.DB.batch(coreStmts);
        const offset = touchSeenStmt ? 1 : 0;
        if (shouldTouchSeen) member.last_seen_at = now;
        msgRows = coreRes[offset]?.results || [];
        pinnedRows = coreRes[offset + 1]?.results || [];
        memberRows = coreRes[offset + 2]?.results || [];
        const social = await fetchRoomSocialSummary(env, roomId, now);
        activeFocus = social.activeFocus;
        activePks = social.activePks;
      }
    } else {
      // Non-batch runtime (e.g. unit test mock): still run reads in parallel after last_seen update
      if (touchSeenStmt) {
        await touchSeenStmt.run();
        member.last_seen_at = now;
      }
      const [msgRes, pinnedRes, memberRes, social] = await Promise.all([
        msgStmt.all(),
        pinnedStmt.all(),
        membersStmt.all(),
        fetchRoomSocialSummary(env, roomId, now)
      ]);
      msgRows = msgRes?.results || [];
      pinnedRows = pinnedRes?.results || [];
      memberRows = memberRes?.results || [];
      activeFocus = social.activeFocus;
      activePks = social.activePks;
    }

    const onlineCutoff = now - GROUP_ONLINE_WINDOW_MS;
    const members = (memberRows || []).map((m) => ({
      id: m.id,
      nickname: m.nickname,
      role: m.role,
      profile_tag: m.profile_tag || '',
      joined_at: Number(m.joined_at),
      online: Number(m.last_seen_at || 0) >= onlineCutoff
    }));

    const messages = msgRows.map((r) => formatMessageRow(r, member.id));
    const pinnedMessages = (pinnedRows || []).map((r) => formatMessageRow(r, member.id));
    const latestId = messages.length ? messages[messages.length - 1].id : afterId;
    const hasMoreHistory = afterId === 0 && messages.length >= limit;

    return jsonResponse(request, {
      ok: true,
      room: formatRoomPublic(room),
      me: {
        id: member.id,
        nickname: member.nickname,
        role: member.role,
        profile_tag: member.profile_tag || ''
      },
      members,
      member_count: members.length,
      online_count: members.filter((m) => m.online).length,
      messages,
      pinned_messages: pinnedMessages,
      active_focus: activeFocus,
      active_pks: activePks,
      latest_id: latestId,
      has_more: hasMoreHistory,
      server_time: now
    });
  }

  // 3b. GET /groups/:roomId/messages?before_id=123&limit=50 -> Load older message history
  if (request.method === 'GET' && subPath === 'messages') {
    const beforeId = Math.max(0, Math.floor(Number(url.searchParams.get('before_id') || 0) || 0));
    const limit = Math.min(80, Math.max(10, Math.floor(Number(url.searchParams.get('limit') || 50) || 50)));
    if (beforeId <= 0) {
      return jsonResponse(request, { error: '缺少有效的 before_id 参数' }, 400);
    }

    const { results: olderRows } = await env.DB.prepare(
      `SELECT * FROM (
         SELECT * FROM room_messages
         WHERE room_id = ? AND id < ?
         ORDER BY id DESC
         LIMIT ?
       ) ORDER BY id ASC`
    )
      .bind(roomId, beforeId, limit + 1)
      .all();

    const rows = olderRows || [];
    const hasMore = rows.length > limit;
    const sliced = hasMore ? rows.slice(rows.length - limit) : rows;
    const messages = sliced.map((r) => formatMessageRow(r, member.id));

    return jsonResponse(request, {
      ok: true,
      messages,
      has_more: hasMore
    });
  }

  // 4. POST /groups/:roomId/messages
  if (request.method === 'POST' && subPath === 'messages') {
    const allowed = await checkRateLimit(env, request, `group_msg:${roomId}`, 45);
    if (!allowed) {
      return jsonResponse(request, { error: '发送消息过于频繁，请稍后再试' }, 429);
    }
    const parsed = await readJsonLimited(request, 32 * 1024);
    if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
    const data = parsed.data || {};

    const rawType = String(data.msg_type || 'text').trim();
    const msgType = ALLOWED_MSG_TYPES.has(rawType) ? rawType : 'text';
    const body = String(data.body || '').trim().slice(0, 1200);

    if (msgType === 'text' && !body) {
      return jsonResponse(request, { error: '消息内容不能为空' }, 400);
    }

    const payloadCheck = sanitizeMessagePayload(msgType, data.payload);
    if (!payloadCheck.ok) {
      return jsonResponse(request, { error: payloadCheck.error }, 400);
    }

    let replyToId = null;
    let replyPreview = '';
    if (data.reply_to_id != null && Number(data.reply_to_id) > 0) {
      const targetId = Math.floor(Number(data.reply_to_id));
      const targetRow = await env.DB.prepare(
        'SELECT id, author_name, msg_type, body, deleted FROM room_messages WHERE id = ? AND room_id = ?'
      )
        .bind(targetId, roomId)
        .first();
      if (targetRow && !targetRow.deleted) {
        replyToId = Number(targetRow.id);
        const snippet =
          targetRow.msg_type === 'question'
            ? `[错题卡片] ${targetRow.body || '分享了一道错题'}`
            : targetRow.msg_type === 'mistake_pack'
              ? `[错题包] ${targetRow.body || '分享了一套错题单'}`
              : targetRow.msg_type === 'image'
                ? `[图片] ${targetRow.body || '分享了一张图片'}`
                : targetRow.msg_type === 'pk'
                  ? `[限时PK] ${targetRow.body || '发起了限时刷题 PK'}`
                  : targetRow.msg_type === 'focus_report'
                    ? `[自习战报] ${targetRow.body || '完成了云端自习'}`
                    : String(targetRow.body || '');
        replyPreview = `${targetRow.author_name}：${snippet}`.slice(0, 90);
      }
    }

    const now = Date.now();
    const inserted = await env.DB.prepare(
      `INSERT INTO room_messages
        (room_id, member_id, author_name, author_role, msg_type, body, payload_json, reply_to_id, reply_preview, pinned, reactions_json, deleted, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, '{}', 0, ?)
       RETURNING *`
    )
      .bind(
        roomId,
        member.id,
        member.nickname,
        member.role,
        msgType,
        body,
        payloadCheck.json,
        replyToId,
        replyPreview,
        now
      )
      .first();

    await env.DB.prepare('UPDATE room_members SET last_seen_at = ? WHERE id = ?').bind(now, member.id).run();

    const formattedMsg = formatMessageRow(inserted, member.id);
    await broadcastToChannel(env, `group:${roomId}`, {
      type: 'group:message',
      room_id: roomId,
      message: { ...formattedMsg, my_reactions: [] }
    });

    return jsonResponse(
      request,
      {
        ok: true,
        message: formattedMsg
      },
      201
    );
  }

  // 5. POST /groups/:roomId/messages/:msgId/react
  const reactMatch = subPath.match(/^messages\/(\d+)\/react$/);
  if (request.method === 'POST' && reactMatch) {
    const allowed = await checkRateLimit(env, request, `group_react:${roomId}`, 60);
    if (!allowed) return jsonResponse(request, { error: '表态过于频繁，请稍后再试' }, 429);

    const msgId = Number(reactMatch[1]);
    const parsed = await readJsonLimited(request, 2 * 1024);
    if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
    const emoji = String(parsed.data?.emoji || '').trim();
    if (!ALLOWED_REACTIONS.has(emoji)) {
      return jsonResponse(request, { error: '不支持的表态图标' }, 400);
    }

    const row = await env.DB.prepare('SELECT * FROM room_messages WHERE id = ? AND room_id = ?')
      .bind(msgId, roomId)
      .first();
    if (!row || row.deleted) {
      return jsonResponse(request, { error: '消息不存在或已撤回' }, 404);
    }

    const map = parseReactionsMap(row.reactions_json);
    const list = Array.isArray(map[emoji]) ? [...map[emoji]] : [];
    const idx = list.indexOf(member.id);
    if (idx >= 0) list.splice(idx, 1);
    else list.push(member.id);
    if (list.length) map[emoji] = list;
    else delete map[emoji];

    const nextJson = JSON.stringify(map);
    await env.DB.prepare('UPDATE room_messages SET reactions_json = ? WHERE id = ? AND room_id = ?')
      .bind(nextJson, msgId, roomId)
      .run();

    const updatedMsg = formatMessageRow({ ...row, reactions_json: nextJson }, member.id);
    await broadcastToChannel(env, `group:${roomId}`, {
      type: 'group:message_updated',
      room_id: roomId,
      message: { ...updatedMsg, my_reactions: [] }
    });

    return jsonResponse(request, {
      ok: true,
      message: updatedMsg
    });
  }

  // 6. PATCH /groups/:roomId/messages/:msgId/pin (owner only)
  const pinMatch = subPath.match(/^messages\/(\d+)\/pin$/);
  if (request.method === 'PATCH' && pinMatch) {
    if (member.role !== 'owner') {
      return jsonResponse(request, { error: '只有群主可以置顶或取消置顶消息' }, 403);
    }
    const msgId = Number(pinMatch[1]);
    const parsed = await readJsonLimited(request, 2 * 1024);
    if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
    const pinned = parsed.data?.pinned ? 1 : 0;

    const row = await env.DB.prepare('SELECT * FROM room_messages WHERE id = ? AND room_id = ?')
      .bind(msgId, roomId)
      .first();
    if (!row || row.deleted) {
      return jsonResponse(request, { error: '消息不存在或已撤回' }, 404);
    }

    await env.DB.prepare('UPDATE room_messages SET pinned = ? WHERE id = ? AND room_id = ?')
      .bind(pinned, msgId, roomId)
      .run();

    const pinnedMsg = formatMessageRow({ ...row, pinned }, member.id);
    await broadcastToChannel(env, `group:${roomId}`, {
      type: 'group:message_updated',
      room_id: roomId,
      message: { ...pinnedMsg, my_reactions: [] }
    });

    return jsonResponse(request, {
      ok: true,
      message: pinnedMsg
    });
  }

  // 7. DELETE /groups/:roomId/messages/:msgId (self recall or owner delete)
  const delMsgMatch = subPath.match(/^messages\/(\d+)$/);
  if (request.method === 'DELETE' && delMsgMatch) {
    const msgId = Number(delMsgMatch[1]);
    const row = await env.DB.prepare('SELECT * FROM room_messages WHERE id = ? AND room_id = ?')
      .bind(msgId, roomId)
      .first();
    if (!row) return jsonResponse(request, { error: '消息不存在' }, 404);
    if (row.member_id !== member.id && member.role !== 'owner') {
      return jsonResponse(request, { error: '只能撤回自己的消息（群主可删除任意消息）' }, 403);
    }

    await env.DB.prepare(
      `UPDATE room_messages
       SET deleted = 1, pinned = 0, body = '', payload_json = '', reactions_json = '{}'
       WHERE id = ? AND room_id = ?`
    )
      .bind(msgId, roomId)
      .run();

    await broadcastToChannel(env, `group:${roomId}`, {
      type: 'group:message_deleted',
      room_id: roomId,
      id: msgId
    });

    return jsonResponse(request, { ok: true, id: msgId });
  }

  // 8. PATCH /groups/:roomId/me -> Update own nickname / profile_tag
  if (request.method === 'PATCH' && subPath === 'me') {
    const parsed = await readJsonLimited(request, 4 * 1024);
    if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
    const data = parsed.data || {};
    const nextNick = data.nickname != null ? sanitizeNickname(data.nickname) : member.nickname;
    const nextTag = data.profile_tag != null ? sanitizeProfileTag(data.profile_tag) : member.profile_tag;

    await env.DB.prepare('UPDATE room_members SET nickname = ?, profile_tag = ? WHERE id = ?')
      .bind(nextNick, nextTag, member.id)
      .run();

    if (nextNick !== member.nickname) {
      try {
        await env.DB.prepare('UPDATE room_focus_sessions SET nickname = ? WHERE room_id = ? AND member_id = ?')
          .bind(nextNick, roomId, member.id)
          .run();
        await env.DB.prepare('UPDATE room_pk_submissions SET nickname = ? WHERE room_id = ? AND member_id = ?')
          .bind(nextNick, roomId, member.id)
          .run();
      } catch {
        // ignore if optional migration 0007 tables are absent
      }
      await broadcastToChannel(env, `group:${roomId}`, {
        type: 'group:room_updated',
        reason: 'member_updated',
        room_id: roomId,
        member_id: member.id,
        nickname: nextNick
      });
    }

    return jsonResponse(request, {
      ok: true,
      member: { id: member.id, nickname: nextNick, role: member.role, profile_tag: nextTag }
    });
  }

  // 9. PATCH /groups/:roomId -> Owner updates room settings or rotates invite code
  if (request.method === 'PATCH' && subPath === '') {
    if (member.role !== 'owner') {
      return jsonResponse(request, { error: '只有群主可以修改群设置' }, 403);
    }
    const parsed = await readJsonLimited(request, 8 * 1024);
    if (parsed.error) return jsonResponse(request, { error: parsed.error }, parsed.status);
    const data = parsed.data || {};

    const nextName = data.name != null ? sanitizeRoomName(data.name) : room.name;
    if (!nextName) return jsonResponse(request, { error: '群聊名称不能为空' }, 400);
    const nextDesc = data.description != null ? sanitizeDescription(data.description) : room.description;
    const rawSub = data.subject_id != null ? String(data.subject_id).trim() : room.subject_id;
    const nextSubjectId = rawSub && SUBJECT_ID_RE.test(rawSub) ? rawSub : '';

    let nextInvite = room.invite_code;
    if (data.rotate_invite_code) {
      const fresh = await allocateInviteCode(env);
      if (!fresh) return jsonResponse(request, { error: '重置邀请码失败，请重试' }, 503);
      nextInvite = fresh;
    }

    let nextPassSalt = room.passcode_salt;
    let nextPassHash = room.passcode_hash;
    if (data.clear_passcode) {
      nextPassSalt = '';
      nextPassHash = '';
    } else if (typeof data.passcode === 'string' && data.passcode.trim()) {
      const cleanPass = sanitizePasscode(data.passcode);
      if (cleanPass.length < 4) {
        return jsonResponse(request, { error: '入群口令至少需要 4 个字符' }, 400);
      }
      nextPassSalt = generateMemberToken().slice(0, 16);
      nextPassHash = await hashPasscode(cleanPass, nextPassSalt, sha256Hex);
    }

    const now = Date.now();
    await env.DB.prepare(
      `UPDATE study_rooms
       SET name = ?, description = ?, subject_id = ?, invite_code = ?, passcode_hash = ?, passcode_salt = ?, updated_at = ?
       WHERE id = ?`
    )
      .bind(nextName, nextDesc, nextSubjectId, nextInvite, nextPassHash, nextPassSalt, now, roomId)
      .run();

    if (data.rotate_invite_code) {
      await insertSystemMessage(env, roomId, '群主重置了邀请码，旧邀请链接已失效', now);
    }

    await broadcastToChannel(env, `group:${roomId}`, {
      type: 'group:room_updated',
      reason: 'settings_updated',
      room_id: roomId
    });

    return jsonResponse(request, {
      ok: true,
      room: formatRoomPublic({
        ...room,
        name: nextName,
        description: nextDesc,
        subject_id: nextSubjectId,
        invite_code: nextInvite,
        passcode_hash: nextPassHash,
        updated_at: now
      })
    });
  }

  // 10. DELETE /groups/:roomId/members/:memberId -> Kick member (owner) or leave room (self)
  const memberMatch = subPath.match(/^members\/([a-zA-Z0-9-]+)$/);
  if (request.method === 'DELETE' && memberMatch) {
    const targetId = memberMatch[1];
    const isSelf = targetId === member.id;
    if (!isSelf && member.role !== 'owner') {
      return jsonResponse(request, { error: '只有群主可以移出其他成员' }, 403);
    }
    if (isSelf && member.role === 'owner') {
      return jsonResponse(request, { error: '群主无法直接退群，如需关闭请点击「解散群聊」' }, 400);
    }

    const target = await env.DB.prepare('SELECT id, nickname, role FROM room_members WHERE id = ? AND room_id = ?')
      .bind(targetId, roomId)
      .first();
    if (!target) return jsonResponse(request, { error: '成员不存在' }, 404);
    if (target.role === 'owner') {
      return jsonResponse(request, { error: '不能移出群主' }, 400);
    }

    await env.DB.prepare('DELETE FROM room_members WHERE id = ? AND room_id = ?').bind(targetId, roomId).run();
    await insertSystemMessage(
      env,
      roomId,
      isSelf ? `${target.nickname} 退出了学习群` : `${target.nickname} 已被群主移出学习群`
    );
    await broadcastToChannel(env, `group:${roomId}`, {
      type: 'group:room_updated',
      reason: isSelf ? 'member_left' : 'member_kicked',
      room_id: roomId,
      member_id: targetId
    });

    return jsonResponse(request, { ok: true, member_id: targetId });
  }

  // 11. DELETE /groups/:roomId -> Owner dissolves room completely
  if (request.method === 'DELETE' && subPath === '') {
    if (member.role !== 'owner') {
      return jsonResponse(request, { error: '只有群主可以解散群聊' }, 403);
    }
    await cleanupRoomSocialData(env, roomId);
    await env.DB.prepare('DELETE FROM room_messages WHERE room_id = ?').bind(roomId).run();
    await env.DB.prepare('DELETE FROM room_members WHERE room_id = ?').bind(roomId).run();
    await env.DB.prepare('DELETE FROM study_rooms WHERE id = ?').bind(roomId).run();
    await broadcastToChannel(env, `group:${roomId}`, {
      type: 'group:room_updated',
      reason: 'dissolved',
      room_id: roomId
    });
    return jsonResponse(request, { ok: true, id: roomId });
  }

  // 12. Social Extensions: PK Rooms, Cloud Focus Desk & Group Images
  const extraRes = await handleGroupExtraRoutes(request, env, room, member, subPath, {
    ...helpers,
    formatMessageRow
  });
  if (extraRes) return extraRes;

  return jsonResponse(request, { error: 'Group endpoint not found' }, 404);
}
