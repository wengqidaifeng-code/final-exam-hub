/**
 * Private Study Groups Client & Local Membership Store
 *
 * Manages:
 * - Local joined-rooms list & per-room opaque member tokens (feh-study-groups-v1)
 * - Full CRUD / incremental sync / mistake card & pack sharing against Cloudflare Worker + D1
 * - Safe one-click import of shared mistakes into local subject DB (star + append note, never overwrite stats)
 */
import { getApiBase, hasCloudApi } from './cloudApi.js';
import { safeGetItem, safeSetItem, safeParseJson } from './dataMigration.js';
import { loadSubjectDB, saveSubjectDB } from './storage.js';
import { formatProfileShort, loadUserProfile } from './userProfile.js';

export const GROUPS_STORAGE_KEY = 'feh-study-groups-v1';
export const GROUPS_LEFT_STORAGE_KEY = 'feh-study-groups-left-v1';
export const GROUP_FOCUS_LOCAL_KEY = 'feh-group-focus-v1';
const NICK_STORAGE_KEY = 'feh-comment-nickname';
const GROUP_ROOM_CACHE_PREFIX = 'feh-group-cache-v1:';
const GROUP_ROOM_CACHE_INDEX_KEY = 'feh-group-cache-idx-v1';
const MAX_CACHED_GROUPS = 6;
const MAX_CACHED_MESSAGES = 60;
const LOCAL_FOCUS_MAX_AGE_MS = 12 * 3600 * 1000;

export const GROUP_REACTION_EMOJIS = ['👍', '🔥', '💡', '❓'];

function notifyGroupsUnreadUpdated() {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent !== 'undefined') {
    try {
      window.dispatchEvent(
        new CustomEvent('feh:groups-unread-updated', {
          detail: { totalUnread: getTotalUnreadGroupMessages() }
        })
      );
    } catch {
      // ignore
    }
  }
}

export function isGroupCloudReady() {
  return hasCloudApi();
}

export function getPreferredGroupNickname() {
  try {
    return String(safeGetItem(NICK_STORAGE_KEY) || '').trim().slice(0, 20);
  } catch {
    return '';
  }
}

export function setPreferredGroupNickname(nick) {
  try {
    const clean = String(nick || '').trim().slice(0, 20);
    if (clean && safeGetItem(NICK_STORAGE_KEY) !== clean) {
      safeSetItem(NICK_STORAGE_KEY, clean);
    }
  } catch {
    // ignore
  }
}

export function loadLeftGroups() {
  const parsed = safeParseJson(safeGetItem(GROUPS_LEFT_STORAGE_KEY), null);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
  const out = {};
  for (const [roomId, ts] of Object.entries(parsed)) {
    const n = Number(ts) || 0;
    if (roomId && n > 0) out[String(roomId)] = n;
  }
  return out;
}

export function recordLeftGroup(roomId, leftAt = Date.now()) {
  if (!roomId) return {};
  const map = loadLeftGroups();
  map[String(roomId)] = Math.max(Number(map[String(roomId)] || 0), Number(leftAt) || Date.now());
  const entries = Object.entries(map)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 200);
  const pruned = Object.fromEntries(entries);
  safeSetItem(GROUPS_LEFT_STORAGE_KEY, pruned);
  return pruned;
}

export function clearLeftGroup(roomId) {
  if (!roomId) return;
  const map = loadLeftGroups();
  if (!Object.prototype.hasOwnProperty.call(map, String(roomId))) return;
  delete map[String(roomId)];
  safeSetItem(GROUPS_LEFT_STORAGE_KEY, map);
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
        unreadCount: Math.max(0, Number(g.unreadCount || 0) || 0),
        lastMessagePreview: String(g.lastMessagePreview || ''),
        lastMessageAt: Number(g.lastMessageAt || 0) || 0,
        activeFocusCount: Math.max(0, Number(g.activeFocusCount || 0) || 0),
        activePkCount: Math.max(0, Number(g.activePkCount || 0) || 0),
        joinedAt: Number(g.joinedAt || Date.now()) || Date.now(),
        updatedAt: Number(g.updatedAt || Date.now()) || Date.now()
      }));
  } catch {
    return [];
  }
}

export function getTotalUnreadGroupMessages() {
  return loadJoinedGroups().reduce((sum, g) => sum + Math.max(0, Number(g.unreadCount || 0)), 0);
}

export function saveJoinedGroups(list, { notifySync = true } = {}) {
  const clean = Array.isArray(list) ? list : [];
  if (notifySync) {
    safeSetItem(GROUPS_STORAGE_KEY, clean);
    return;
  }
  try {
    localStorage.setItem(GROUPS_STORAGE_KEY, JSON.stringify(clean));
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

function hasMaterialGroupChange(prev, next) {
  if (!prev || !prev.roomId) return true;
  return (
    prev.inviteCode !== next.inviteCode ||
    prev.name !== next.name ||
    prev.description !== next.description ||
    prev.subjectId !== next.subjectId ||
    Boolean(prev.hasPasscode) !== Boolean(next.hasPasscode) ||
    prev.memberId !== next.memberId ||
    prev.memberToken !== next.memberToken ||
    prev.role !== next.role ||
    prev.nickname !== next.nickname
  );
}

export function upsertJoinedGroup(entry, { notifySync = true, clearTombstone = false } = {}) {
  const list = loadJoinedGroups();
  const idx = list.findIndex((g) => g.roomId === entry.roomId);
  const now = Date.now();
  const prev = idx >= 0 ? list[idx] : {};
  const merged = {
    ...prev,
    ...entry,
    lastReadMsgId: Math.max(Number(prev.lastReadMsgId || 0), Number(entry.lastReadMsgId || 0)),
    lastKnownMsgId: Math.max(Number(prev.lastKnownMsgId || 0), Number(entry.lastKnownMsgId || 0)),
    updatedAt: idx >= 0 && !hasMaterialGroupChange(prev, { ...prev, ...entry }) ? Number(prev.updatedAt || now) : now
  };
  const shouldNotify = notifySync && hasMaterialGroupChange(prev, merged);
  if (idx >= 0) list[idx] = merged;
  else list.unshift(merged);
  if (clearTombstone || idx < 0) {
    clearLeftGroup(entry.roomId);
  }
  saveJoinedGroups(list, { notifySync: shouldNotify });
  return merged;
}

export function removeJoinedGroup(roomId) {
  const next = loadJoinedGroups().filter((g) => g.roomId !== roomId);
  saveJoinedGroups(next, { notifySync: true });
  recordLeftGroup(roomId);
  clearGroupRoomCache(roomId);
  clearLocalGroupFocus(roomId);
  notifyGroupsUnreadUpdated();
  return next;
}

export function markGroupRead(roomId, msgId) {
  const target = Number(msgId || 0) || 0;
  if (!roomId || target <= 0) return;
  const list = loadJoinedGroups();
  const item = list.find((g) => g.roomId === roomId);
  if (!item) return;
  const nextRead = Math.max(item.lastReadMsgId || 0, target);
  const nextKnown = Math.max(item.lastKnownMsgId || 0, target);
  const hadUnread = Number(item.unreadCount || 0) > 0;
  if (nextRead === item.lastReadMsgId && nextKnown === item.lastKnownMsgId && !hadUnread) return;
  item.lastReadMsgId = nextRead;
  item.lastKnownMsgId = nextKnown;
  if (nextRead >= nextKnown) {
    item.unreadCount = 0;
  }
  saveJoinedGroups(list, { notifySync: false });
  if (hadUnread) notifyGroupsUnreadUpdated();
}

// ==================== Persistent Per-Room Local Focus Desk State ====================
function loadAllLocalGroupFocusMap() {
  const parsed = safeParseJson(safeGetItem(GROUP_FOCUS_LOCAL_KEY), null);
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
}

export function loadLocalGroupFocus(roomId, now = Date.now()) {
  if (!roomId) return null;
  const map = loadAllLocalGroupFocusMap();
  const rec = map[String(roomId)];
  if (!rec || typeof rec !== 'object' || !rec.startedAt || !rec.endsAt) return null;
  if (now - Number(rec.endsAt) > LOCAL_FOCUS_MAX_AGE_MS) {
    clearLocalGroupFocus(roomId);
    return null;
  }
  return rec;
}

export function saveLocalGroupFocus(roomId, session) {
  if (!roomId || !session) return null;
  const map = loadAllLocalGroupFocusMap();
  const clean = {
    roomId: String(roomId),
    memberId: String(session.memberId || session.member_id || ''),
    nickname: String(session.nickname || ''),
    subjectId: String(session.subjectId || session.subject_id || ''),
    subjectName: String(session.subjectName || session.subject_name || '自主复习'),
    durationMin: Math.max(5, Number(session.durationMin || session.duration_min || 25)),
    startedAt: Number(session.startedAt || session.started_at || Date.now()),
    endsAt: Number(session.endsAt || session.ends_at || Date.now() + 25 * 60 * 1000),
    baseline: session.baseline && typeof session.baseline === 'object' ? { ...session.baseline } : null
  };
  map[String(roomId)] = clean;
  try {
    localStorage.setItem(GROUP_FOCUS_LOCAL_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
  return clean;
}

export function clearLocalGroupFocus(roomId) {
  if (!roomId) return;
  const map = loadAllLocalGroupFocusMap();
  if (!Object.prototype.hasOwnProperty.call(map, String(roomId))) return;
  delete map[String(roomId)];
  try {
    localStorage.setItem(GROUP_FOCUS_LOCAL_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

// ==================== Local SWR Cache for Instant Group Room Rendering ====================
export function loadGroupRoomCache(roomId) {
  if (!roomId) return null;
  try {
    const raw = localStorage.getItem(GROUP_ROOM_CACHE_PREFIX + roomId);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.room || !Array.isArray(parsed.messages)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveGroupRoomCache(roomId, snapshot) {
  if (!roomId || !snapshot || !snapshot.room) return;
  try {
    const trimmedMessages = Array.isArray(snapshot.messages)
      ? snapshot.messages.slice(-MAX_CACHED_MESSAGES)
      : [];
    const payload = {
      room: snapshot.room,
      me: snapshot.me || null,
      members: Array.isArray(snapshot.members) ? snapshot.members.slice(0, 60) : [],
      onlineCount: Number(snapshot.onlineCount || 0),
      messages: trimmedMessages,
      pinnedMessages: Array.isArray(snapshot.pinnedMessages) ? snapshot.pinnedMessages.slice(0, 10) : [],
      activeFocus: Array.isArray(snapshot.activeFocus) ? snapshot.activeFocus.slice(0, 30) : [],
      activePks: Array.isArray(snapshot.activePks) ? snapshot.activePks.slice(0, 5) : [],
      latestId: Number(snapshot.latestId || 0),
      cachedAt: Date.now()
    };
    localStorage.setItem(GROUP_ROOM_CACHE_PREFIX + roomId, JSON.stringify(payload));

    const idxRaw = safeParseJson(safeGetItem(GROUP_ROOM_CACHE_INDEX_KEY), []);
    const idx = Array.isArray(idxRaw) ? idxRaw.filter((id) => id && id !== roomId) : [];
    idx.unshift(roomId);
    while (idx.length > MAX_CACHED_GROUPS) {
      const evicted = idx.pop();
      if (evicted) {
        try {
          localStorage.removeItem(GROUP_ROOM_CACHE_PREFIX + evicted);
        } catch {
          // ignore
        }
      }
    }
    localStorage.setItem(GROUP_ROOM_CACHE_INDEX_KEY, JSON.stringify(idx));
  } catch {
    // Ignore storage quota errors for ephemeral SWR cache
  }
}

export function clearGroupRoomCache(roomId) {
  if (!roomId) return;
  try {
    localStorage.removeItem(GROUP_ROOM_CACHE_PREFIX + roomId);
    const idxRaw = safeParseJson(safeGetItem(GROUP_ROOM_CACHE_INDEX_KEY), []);
    if (Array.isArray(idxRaw)) {
      const next = idxRaw.filter((id) => id !== roomId);
      localStorage.setItem(GROUP_ROOM_CACHE_INDEX_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore
  }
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
  const saved = upsertJoinedGroup(
    {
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
    },
    { notifySync: true, clearTombstone: true }
  );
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
  const saved = upsertJoinedGroup(
    {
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
      joinedAt: Date.now()
    },
    { notifySync: true, clearTombstone: true }
  );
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

  const { room, me, latest_id: latestId, messages: syncedMsgs, active_focus: af, active_pks: apks } = res.data;
  const lastMsg = Array.isArray(syncedMsgs) && syncedMsgs.length ? syncedMsgs[syncedMsgs.length - 1] : null;
  let lastPreview = local.lastMessagePreview || '';
  let lastAt = local.lastMessageAt || 0;
  if (lastMsg && Number(lastMsg.created_at || 0) >= lastAt) {
    lastAt = Number(lastMsg.created_at || 0);
    if (lastMsg.deleted) {
      lastPreview = `${lastMsg.author_name}：撤回了一条消息`;
    } else if (lastMsg.msg_type === 'system') {
      lastPreview = String(lastMsg.body || '').slice(0, 60);
    } else {
      const snippet =
        lastMsg.msg_type === 'question'
          ? `[错题] ${lastMsg.body || lastMsg.payload?.questionLabel || '分享了一道错题'}`
          : lastMsg.msg_type === 'mistake_pack'
            ? `[错题单] ${lastMsg.body || lastMsg.payload?.title || '分享了一套错题单'}`
            : lastMsg.msg_type === 'image'
              ? `[图片] ${lastMsg.body || '分享了一张图片'}`
              : lastMsg.msg_type === 'pk'
                ? `[限时PK] ${lastMsg.body || '发起了限时刷题 PK'}`
                : lastMsg.msg_type === 'focus_report'
                  ? `[自习战报] ${lastMsg.body || '完成了云端自习'}`
                  : String(lastMsg.body || '');
      lastPreview = `${lastMsg.author_name}：${snippet}`.slice(0, 64);
    }
  }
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
    lastKnownMsgId: Math.max(local.lastKnownMsgId || 0, Number(latestId || 0)),
    lastMessagePreview: lastPreview,
    lastMessageAt: lastAt,
    activeFocusCount: Array.isArray(af) ? af.length : 0,
    activePkCount: Array.isArray(apks) ? apks.filter((p) => p.status === 'active').length : 0
  });
  return res;
}

export async function fetchJoinedGroupsSummaries({ activeRoomId = '' } = {}) {
  const list = loadJoinedGroups();
  if (!list.length || !isGroupCloudReady()) return { ok: false, groups: list };

  const res = await groupFetch('/groups/summaries', {
    method: 'POST',
    body: {
      rooms: list.map((g) => ({
        room_id: g.roomId,
        member_token: g.memberToken,
        after_id: Number(g.lastReadMsgId || 0)
      }))
    }
  });
  if (!res.ok || !Array.isArray(res.data?.summaries)) {
    return { ok: false, groups: list };
  }

  const byId = new Map(res.data.summaries.map((s) => [String(s.room_id), s]));
  let materialChanged = false;
  let unreadChanged = false;

  const nextList = list.map((g) => {
    const s = byId.get(g.roomId);
    if (!s || s.valid === false) return g;
    const isCurrentActive = activeRoomId && g.roomId === activeRoomId;
    const nextUnread = isCurrentActive ? 0 : Math.max(0, Number(s.unread_count || 0));
    if (nextUnread !== Number(g.unreadCount || 0)) unreadChanged = true;

    const candidate = {
      ...g,
      name: s.name || g.name,
      description: s.description !== undefined ? s.description : g.description,
      inviteCode: s.invite_code || g.inviteCode,
      subjectId: s.subject_id !== undefined ? s.subject_id : g.subjectId,
      hasPasscode: s.has_passcode !== undefined ? Boolean(s.has_passcode) : g.hasPasscode,
      role: s.role === 'owner' ? 'owner' : 'member',
      nickname: s.nickname || g.nickname,
      lastKnownMsgId: Math.max(Number(g.lastKnownMsgId || 0), Number(s.latest_id || 0)),
      unreadCount: nextUnread,
      lastMessagePreview: s.last_message_preview || g.lastMessagePreview || '',
      lastMessageAt: Math.max(Number(g.lastMessageAt || 0), Number(s.last_message_at || 0)),
      activeFocusCount: Math.max(0, Number(s.active_focus_count || 0)),
      activePkCount: Math.max(0, Number(s.active_pk_count || 0))
    };
    if (hasMaterialGroupChange(g, candidate)) {
      materialChanged = true;
      candidate.updatedAt = Date.now();
    }
    return candidate;
  });

  saveJoinedGroups(nextList, { notifySync: materialChanged });
  if (unreadChanged) notifyGroupsUnreadUpdated();
  return { ok: true, groups: nextList, summaries: res.data.summaries };
}

export async function fetchOlderGroupMessages(roomId, { beforeId, limit = 50 } = {}) {
  const local = getJoinedGroup(roomId);
  if (!local) return { ok: false, status: 403, error: '你尚未加入该群聊' };
  const safeBefore = Math.max(0, Math.floor(Number(beforeId) || 0));
  if (!safeBefore) return { ok: false, status: 400, error: '缺少起始消息 ID' };
  return groupFetch(
    `/groups/${encodeURIComponent(roomId)}/messages?before_id=${safeBefore}&limit=${limit}`,
    { token: local.memberToken }
  );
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

// ==================== Social Extensions: PK, Focus Desk, Images & Hot Paper ====================

export function resolveGroupImageUrl(pathOrUrl) {
  const s = String(pathOrUrl || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  const base = getApiBase();
  return base ? `${base}${s.startsWith('/') ? '' : '/'}${s}` : s;
}

export async function uploadGroupImage(roomId, { contentType, dataBase64 }) {
  const local = getJoinedGroup(roomId);
  if (!local) return { ok: false, status: 403, error: '你尚未加入该群聊' };
  return groupFetch(`/groups/${encodeURIComponent(roomId)}/images`, {
    method: 'POST',
    token: local.memberToken,
    timeoutMs: 18_000,
    body: { content_type: contentType, data_base64: dataBase64 }
  });
}

export async function startGroupFocus(roomId, { subjectId = '', subjectName = '自主复习', durationMin = 25 }) {
  const local = getJoinedGroup(roomId);
  if (!local) return { ok: false, status: 403, error: '你尚未加入该群聊' };
  return groupFetch(`/groups/${encodeURIComponent(roomId)}/focus/start`, {
    method: 'POST',
    token: local.memberToken,
    body: { subject_id: subjectId, subject_name: subjectName, duration_min: durationMin }
  });
}

export async function finishGroupFocus(
  roomId,
  { completed = true, subjectId = '', subjectName = '', actualMin = 25, doneDelta = 0, masteredDelta = 0, note = '' } = {}
) {
  const local = getJoinedGroup(roomId);
  if (!local) return { ok: false, status: 403, error: '你尚未加入该群聊' };
  return groupFetch(`/groups/${encodeURIComponent(roomId)}/focus/finish`, {
    method: 'POST',
    token: local.memberToken,
    body: {
      completed,
      subject_id: subjectId,
      subject_name: subjectName,
      actual_min: actualMin,
      done_delta: doneDelta,
      mastered_delta: masteredDelta,
      note
    }
  });
}

export async function createGroupPk(roomId, { title, subjectId, subjectName, questionIds, durationSec = 300 }) {
  const local = getJoinedGroup(roomId);
  if (!local) return { ok: false, status: 403, error: '你尚未加入该群聊' };
  return groupFetch(`/groups/${encodeURIComponent(roomId)}/pk`, {
    method: 'POST',
    token: local.memberToken,
    body: {
      title,
      subject_id: subjectId,
      subject_name: subjectName,
      question_ids: questionIds,
      duration_sec: durationSec
    }
  });
}

export async function fetchGroupPk(roomId, pkId) {
  const local = getJoinedGroup(roomId);
  if (!local) return { ok: false, status: 403, error: '你尚未加入该群聊' };
  return groupFetch(`/groups/${encodeURIComponent(roomId)}/pk/${encodeURIComponent(pkId)}`, {
    token: local.memberToken
  });
}

export async function submitGroupPk(roomId, pkId, { results, elapsedSec }) {
  const local = getJoinedGroup(roomId);
  if (!local) return { ok: false, status: 403, error: '你尚未加入该群聊' };
  return groupFetch(`/groups/${encodeURIComponent(roomId)}/pk/${encodeURIComponent(pkId)}/submit`, {
    method: 'POST',
    token: local.memberToken,
    body: { results, elapsed_sec: elapsedSec }
  });
}

export async function endGroupPk(roomId, pkId) {
  const local = getJoinedGroup(roomId);
  if (!local) return { ok: false, status: 403, error: '你尚未加入该群聊' };
  return groupFetch(`/groups/${encodeURIComponent(roomId)}/pk/${encodeURIComponent(pkId)}/end`, {
    method: 'POST',
    token: local.memberToken,
    body: {}
  });
}

/**
 * Aggregate high-frequency / heavily-reacted mistakes from group chat messages
 * to synthesize "本群考前绝密卷" (sorted by heat score: shares + ❓/🔥 reactions).
 */
export function buildGroupHotMistakes(messages = [], { days = 7, subjectId = '', now = Date.now() } = {}) {
  const cutoff = days > 0 ? now - days * 24 * 60 * 60 * 1000 : 0;
  const map = new Map(); // `${sid}:${qid}` -> entry

  for (const m of messages) {
    if (!m || m.deleted) continue;
    if (cutoff && Number(m.created_at || 0) < cutoff) continue;
    const p = m.payload;
    if (!p || !p.subjectId) continue;
    if (subjectId && p.subjectId !== subjectId) continue;

    const hotVotes = Number(m.reactions?.['❓'] || 0) * 3 + Number(m.reactions?.['🔥'] || 0) * 2 + Number(m.reactions?.['💡'] || 0);
    const pinBonus = m.pinned ? 4 : 0;

    if (m.msg_type === 'question' && p.questionId) {
      const key = `${p.subjectId}:${p.questionId}`;
      const cur = map.get(key) || {
        subjectId: p.subjectId,
        subjectName: p.subjectName || p.subjectId,
        questionId: p.questionId,
        questionLabel: p.questionLabel || p.questionId,
        questionPreview: p.questionPreview || '',
        shares: 0,
        hotVotes: 0,
        heat: 0,
        notes: []
      };
      cur.shares += 1;
      cur.hotVotes += hotVotes;
      cur.heat += 3 + hotVotes + pinBonus;
      if (p.note && !cur.notes.includes(p.note)) cur.notes.push(p.note);
      map.set(key, cur);
    } else if (m.msg_type === 'mistake_pack' && Array.isArray(p.questionIds)) {
      for (const qid of p.questionIds) {
        const key = `${p.subjectId}:${qid}`;
        const cur = map.get(key) || {
          subjectId: p.subjectId,
          subjectName: p.subjectName || p.subjectId,
          questionId: qid,
          questionLabel: qid,
          questionPreview: '',
          shares: 0,
          hotVotes: 0,
          heat: 0,
          notes: []
        };
        cur.shares += 1;
        cur.hotVotes += hotVotes;
        cur.heat += 2 + Math.ceil(hotVotes / 2) + pinBonus;
        const n = p.notesMap?.[qid];
        if (n && !cur.notes.includes(n)) cur.notes.push(n);
        map.set(key, cur);
      }
    }
  }

  return [...map.values()].sort((a, b) => b.heat - a.heat || b.shares - a.shares);
}
