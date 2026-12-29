/**
 * Private Study Groups Client & Local Membership Store
 *
 * Manages:
 * - Local joined-rooms list & per-room opaque member tokens (feh-study-groups-v1)
 * - Full CRUD / incremental sync / mistake card & pack sharing against Cloudflare Worker + D1
 * - Safe one-click import of shared mistakes into local subject DB (star + append note, never overwrite stats)
 */
import { getApiBase, hasCloudApi } from './cloudApi.js';
import { loadSubjectDB, saveSubjectDB } from './storage.js';
import { formatProfileShort, loadUserProfile } from './userProfile.js';

export const GROUPS_STORAGE_KEY = 'feh-study-groups-v1';
const NICK_STORAGE_KEY = 'feh-comment-nickname';

export const GROUP_REACTION_EMOJIS = ['👍', '🔥', '💡', '❓'];

export function isGroupCloudReady() {
  return hasCloudApi();
}

export function getPreferredGroupNickname() {
  try {
    return String(localStorage.getItem(NICK_STORAGE_KEY) || '').trim().slice(0, 20);
  } catch {
    return '';
  }
}

export function setPreferredGroupNickname(nick) {
  try {
    const clean = String(nick || '').trim().slice(0, 20);
    if (clean) localStorage.setItem(NICK_STORAGE_KEY, clean);
  } catch {
    // ignore
  }
}

export function getDefaultProfileTag() {
  try {
    return formatProfileShort(loadUserProfile()) || '';
  } catch {
    return '';
  }
}

export function loadJoinedGroups() {
  try {
    const raw = localStorage.getItem(GROUPS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((g) => g && typeof g === 'object' && g.roomId && g.memberToken)
      .map((g) => ({
        roomId: String(g.roomId),
        inviteCode: String(g.inviteCode || ''),
        name: String(g.name || '私密学习群'),
        description: String(g.description || ''),
        subjectId: String(g.subjectId || ''),
        hasPasscode: Boolean(g.hasPasscode),
        memberId: String(g.memberId || ''),
        memberToken: String(g.memberToken || ''),
        role: g.role === 'owner' ? 'owner' : 'member',
        nickname: String(g.nickname || '匿名同学'),
        lastReadMsgId: Number(g.lastReadMsgId || 0) || 0,
        lastKnownMsgId: Number(g.lastKnownMsgId || 0) || 0,
        joinedAt: Number(g.joinedAt || Date.now()) || Date.now(),
        updatedAt: Number(g.updatedAt || Date.now()) || Date.now()
      }));
  } catch {
    return [];
  }
}

export function saveJoinedGroups(list) {
  try {
    localStorage.setItem(GROUPS_STORAGE_KEY, JSON.stringify(Array.isArray(list) ? list : []));
  } catch {
    // ignore storage quota errors
  }
}

export function getJoinedGroup(roomId) {
  return loadJoinedGroups().find((g) => g.roomId === roomId) || null;
}

export function findJoinedGroupByInvite(inviteCode) {
  const clean = normalizeInviteCodeInput(inviteCode);
  if (!clean) return null;
  return loadJoinedGroups().find((g) => g.inviteCode === clean) || null;
}

export function upsertJoinedGroup(entry) {
  const list = loadJoinedGroups();
  const idx = list.findIndex((g) => g.roomId === entry.roomId);
  const now = Date.now();
  const prev = idx >= 0 ? list[idx] : {};
  const merged = {
    ...prev,
    ...entry,
    lastReadMsgId: Math.max(Number(prev.lastReadMsgId || 0), Number(entry.lastReadMsgId || 0)),
    lastKnownMsgId: Math.max(Number(prev.lastKnownMsgId || 0), Number(entry.lastKnownMsgId || 0)),
    updatedAt: now
  };
  if (idx >= 0) list[idx] = merged;
  else list.unshift(merged);
  saveJoinedGroups(list);
  return merged;
}

export function removeJoinedGroup(roomId) {
  const next = loadJoinedGroups().filter((g) => g.roomId !== roomId);
  saveJoinedGroups(next);
  return next;
}

export function markGroupRead(roomId, msgId) {
  const target = Number(msgId || 0) || 0;
  if (!roomId || target <= 0) return;
  const list = loadJoinedGroups();
  const item = list.find((g) => g.roomId === roomId);
  if (!item) return;
  item.lastReadMsgId = Math.max(item.lastReadMsgId || 0, target);
  item.lastKnownMsgId = Math.max(item.lastKnownMsgId || 0, target);
  saveJoinedGroups(list);
}

export function normalizeInviteCodeInput(raw) {
  const str = String(raw || '').trim();
  const urlMatch = str.match(/[?&]join=([a-zA-Z0-9]{6,12})/i);
  const token = urlMatch ? urlMatch[1] : str;
  return token
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 12);
}

export function buildGroupInviteUrl(inviteCode) {
  const clean = normalizeInviteCodeInput(inviteCode);
  if (typeof location === 'undefined') return `#/groups?join=${encodeURIComponent(clean)}`;
  return `${location.origin}${location.pathname}#/groups?join=${encodeURIComponent(clean)}`;
}

export function buildGroupInviteCopyText(room) {
  const code = room?.invite_code || room?.inviteCode || '';
  const name = room?.name || '期末刷题学习群';
  const url = buildGroupInviteUrl(code);
  const passTip = room?.has_passcode || room?.hasPasscode ? '（已设入群口令，请联系群主获取）' : '';
  return `邀请你加入私密刷题群「${name}」${passTip}\n8位邀请码：${code}\n点击直达：${url}`;
}

async function groupFetch(path, { method = 'GET', body = null, token = '', timeoutMs = 10_000 } = {}) {
  const base = getApiBase();
  if (!base) {
    return { ok: false, status: 0, error: '当前未配置云端 API 服务地址，无法使用在线群聊' };
  }
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['X-Group-Token'] = token;

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller && timeoutMs > 0 ? setTimeout(() => controller.abort(), timeoutMs) : null;
  const isWorkersDev = /\.workers\.dev(\/|$)/i.test(base);

  try {
    const res = await fetch(`${base}${path}`, {
      method,
      headers,
      body: body != null ? JSON.stringify(body) : undefined,
      signal: controller ? controller.signal : undefined
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: data.error || `请求失败（HTTP ${res.status}）`,
        data
      };
    }
    return { ok: true, status: res.status, data };
  } catch (err) {
    if (err?.name === 'AbortError') {
      return {
        ok: false,
        status: 0,
        timeout: true,
        error: isWorkersDev
          ? '连接云端超时：当前后端使用 *.workers.dev 域名，国内直连（尤其微信内置浏览器/校园网）常被阻断。请先用系统浏览器并开启代理重试，或联系站长绑定自定义域名。'
          : '连接云端超时，请检查网络后重试'
      };
    }
    return {
      ok: false,
      status: 0,
      error: isWorkersDev
        ? '无法连接云端服务（*.workers.dev 在国内直连可能受阻，请开启代理或联系站长绑定自定义域名）'
        : '网络连接失败，请检查网络后重试'
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function createStudyGroup({
  name,
  description = '',
  subjectId = '',
  passcode = '',
  nickname = '',
  profileTag = getDefaultProfileTag()
}) {
  const cleanNick = String(nickname || '').trim().slice(0, 20) || getPreferredGroupNickname() || '匿名同学';
  const res = await groupFetch('/groups', {
    method: 'POST',
    body: {
      name,
      description,
      subject_id: subjectId,
      passcode,
      nickname: cleanNick,
      profile_tag: profileTag
    }
  });
  if (!res.ok) return res;
  setPreferredGroupNickname(cleanNick);
  const { room, member, member_token: memberToken } = res.data;
  const saved = upsertJoinedGroup({
    roomId: room.id,
    inviteCode: room.invite_code,
    name: room.name,
    description: room.description,
    subjectId: room.subject_id,
    hasPasscode: room.has_passcode,
    memberId: member.id,
    memberToken,
    role: member.role,
    nickname: member.nickname,
    joinedAt: Date.now()
  });
  return { ok: true, room, member, localGroup: saved };
}

export async function joinStudyGroup({
  inviteCode,
  passcode = '',
  nickname = '',
  profileTag = getDefaultProfileTag(),
  memberToken = ''
}) {
  const cleanCode = normalizeInviteCodeInput(inviteCode);
  const existing = findJoinedGroupByInvite(cleanCode);
  const cleanNick = String(nickname || '').trim().slice(0, 20) || getPreferredGroupNickname() || '匿名同学';

  const res = await groupFetch('/groups/join', {
    method: 'POST',
    body: {
      invite_code: cleanCode,
      passcode,
      nickname: cleanNick,
      profile_tag: profileTag,
      member_token: memberToken || existing?.memberToken || ''
    }
  });
  if (!res.ok) return res;
  setPreferredGroupNickname(cleanNick);
  const { room, member, member_token: finalToken, rejoined } = res.data;
  const saved = upsertJoinedGroup({
    roomId: room.id,
    inviteCode: room.invite_code,
    name: room.name,
    description: room.description,
    subjectId: room.subject_id,
    hasPasscode: room.has_passcode,
    memberId: member.id,
    memberToken: finalToken,
    role: member.role,
    nickname: member.nickname,
    joinedAt: existing?.joinedAt || Date.now()
  });
  return { ok: true, room, member, rejoined: Boolean(rejoined), localGroup: saved };
}

export async function syncStudyGroup(roomId, { afterId = 0, limit = 80 } = {}) {
  const local = getJoinedGroup(roomId);
  if (!local) return { ok: false, status: 403, error: '你尚未加入该群聊' };

  const res = await groupFetch(
    `/groups/${encodeURIComponent(roomId)}/sync?after_id=${Math.max(0, Number(afterId) || 0)}&limit=${limit}`,
    { token: local.memberToken }
  );
  if (!res.ok) return res;

  const { room, me, latest_id: latestId } = res.data;
  upsertJoinedGroup({
    roomId: room.id,
    inviteCode: room.invite_code,
    name: room.name,
    description: room.description,
    subjectId: room.subject_id,
    hasPasscode: room.has_passcode,
    memberId: me.id,
    memberToken: local.memberToken,
    role: me.role,
    nickname: me.nickname,
    lastKnownMsgId: Math.max(local.lastKnownMsgId || 0, Number(latestId || 0))
  });
  return res;
}

export async function sendGroupMessage(roomId, { msgType = 'text', body = '', payload = null, replyToId = null }) {
  const local = getJoinedGroup(roomId);
  if (!local) return { ok: false, status: 403, error: '你尚未加入该群聊' };
  return groupFetch(`/groups/${encodeURIComponent(roomId)}/messages`, {
    method: 'POST',
    token: local.memberToken,
    body: {
      msg_type: msgType,
      body,
      payload,
      reply_to_id: replyToId
    }
  });
}

export async function toggleGroupReaction(roomId, msgId, emoji) {
  const local = getJoinedGroup(roomId);
  if (!local) return { ok: false, status: 403, error: '你尚未加入该群聊' };
  return groupFetch(`/groups/${encodeURIComponent(roomId)}/messages/${encodeURIComponent(msgId)}/react`, {
    method: 'POST',
    token: local.memberToken,
    body: { emoji }
  });
}

export async function pinGroupMessage(roomId, msgId, pinned) {
  const local = getJoinedGroup(roomId);
  if (!local) return { ok: false, status: 403, error: '你尚未加入该群聊' };
  return groupFetch(`/groups/${encodeURIComponent(roomId)}/messages/${encodeURIComponent(msgId)}/pin`, {
    method: 'PATCH',
    token: local.memberToken,
    body: { pinned: Boolean(pinned) }
  });
}

export async function deleteGroupMessage(roomId, msgId) {
  const local = getJoinedGroup(roomId);
  if (!local) return { ok: false, status: 403, error: '你尚未加入该群聊' };
  return groupFetch(`/groups/${encodeURIComponent(roomId)}/messages/${encodeURIComponent(msgId)}`, {
    method: 'DELETE',
    token: local.memberToken
  });
}

export async function updateGroupSettings(roomId, patch) {
  const local = getJoinedGroup(roomId);
  if (!local) return { ok: false, status: 403, error: '你尚未加入该群聊' };
  const res = await groupFetch(`/groups/${encodeURIComponent(roomId)}`, {
    method: 'PATCH',
    token: local.memberToken,
    body: patch
  });
  if (res.ok && res.data?.room) {
    const r = res.data.room;
    upsertJoinedGroup({
      roomId: r.id,
      inviteCode: r.invite_code,
      name: r.name,
      description: r.description,
      subjectId: r.subject_id,
      hasPasscode: r.has_passcode,
      memberToken: local.memberToken
    });
  }
  return res;
}

export async function updateMyGroupProfile(roomId, { nickname, profileTag }) {
  const local = getJoinedGroup(roomId);
  if (!local) return { ok: false, status: 403, error: '你尚未加入该群聊' };
  const res = await groupFetch(`/groups/${encodeURIComponent(roomId)}/me`, {
    method: 'PATCH',
    token: local.memberToken,
    body: { nickname, profile_tag: profileTag }
  });
  if (res.ok && res.data?.member) {
    setPreferredGroupNickname(res.data.member.nickname);
    upsertJoinedGroup({
      roomId,
      nickname: res.data.member.nickname,
      memberToken: local.memberToken
    });
  }
  return res;
}

export async function removeGroupMember(roomId, memberId) {
  const local = getJoinedGroup(roomId);
  if (!local) return { ok: false, status: 403, error: '你尚未加入该群聊' };
  const res = await groupFetch(`/groups/${encodeURIComponent(roomId)}/members/${encodeURIComponent(memberId)}`, {
    method: 'DELETE',
    token: local.memberToken
  });
  if (res.ok && memberId === local.memberId) {
    removeJoinedGroup(roomId);
  }
  return res;
}

export async function dissolveStudyGroup(roomId) {
  const local = getJoinedGroup(roomId);
  if (!local) return { ok: false, status: 403, error: '你尚未加入该群聊' };
  const res = await groupFetch(`/groups/${encodeURIComponent(roomId)}`, {
    method: 'DELETE',
    token: local.memberToken
  });
  if (res.ok) {
    removeJoinedGroup(roomId);
  }
  return res;
}

/**
 * Import shared question(s) from a group card into the user's local subject DB.
 * - Adds stars without removing existing stars
 * - Appends shared notes only if not already present (never overwrites user's own note or stats)
 */
export function importSharedQuestionsToLocal(subjectId, questionIds = [], notesMap = {}, authorName = '') {
  if (!subjectId || !Array.isArray(questionIds) || !questionIds.length) {
    return { addedStars: 0, addedNotes: 0 };
  }
  const db = loadSubjectDB(subjectId);
  if (!db.starred || typeof db.starred !== 'object') db.starred = {};
  if (!db.starredMeta || typeof db.starredMeta !== 'object') db.starredMeta = {};
  if (!db.notes || typeof db.notes !== 'object') db.notes = {};
  if (!db.noteMeta || typeof db.noteMeta !== 'object') db.noteMeta = {};

  const now = Date.now();
  let addedStars = 0;
  let addedNotes = 0;

  for (const rawId of questionIds) {
    const qid = String(rawId || '').trim();
    if (!qid) continue;
    const alreadyStarred = Boolean(db.starred[qid]);
    if (!alreadyStarred) {
      db.starred[qid] = true;
      db.starredMeta[qid] = { val: true, updatedAt: now };
      addedStars += 1;
    }

    const sharedNote = String(notesMap?.[qid] || '').trim();
    if (sharedNote) {
      const prevText = String(db.notes[qid] || '');
      if (!prevText.includes(sharedNote)) {
        const prefix = authorName ? `[群友 ${authorName} 笔记] ` : '[群友笔记] ';
        const nextText = (prevText ? `${prevText}\n${prefix}${sharedNote}` : `${prefix}${sharedNote}`).slice(0, 600);
        db.notes[qid] = nextText;
        db.noteMeta[qid] = { text: nextText, updatedAt: now };
        addedNotes += 1;
      }
    }
  }

  saveSubjectDB(subjectId, db);
  return { addedStars, addedNotes };
}
