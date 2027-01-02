/**
 * Full-Featured Private Study Group Chat View (#/groups)
 *
 * Features:
 * - Invite-only private rooms (8-char code + optional passcode, QR code & WeChat/QQ copy text)
 * - Incremental polling (3.5s, pauses in background tab) with online member list
 * - Text messages, quoted replies, emoji reactions, pinning, recall/delete
 * - Structured single-question mistake cards & multi-question mistake packs
 * - One-click "Practice Now" & "Save to My Mistake Book" on shared cards
 * - In-chat "Share My Mistakes" picker across all subjects
 * - Full room management: edit room/announcement/passcode, rotate invite code, kick, leave, dissolve
 */
import { esc } from '../core/escape.js';
import { renderRich, truncateRichText } from '../core/render.js';
import { SUBJECTS, getSubjectMeta } from '../subjects/registry.js';
import { renderQrSvg } from '../core/qrSvg.js';
import { loadSubjectDB } from '../core/storage.js';
import { isWeakStat } from '../core/mastery.js';
import { getQuestionMistake } from '../core/mistakeAnalysis.js';
import {
  GROUP_REACTION_EMOJIS,
  isGroupCloudReady,
  loadJoinedGroups,
  getJoinedGroup,
  findJoinedGroupByInvite,
  removeJoinedGroup,
  markGroupRead,
  loadGroupRoomCache,
  saveGroupRoomCache,
  loadLocalGroupFocus,
  saveLocalGroupFocus,
  clearLocalGroupFocus,
  fetchJoinedGroupsSummaries,
  normalizeInviteCodeInput,
  getPreferredGroupNickname,
  buildGroupInviteUrl,
  buildGroupInviteCopyText,
  createStudyGroup,
  joinStudyGroup,
  syncStudyGroup,
  fetchOlderGroupMessages,
  sendGroupMessage,
  toggleGroupReaction,
  pinGroupMessage,
  deleteGroupMessage,
  updateGroupSettings,
  updateMyGroupProfile,
  removeGroupMember,
  dissolveStudyGroup,
  importSharedQuestionsToLocal,
  uploadGroupImage,
  resolveGroupImageUrl
} from '../core/studyGroups.js';
import {
  compressImageFileToBase64,
  openCreatePkModal,
  openPkArenaModal,
  openSecretPaperModal,
  openFocusDeskModal
} from './groupSocialModals.js';
import { connectRealtimeSocket } from '../core/realtimeClient.js';

const POLL_INTERVAL_MS = 3500;
const WS_FALLBACK_POLL_MS = 45_000;
const SUMMARIES_POLL_MS = 30_000;

const FORMULA_SNIPPETS = [
  { label: '分数', code: '$\\frac{a}{b}$' },
  { label: '积分', code: '$\\int_{a}^{b} f(x)\\,dx$' },
  { label: '求和', code: '$\\sum_{i=1}^{n} x_i$' },
  { label: '极限', code: '$\\lim_{x \\to 0} $' },
  { label: '条件概率', code: '$P(A|B)=\\frac{P(AB)}{P(B)}$' },
  { label: '正态分布', code: '$X \\sim N(\\mu, \\sigma^2)$' },
  { label: '根号', code: '$\\sqrt{x}$' },
  { label: '推出 ⇒', code: '$\\Rightarrow$' },
  { label: 'α / β / ω', code: '$\\alpha, \\beta, \\omega$' },
  { label: 'Ω / μ / σ', code: '$\\Omega, \\mu, \\sigma$' }
];

function formatMsgTime(ts) {
  if (!ts) return '';
  try {
    const d = new Date(ts);
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const hhmm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const sameDay =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    return sameDay ? hhmm : `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${hhmm}`;
  } catch {
    return '';
  }
}

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export function renderStudyGroupsView(
  root,
  {
    initialJoinCode = '',
    initialRoomId = '',
    fetchSubjectData = null,
    onLaunchPractice = () => {},
    onNotify = () => {}
  } = {}
) {
  let destroyed = false;
  let pollTimer = null;
  let summariesTimer = null;
  let syncInFlight = false;
  let wsHandle = null;
  let wsStatus = 'connecting';
  let lastTypingSentAt = 0;
  let typingClearTimer = null;
  let mountedRoomId = null;

  const state = {
    groups: loadJoinedGroups(),
    activeRoomId: '',
    room: null,
    me: null,
    members: [],
    onlineCount: 0,
    wsOnlineCount: 0,
    wsOnlineIds: new Set(),
    wsDisconnectedIds: new Set(),
    typingUsers: [],
    messages: [],
    pinnedMessages: [],
    activeFocus: [],
    activePks: [],
    localFocus: null,
    latestId: 0,
    hasMoreHistory: false,
    loadingOlder: false,
    pendingNewCount: 0,
    formulaBarOpen: false,
    mentionQuery: null, // null when closed, string when active
    mentionStartIdx: -1,
    loading: false,
    error: '',
    filter: 'all', // all | cards | pinned
    search: '',
    replyTo: null, // { id, author_name, preview }
    mobileDrawerOpen: false,
    mobileSearchOpen: false
  };

  if (initialRoomId && state.groups.some((g) => g.roomId === initialRoomId)) {
    state.activeRoomId = initialRoomId;
  } else if (state.groups.length) {
    state.activeRoomId = state.groups[0].roomId;
  }

  function refreshLocalGroups() {
    state.groups = loadJoinedGroups();
    if (state.activeRoomId && !state.groups.some((g) => g.roomId === state.activeRoomId)) {
      state.activeRoomId = state.groups[0]?.roomId || '';
      resetActiveRoomData();
    }
  }

  function computeEffectiveOnlineCount() {
    if (state.members.length) {
      let cnt = 0;
      for (const m of state.members) {
        const isOn = state.wsOnlineIds.has(m.id) || (Boolean(m.online) && !state.wsDisconnectedIds.has(m.id));
        if (isOn) cnt += 1;
      }
      return Math.max(cnt, state.wsOnlineIds.size);
    }
    return Math.max(state.wsOnlineIds.size, state.onlineCount);
  }

  function updateOnlineHeaderText() {
    const onlineEl = root.querySelector('#sgOnlineText');
    if (onlineEl) {
      onlineEl.textContent = `${computeEffectiveOnlineCount()} 人在线 · 共 ${state.members.length} 人`;
    }
  }

  function persistActiveRoomCache() {
    if (!state.activeRoomId || !state.room) return;
    saveGroupRoomCache(state.activeRoomId, {
      room: state.room,
      me: state.me,
      members: state.members,
      onlineCount: computeEffectiveOnlineCount(),
      messages: state.messages,
      pinnedMessages: state.pinnedMessages,
      activeFocus: state.activeFocus,
      activePks: state.activePks,
      latestId: state.latestId
    });
  }

  function hydrateRoomFromCache(roomId) {
    const cached = loadGroupRoomCache(roomId);
    state.localFocus = loadLocalGroupFocus(roomId);
    if (!cached || !cached.room) return false;
    state.room = cached.room;
    state.me = cached.me || null;
    state.members = Array.isArray(cached.members) ? cached.members : [];
    state.onlineCount = Number(cached.onlineCount || 0);
    state.messages = Array.isArray(cached.messages) ? cached.messages : [];
    state.pinnedMessages = Array.isArray(cached.pinnedMessages) ? cached.pinnedMessages : [];
    state.activeFocus = Array.isArray(cached.activeFocus) ? cached.activeFocus : [];
    state.activePks = Array.isArray(cached.activePks) ? cached.activePks : [];
    state.latestId = Number(cached.latestId || 0);
    state.loading = false;
    state.error = '';
    return true;
  }

  function resetActiveRoomData() {
    closeRoomWs();
    mountedRoomId = null;
    state.room = null;
    state.me = null;
    state.members = [];
    state.onlineCount = 0;
    state.wsOnlineCount = 0;
    state.wsOnlineIds = new Set();
    state.wsDisconnectedIds = new Set();
    state.typingUsers = [];
    state.messages = [];
    state.pinnedMessages = [];
    state.activeFocus = [];
    state.activePks = [];
    state.localFocus = state.activeRoomId ? loadLocalGroupFocus(state.activeRoomId) : null;
    state.latestId = 0;
    state.hasMoreHistory = false;
    state.loadingOlder = false;
    state.pendingNewCount = 0;
    state.formulaBarOpen = false;
    state.mentionQuery = null;
    state.mentionStartIdx = -1;
    state.error = '';
    state.replyTo = null;
  }

  function closeRoomWs() {
    if (typingClearTimer) {
      clearTimeout(typingClearTimer);
      typingClearTimer = null;
    }
    if (wsHandle) {
      wsHandle.destroy();
      wsHandle = null;
    }
    wsStatus = 'offline';
  }

  function connectRoomWs(roomId) {
    closeRoomWs();
    const local = getJoinedGroup(roomId);
    if (!local || !local.memberToken || !isGroupCloudReady()) return;

    wsHandle = connectRealtimeSocket(
      `/ws/group/${encodeURIComponent(roomId)}?token=${encodeURIComponent(local.memberToken)}`,
      {
        onStatusChange: (next) => {
          wsStatus = next;
          const badge = root.querySelector('#sgRealtimeBadge');
          if (badge) {
            badge.textContent = next === 'connected' ? '⚡ 实时' : '轮询中';
            badge.title = next === 'connected' ? 'Cloudflare Durable Objects WebSocket 毫秒级实时推送已连接' : '正在尝试重连 WebSocket，当前自动保底轮询';
          }
          startPolling();
        },
        onEvent: (evt) => {
          if (destroyed || state.activeRoomId !== roomId || !evt?.type) return;

          if (evt.type === 'connected' || evt.type === 'group:presence') {
            const nextIds = new Set(
              Array.isArray(evt.presence?.online_member_ids)
                ? evt.presence.online_member_ids.map((id) => String(id)).filter(Boolean)
                : []
            );
            for (const prevId of state.wsOnlineIds) {
              if (!nextIds.has(prevId)) state.wsDisconnectedIds.add(prevId);
            }
            for (const id of nextIds) {
              state.wsDisconnectedIds.delete(id);
            }
            state.wsOnlineIds = nextIds;
            state.wsOnlineCount = nextIds.size;
            for (const m of state.members) {
              if (nextIds.has(m.id)) m.online = true;
              else if (state.wsDisconnectedIds.has(m.id)) m.online = false;
            }
            updateOnlineHeaderText();
            return;
          }

          if (evt.type === 'group:typing' && evt.nickname) {
            const nick = String(evt.nickname);
            if (!state.typingUsers.includes(nick)) {
              state.typingUsers = [...state.typingUsers.slice(-2), nick];
            }
            const typEl = root.querySelector('#sgTypingHint');
            if (typEl) typEl.textContent = `${state.typingUsers.join('、')} 正在输入…`;
            clearTimeout(typingClearTimer);
            typingClearTimer = setTimeout(() => {
              state.typingUsers = [];
              const el = root.querySelector('#sgTypingHint');
              if (el) el.textContent = '';
            }, 3500);
            return;
          }

          if (evt.type === 'group:message' && evt.message) {
            const listEl = root.querySelector('#sgMsgList');
            const wasNearBottom = !listEl || listEl.scrollHeight - listEl.scrollTop - listEl.clientHeight < 140;
            const prevLen = state.messages.length;
            const changed = mergeMessages([evt.message]);
            if (changed) {
              state.latestId = Math.max(state.latestId, Number(evt.message.id || 0));
              markGroupRead(roomId, state.latestId);
              persistActiveRoomCache();
              if (!wasNearBottom && state.messages.length > prevLen && evt.message.member_id !== state.me?.id) {
                state.pendingNewCount += 1;
              }
              updateRoomDynamicRegions({ scrollToBottom: wasNearBottom });
            }
            return;
          }

          if (evt.type === 'group:message_updated' && evt.message) {
            const existing = state.messages.find((m) => m.id === evt.message.id);
            const merged = existing
              ? { ...evt.message, my_reactions: existing.my_reactions || [] }
              : evt.message;
            mergeMessages([merged]);
            state.pinnedMessages = state.messages.filter((m) => m.pinned && !m.deleted);
            persistActiveRoomCache();
            updateRoomDynamicRegions({ scrollToBottom: false });
            return;
          }

          if (evt.type === 'group:message_deleted' && evt.id) {
            const target = state.messages.find((m) => m.id === Number(evt.id));
            if (target) {
              target.deleted = true;
              target.pinned = false;
              target.body = '该消息已撤回';
              target.payload = null;
              target.reactions = {};
            }
            state.pinnedMessages = state.pinnedMessages.filter((m) => m.id !== Number(evt.id));
            persistActiveRoomCache();
            updateRoomDynamicRegions({ scrollToBottom: false });
            return;
          }

          if (evt.type === 'group:focus_updated') {
            const listEl = root.querySelector('#sgMsgList');
            const wasNearBottom = !listEl || listEl.scrollHeight - listEl.scrollTop - listEl.clientHeight < 140;
            if (Array.isArray(evt.active_focus)) state.activeFocus = evt.active_focus;
            if (evt.message) {
              mergeMessages([evt.message]);
              state.latestId = Math.max(state.latestId, Number(evt.message.id || 0));
              markGroupRead(roomId, state.latestId);
            }
            persistActiveRoomCache();
            updateRoomDynamicRegions({ scrollToBottom: Boolean(evt.message && wasNearBottom) });
            return;
          }

          if (evt.type === 'group:pk_updated') {
            const listEl = root.querySelector('#sgMsgList');
            const wasNearBottom = !listEl || listEl.scrollHeight - listEl.scrollTop - listEl.clientHeight < 140;
            if (evt.pk && evt.pk.id) {
              const p = evt.pk;
              const summaryEntry = {
                id: p.id,
                title: p.title,
                subject_id: p.subject_id,
                subject_name: p.subject_name,
                creator_name: p.creator_name,
                question_count: Array.isArray(p.question_ids) ? p.question_ids.length : Number(p.question_count || 0),
                duration_sec: Number(p.duration_sec || 300),
                status: p.status === 'ended' ? 'ended' : 'active',
                started_at: Number(p.started_at),
                ends_at: Number(p.ends_at),
                remaining_sec: Number(p.remaining_sec || 0),
                participant_count: Number(p.participant_count || 0)
              };
              const idx = state.activePks.findIndex((x) => x.id === p.id);
              if (idx >= 0) state.activePks[idx] = summaryEntry;
              else state.activePks = [summaryEntry, ...state.activePks].slice(0, 5);

              if (p.status === 'ended') {
                for (const m of state.messages) {
                  if (m.msg_type === 'pk' && m.payload?.pkId === p.id) {
                    m.payload = { ...m.payload, endsAt: Number(p.ends_at || Date.now()) };
                  }
                }
              }
              if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
                window.dispatchEvent(new CustomEvent('feh:pk-updated', { detail: p }));
              }
            }
            if (evt.message) {
              mergeMessages([evt.message]);
              state.latestId = Math.max(state.latestId, Number(evt.message.id || 0));
              markGroupRead(roomId, state.latestId);
            }
            persistActiveRoomCache();
            updateRoomDynamicRegions({ scrollToBottom: Boolean(evt.message && wasNearBottom) });
            return;
          }

          if (evt.type === 'group:room_updated') {
            if (evt.reason === 'dissolved') {
              onNotify('群主已解散该学习群');
              syncActiveRoom({ full: true, scrollToBottom: false });
            } else {
              syncActiveRoom({ full: false, scrollToBottom: false });
            }
          }
        }
      }
    );
  }

  function mergeMessages(incoming) {
    if (!Array.isArray(incoming) || !incoming.length) return false;
    const byId = new Map(state.messages.map((m) => [m.id, m]));
    let changed = false;
    for (const msg of incoming) {
      const prev = byId.get(msg.id);
      if (!prev || JSON.stringify(prev) !== JSON.stringify(msg)) {
        byId.set(msg.id, msg);
        changed = true;
      }
    }
    if (changed) {
      state.messages = [...byId.values()].sort((a, b) => a.id - b.id);
    }
    return changed;
  }

  async function syncActiveRoom({ full = false, scrollToBottom = false } = {}) {
    if (destroyed || !state.activeRoomId || !isGroupCloudReady()) return;
    if (syncInFlight && !full) return;
    syncInFlight = true;
    const targetRoomId = state.activeRoomId;
    if (full) {
      state.loading = true;
      state.error = '';
      render();
    }
    try {
      const afterId = full ? 0 : state.latestId;
      const res = await syncStudyGroup(targetRoomId, { afterId, limit: full ? 100 : 60 });
      if (destroyed || state.activeRoomId !== targetRoomId) return;

      if (!res.ok) {
        if (res.status === 403) {
          state.error = res.error || '你已不在该群聊中或群已解散';
        } else if (full) {
          state.error = res.error || '同步群消息失败';
        }
        state.loading = false;
        render();
        return;
      }

      const d = res.data;
      state.room = d.room;
      state.me = d.me;
      state.wsDisconnectedIds.clear();
      state.members = (d.members || []).map((m) => ({
        ...m,
        online: Boolean(m.online) || state.wsOnlineIds.has(m.id)
      }));
      state.onlineCount = Number(d.online_count || 0);
      state.pinnedMessages = d.pinned_messages || [];
      state.activeFocus = d.active_focus || [];
      state.activePks = d.active_pks || [];
      state.localFocus = loadLocalGroupFocus(targetRoomId);
      state.error = '';
      state.loading = false;

      const listEl = root.querySelector('#sgMsgList');
      const wasNearBottom =
        !listEl || listEl.scrollHeight - listEl.scrollTop - listEl.clientHeight < 120;
      const prevLen = state.messages.length;

      let hadNew = false;
      if (full) {
        state.messages = d.messages || [];
        state.hasMoreHistory = Boolean(d.has_more);
        hadNew = true;
      } else {
        hadNew = mergeMessages(d.messages || []);
      }

      const nextLatest = Math.max(state.latestId, Number(d.latest_id || 0));
      state.latestId = nextLatest;
      if (nextLatest > 0) {
        markGroupRead(targetRoomId, nextLatest);
      }
      state.groups = loadJoinedGroups();
      persistActiveRoomCache();

      if (!full && hadNew && !wasNearBottom && state.messages.length > prevLen) {
        state.pendingNewCount += state.messages.length - prevLen;
      }

      if (mountedRoomId === targetRoomId && root.querySelector('#sgMsgList')) {
        updateRoomDynamicRegions({ scrollToBottom: scrollToBottom || (hadNew && wasNearBottom) });
      } else {
        render();
        if (scrollToBottom || wasNearBottom) {
          requestAnimationFrame(() => {
            const nextList = root.querySelector('#sgMsgList');
            if (nextList) nextList.scrollTop = nextList.scrollHeight;
          });
        }
      }
    } finally {
      syncInFlight = false;
    }
  }

  async function refreshAllGroupSummaries() {
    if (destroyed || !isGroupCloudReady()) return;
    const res = await fetchJoinedGroupsSummaries({ activeRoomId: state.activeRoomId });
    if (destroyed || !res.ok) return;
    state.groups = res.groups;
    updateSidebarListOnly();
  }

  function startSummariesPolling() {
    if (summariesTimer) clearInterval(summariesTimer);
    summariesTimer = setInterval(() => {
      if (destroyed) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      if (state.groups.length > 1) {
        refreshAllGroupSummaries();
      }
    }, SUMMARIES_POLL_MS);
  }

  function stopSummariesPolling() {
    if (summariesTimer) {
      clearInterval(summariesTimer);
      summariesTimer = null;
    }
  }

  function startPolling() {
    stopPolling();
    const gap = wsStatus === 'connected' ? WS_FALLBACK_POLL_MS : POLL_INTERVAL_MS;
    pollTimer = setInterval(() => {
      if (destroyed) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      if (!state.activeRoomId || state.error) return;
      syncActiveRoom({ full: false, scrollToBottom: false });
    }, gap);
  }

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function onVisibilityChange() {
    if (!destroyed && document.visibilityState === 'visible') {
      if (state.activeRoomId) syncActiveRoom({ full: false, scrollToBottom: false });
      if (state.groups.length > 1) refreshAllGroupSummaries();
    }
  }

  document.addEventListener('visibilitychange', onVisibilityChange);

  function selectRoom(roomId) {
    if (!roomId) return;
    if (state.activeRoomId === roomId && state.room) return;
    state.activeRoomId = roomId;
    state.filter = 'all';
    state.search = '';
    resetActiveRoomData();
    const hydrated = hydrateRoomFromCache(roomId);
    render();
    if (hydrated) {
      requestAnimationFrame(() => {
        const nextList = root.querySelector('#sgMsgList');
        if (nextList) nextList.scrollTop = nextList.scrollHeight;
      });
    }
    connectRoomWs(roomId);
    syncActiveRoom({ full: !hydrated, scrollToBottom: true });
  }

  function getFilteredMessages() {
    let list = state.messages;
    if (state.filter === 'cards') {
      list = list.filter((m) => !m.deleted && (m.msg_type === 'question' || m.msg_type === 'mistake_pack'));
    } else if (state.filter === 'pinned') {
      list = list.filter((m) => m.pinned && !m.deleted);
    }
    const q = state.search.trim().toLowerCase();
    if (q) {
      list = list.filter((m) => {
        const text = [
          m.author_name,
          m.body,
          m.payload?.subjectName,
          m.payload?.questionLabel,
          m.payload?.questionPreview,
          m.payload?.note,
          m.payload?.title
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return text.includes(q);
      });
    }
    return list;
  }

  function renderMistakeCardHtml(msg) {
    const p = msg.payload || {};
    if (msg.msg_type === 'question') {
      return `
        <div class="sgMistakeCard">
          <div class="sgMistakeHead">
            <span class="sgMistakeSubTag">📌 ${esc(p.subjectName || p.subjectId)} · ${esc(p.questionType || '错题')}</span>
            <div class="row" style="gap:6px">
              ${p.reason ? `<span class="sgMistakeReason">${esc(p.reason)}</span>` : ''}
              <small class="muted">${esc(p.questionLabel || p.questionId)}</small>
            </div>
          </div>
          ${p.questionPreview ? `<div class="sgMistakePreview">${renderRich(p.questionPreview)}</div>` : ''}
          ${p.note ? `<div class="sgMistakeNote"><strong>分享者笔记：</strong>${renderRich(p.note)}</div>` : ''}
          <div class="sgCardActions">
            <button type="button" class="primary miniBtn" data-card-practice="${msg.id}">立即做这题</button>
            <button type="button" class="secondaryBtn miniBtn" data-card-save="${msg.id}">收藏到错题本</button>
            <button type="button" class="miniBtn" data-msg-reply="${msg.id}">回复讨论</button>
          </div>
        </div>
      `;
    }

    if (msg.msg_type === 'mistake_pack') {
      const count = Number(p.count || p.questionIds?.length || 0);
      const noteCount = Number(p.noteCount || Object.keys(p.notesMap || {}).length || 0);
      const previews = Array.isArray(p.previews) ? p.previews : [];
      return `
        <div class="sgMistakeCard">
          <div class="sgMistakeHead">
            <span class="sgMistakeSubTag">📦 ${esc(p.subjectName || p.subjectId)} · 错题单</span>
            <small class="muted">${count} 题${noteCount ? ` · 含 ${noteCount} 条笔记` : ''}</small>
          </div>
          <strong style="font-size:15px">${esc(p.title || '共享错题单')}</strong>
          ${
            previews.length
              ? `<ul class="sgPackPreviewList">${previews.map((line) => `<li>${renderRich(line)}</li>`).join('')}</ul>`
              : ''
          }
          <div class="sgCardActions">
            <button type="button" class="primary miniBtn" data-card-practice="${msg.id}">一键刷整套（${count} 题）</button>
            <button type="button" class="secondaryBtn miniBtn" data-card-save="${msg.id}">全部加入收藏</button>
            <button type="button" class="miniBtn" data-msg-reply="${msg.id}">回复讨论</button>
          </div>
        </div>
      `;
    }
    if (msg.msg_type === 'pk') {
      const ended = p.endsAt && Date.now() >= Number(p.endsAt);
      return `
        <div class="sgMistakeCard sgPkCard">
          <div class="sgMistakeHead">
            <span class="sgMistakeSubTag">⚔️ 限时刷题 PK · ${esc(p.subjectName || p.subjectId)}</span>
            <small class="muted">${Number(p.questionCount || 0)} 题 · ${Math.round(Number(p.durationSec || 300) / 60)} 分钟</small>
          </div>
          <strong style="font-size:15px">${esc(p.title || '群内限时 PK')}</strong>
          <div class="sgCardActions">
            <button type="button" class="primary miniBtn" data-open-pk="${esc(p.pkId || '')}">${ended ? '🏆 查看榜单与阵亡率' : '⚔️ 加入抢答 / 看战况'}</button>
          </div>
        </div>
      `;
    }

    if (msg.msg_type === 'focus_report') {
      return `
        <div class="sgMistakeCard sgFocusCard">
          <div class="sgMistakeHead">
            <span class="sgMistakeSubTag">🍅 云端自习战报 · ${esc(p.subjectName || '自主复习')}</span>
            <small class="muted">专注 ${Number(p.actualMin || 25)} 分钟</small>
          </div>
          <div class="row" style="gap:10px;font-size:13px">
            <span>本轮刷题 <strong>${Number(p.doneDelta || 0)}</strong> 题</span>
            <span>攻克错题 <strong>${Number(p.masteredDelta || 0)}</strong> 题</span>
          </div>
        </div>
      `;
    }

    if (msg.msg_type === 'image' && p.url) {
      const fullUrl = resolveGroupImageUrl(p.url);
      return `
        <div class="sgImgCard">
          <img src="${esc(fullUrl)}" alt="${esc(p.caption || '群聊图片（点击放大 / 画笔标注）')}" loading="lazy" class="sgChatImg" data-zoom="1">
          ${p.caption ? `<small class="muted">${esc(p.caption)}</small>` : ''}
        </div>
      `;
    }

    return '';
  }

  function renderMessageItemHtml(msg) {
    if (msg.msg_type === 'system') {
      return `<div class="sgSysMsg" data-msg-id="${msg.id}">${esc(msg.body)} · ${esc(formatMsgTime(msg.created_at))}</div>`;
    }
    const isMine = state.me && msg.member_id === state.me.id;
    const isOwner = state.me?.role === 'owner';
    const canDelete = !msg.deleted && (isMine || isOwner);
    const myReacts = new Set(msg.my_reactions || []);
    const myNick = state.me?.nickname || '';
    const isMentionedMe =
      !msg.deleted &&
      !isMine &&
      Boolean(msg.body) &&
      (msg.body.includes('@全体成员') || (myNick && msg.body.includes(`@${myNick}`)));

    const activeReacts = msg.deleted
      ? ''
      : GROUP_REACTION_EMOJIS.map((emoji) => {
          const cnt = Number(msg.reactions?.[emoji] || 0);
          const active = myReacts.has(emoji);
          if (!cnt && !active) return '';
          return `<button type="button" class="sgReactPill ${active ? 'isMine' : ''}" data-msg-react="${msg.id}" data-emoji="${emoji}">${emoji} ${cnt}</button>`;
        }).join('');

    const quickReacts = msg.deleted
      ? ''
      : GROUP_REACTION_EMOJIS.map((emoji) => {
          const cnt = Number(msg.reactions?.[emoji] || 0);
          const active = myReacts.has(emoji);
          if (cnt || active) return '';
          return `<button type="button" class="sgMsgToolBtn sgQuickEmoji" data-msg-react="${msg.id}" data-emoji="${emoji}" title="表态 ${emoji}">${emoji}</button>`;
        }).join('');

    return `
      <div class="sgMsgWrap ${isMine ? 'isMine' : ''} ${isMentionedMe ? 'isMentioned' : ''}" data-msg-id="${msg.id}">
        <div class="sgMsgMeta">
          <strong>${esc(msg.author_name)}</strong>
          ${msg.author_role === 'owner' ? '<span class="sgRoleBadge">群主</span>' : ''}
          ${msg.pinned ? '<span class="sgRoleBadge">置顶</span>' : ''}
          ${isMentionedMe ? '<span class="sgMentionBadge">@提到你</span>' : ''}
          <span>${esc(formatMsgTime(msg.created_at))}</span>
        </div>
        <div class="sgBubble ${msg.deleted ? 'isDeleted' : ''}">
          ${
            msg.reply_preview && !msg.deleted
              ? `<div class="sgReplyQuote" data-jump-msg="${msg.reply_to_id || ''}">回复 ${esc(msg.reply_preview)}</div>`
              : ''
          }
          ${msg.body ? `<div class="sgMsgText">${msg.deleted ? esc(msg.body) : renderRich(msg.body)}</div>` : ''}
          ${!msg.deleted ? renderMistakeCardHtml(msg) : ''}
        </div>
        ${
          !msg.deleted
            ? `<div class="sgMsgFooter ${activeReacts ? 'hasReacts' : ''}">
                ${activeReacts ? `<div class="sgReactList">${activeReacts}</div>` : ''}
                <div class="sgMsgQuickTools">
                  ${quickReacts}
                  <button type="button" class="sgMsgToolBtn" data-msg-reply="${msg.id}">回复</button>
                  ${
                    isOwner
                      ? `<button type="button" class="sgMsgToolBtn" data-msg-pin="${msg.id}" data-next-pin="${msg.pinned ? '0' : '1'}">${msg.pinned ? '取消置顶' : '置顶'}</button>`
                      : ''
                  }
                  ${
                    canDelete
                      ? `<button type="button" class="sgMsgToolBtn isDanger" data-msg-del="${msg.id}">${isMine ? '撤回' : '删除'}</button>`
                      : ''
                  }
                </div>
              </div>`
            : ''
        }
      </div>
    `;
  }

  function renderSidebarRoomsHtml() {
    if (!state.groups.length) {
      return `<p class="muted" style="margin:4px 0;font-size:13px">暂无已加入的学习群。群聊完全私密，仅凭邀请码加入。</p>`;
    }
    return `<div class="sgRoomList">
      ${state.groups
        .map((g) => {
          const subMeta = g.subjectId ? getSubjectMeta(g.subjectId) : null;
          const isActive = g.roomId === state.activeRoomId;
          const unread = isActive ? 0 : Math.max(0, Number(g.unreadCount || 0));
          return `<button type="button" class="sgRoomItem ${isActive ? 'isActive' : ''}" data-select-room="${esc(g.roomId)}">
            <div class="sgRoomItemTop">
              <span class="sgRoomName">${g.hasPasscode ? '🔒 ' : ''}${esc(g.name)}</span>
              ${unread > 0 ? `<span class="sgUnreadDot">${unread > 99 ? '99+' : unread}</span>` : ''}
            </div>
            ${
              g.lastMessagePreview
                ? `<div class="sgRoomPreview">${esc(g.lastMessagePreview)}</div>`
                : ''
            }
            <div class="sgRoomMeta">
              ${g.role === 'owner' ? '<span class="sgRoleBadge">群主</span>' : ''}
              ${subMeta ? `<span>${esc(subMeta.shortName)}</span>` : '<span>全科互助</span>'}
              ${g.activePkCount ? `<span class="sgRoomLivePill">⚔️ PK中</span>` : ''}
              ${g.activeFocusCount ? `<span class="sgRoomLivePill">🍅 ${g.activeFocusCount}人</span>` : ''}
              <span>码 ${esc(g.inviteCode)}</span>
            </div>
          </button>`;
        })
        .join('')}
    </div>`;
  }

  function renderFocusBarHtml() {
    const myActive = state.activeFocus.find((f) => f.member_id === state.me?.id) || null;
    const hasPendingLocalFinish = Boolean(!myActive && state.localFocus && state.localFocus.endsAt <= Date.now());
    if (!state.activeFocus.length && !hasPendingLocalFinish) return '';

    if (hasPendingLocalFinish && !state.activeFocus.length) {
      return `<div class="sgFocusBar isReadySettle">
        <span>🍅 <strong>本轮「${esc(state.localFocus.subjectName || '自主复习')}」云端自习已满时</strong>，点击结算并发送战报给群友！</span>
        <button type="button" class="primary miniBtn" id="btnFocusBarAction">结算战报</button>
      </div>`;
    }
    return `<div class="sgFocusBar">
      <span>🍅 <strong>云端自习桌</strong>（${state.activeFocus.length} 人正在专注）：${state.activeFocus
        .slice(0, 4)
        .map((f) => `${esc(f.nickname)}·${esc(f.subject_name)}`)
        .join(' / ')}${state.activeFocus.length > 4 ? ' …' : ''}</span>
      <button type="button" class="miniBtn" id="btnFocusBarAction">${
        myActive || hasPendingLocalFinish ? '结算战报' : '一起上桌'
      }</button>
    </div>`;
  }

  function renderPinnedStripHtml() {
    if (!state.pinnedMessages.length) return '';
    return `<div class="sgPinnedStrip">
      <strong>📌 置顶：</strong>
      ${state.pinnedMessages
        .map((pm) => {
          const label =
            pm.msg_type === 'question'
              ? `[错题] ${pm.payload?.questionLabel || pm.payload?.subjectName || ''}`
              : pm.msg_type === 'mistake_pack'
                ? `[错题单] ${pm.payload?.title || ''}`
                : pm.body;
          return `<button type="button" class="sgPinnedBtn" data-jump-msg="${pm.id}">${esc(pm.author_name)}：${esc(label)}</button>`;
        })
        .join('')}
    </div>`;
  }

  function renderMessagesInnerHtml() {
    const filteredMsgs = getFilteredMessages();
    if (state.loading && !state.messages.length) {
      return `<div class="sgSysMsg">正在同步群聊记录…</div>`;
    }
    if (state.error) {
      return `<div class="sgEmptyHero">
        <h2>无法加载群聊</h2>
        <p>${esc(state.error)}</p>
        <div class="row" style="gap:8px">
          <button type="button" class="primary miniBtn" id="btnRetrySync">重试</button>
          <button type="button" class="secondaryBtn miniBtn" id="btnRemoveBrokenRoom">从我的列表移除</button>
        </div>
      </div>`;
    }
    if (!filteredMsgs.length) {
      return `<div class="sgSysMsg">${state.filter === 'all' && !state.search ? '还没有消息，发一句招呼或甩一道错题给群友吧！' : '当前筛选条件下没有匹配的消息'}</div>`;
    }
    const loadOlderHtml =
      state.hasMoreHistory && state.filter === 'all' && !state.search
        ? `<div class="sgLoadOlderWrap"><button type="button" class="miniBtn" id="btnLoadOlderMsgs" ${state.loadingOlder ? 'disabled' : ''}>${
            state.loadingOlder ? '正在加载更早记录…' : '↑ 加载更早的历史消息'
          }</button></div>`
        : '';
    return loadOlderHtml + filteredMsgs.map(renderMessageItemHtml).join('');
  }

  async function handleLoadOlderMessages() {
    if (state.loadingOlder || !state.hasMoreHistory || !state.activeRoomId || !state.messages.length) return;
    const oldestId = state.messages[0]?.id;
    if (!oldestId) return;
    const targetRoomId = state.activeRoomId;
    const listEl = root.querySelector('#sgMsgList');
    const prevScrollHeight = listEl ? listEl.scrollHeight : 0;
    const prevScrollTop = listEl ? listEl.scrollTop : 0;

    state.loadingOlder = true;
    const btn = root.querySelector('#btnLoadOlderMsgs');
    if (btn) {
      btn.disabled = true;
      btn.textContent = '正在加载更早记录…';
    }
    try {
      const res = await fetchOlderGroupMessages(targetRoomId, { beforeId: oldestId, limit: 50 });
      if (destroyed || state.activeRoomId !== targetRoomId) return;
      if (!res.ok) {
        onNotify(res.error || '加载历史消息失败');
        return;
      }
      const older = Array.isArray(res.data?.messages) ? res.data.messages : [];
      state.hasMoreHistory = Boolean(res.data?.has_more);
      if (older.length) {
        mergeMessages(older);
      } else {
        state.hasMoreHistory = false;
      }
      state.loadingOlder = false;
      updateRoomDynamicRegions({ scrollToBottom: false });
      const nextList = root.querySelector('#sgMsgList');
      if (nextList && prevScrollHeight > 0) {
        nextList.scrollTop = Math.max(0, nextList.scrollHeight - prevScrollHeight + prevScrollTop);
      }
    } finally {
      state.loadingOlder = false;
      const nextBtn = root.querySelector('#btnLoadOlderMsgs');
      if (nextBtn) {
        nextBtn.disabled = false;
        nextBtn.textContent = '↑ 加载更早的历史消息';
      }
    }
  }

  function getMentionCandidates(query = '') {
    const q = String(query || '').trim().toLowerCase();
    const list = [];
    if (state.me?.role === 'owner' || state.members.length >= 2) {
      list.push({ id: '__all__', nickname: '全体成员', tag: '提醒群内所有同学' });
    }
    for (const m of state.members) {
      if (m.id === state.me?.id) continue;
      list.push({
        id: m.id,
        nickname: m.nickname,
        tag: m.role === 'owner' ? '群主' : m.profile_tag || (m.online ? '在线' : '')
      });
    }
    return q ? list.filter((x) => x.nickname.toLowerCase().includes(q)).slice(0, 6) : list.slice(0, 6);
  }

  function updateMentionPopover() {
    const pop = root.querySelector('#sgMentionPop');
    if (!pop) return;
    if (state.mentionQuery === null) {
      pop.hidden = true;
      pop.innerHTML = '';
      return;
    }
    const candidates = getMentionCandidates(state.mentionQuery);
    if (!candidates.length) {
      pop.hidden = true;
      pop.innerHTML = '';
      return;
    }
    pop.hidden = false;
    pop.innerHTML = candidates
      .map(
        (c) => `<button type="button" class="sgMentionOpt" data-mention-nick="${esc(c.nickname)}">
          <strong>@${esc(c.nickname)}</strong>
          ${c.tag ? `<small class="muted">${esc(c.tag)}</small>` : ''}
        </button>`
      )
      .join('');
    pop.querySelectorAll('[data-mention-nick]').forEach((b) => {
      b.addEventListener('mousedown', (e) => {
        e.preventDefault();
        insertMentionNickname(b.dataset.mentionNick);
      });
    });
  }

  function insertMentionNickname(nick) {
    const input = root.querySelector('#sgComposerInput');
    if (!input || !nick) return;
    const val = input.value;
    const caret = input.selectionStart ?? val.length;
    const start = state.mentionStartIdx >= 0 ? state.mentionStartIdx : val.lastIndexOf('@', caret - 1);
    if (start >= 0 && start <= caret) {
      const before = val.slice(0, start);
      const after = val.slice(caret);
      const inserted = `@${nick} `;
      input.value = before + inserted + after;
      const nextPos = before.length + inserted.length;
      input.focus();
      input.setSelectionRange(nextPos, nextPos);
    }
    state.mentionQuery = null;
    state.mentionStartIdx = -1;
    updateMentionPopover();
  }

  function insertFormulaSnippet(snippet) {
    const input = root.querySelector('#sgComposerInput');
    if (!input || !snippet) return;
    const val = input.value;
    const start = input.selectionStart ?? val.length;
    const end = input.selectionEnd ?? val.length;
    input.value = val.slice(0, start) + snippet + val.slice(end);
    const nextPos = start + snippet.length;
    input.focus();
    input.setSelectionRange(nextPos, nextPos);
    input.dispatchEvent(new Event('input'));
  }

  function renderReplyBarHtml() {
    if (!state.replyTo) return '';
    return `<div class="sgReplyBar">
      <span>回复 <strong>${esc(state.replyTo.author_name)}</strong>：${esc(state.replyTo.preview)}</span>
      <button type="button" class="miniBtn" id="btnCancelReply">取消</button>
    </div>`;
  }

  function updateSidebarListOnly() {
    const host = root.querySelector('#sgSidebarListHost');
    const cntTag = root.querySelector('#sgSidebarCountTag');
    if (cntTag) cntTag.textContent = `${state.groups.length} 个群`;
    if (!host) return;
    host.innerHTML = renderSidebarRoomsHtml();
    host.querySelectorAll('[data-select-room]').forEach((b) => {
      b.addEventListener('click', () => {
        state.mobileDrawerOpen = false;
        selectRoom(b.dataset.selectRoom);
      });
    });
  }

  function updateReplyBarOnly() {
    const host = root.querySelector('#sgReplyBarHost');
    if (!host) return;
    host.innerHTML = renderReplyBarHtml();
    host.querySelector('#btnCancelReply')?.addEventListener('click', () => {
      state.replyTo = null;
      updateReplyBarOnly();
    });
  }

  function updateNewMsgFloatingPill() {
    const pill = root.querySelector('#sgNewMsgPill');
    if (!pill) return;
    if (state.pendingNewCount > 0) {
      pill.hidden = false;
      pill.textContent = `↓ ${state.pendingNewCount > 99 ? '99+' : state.pendingNewCount} 条新消息`;
    } else {
      pill.hidden = true;
    }
  }

  function bindMessageListEvents(listEl) {
    if (!listEl) return;

    listEl.querySelector('#btnLoadOlderMsgs')?.addEventListener('click', handleLoadOlderMessages);

    listEl.querySelector('#btnRetrySync')?.addEventListener('click', () => {
      syncActiveRoom({ full: true, scrollToBottom: true });
    });
    listEl.querySelector('#btnRemoveBrokenRoom')?.addEventListener('click', () => {
      if (!state.activeRoomId) return;
      removeJoinedGroup(state.activeRoomId);
      refreshLocalGroups();
      render();
      if (state.activeRoomId) syncActiveRoom({ full: true, scrollToBottom: true });
    });

    listEl.querySelectorAll('[data-open-pk]').forEach((b) => {
      b.addEventListener('click', () => {
        const pkId = b.dataset.openPk;
        if (!pkId) return;
        openPkArenaModal({
          roomId: state.activeRoomId,
          pkId,
          me: state.me,
          fetchSubjectData,
          onLaunchPractice,
          onPostedMessage: (msg) => {
            if (msg) mergeMessages([msg]);
            syncActiveRoom({ full: true, scrollToBottom: true });
          },
          onNotify
        });
      });
    });

    listEl.querySelectorAll('[data-jump-msg]').forEach((el) => {
      el.addEventListener('click', () => jumpToMessage(el.dataset.jumpMsg));
    });

    listEl.querySelectorAll('[data-msg-react]').forEach((b) => {
      b.addEventListener('click', async () => {
        const msgId = Number(b.dataset.msgReact);
        const emoji = b.dataset.emoji;
        const res = await toggleGroupReaction(state.activeRoomId, msgId, emoji);
        if (!res.ok) {
          onNotify(res.error || '表态失败');
          return;
        }
        if (res.data?.message) {
          mergeMessages([res.data.message]);
          persistActiveRoomCache();
          updateRoomDynamicRegions({ scrollToBottom: false });
        }
      });
    });

    listEl.querySelectorAll('[data-msg-reply]').forEach((b) => {
      b.addEventListener('click', () => {
        const msgId = Number(b.dataset.msgReply);
        const msg = state.messages.find((m) => m.id === msgId);
        if (!msg) return;
        const preview =
          msg.msg_type === 'question'
            ? `[错题] ${msg.payload?.questionLabel || msg.payload?.subjectName || ''}`
            : msg.msg_type === 'mistake_pack'
              ? `[错题单] ${msg.payload?.title || ''}`
              : msg.msg_type === 'image'
                ? `[图片] ${msg.body || '群聊图片'}`
                : msg.msg_type === 'pk'
                  ? `[限时PK] ${msg.payload?.title || ''}`
                  : msg.body.slice(0, 48);
        state.replyTo = { id: msg.id, author_name: msg.author_name, preview };
        updateReplyBarOnly();
        root.querySelector('#sgComposerInput')?.focus();
      });
    });

    listEl.querySelectorAll('[data-msg-pin]').forEach((b) => {
      b.addEventListener('click', async () => {
        const msgId = Number(b.dataset.msgPin);
        const nextPin = b.dataset.nextPin === '1';
        const res = await pinGroupMessage(state.activeRoomId, msgId, nextPin);
        if (!res.ok) {
          onNotify(res.error || '置顶操作失败');
          return;
        }
        onNotify(nextPin ? '已置顶该消息' : '已取消置顶');
        syncActiveRoom({ full: true, scrollToBottom: false });
      });
    });

    listEl.querySelectorAll('[data-msg-del]').forEach((b) => {
      b.addEventListener('click', async () => {
        const msgId = Number(b.dataset.msgDel);
        if (!confirm('确定撤回 / 删除这条消息吗？')) return;
        const res = await deleteGroupMessage(state.activeRoomId, msgId);
        if (!res.ok) {
          onNotify(res.error || '删除失败');
          return;
        }
        const target = state.messages.find((m) => m.id === msgId);
        if (target) {
          target.deleted = true;
          target.pinned = false;
          target.body = '该消息已撤回';
          target.payload = null;
          target.reactions = {};
        }
        state.pinnedMessages = state.pinnedMessages.filter((m) => m.id !== msgId);
        persistActiveRoomCache();
        onNotify('消息已撤回');
        updateRoomDynamicRegions({ scrollToBottom: false });
      });
    });

    listEl.querySelectorAll('[data-card-practice]').forEach((b) => {
      b.addEventListener('click', () => {
        const msg = state.messages.find((m) => m.id === Number(b.dataset.cardPractice));
        const p = msg?.payload;
        if (!p?.subjectId) return;
        if (msg.msg_type === 'question' && p.questionId) {
          onLaunchPractice(p.subjectId, [p.questionId], `${p.subjectName || p.subjectId} · 群友分享错题`);
        } else if (msg.msg_type === 'mistake_pack' && Array.isArray(p.questionIds) && p.questionIds.length) {
          onLaunchPractice(p.subjectId, p.questionIds, p.title || `${p.subjectName || p.subjectId} · 群友错题单`);
        }
      });
    });

    listEl.querySelectorAll('[data-card-save]').forEach((b) => {
      b.addEventListener('click', () => {
        const msg = state.messages.find((m) => m.id === Number(b.dataset.cardSave));
        const p = msg?.payload;
        if (!p?.subjectId) return;
        let qIds = [];
        let notesMap = {};
        if (msg.msg_type === 'question' && p.questionId) {
          qIds = [p.questionId];
          if (p.note) notesMap[p.questionId] = p.note;
        } else if (msg.msg_type === 'mistake_pack' && Array.isArray(p.questionIds)) {
          qIds = p.questionIds;
          notesMap = p.notesMap || {};
        }
        const res = importSharedQuestionsToLocal(p.subjectId, qIds, notesMap, msg.author_name);
        if (res.addedStars === 0 && res.addedNotes === 0) {
          onNotify('这些题目已在你的收藏中');
        } else {
          onNotify(`已收藏 ${res.addedStars} 题${res.addedNotes ? `，并同步 ${res.addedNotes} 条群友笔记` : ''}`);
        }
      });
    });
  }

  function updateRoomDynamicRegions({ scrollToBottom = false } = {}) {
    const listEl = root.querySelector('#sgMsgList');
    if (!listEl || mountedRoomId !== state.activeRoomId) {
      render();
      if (scrollToBottom) {
        requestAnimationFrame(() => {
          const nextList = root.querySelector('#sgMsgList');
          if (nextList) nextList.scrollTop = nextList.scrollHeight;
        });
      }
      return;
    }

    const prevScrollTop = listEl.scrollTop;
    listEl.innerHTML = renderMessagesInnerHtml();
    bindMessageListEvents(listEl);

    if (scrollToBottom) {
      state.pendingNewCount = 0;
      requestAnimationFrame(() => {
        listEl.scrollTop = listEl.scrollHeight;
      });
    } else {
      listEl.scrollTop = prevScrollTop;
    }
    updateNewMsgFloatingPill();

    // Update header title, announcement, online pill, focus bar, pinned strip, filter badges & sidebar without touching composer/search
    const room = state.room;
    const activeLocal = state.activeRoomId ? getJoinedGroup(state.activeRoomId) : null;
    const titleH1 = root.querySelector('#sgRoomTitleH1');
    if (titleH1 && (room || activeLocal)) {
      titleH1.textContent = `${room?.has_passcode || activeLocal?.hasPasscode ? '🔒 ' : ''}${room?.name || activeLocal?.name || ''}`;
    }
    updateOnlineHeaderText();

    const focusDeskBtn = root.querySelector('#btnFocusDesk');
    if (focusDeskBtn) {
      const hasPending = Boolean(
        !state.activeFocus.some((f) => f.member_id === state.me?.id) &&
          state.localFocus &&
          state.localFocus.endsAt <= Date.now()
      );
      focusDeskBtn.innerHTML = `🍅 <span>自习桌${state.activeFocus.length ? ` (${state.activeFocus.length})` : hasPending ? ' (待结算)' : ''}</span>`;
    }

    const focusBarHost = root.querySelector('#sgFocusBarHost');
    if (focusBarHost) {
      focusBarHost.innerHTML = renderFocusBarHtml();
      focusBarHost.querySelector('#btnFocusBarAction')?.addEventListener('click', openFocusModalNow);
    }

    const annHost = root.querySelector('#sgAnnouncementHost');
    if (annHost) {
      const wasExpanded = Boolean(annHost.querySelector('.sgAnnouncement.isExpanded'));
      annHost.innerHTML = room?.description
        ? `<div class="sgAnnouncement ${wasExpanded ? 'isExpanded' : ''}" title="${esc(room.description)}"><strong>公告：</strong>${esc(room.description)}</div>`
        : '';
      annHost.querySelector('.sgAnnouncement')?.addEventListener('click', (e) => {
        e.currentTarget.classList.toggle('isExpanded');
      });
    }

    const pinnedTabBtn = root.querySelector('[data-sg-filter="pinned"]');
    if (pinnedTabBtn) {
      pinnedTabBtn.textContent = `置顶 (${state.pinnedMessages.length})`;
    }
    root.querySelectorAll('[data-sg-filter]').forEach((b) => {
      b.classList.toggle('on', b.dataset.sgFilter === state.filter);
    });

    const pinnedHost = root.querySelector('#sgPinnedHost');
    if (pinnedHost) {
      pinnedHost.innerHTML = renderPinnedStripHtml();
      pinnedHost.querySelectorAll('[data-jump-msg]').forEach((el) => {
        el.addEventListener('click', () => jumpToMessage(el.dataset.jumpMsg));
      });
    }

    updateSidebarListOnly();
  }

  function render() {
    const cloudReady = isGroupCloudReady();
    const activeLocal = state.activeRoomId ? getJoinedGroup(state.activeRoomId) : null;
    const room = state.room;
    const activeInputVal = root.querySelector('#sgComposerInput')?.value || '';
    const hasPendingLocalFinish = Boolean(
      !state.activeFocus.some((f) => f.member_id === state.me?.id) &&
        state.localFocus &&
        state.localFocus.endsAt <= Date.now()
    );

    const showFilterBarOnMobile =
      state.mobileSearchOpen || state.filter !== 'all' || Boolean(state.search.trim());

    mountedRoomId = cloudReady && activeLocal ? state.activeRoomId : null;

    root.innerHTML = `
      <div class="sgShell ${activeLocal ? 'hasActiveRoom' : ''} ${state.mobileDrawerOpen ? 'isDrawerOpen' : ''}">
        <div class="sgDrawerBackdrop" id="sgDrawerBackdrop" aria-hidden="true"></div>
        <aside class="sgSidebar">
          <div class="sgSidebarHead">
            <h2>私密学习群</h2>
            <div class="row" style="gap:6px">
              <span class="tag" id="sgSidebarCountTag">${state.groups.length} 个群</span>
              <button type="button" class="miniBtn sgDrawerCloseBtn" id="btnCloseDrawer" aria-label="关闭群列表">✕</button>
            </div>
          </div>
          <div class="sgSidebarActions">
            <button type="button" class="primary miniBtn" id="btnCreateGroup" ${!cloudReady ? 'disabled' : ''}>+ 创建群聊</button>
            <button type="button" class="secondaryBtn miniBtn" id="btnJoinGroup" ${!cloudReady ? 'disabled' : ''}>邀请码进群</button>
          </div>
          <div id="sgSidebarListHost">
            ${renderSidebarRoomsHtml()}
          </div>
        </aside>

        <section class="sgMain">
          ${
            !cloudReady
              ? `<div class="sgEmptyHero">
                  <h2>暂未连接云端服务</h2>
                  <p>私密学习群依赖云端 Worker + D1 服务进行消息与错题卡片同步。当前处于纯本地模式。</p>
                </div>`
              : !activeLocal
                ? `<div class="sgEmptyHero">
                    <h2>和同学一起刷题、互相甩错题</h2>
                    <p>创建完全私密的刷题小群（不公开、不可搜索，支持 8 位邀请码 + 可选入群口令），群内支持一键分享单道错题或整套错题单，点开就能直接做题和收藏。</p>
                    <div class="row" style="gap:10px;margin-top:6px">
                      <button type="button" class="primary" id="btnHeroCreate">创建私密学习群</button>
                      <button type="button" class="secondaryBtn" id="btnHeroJoin">输入邀请码进群</button>
                    </div>
                  </div>`
                : `
                  <div class="sgChatHeader">
                    <div class="sgChatHeaderTop">
                      <div class="sgChatTitleWrap">
                        <button type="button" class="miniBtn sgMobileMenuBtn" id="btnOpenDrawer" aria-label="切换群聊" title="切换群聊">☰</button>
                        <div class="sgChatTitleRow">
                          <h1 id="sgRoomTitleH1">${room?.has_passcode || activeLocal.hasPasscode ? '🔒 ' : ''}${esc(room?.name || activeLocal.name)}</h1>
                          <span class="sgOnlinePill"><span class="sgOnlineDot"></span><span id="sgOnlineText">${computeEffectiveOnlineCount()} 人在线 · 共 ${state.members.length} 人</span></span>
                          <span class="sgRtBadge ${wsStatus === 'connected' ? 'isLive' : ''}" id="sgRealtimeBadge" title="${wsStatus === 'connected' ? 'Cloudflare Durable Objects WebSocket 毫秒级实时推送已连接' : '正在尝试重连 WebSocket，当前自动保底轮询'}">${wsStatus === 'connected' ? '⚡ 实时' : '轮询中'}</span>
                          ${
                            (room?.subject_id || activeLocal.subjectId)
                              ? `<span class="tag sgSubBadge">${esc(getSubjectMeta(room?.subject_id || activeLocal.subjectId)?.shortName || '')}</span>`
                              : ''
                          }
                        </div>
                      </div>
                      <div class="sgHeaderActions">
                        <button type="button" class="primary miniBtn sgActBtn" id="btnStartPk">⚔️ <span>发起 PK</span></button>
                        <button type="button" class="secondaryBtn miniBtn sgActBtn" id="btnSecretPaper">📑 <span>绝密卷</span></button>
                        <button type="button" class="secondaryBtn miniBtn sgActBtn" id="btnFocusDesk">🍅 <span>自习桌${state.activeFocus.length ? ` (${state.activeFocus.length})` : hasPendingLocalFinish ? ' (待结算)' : ''}</span></button>
                        <span class="sgActDivider" aria-hidden="true"></span>
                        <button type="button" class="miniBtn sgActBtn sgMobileFilterToggle ${showFilterBarOnMobile ? 'on' : ''}" id="btnToggleMobileFilter" title="筛选与搜索">🔍</button>
                        <button type="button" class="miniBtn sgActBtn" id="btnRefreshRoom" title="立即刷新">刷新</button>
                        <button type="button" class="secondaryBtn miniBtn sgActBtn" id="btnInviteModal">邀请</button>
                        <button type="button" class="miniBtn sgActBtn" id="btnRoomSettings">设置</button>
                      </div>
                    </div>

                    <div id="sgFocusBarHost">${renderFocusBarHtml()}</div>
                    <div id="sgAnnouncementHost">
                      ${
                        room?.description
                          ? `<div class="sgAnnouncement" title="${esc(room.description)}"><strong>公告：</strong>${esc(room.description)}</div>`
                          : ''
                      }
                    </div>

                    <div class="sgFilterBar ${showFilterBarOnMobile ? 'isMobileOpen' : ''}">
                      <div class="sgFilterTabs">
                        <button type="button" class="miniBtn ${state.filter === 'all' ? 'on' : ''}" data-sg-filter="all">全部消息</button>
                        <button type="button" class="miniBtn ${state.filter === 'cards' ? 'on' : ''}" data-sg-filter="cards">仅看错题</button>
                        <button type="button" class="miniBtn ${state.filter === 'pinned' ? 'on' : ''}" data-sg-filter="pinned">置顶 (${state.pinnedMessages.length})</button>
                      </div>
                      <input type="search" id="sgSearchInput" class="sgSearchInput" placeholder="搜索群内消息或错题…" value="${esc(state.search)}" aria-label="搜索群内消息">
                    </div>
                  </div>

                  <div id="sgPinnedHost">${renderPinnedStripHtml()}</div>

                  <div class="sgMsgStage">
                    <div class="sgMessageList" id="sgMsgList">
                      ${renderMessagesInnerHtml()}
                    </div>
                    <button type="button" class="sgNewMsgPill" id="sgNewMsgPill" ${state.pendingNewCount > 0 ? '' : 'hidden'}>↓ ${state.pendingNewCount} 条新消息</button>
                  </div>

                  <div class="sgComposerWrap">
                    <div id="sgReplyBarHost">${renderReplyBarHtml()}</div>
                    <div class="sgMentionPop" id="sgMentionPop" hidden></div>
                    <div class="sgFormulaBar" id="sgFormulaBar" ${state.formulaBarOpen ? '' : 'hidden'}>
                      ${FORMULA_SNIPPETS.map(
                        (f) => `<button type="button" class="miniBtn sgFormulaChip" data-formula-code="${esc(f.code)}" title="${esc(f.code)}">${esc(f.label)}</button>`
                      ).join('')}
                    </div>
                    <div class="sgComposerToolbar">
                      <div class="sgComposerToolsLeft">
                        <button type="button" class="secondaryBtn miniBtn" id="btnPickMistake">📌 发错题 / 错题单</button>
                        <button type="button" class="secondaryBtn miniBtn" id="btnUploadImg">📷 拍题 / 发图</button>
                        <button type="button" class="miniBtn ${state.formulaBarOpen ? 'on' : ''}" id="btnToggleFormula" title="插入 LaTeX 数学公式（群聊支持直接渲染 $...$）">∑ 公式</button>
                        <input type="file" id="sgImageFileInput" accept="image/*" hidden>
                        <small id="sgTypingHint" class="sgTypingHint">${state.typingUsers.length ? esc(`${state.typingUsers.join('、')} 正在输入…`) : ''}</small>
                      </div>
                      <small class="muted sgComposerHint">Enter 发送 · @ 提及同学 · 支持 $公式$ 与粘贴图片</small>
                    </div>
                    <div class="sgComposerRow">
                      <textarea id="sgComposerInput" class="sgComposerInput" rows="1" maxlength="1200" placeholder="输入讨论内容…（支持 @同学 与 $LaTeX$ 公式）">${esc(activeInputVal)}</textarea>
                      <button type="button" class="primary sgSendBtn" id="btnSendMsg">发送</button>
                    </div>
                  </div>
                `
          }
        </section>
      </div>
    `;

    bindEvents();
  }

  function jumpToMessage(msgId) {
    const id = Number(msgId);
    if (!id) return;
    if (state.filter !== 'all' || state.search) {
      state.filter = 'all';
      state.search = '';
      const searchInp = root.querySelector('#sgSearchInput');
      if (searchInp) searchInp.value = '';
      updateRoomDynamicRegions({ scrollToBottom: false });
    }
    requestAnimationFrame(() => {
      const el = root.querySelector(`[data-msg-id="${id}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.remove('isHighlight');
        void el.offsetWidth;
        el.classList.add('isHighlight');
      }
    });
  }

  function openFocusModalNow() {
    const myFocus = state.activeFocus.find((f) => f.member_id === state.me?.id) || null;
    const localFocus = loadLocalGroupFocus(state.activeRoomId);
    state.localFocus = localFocus;
    openFocusDeskModal({
      roomId: state.activeRoomId,
      defaultSubjectId: state.room?.subject_id || '',
      activeFocus: state.activeFocus,
      myFocus,
      localFocus,
      onUpdated: ({ activeFocus, message, startedSession, clearedLocalFocus }) => {
        if (Array.isArray(activeFocus)) state.activeFocus = activeFocus;
        if (startedSession) {
          state.localFocus = saveLocalGroupFocus(state.activeRoomId, startedSession);
        }
        if (clearedLocalFocus) {
          clearLocalGroupFocus(state.activeRoomId);
          state.localFocus = null;
        }
        if (message) {
          mergeMessages([message]);
          state.latestId = Math.max(state.latestId, message.id);
          markGroupRead(state.activeRoomId, state.latestId);
        }
        persistActiveRoomCache();
        updateRoomDynamicRegions({ scrollToBottom: Boolean(message) });
      },
      onNotify
    });
  }

  async function handleSendText() {
    const input = root.querySelector('#sgComposerInput');
    const btn = root.querySelector('#btnSendMsg');
    const body = input?.value?.trim() || '';
    if (!body || !state.activeRoomId) return;
    btn.disabled = true;
    const res = await sendGroupMessage(state.activeRoomId, {
      msgType: 'text',
      body,
      replyToId: state.replyTo?.id || null
    });
    btn.disabled = false;
    if (!res.ok) {
      onNotify(res.error || '发送失败');
      return;
    }
    if (input) {
      input.value = '';
      input.style.height = 'auto';
    }
    state.replyTo = null;
    updateReplyBarOnly();
    if (res.data?.message) {
      mergeMessages([res.data.message]);
      state.latestId = Math.max(state.latestId, res.data.message.id);
      markGroupRead(state.activeRoomId, state.latestId);
      persistActiveRoomCache();
    }
    updateRoomDynamicRegions({ scrollToBottom: true });
    input?.focus();
  }

  function bindEvents() {
    root.querySelector('#btnCreateGroup')?.addEventListener('click', openCreateGroupModal);
    root.querySelector('#btnHeroCreate')?.addEventListener('click', openCreateGroupModal);
    root.querySelector('#btnJoinGroup')?.addEventListener('click', () => openJoinGroupModal(''));
    root.querySelector('#btnHeroJoin')?.addEventListener('click', () => openJoinGroupModal(''));

    root.querySelectorAll('[data-select-room]').forEach((b) => {
      b.addEventListener('click', () => {
        state.mobileDrawerOpen = false;
        selectRoom(b.dataset.selectRoom);
      });
    });

    root.querySelector('#btnOpenDrawer')?.addEventListener('click', () => {
      state.mobileDrawerOpen = true;
      root.querySelector('.sgShell')?.classList.add('isDrawerOpen');
    });
    const closeDrawer = () => {
      state.mobileDrawerOpen = false;
      root.querySelector('.sgShell')?.classList.remove('isDrawerOpen');
    };
    root.querySelector('#btnCloseDrawer')?.addEventListener('click', closeDrawer);
    root.querySelector('#sgDrawerBackdrop')?.addEventListener('click', closeDrawer);

    root.querySelector('#btnToggleMobileFilter')?.addEventListener('click', () => {
      state.mobileSearchOpen = !state.mobileSearchOpen;
      render();
      if (state.mobileSearchOpen) {
        root.querySelector('#sgSearchInput')?.focus();
      }
    });

    root.querySelector('.sgAnnouncement')?.addEventListener('click', (e) => {
      e.currentTarget.classList.toggle('isExpanded');
    });

    root.querySelector('#btnRefreshRoom')?.addEventListener('click', () => {
      syncActiveRoom({ full: true, scrollToBottom: false });
      onNotify('已刷新群消息');
    });

    root.querySelector('#btnInviteModal')?.addEventListener('click', openInviteModal);
    root.querySelector('#btnRoomSettings')?.addEventListener('click', openRoomSettingsModal);
    root.querySelector('#btnPickMistake')?.addEventListener('click', openInChatMistakePicker);

    root.querySelector('#btnFocusDesk')?.addEventListener('click', openFocusModalNow);
    root.querySelector('#btnFocusBarAction')?.addEventListener('click', openFocusModalNow);

    root.querySelector('#btnStartPk')?.addEventListener('click', () => {
      openCreatePkModal({
        roomId: state.activeRoomId,
        defaultSubjectId: state.room?.subject_id || '',
        messages: state.messages,
        fetchSubjectData,
        onCreated: ({ pk, message }) => {
          if (message) {
            mergeMessages([message]);
            state.latestId = Math.max(state.latestId, message.id);
            markGroupRead(state.activeRoomId, state.latestId);
            persistActiveRoomCache();
          }
          updateRoomDynamicRegions({ scrollToBottom: true });
          if (pk?.id) {
            openPkArenaModal({
              roomId: state.activeRoomId,
              pkId: pk.id,
              me: state.me,
              fetchSubjectData,
              onLaunchPractice,
              onPostedMessage: (msg) => {
                if (msg) mergeMessages([msg]);
                syncActiveRoom({ full: true, scrollToBottom: true });
              },
              onNotify
            });
          }
        },
        onNotify
      });
    });

    root.querySelector('#btnSecretPaper')?.addEventListener('click', () => {
      openSecretPaperModal({
        roomName: state.room?.name || '学习群',
        messages: state.messages,
        fetchSubjectData,
        onLaunchPractice,
        onNotify
      });
    });

    const uploadAndSendImage = async (file) => {
      if (!file || !state.activeRoomId) return;
      const btn = root.querySelector('#btnUploadImg');
      if (btn) {
        btn.disabled = true;
        btn.textContent = '压缩上传中…';
      }
      try {
        const compressed = await compressImageFileToBase64(file);
        const up = await uploadGroupImage(state.activeRoomId, compressed);
        if (!up.ok) {
          onNotify(up.error || '图片上传失败');
          return;
        }
        const caption = root.querySelector('#sgComposerInput')?.value?.trim() || '';
        const res = await sendGroupMessage(state.activeRoomId, {
          msgType: 'image',
          body: caption,
          replyToId: state.replyTo?.id || null,
          payload: {
            imageId: up.data.id,
            url: up.data.url,
            width: compressed.width,
            height: compressed.height,
            caption: ''
          }
        });
        if (!res.ok) {
          onNotify(res.error || '发送图片消息失败');
          return;
        }
        const input = root.querySelector('#sgComposerInput');
        if (input) {
          input.value = '';
          input.style.height = 'auto';
        }
        state.replyTo = null;
        updateReplyBarOnly();
        if (res.data?.message) {
          mergeMessages([res.data.message]);
          state.latestId = Math.max(state.latestId, res.data.message.id);
          markGroupRead(state.activeRoomId, state.latestId);
          persistActiveRoomCache();
        }
        updateRoomDynamicRegions({ scrollToBottom: true });
        onNotify('图片已发送到群聊');
      } catch (err) {
        onNotify(err?.message || '处理图片失败');
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.textContent = '📷 拍题 / 发图';
        }
      }
    };

    const imgInput = root.querySelector('#sgImageFileInput');
    root.querySelector('#btnUploadImg')?.addEventListener('click', () => imgInput?.click());
    imgInput?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (f) uploadAndSendImage(f);
      e.target.value = '';
    });

    root.querySelector('#sgComposerInput')?.addEventListener('paste', (e) => {
      const items = e.clipboardData?.items || [];
      for (const it of items) {
        if (it.type?.startsWith('image/')) {
          const file = it.getAsFile();
          if (file) {
            e.preventDefault();
            uploadAndSendImage(file);
            break;
          }
        }
      }
    });

    root.querySelectorAll('[data-sg-filter]').forEach((b) => {
      b.addEventListener('click', () => {
        state.filter = b.dataset.sgFilter;
        updateRoomDynamicRegions({ scrollToBottom: false });
      });
    });

    root.querySelector('#sgSearchInput')?.addEventListener('input', (e) => {
      state.search = e.target.value;
      updateRoomDynamicRegions({ scrollToBottom: false });
    });

    root.querySelectorAll('#sgPinnedHost [data-jump-msg]').forEach((el) => {
      el.addEventListener('click', () => jumpToMessage(el.dataset.jumpMsg));
    });

    root.querySelector('#btnCancelReply')?.addEventListener('click', () => {
      state.replyTo = null;
      updateReplyBarOnly();
    });

    const msgListEl = root.querySelector('#sgMsgList');
    if (msgListEl) {
      bindMessageListEvents(msgListEl);
      msgListEl.addEventListener('scroll', () => {
        if (
          state.pendingNewCount > 0 &&
          msgListEl.scrollHeight - msgListEl.scrollTop - msgListEl.clientHeight < 100
        ) {
          state.pendingNewCount = 0;
          updateNewMsgFloatingPill();
        }
      });
    }

    root.querySelector('#sgNewMsgPill')?.addEventListener('click', () => {
      state.pendingNewCount = 0;
      updateNewMsgFloatingPill();
      const listEl = root.querySelector('#sgMsgList');
      if (listEl) listEl.scrollTo({ top: listEl.scrollHeight, behavior: 'smooth' });
    });

    root.querySelector('#btnToggleFormula')?.addEventListener('click', () => {
      state.formulaBarOpen = !state.formulaBarOpen;
      const bar = root.querySelector('#sgFormulaBar');
      const btn = root.querySelector('#btnToggleFormula');
      if (bar) bar.hidden = !state.formulaBarOpen;
      if (btn) btn.classList.toggle('on', state.formulaBarOpen);
    });

    root.querySelectorAll('[data-formula-code]').forEach((b) => {
      b.addEventListener('click', () => insertFormulaSnippet(b.dataset.formulaCode));
    });

    root.querySelector('#btnSendMsg')?.addEventListener('click', handleSendText);
    const composerInput = root.querySelector('#sgComposerInput');
    const autoResizeComposer = () => {
      if (!composerInput) return;
      composerInput.style.height = 'auto';
      composerInput.style.height = `${Math.min(composerInput.scrollHeight, 120)}px`;
    };
    autoResizeComposer();
    composerInput?.addEventListener('input', () => {
      autoResizeComposer();
      const val = composerInput.value;
      const caret = composerInput.selectionStart ?? val.length;
      const beforeCaret = val.slice(0, caret);
      const m = beforeCaret.match(/(?:^|\s)@([^\s@]{0,16})$/);
      if (m) {
        state.mentionQuery = m[1];
        state.mentionStartIdx = caret - m[1].length - 1;
      } else {
        state.mentionQuery = null;
        state.mentionStartIdx = -1;
      }
      updateMentionPopover();

      const now = Date.now();
      if (wsHandle && wsStatus === 'connected' && now - lastTypingSentAt >= 2500) {
        lastTypingSentAt = now;
        wsHandle.send({ type: 'typing' });
      }
    });
    composerInput?.addEventListener('blur', () => {
      setTimeout(() => {
        state.mentionQuery = null;
        state.mentionStartIdx = -1;
        updateMentionPopover();
      }, 140);
    });
    composerInput?.addEventListener('keydown', (e) => {
      if (state.mentionQuery !== null) {
        if (e.key === 'Escape') {
          e.preventDefault();
          state.mentionQuery = null;
          state.mentionStartIdx = -1;
          updateMentionPopover();
          return;
        }
        if ((e.key === 'Tab' || e.key === 'Enter') && !e.isComposing && e.keyCode !== 229) {
          const firstCandidate = getMentionCandidates(state.mentionQuery)[0];
          if (firstCandidate) {
            e.preventDefault();
            insertMentionNickname(firstCandidate.nickname);
            return;
          }
        }
      }
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault();
        handleSendText();
      }
    });
  }

  // ==================== Modals ====================
  function openCreateGroupModal() {
    document.getElementById('sgCreateDlg')?.remove();
    const dlg = document.createElement('dialog');
    dlg.id = 'sgCreateDlg';
    dlg.className = 'sgDialog';
    dlg.innerHTML = `
      <div class="between">
        <h2 style="margin:0;font-size:18px">创建私密学习群</h2>
        <button type="button" class="miniBtn" id="sgCreateClose">关闭</button>
      </div>
      <p class="muted" style="margin:6px 0 0;font-size:13px">群聊不会公开展示，只能通过你发出的 8 位邀请码（或链接）加入。</p>
      <form class="sgForm" id="sgCreateForm">
        <div class="sgField">
          <label for="sgNewName">群聊名称 *</label>
          <input id="sgNewName" maxlength="40" required placeholder="例如：高数期末冲刺小分队">
        </div>
        <div class="sgField">
          <label for="sgNewSubject">绑定主科目（可选）</label>
          <select id="sgNewSubject">
            <option value="">全科通用互助群</option>
            ${SUBJECTS.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}
          </select>
        </div>
        <div class="sgField">
          <label for="sgNewDesc">群公告 / 简介（可选）</label>
          <textarea id="sgNewDesc" rows="2" maxlength="300" placeholder="例如：每天互甩 3 道易错题，考前一起过一遍"></textarea>
        </div>
        <div class="sgField">
          <label for="sgNewPass">入群口令（可选，4–24 位）</label>
          <input id="sgNewPass" maxlength="24" placeholder="留空则仅凭 8 位邀请码即可入群">
        </div>
        <div class="sgField">
          <label for="sgNewNick">我的群昵称 *</label>
          <input id="sgNewNick" maxlength="20" required placeholder="例如：学习委员" value="${esc(getPreferredGroupNickname())}">
        </div>
        <p class="hint" id="sgCreateErr" style="margin:0"></p>
        <div class="row" style="justify-content:flex-end;gap:8px">
          <button type="button" class="secondaryBtn" id="sgCreateCancel">取消</button>
          <button type="submit" class="primary" id="sgCreateSubmit">立即创建</button>
        </div>
      </form>
    `;

    dlg.querySelector('#sgCreateClose')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#sgCreateCancel')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#sgCreateForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = dlg.querySelector('#sgCreateErr');
      const btn = dlg.querySelector('#sgCreateSubmit');
      btn.disabled = true;
      btn.textContent = '创建中…';
      errEl.textContent = '';

      try {
        const res = await createStudyGroup({
          name: dlg.querySelector('#sgNewName').value,
          subjectId: dlg.querySelector('#sgNewSubject').value,
          description: dlg.querySelector('#sgNewDesc').value,
          passcode: dlg.querySelector('#sgNewPass').value,
          nickname: dlg.querySelector('#sgNewNick').value
        });

        if (!res.ok) {
          errEl.textContent = res.error || '创建失败';
          return;
        }

        dlg.close();
        state.groups = loadJoinedGroups();
        selectRoom(res.room.id);
        onNotify(`私密群「${res.room.name}」已创建，邀请码：${res.room.invite_code}`);
        openInviteModal();
      } catch {
        errEl.textContent = '创建群聊时发生异常，请重试';
      } finally {
        btn.disabled = false;
        btn.textContent = '立即创建';
      }
    });

    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
  }

  function openJoinGroupModal(prefillCode = '') {
    const cleanPrefill = normalizeInviteCodeInput(prefillCode);
    if (cleanPrefill) {
      const already = findJoinedGroupByInvite(cleanPrefill);
      if (already) {
        try {
          if (location.hash.includes('?join=')) history.replaceState(null, '', '#/groups');
        } catch {
          // ignore
        }
        selectRoom(already.roomId);
        onNotify(`你已在群「${already.name}」中`);
        return;
      }
    }

    document.getElementById('sgJoinDlg')?.remove();
    const dlg = document.createElement('dialog');
    dlg.id = 'sgJoinDlg';
    dlg.className = 'sgDialog';
    dlg.innerHTML = `
      <div class="between">
        <h2 style="margin:0;font-size:18px">通过邀请码加入私密学习群</h2>
        <button type="button" class="miniBtn" id="sgJoinClose">关闭</button>
      </div>
      <form class="sgForm" id="sgJoinForm">
        <div class="sgField">
          <label for="sgJoinCode">8 位邀请码（或直接粘贴邀请链接）*</label>
          <input id="sgJoinCode" required placeholder="例如：A7K9P2QX" value="${esc(cleanPrefill)}">
        </div>
        <div class="sgField" id="sgJoinPassWrap">
          <label for="sgJoinPass">入群口令（如该群未设口令可留空）</label>
          <input id="sgJoinPass" maxlength="24" placeholder="如果群主设置了口令请在此填写">
        </div>
        <div class="sgField">
          <label for="sgJoinNick">我在群里的昵称 *</label>
          <input id="sgJoinNick" maxlength="20" required placeholder="例如：小陈" value="${esc(getPreferredGroupNickname())}">
        </div>
        <p class="hint" id="sgJoinErr" style="margin:0"></p>
        <div class="row" style="justify-content:flex-end;gap:8px">
          <button type="button" class="secondaryBtn" id="sgJoinCancel">取消</button>
          <button type="submit" class="primary" id="sgJoinSubmit">加入学习群</button>
        </div>
      </form>
    `;

    dlg.querySelector('#sgJoinClose')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#sgJoinCancel')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#sgJoinForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = dlg.querySelector('#sgJoinErr');
      const btn = dlg.querySelector('#sgJoinSubmit');
      btn.disabled = true;
      btn.textContent = '加入中…';
      errEl.textContent = '';

      try {
        const res = await joinStudyGroup({
          inviteCode: dlg.querySelector('#sgJoinCode').value,
          passcode: dlg.querySelector('#sgJoinPass').value,
          nickname: dlg.querySelector('#sgJoinNick').value
        });

        if (!res.ok) {
          errEl.textContent = res.error || '加入失败';
          if (res.data?.need_passcode) {
            dlg.querySelector('#sgJoinPass')?.focus();
          }
          return;
        }

        dlg.close();
        state.groups = loadJoinedGroups();
        selectRoom(res.room.id);
        onNotify(res.rejoined ? `欢迎回到「${res.room.name}」` : `已加入私密学习群「${res.room.name}」`);
      } catch {
        errEl.textContent = '加入群聊时发生异常，请重试';
      } finally {
        btn.disabled = false;
        btn.textContent = '加入学习群';
      }
    });

    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
  }

  function openInviteModal() {
    const local = getJoinedGroup(state.activeRoomId);
    const room = state.room || local;
    if (!room) return;
    const code = room.invite_code || room.inviteCode || '';
    const url = buildGroupInviteUrl(code);
    const copyAllText = buildGroupInviteCopyText(room);

    document.getElementById('sgInviteDlg')?.remove();
    const dlg = document.createElement('dialog');
    dlg.id = 'sgInviteDlg';
    dlg.className = 'sgDialog';
    dlg.innerHTML = `
      <div class="between">
        <h2 style="margin:0;font-size:18px">邀请同学加入「${esc(room.name)}」</h2>
        <button type="button" class="miniBtn" id="sgInvClose">关闭</button>
      </div>
      <div class="sgForm">
        <div class="sgInviteCodeBox">${esc(code)}</div>
        <div class="sgQrWrap">${renderQrSvg(url, { size: 170 })}</div>
        <p class="muted" style="margin:0;font-size:12.5px;text-align:center">
          微信 / QQ 扫码或粘贴下方邀请文案即可直达进群${room.has_passcode || room.hasPasscode ? '（已启用入群口令保护）' : ''}
        </p>
        <div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap">
          <button type="button" class="primary" id="sgCopyWechat">复制微信 / QQ 邀请文案</button>
          <button type="button" class="secondaryBtn" id="sgCopyLink">仅复制链接</button>
          <button type="button" class="miniBtn" id="sgCopyCode">复制邀请码</button>
        </div>
      </div>
    `;

    dlg.querySelector('#sgInvClose')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#sgCopyWechat')?.addEventListener('click', async () => {
      await copyText(copyAllText);
      onNotify('已复制邀请文案，可直接发到微信 / QQ 群');
    });
    dlg.querySelector('#sgCopyLink')?.addEventListener('click', async () => {
      await copyText(url);
      onNotify('已复制邀请链接');
    });
    dlg.querySelector('#sgCopyCode')?.addEventListener('click', async () => {
      await copyText(code);
      onNotify(`已复制邀请码：${code}`);
    });
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
  }

  function openRoomSettingsModal() {
    const room = state.room;
    const me = state.me;
    if (!room || !me) return;
    const isOwner = me.role === 'owner';

    document.getElementById('sgSettingsDlg')?.remove();
    const dlg = document.createElement('dialog');
    dlg.id = 'sgSettingsDlg';
    dlg.className = 'sgDialog';
    dlg.innerHTML = `
      <div class="between">
        <h2 style="margin:0;font-size:18px">成员与群设置</h2>
        <button type="button" class="miniBtn" id="sgSetClose">关闭</button>
      </div>

      <div class="sgForm">
        <div>
          <h3 style="margin:0 0 8px;font-size:15px">群成员（${state.members.length} / ${room.max_members || 50}）</h3>
          <div style="display:flex;flex-direction:column;gap:6px;max-height:200px;overflow-y:auto">
            ${state.members
              .map(
                (m) => `
                <div class="sgMemberRow">
                  <div class="row" style="gap:8px">
                    <span class="sgOnlineDot" style="background:${m.online ? '#22c55e' : '#94a3b8'}" title="${m.online ? '在线' : '离线'}"></span>
                    <div>
                      <strong>${esc(m.nickname)}</strong>
                      ${m.role === 'owner' ? '<span class="sgRoleBadge">群主</span>' : ''}
                      ${m.id === me.id ? '<span class="tag">我</span>' : ''}
                      ${m.profile_tag ? `<br><small class="muted">${esc(m.profile_tag)}</small>` : ''}
                    </div>
                  </div>
                  ${
                    isOwner && m.role !== 'owner'
                      ? `<button type="button" class="miniBtn isDanger" data-kick-member="${esc(m.id)}" data-kick-name="${esc(m.nickname)}">移出</button>`
                      : ''
                  }
                </div>`
              )
              .join('')}
          </div>
        </div>

        <hr style="border:none;border-top:1px solid var(--line);margin:4px 0">

        <div class="sgField">
          <label for="sgMyNick">我在本群的昵称</label>
          <div class="row" style="gap:8px">
            <input id="sgMyNick" maxlength="20" value="${esc(me.nickname)}" style="flex:1">
            <button type="button" class="secondaryBtn miniBtn" id="sgSaveNick">保存昵称</button>
          </div>
        </div>

        ${
          isOwner
            ? `
              <hr style="border:none;border-top:1px solid var(--line);margin:4px 0">
              <h3 style="margin:0;font-size:15px">群主管理</h3>
              <div class="sgField">
                <label for="sgEditName">群名称</label>
                <input id="sgEditName" maxlength="40" value="${esc(room.name)}">
              </div>
              <div class="sgField">
                <label for="sgEditDesc">群公告</label>
                <textarea id="sgEditDesc" rows="2" maxlength="300">${esc(room.description || '')}</textarea>
              </div>
              <div class="sgField">
                <label for="sgEditPass">修改入群口令（${room.has_passcode ? '当前已启用口令' : '当前未设口令'}）</label>
                <div class="row" style="gap:8px">
                  <input id="sgEditPass" maxlength="24" placeholder="输入 4-24 位新口令（留空保持不变）" style="flex:1">
                  ${room.has_passcode ? '<button type="button" class="miniBtn" id="sgClearPass">取消口令</button>' : ''}
                </div>
              </div>
              <div class="row" style="gap:8px;flex-wrap:wrap">
                <button type="button" class="primary miniBtn" id="sgSaveRoom">保存群设置</button>
                <button type="button" class="secondaryBtn miniBtn" id="sgRotateInvite">重置邀请码</button>
                <button type="button" class="miniBtn isDanger" id="sgDissolveRoom">解散群聊</button>
              </div>
            `
            : `
              <div class="row" style="justify-content:flex-end;margin-top:6px">
                <button type="button" class="miniBtn isDanger" id="sgLeaveRoom">退出该学习群</button>
              </div>
            `
        }
      </div>
    `;

    dlg.querySelector('#sgSetClose')?.addEventListener('click', () => dlg.close());

    dlg.querySelector('#sgSaveNick')?.addEventListener('click', async () => {
      const nick = dlg.querySelector('#sgMyNick')?.value?.trim() || '';
      const res = await updateMyGroupProfile(room.id, { nickname: nick });
      if (!res.ok) return onNotify(res.error || '修改昵称失败');
      if (wsHandle && wsStatus === 'connected' && res.data?.member?.nickname) {
        wsHandle.send({ type: 'update_profile', nickname: res.data.member.nickname });
      }
      onNotify('群昵称已更新');
      await syncActiveRoom({ full: true, scrollToBottom: false });
      dlg.close();
    });

    dlg.querySelectorAll('[data-kick-member]').forEach((b) => {
      b.addEventListener('click', async () => {
        const mid = b.dataset.kickMember;
        const mname = b.dataset.kickName;
        if (!confirm(`确定将「${mname}」移出学习群吗？`)) return;
        const res = await removeGroupMember(room.id, mid);
        if (!res.ok) return onNotify(res.error || '移出失败');
        onNotify(`已移出 ${mname}`);
        await syncActiveRoom({ full: true, scrollToBottom: false });
        dlg.close();
      });
    });

    dlg.querySelector('#sgSaveRoom')?.addEventListener('click', async () => {
      const patch = {
        name: dlg.querySelector('#sgEditName')?.value?.trim() || '',
        description: dlg.querySelector('#sgEditDesc')?.value?.trim() || ''
      };
      const newPass = dlg.querySelector('#sgEditPass')?.value?.trim() || '';
      if (newPass) patch.passcode = newPass;
      const res = await updateGroupSettings(room.id, patch);
      if (!res.ok) return onNotify(res.error || '保存失败');
      onNotify('群设置已更新');
      await syncActiveRoom({ full: true, scrollToBottom: false });
      dlg.close();
    });

    dlg.querySelector('#sgClearPass')?.addEventListener('click', async () => {
      const res = await updateGroupSettings(room.id, { clear_passcode: true });
      if (!res.ok) return onNotify(res.error || '取消口令失败');
      onNotify('已取消入群口令');
      await syncActiveRoom({ full: true, scrollToBottom: false });
      dlg.close();
    });

    dlg.querySelector('#sgRotateInvite')?.addEventListener('click', async () => {
      if (!confirm('重置邀请码后，旧的邀请码和链接会立刻失效（已在群内的成员不受影响）。确定重置吗？')) return;
      const res = await updateGroupSettings(room.id, { rotate_invite_code: true });
      if (!res.ok) return onNotify(res.error || '重置邀请码失败');
      onNotify(`新邀请码：${res.data?.room?.invite_code}`);
      await syncActiveRoom({ full: true, scrollToBottom: false });
      dlg.close();
    });

    dlg.querySelector('#sgLeaveRoom')?.addEventListener('click', async () => {
      if (!confirm(`确定退出学习群「${room.name}」吗？`)) return;
      const res = await removeGroupMember(room.id, me.id);
      if (!res.ok) return onNotify(res.error || '退群失败');
      dlg.close();
      refreshLocalGroups();
      render();
      if (state.activeRoomId) syncActiveRoom({ full: true, scrollToBottom: true });
      onNotify(`已退出「${room.name}」`);
    });

    dlg.querySelector('#sgDissolveRoom')?.addEventListener('click', async () => {
      if (!confirm(`确定永久解散「${room.name}」并清空所有群消息吗？此操作不可撤销。`)) return;
      const res = await dissolveStudyGroup(room.id);
      if (!res.ok) return onNotify(res.error || '解散失败');
      dlg.close();
      refreshLocalGroups();
      render();
      if (state.activeRoomId) syncActiveRoom({ full: true, scrollToBottom: true });
      onNotify(`已解散群聊「${room.name}」`);
    });

    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
  }

  async function openInChatMistakePicker() {
    if (!state.activeRoomId) return;
    document.getElementById('sgPickMistakeDlg')?.remove();
    const dlg = document.createElement('dialog');
    dlg.id = 'sgPickMistakeDlg';
    dlg.className = 'sgDialog';

    let pickedSubjectId = state.room?.subject_id || SUBJECTS[0]?.id || '';
    let sourceFilter = 'wrong'; // wrong | starred | noted
    let pickerSearch = '';
    let sayDraft = '';
    let loadedItems = [];
    const selectedIds = new Set();

    async function loadSubjectItems(sid) {
      const meta = getSubjectMeta(sid);
      if (!meta || !fetchSubjectData) return [];
      const data = await fetchSubjectData(meta);
      const db = loadSubjectDB(sid);
      const qs = data?.questions || [];
      return qs
        .map((q) => {
          const st = db.stats?.[q.id] || {};
          const starred = Boolean(db.starred?.[q.id]);
          const note = String(db.notes?.[q.id] || '');
          const isWrong = isWeakStat(st) || (st.errors || 0) > 0;
          const mistake = getQuestionMistake(sid, q.id);
          return {
            id: q.id,
            type: q.t || '',
            label: q.n ? `第 ${q.n} 题` : q.id,
            preview: truncateRichText(q.q || '', 180),
            note: note.trim(),
            reason: mistake?.reasonLabel || '',
            isWrong,
            starred,
            hasNote: Boolean(note.trim())
          };
        })
        .filter((x) => {
          if (sourceFilter === 'wrong') return x.isWrong;
          if (sourceFilter === 'starred') return x.starred;
          return x.hasNote;
        });
    }

    async function renderPicker(reload = false) {
      const curSay = dlg.querySelector('#sgPmSay');
      if (curSay) sayDraft = curSay.value;

      if (reload) {
        selectedIds.clear();
        pickerSearch = '';
        dlg.innerHTML = `<div class="between"><h2 style="margin:0;font-size:18px">选择错题发到群里</h2><button type="button" class="miniBtn" id="sgPmClose">关闭</button></div><p class="muted" style="margin-top:12px">正在读取科目错题…</p>`;
        dlg.querySelector('#sgPmClose')?.addEventListener('click', () => dlg.close());
        try {
          loadedItems = await loadSubjectItems(pickedSubjectId);
        } catch {
          loadedItems = [];
        }
      }

      const subMeta = getSubjectMeta(pickedSubjectId);
      const kw = pickerSearch.trim().toLowerCase();
      const visibleItems = kw
        ? loadedItems.filter((it) => `${it.label} ${it.type} ${it.preview} ${it.note}`.toLowerCase().includes(kw))
        : loadedItems;
      const top20 = visibleItems.slice(0, 20);
      const allTopSelected = top20.length > 0 && top20.every((it) => selectedIds.has(it.id));

      dlg.innerHTML = `
        <div class="between sgDlgHead">
          <h2 style="margin:0;font-size:17px">📌 选择错题发到群里</h2>
          <button type="button" class="miniBtn" id="sgPmClose">关闭</button>
        </div>
        <div class="sgForm sgPickerForm">
          <div class="sgPickerControls">
            <div class="sgField" style="flex:1;min-width:160px">
              <label for="sgPmSub">选择科目</label>
              <select id="sgPmSub">
                ${SUBJECTS.map((s) => `<option value="${esc(s.id)}" ${s.id === pickedSubjectId ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
              </select>
            </div>
            <div class="sgField" style="flex:1;min-width:150px">
              <label for="sgPmSearch">筛选题目</label>
              <input type="search" id="sgPmSearch" placeholder="搜索题号、关键词或笔记…" value="${esc(pickerSearch)}">
            </div>
          </div>
          <div class="sgPickerTabsRow">
            <div class="sgFilterTabs">
              <button type="button" class="miniBtn ${sourceFilter === 'wrong' ? 'on' : ''}" data-pm-src="wrong">我的错题</button>
              <button type="button" class="miniBtn ${sourceFilter === 'starred' ? 'on' : ''}" data-pm-src="starred">我的收藏</button>
              <button type="button" class="miniBtn ${sourceFilter === 'noted' ? 'on' : ''}" data-pm-src="noted">有笔记的题</button>
            </div>
            ${
              loadedItems.length
                ? `<div class="row" style="gap:6px">
                    <span class="muted" style="font-size:12.5px">共 ${visibleItems.length} 题 · 已选 <strong id="sgPmCnt" style="color:var(--brand)">${selectedIds.size}</strong></span>
                    <button type="button" class="miniBtn" id="sgPmAll">${allTopSelected ? '取消全选' : '全选前20'}</button>
                  </div>`
                : ''
            }
          </div>
          ${
            visibleItems.length
              ? `
                <div class="sgPickList">
                  ${visibleItems
                    .slice(0, 60)
                    .map((it) => {
                      const isChecked = selectedIds.has(it.id);
                      return `<label class="sgPickItem ${isChecked ? 'isChecked' : ''}">
                        <input type="checkbox" class="sgPickCheck" data-pm-qid="${esc(it.id)}" ${isChecked ? 'checked' : ''}>
                        <div class="sgPickBody">
                          <div class="sgPickMeta">
                            <strong>${esc(it.label)}</strong>
                            ${it.type ? `<span class="sgPickType">${esc(it.type)}</span>` : ''}
                            ${it.reason ? `<span class="sgMistakeReason">${esc(it.reason)}</span>` : ''}
                          </div>
                          <div class="sgPickPreview">${renderRich(truncateRichText(it.preview, 96))}</div>
                          ${it.note ? `<div class="sgPickNote">📝 ${esc(it.note.slice(0, 64))}</div>` : ''}
                        </div>
                      </label>`;
                    })
                    .join('')}
                </div>
                <div class="sgField">
                  <label for="sgPmSay">附言（可选 · 选 1 题发单题卡片，选多题自动发错题单）</label>
                  <input id="sgPmSay" maxlength="300" placeholder="例如：这几道题坑比较多，大家看看" value="${esc(sayDraft)}">
                </div>
                <div class="row" style="justify-content:flex-end;gap:8px">
                  <button type="button" class="secondaryBtn" id="sgPmCancel">取消</button>
                  <button type="button" class="primary" id="sgPmSend" ${selectedIds.size === 0 ? 'disabled' : ''}>发送到群聊${selectedIds.size ? ` (${selectedIds.size} 题)` : ''}</button>
                </div>
              `
              : `<p class="muted" style="margin:12px 0;text-align:center;font-size:13.5px">${
                  loadedItems.length
                    ? '没有匹配当前关键词的题目，试试清空搜索框。'
                    : `该科目的「${sourceFilter === 'wrong' ? '错题' : sourceFilter === 'starred' ? '收藏' : '笔记'}」列表暂时为空，可以切换其他科目或分类。`
                }</p>`
          }
        </div>
      `;

      dlg.querySelector('#sgPmClose')?.addEventListener('click', () => dlg.close());
      dlg.querySelector('#sgPmCancel')?.addEventListener('click', () => dlg.close());
      dlg.querySelector('#sgPmSub')?.addEventListener('change', (e) => {
        pickedSubjectId = e.target.value;
        renderPicker(true);
      });
      dlg.querySelector('#sgPmSearch')?.addEventListener('input', (e) => {
        pickerSearch = e.target.value;
        renderPicker(false);
        const s = dlg.querySelector('#sgPmSearch');
        if (s) {
          s.focus();
          s.setSelectionRange(s.value.length, s.value.length);
        }
      });
      dlg.querySelectorAll('[data-pm-src]').forEach((b) => {
        b.addEventListener('click', () => {
          sourceFilter = b.dataset.pmSrc;
          renderPicker(true);
        });
      });
      dlg.querySelectorAll('[data-pm-qid]').forEach((cb) => {
        cb.addEventListener('change', () => {
          const id = cb.dataset.pmQid;
          if (cb.checked) selectedIds.add(id);
          else selectedIds.delete(id);
          cb.closest('.sgPickItem')?.classList.toggle('isChecked', cb.checked);
          const cntEl = dlg.querySelector('#sgPmCnt');
          if (cntEl) cntEl.textContent = String(selectedIds.size);
          const sendBtn = dlg.querySelector('#sgPmSend');
          if (sendBtn) {
            sendBtn.disabled = selectedIds.size === 0;
            sendBtn.textContent = selectedIds.size ? `发送到群聊 (${selectedIds.size} 题)` : '发送到群聊';
          }
        });
      });
      dlg.querySelector('#sgPmAll')?.addEventListener('click', () => {
        if (allTopSelected) {
          top20.forEach((it) => selectedIds.delete(it.id));
        } else {
          top20.forEach((it) => selectedIds.add(it.id));
        }
        renderPicker(false);
      });
      dlg.querySelector('#sgPmSend')?.addEventListener('click', async () => {
        const picked = loadedItems.filter((it) => selectedIds.has(it.id));
        if (!picked.length) return onNotify('请至少勾选 1 道题目');
        const say = dlg.querySelector('#sgPmSay')?.value?.trim() || '';
        const btn = dlg.querySelector('#sgPmSend');
        btn.disabled = true;
        btn.textContent = '发送中…';

        let res;
        if (picked.length === 1) {
          const q = picked[0];
          res = await sendGroupMessage(state.activeRoomId, {
            msgType: 'question',
            body: say,
            replyToId: state.replyTo?.id || null,
            payload: {
              subjectId: pickedSubjectId,
              subjectName: subMeta?.shortName || subMeta?.name || pickedSubjectId,
              questionId: q.id,
              questionLabel: q.label,
              questionType: q.type,
              questionPreview: q.preview,
              reason: q.reason,
              note: q.note
            }
          });
        } else {
          const notesMap = {};
          for (const q of picked) {
            if (q.note) notesMap[q.id] = q.note.slice(0, 240);
          }
          res = await sendGroupMessage(state.activeRoomId, {
            msgType: 'mistake_pack',
            body: say,
            replyToId: state.replyTo?.id || null,
            payload: {
              subjectId: pickedSubjectId,
              subjectName: subMeta?.shortName || subMeta?.name || pickedSubjectId,
              title: `${subMeta?.shortName || pickedSubjectId} 精选错题单（${picked.length} 题）`,
              questionIds: picked.map((q) => q.id),
              notesMap,
              previews: picked.slice(0, 4).map((q) => `${q.label}：${q.preview.slice(0, 60)}`)
            }
          });
        }

        if (!res.ok) {
          btn.disabled = false;
          btn.textContent = '发送到群聊';
          return onNotify(res.error || '发送失败');
        }
        dlg.close();
        state.replyTo = null;
        if (res.data?.message) {
          mergeMessages([res.data.message]);
          state.latestId = Math.max(state.latestId, res.data.message.id);
          markGroupRead(state.activeRoomId, state.latestId);
          persistActiveRoomCache();
        }
        updateReplyBarOnly();
        updateRoomDynamicRegions({ scrollToBottom: true });
        onNotify(picked.length === 1 ? '已发送错题卡片' : `已发送 ${picked.length} 题错题单`);
      });
    }

    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
    renderPicker(true);
  }

  // Initial mount: hydrate active room immediately from local SWR cache if present
  const initiallyHydrated = state.activeRoomId ? hydrateRoomFromCache(state.activeRoomId) : false;
  render();
  if (initiallyHydrated) {
    requestAnimationFrame(() => {
      const nextList = root.querySelector('#sgMsgList');
      if (nextList) nextList.scrollTop = nextList.scrollHeight;
    });
  }
  startPolling();
  startSummariesPolling();
  if (state.activeRoomId) {
    connectRoomWs(state.activeRoomId);
    syncActiveRoom({ full: !initiallyHydrated, scrollToBottom: true });
  }
  if (state.groups.length > 1) {
    refreshAllGroupSummaries();
  }
  if (initialJoinCode) {
    openJoinGroupModal(initialJoinCode);
  }

  return {
    destroy() {
      destroyed = true;
      stopPolling();
      stopSummariesPolling();
      closeRoomWs();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }
  };
}
