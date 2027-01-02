import { COMMENTS_CONFIG } from '../subjects/registry.js';
import { esc } from './escape.js';
import { safeSetItem } from './dataMigration.js';
import { connectRealtimeSocket } from './realtimeClient.js';
import { getPresenceClientId } from './cloudApi.js';
import { validateCommentAuthorLocal, validateCommentBodyLocal } from './contentFilter.js';

let activeQuestionWs = null;

const STORAGE_PREFIX = 'feh-comments-v1:';
const NICK_KEY = 'feh-comment-nickname';
const COMMENTS_PERSIST_CACHE_KEY = 'feh-comments-cache-v1';
const COUNTS_PERSIST_CACHE_KEY = 'feh-comments-counts-v1';
const CACHE_TTL_MS = 180_000;
const FETCH_TIMEOUT_MS = 8_000;
const MAX_PERSIST_COMMENT_ENTRIES = 28;
const MAX_PERSIST_ITEMS_PER_ENTRY = 40;

function readPersistMap(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function writePersistMap(storageKey, map, maxEntries) {
  try {
    const entries = Object.entries(map)
      .sort((a, b) => Number(b[1]?.at || 0) - Number(a[1]?.at || 0))
      .slice(0, maxEntries);
    localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // ignore quota errors for ephemeral SWR cache
  }
}

function getPersistedComments(cacheKey) {
  const map = readPersistMap(COMMENTS_PERSIST_CACHE_KEY);
  const entry = map[cacheKey];
  if (!entry || !Array.isArray(entry.items)) return null;
  return { items: entry.items, status: 'cloud', at: Number(entry.at || 0) };
}

function savePersistedComments(cacheKey, items) {
  if (!cacheKey || !Array.isArray(items)) return;
  const map = readPersistMap(COMMENTS_PERSIST_CACHE_KEY);
  map[cacheKey] = { items: items.slice(0, MAX_PERSIST_ITEMS_PER_ENTRY), at: Date.now() };
  writePersistMap(COMMENTS_PERSIST_CACHE_KEY, map, MAX_PERSIST_COMMENT_ENTRIES);
}

function getPersistedCounts(subjectId) {
  const map = readPersistMap(COUNTS_PERSIST_CACHE_KEY);
  const entry = map[subjectId];
  if (!entry || !entry.byQuestion || typeof entry.byQuestion !== 'object') return null;
  return {
    byQuestion: entry.byQuestion,
    total: Number(entry.total || 0),
    courseCount: Number(entry.courseCount || 0),
    questionTotal: Number(entry.questionTotal || 0),
    status: 'cloud',
    at: Number(entry.at || 0),
    promise: null
  };
}

function savePersistedCounts(subjectId, entry) {
  if (!subjectId || !entry || !entry.byQuestion) return;
  const map = readPersistMap(COUNTS_PERSIST_CACHE_KEY);
  map[subjectId] = {
    byQuestion: entry.byQuestion,
    total: entry.total,
    courseCount: entry.courseCount || 0,
    questionTotal: entry.questionTotal || 0,
    at: Date.now()
  };
  writePersistMap(COUNTS_PERSIST_CACHE_KEY, map, 20);
}

async function fetchWithTimeout(url, options = {}, timeoutMs = FETCH_TIMEOUT_MS) {
  if (typeof AbortController === 'undefined' || !timeoutMs) {
    return fetch(url, options);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

const COURSE_TAGS = [
  { id: '经验分享', label: '经验分享', cls: 'tagExp' },
  { id: '老师评价', label: '老师评价', cls: 'tagTeacher' },
  { id: '复习答疑', label: '复习答疑', cls: 'tagQa' },
  { id: '题库勘误', label: '题库勘误', cls: 'tagFix' }
];

const QUESTION_TAGS = [
  { id: '巧记口诀', label: '巧记口诀', cls: 'tagMnemonic' },
  { id: '解题思路', label: '解题思路', cls: 'tagIdea' },
  { id: '避坑提醒', label: '避坑提醒', cls: 'tagPitfall' },
  { id: '题库勘误', label: '题库勘误', cls: 'tagFix' }
];

const ALL_TAGS = [...QUESTION_TAGS, ...COURSE_TAGS];

// In-memory caches to keep practice re-renders instant and avoid duplicate requests
const questionCommentsCache = new Map(); // key: `${subjectId}::${questionId}` -> { items, status, at }
const courseCommentsCache = new Map(); // key: subjectId -> { items, status, at }
const subjectCountsCache = new Map(); // key: subjectId -> { byQuestion, total, status, at, promise }
let mountSeq = 0;

function loadLocalStore(subjectId) {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + subjectId);
    if (!raw) return { posts: [], outbox: [], likes: {}, tokens: {} };
    const parsed = JSON.parse(raw);
    const legacyPosts = Array.isArray(parsed.posts) ? parsed.posts : [];
    const outbox = Array.isArray(parsed.outbox) ? parsed.outbox : [];
    // Migrate legacy offline-only posts into explicit outbox so users know they were not synced
    const seen = new Set(outbox.map((x) => x.id));
    for (const p of legacyPosts) {
      if (p?.id && !seen.has(p.id)) {
        outbox.push({ ...p, questionId: p.questionId || '', questionLabel: p.questionLabel || '', pendingUpload: true });
        seen.add(p.id);
      }
    }
    return {
      posts: [],
      outbox,
      likes: parsed.likes && typeof parsed.likes === 'object' ? parsed.likes : {},
      tokens: parsed.tokens && typeof parsed.tokens === 'object' ? parsed.tokens : {}
    };
  } catch {
    return { posts: [], outbox: [], likes: {}, tokens: {} };
  }
}

function saveLocalStore(subjectId, store) {
  safeSetItem(STORAGE_PREFIX + subjectId, {
    posts: [],
    outbox: Array.isArray(store.outbox) ? store.outbox : [],
    likes: store.likes || {},
    tokens: store.tokens || {}
  });
}

function hasCloudBackend() {
  return Boolean(COMMENTS_CONFIG?.endpoint && COMMENTS_CONFIG.provider !== 'local');
}

function isWorkersDevEndpoint() {
  return /\.workers\.dev\b/i.test(String(COMMENTS_CONFIG?.endpoint || ''));
}

function buildCloudHeaders(extra = {}) {
  const headers = { 'Content-Type': 'application/json', ...extra };
  if (COMMENTS_CONFIG?.provider === 'supabase' && COMMENTS_CONFIG.anonKey) {
    headers.apikey = COMMENTS_CONFIG.anonKey;
    headers.Authorization = `Bearer ${COMMENTS_CONFIG.anonKey}`;
  }
  return headers;
}

function normalizeCloudRow(r) {
  return {
    id: String(r.id),
    subjectId: String(r.subject_id || ''),
    questionId: String(r.question_id || ''),
    questionLabel: String(r.question_label || ''),
    parentId: r.parent_id ? String(r.parent_id) : null,
    replyTo: r.reply_to || '',
    author: r.author || '匿名同学',
    tag: r.tag || (r.question_id ? '巧记口诀' : '经验分享'),
    body: String(r.body || ''),
    createdAt: r.created_at || new Date().toISOString(),
    baseLikes: Number(r.likes || 0),
    pinned: Boolean(r.pinned),
    source: 'cloud',
    pendingUpload: false
  };
}

async function fetchCloudComments(subjectId, { questionId = '', scope = 'all', bypassHttpCache = false } = {}) {
  if (!hasCloudBackend()) return { items: [], status: 'local' };
  const base = COMMENTS_CONFIG.endpoint.replace(/\/+$/, '');
  try {
    let url = `${base}/comments?subject_id=${encodeURIComponent(subjectId)}`;
    if (COMMENTS_CONFIG.provider === 'supabase') {
      url = `${base}/rest/v1/course_comments?subject_id=eq.${encodeURIComponent(subjectId)}&order=created_at.desc`;
    } else {
      if (questionId) url += `&question_id=${encodeURIComponent(questionId)}`;
      else if (scope && scope !== 'all') url += `&scope=${encodeURIComponent(scope)}`;
    }
    const res = await fetchWithTimeout(url, {
      headers: buildCloudHeaders(),
      ...(bypassHttpCache ? { cache: 'no-cache' } : {})
    });
    if (!res.ok) return { items: [], status: 'offline' };
    const rows = await res.json();
    const items = (Array.isArray(rows) ? rows : []).map(normalizeCloudRow);
    return { items, status: 'cloud' };
  } catch {
    return { items: [], status: 'offline' };
  }
}

export async function prefetchSubjectQuestionCounts(subjectId, { force = false } = {}) {
  if (!subjectId || !hasCloudBackend()) {
    return { byQuestion: {}, total: 0, status: 'local' };
  }
  let cached = subjectCountsCache.get(subjectId);
  if (!cached) {
    const persisted = getPersistedCounts(subjectId);
    if (persisted) {
      subjectCountsCache.set(subjectId, persisted);
      cached = persisted;
    }
  }
  const now = Date.now();
  if (!force && cached && !cached.promise && now - cached.at < CACHE_TTL_MS) {
    return cached;
  }
  if (!force && cached?.promise) {
    return cached.promise;
  }

  const base = COMMENTS_CONFIG.endpoint.replace(/\/+$/, '');
  const promise = (async () => {
    try {
      const res = await fetchWithTimeout(
        `${base}/comments/counts?subject_id=${encodeURIComponent(subjectId)}`,
        {
          headers: buildCloudHeaders(),
          ...(force ? { cache: 'no-cache' } : {})
        }
      );
      if (!res.ok) {
        const fail = cached?.status === 'cloud'
          ? { ...cached, promise: null }
          : { byQuestion: {}, total: 0, status: 'offline', at: Date.now(), promise: null };
        subjectCountsCache.set(subjectId, fail);
        return fail;
      }
      const data = await res.json();
      const entry = {
        byQuestion: data?.byQuestion && typeof data.byQuestion === 'object' ? data.byQuestion : {},
        total: Number(data?.total || 0),
        courseCount: Number(data?.courseCount || 0),
        questionTotal: Number(data?.questionTotal || 0),
        status: 'cloud',
        at: Date.now(),
        promise: null
      };
      subjectCountsCache.set(subjectId, entry);
      savePersistedCounts(subjectId, entry);
      return entry;
    } catch {
      const fail = cached?.status === 'cloud'
        ? { ...cached, promise: null }
        : { byQuestion: {}, total: 0, status: 'offline', at: Date.now(), promise: null };
      subjectCountsCache.set(subjectId, fail);
      return fail;
    }
  })();

  subjectCountsCache.set(subjectId, {
    ...(cached || { byQuestion: {}, total: 0, status: 'loading', at: 0 }),
    promise
  });
  return promise;
}

export function getCachedQuestionCount(subjectId, questionId) {
  const qKey = `${subjectId}::${questionId}`;
  const qEntry = questionCommentsCache.get(qKey);
  if (qEntry && qEntry.status === 'cloud') {
    return qEntry.items.length;
  }
  let sEntry = subjectCountsCache.get(subjectId);
  if (!sEntry) {
    const persisted = getPersistedCounts(subjectId);
    if (persisted) {
      subjectCountsCache.set(subjectId, persisted);
      sEntry = persisted;
    }
  }
  if (sEntry && sEntry.status === 'cloud') {
    return Number(sEntry.byQuestion?.[questionId] || 0);
  }
  return null;
}

function bumpCachedQuestionCount(subjectId, questionId, delta) {
  if (!subjectId || !questionId) return;
  const sEntry = subjectCountsCache.get(subjectId);
  if (sEntry && sEntry.byQuestion) {
    sEntry.byQuestion[questionId] = Math.max(0, Number(sEntry.byQuestion[questionId] || 0) + delta);
    sEntry.total = Math.max(0, Number(sEntry.total || 0) + delta);
  }
}

async function createCloudComment(subjectId, post) {
  if (!hasCloudBackend()) return null;
  const base = COMMENTS_CONFIG.endpoint.replace(/\/+$/, '');
  try {
    const isSupabase = COMMENTS_CONFIG.provider === 'supabase';
    const url = isSupabase ? `${base}/rest/v1/course_comments` : `${base}/comments`;
    const headers = buildCloudHeaders(isSupabase ? { Prefer: 'return=representation' } : {});
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        subject_id: subjectId,
        question_id: post.questionId || '',
        question_label: post.questionLabel || '',
        parent_id: post.parentId || null,
        reply_to: post.replyTo || '',
        author: post.author,
        tag: post.tag,
        body: post.body,
        client_id: getPresenceClientId()
      })
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      return { error: errData.error || `发布失败（HTTP ${res.status}）` };
    }
    const data = await res.json();
    const row = Array.isArray(data) ? data[0] : data;
    if (!row?.id) return null;
    return {
      item: normalizeCloudRow({
        ...row,
        question_id: row.question_id ?? post.questionId ?? '',
        question_label: row.question_label ?? post.questionLabel ?? ''
      }),
      pending: Boolean(row.pending || row.status === 'pending'),
      deleteToken: row.delete_token || ''
    };
  } catch {
    return null;
  }
}

async function flushOutbox(subjectId, { questionId = '' } = {}) {
  if (!hasCloudBackend()) return { uploaded: [], pendingReview: 0, remaining: 0 };
  const store = loadLocalStore(subjectId);
  const targets = store.outbox.filter((item) => (!questionId ? true : (item.questionId || '') === questionId));
  if (!targets.length) return { uploaded: [], pendingReview: 0, remaining: 0 };

  const uploaded = [];
  let pendingReview = 0;
  const uploadedIds = new Set();

  // Upload roots first so replies could resolve if needed
  const ordered = [...targets].sort((a, b) => Number(Boolean(a.parentId)) - Number(Boolean(b.parentId)));
  const idMap = new Map();

  for (const draft of ordered) {
    const resolvedParent = draft.parentId ? idMap.get(draft.parentId) || draft.parentId : null;
    // Skip reply if its parent is still a local-only draft that failed to upload
    if (resolvedParent && String(resolvedParent).startsWith('loc-')) continue;
    const res = await createCloudComment(subjectId, { ...draft, parentId: resolvedParent });
    if (!res || res.error) {
      // Stop early on network failure; keep remaining in outbox
      if (!res) break;
      continue;
    }
    uploadedIds.add(draft.id);
    if (res.item) {
      idMap.set(draft.id, res.item.id);
      if (res.pending) {
        pendingReview += 1;
      } else {
        uploaded.push(res.item);
        if (res.deleteToken) store.tokens[res.item.id] = res.deleteToken;
        if (res.item.questionId) bumpCachedQuestionCount(subjectId, res.item.questionId, 1);
      }
    }
  }

  if (uploadedIds.size > 0) {
    store.outbox = store.outbox.filter((x) => !uploadedIds.has(x.id));
    saveLocalStore(subjectId, store);
  }
  const remaining = store.outbox.filter((item) => (!questionId ? true : (item.questionId || '') === questionId)).length;
  return { uploaded, pendingReview, remaining };
}

async function toggleCloudLike(commentId, delta) {
  if (!hasCloudBackend()) return null;
  const base = COMMENTS_CONFIG.endpoint.replace(/\/+$/, '');
  try {
    const isSupabase = COMMENTS_CONFIG.provider === 'supabase';
    const url = isSupabase
      ? `${base}/rest/v1/rpc/increment_comment_like`
      : `${base}/comments/${encodeURIComponent(commentId)}/like`;
    const res = await fetch(url, {
      method: 'POST',
      headers: buildCloudHeaders(),
      body: JSON.stringify(isSupabase ? { comment_id: commentId, step: delta } : { delta })
    });
    if (!res.ok) return null;
    return await res.json().catch(() => null);
  } catch {
    return null;
  }
}

async function deleteCloudComment(commentId, deleteToken) {
  if (!hasCloudBackend() || !deleteToken) return false;
  const base = COMMENTS_CONFIG.endpoint.replace(/\/+$/, '');
  try {
    const res = await fetch(`${base}/comments/${encodeURIComponent(commentId)}`, {
      method: 'DELETE',
      headers: buildCloudHeaders({ 'X-Delete-Token': deleteToken })
    });
    return res.ok;
  } catch {
    return false;
  }
}

function formatTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diff = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diff < 60) return '刚刚';
  if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前`;
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400)} 天前`;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function initials(name) {
  const s = String(name || '同').trim();
  return s.slice(0, 2).toUpperCase();
}

function getTagMeta(tagId) {
  return ALL_TAGS.find((t) => t.id === tagId) || { id: tagId || '经验分享', label: tagId || '经验分享', cls: 'tagExp' };
}

function buildCommentTree({ subjectId, cloudItems, questionIdFilter = null, scopeFilter = 'all', activeTag = 'all', sortBy = 'hot' }) {
  const store = loadLocalStore(subjectId);
  const cloudIdSet = new Set(cloudItems.map((x) => x.id));
  const localOutbox = store.outbox
    .filter((p) => !cloudIdSet.has(p.id))
    .filter((p) => (questionIdFilter === null ? true : (p.questionId || '') === questionIdFilter))
    .map((p) => ({
      ...p,
      questionId: p.questionId || '',
      questionLabel: p.questionLabel || '',
      source: 'local',
      pendingUpload: true,
      baseLikes: p.baseLikes || 0
    }));

  const all = [...cloudItems, ...localOutbox];
  const likeCount = (item) => {
    if (item.source === 'cloud') return Math.max(0, Number(item.baseLikes || 0));
    return Math.max(0, Number(item.baseLikes || 0) + (store.likes[item.id] ? 1 : 0));
  };
  const isLiked = (item) => Boolean(store.likes[item.id]);
  const canDelete = (item) => item.source === 'local' || Boolean(store.tokens[item.id]);

  const roots = [];
  const replyMap = new Map();

  for (const item of all) {
    if (item.parentId) {
      if (!replyMap.has(item.parentId)) replyMap.set(item.parentId, []);
      replyMap.get(item.parentId).push(item);
    } else {
      roots.push(item);
    }
  }

  for (const list of replyMap.values()) {
    list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  }

  let filtered = roots;
  if (scopeFilter === 'questions') {
    filtered = filtered.filter((r) => Boolean(r.questionId));
  } else if (scopeFilter === 'course') {
    filtered = filtered.filter((r) => !r.questionId);
  }
  if (activeTag !== 'all') {
    filtered = filtered.filter((r) => r.tag === activeTag);
  }

  filtered.sort((a, b) => {
    if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
    if (sortBy === 'hot') {
      const diff = likeCount(b) - likeCount(a);
      if (diff !== 0) return diff;
    }
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  const pendingOutboxCount = localOutbox.length;
  return { roots: filtered, totalCount: all.length, pendingOutboxCount, replyMap, likeCount, isLiked, canDelete };
}

function renderOfflineNoticeHtml(backendStatus, pendingOutboxCount, compact = false) {
  if (backendStatus !== 'offline' && pendingOutboxCount === 0) return '';
  const workersHint = isWorkersDevEndpoint()
    ? '（当前 API 使用 *.workers.dev，国内无代理网络可能无法直连，绑定自定义域名后即可全网互通）'
    : '（请检查网络后点击重试）';

  if (backendStatus === 'offline') {
    return `
      <div class="cmtOfflineBanner ${compact ? 'compact' : ''}" role="status">
        <div>
          <b>⚠️ 无法连接全站讨论服务器</b>：当前看不到其他同学的发言，你发的内容仅会暂存在本机${pendingOutboxCount ? `（已有 ${pendingOutboxCount} 条待上传）` : ''}。${compact ? '' : workersHint}
        </div>
        <button type="button" class="miniBtn" data-retry-sync="1">↻ 重连同步</button>
      </div>
    `;
  }

  return `
    <div class="cmtOfflineBanner warn ${compact ? 'compact' : ''}" role="status">
      <div>你有 <b>${pendingOutboxCount}</b> 条离线暂存的留言尚未上传到全站（目前仅你自己可见）。</div>
      <button type="button" class="miniBtn primary" data-retry-sync="1">☁ 立即上传到全站</button>
    </div>
  `;
}

/**
 * Lightweight per-question discussion & mnemonic panel for the practice explanation area.
 * - Collapsed by default when empty so it never clutters practice.
 * - Auto-expanded when peers have already posted mnemonics/tips on this question.
 */
export function mountQuestionDiscussion(container, { subjectId, questionId, questionLabel = '', onNotify }) {
  if (!container || !subjectId || !questionId) return;

  const mountId = String(++mountSeq);
  container.dataset.cmtMountId = mountId;
  const isStale = () => !container.isConnected || container.dataset.cmtMountId !== mountId;

  const cacheKey = `${subjectId}::${questionId}`;
  const memCached = questionCommentsCache.get(cacheKey);
  const persistedCached = !memCached ? getPersistedComments(cacheKey) : null;
  const cached = memCached || persistedCached;
  const now = Date.now();
  const hasFreshCache = Boolean(memCached && now - memCached.at < CACHE_TTL_MS);
  const hasAnyCache = Boolean(cached && Array.isArray(cached.items));

  let cloudItems = hasAnyCache ? [...cached.items] : [];
  let backendStatus = !hasCloudBackend() ? 'local' : hasAnyCache ? cached.status : 'loading';
  let knownCount = getCachedQuestionCount(subjectId, questionId);
  let expanded = hasAnyCache ? cached.items.length > 0 : Boolean(knownCount && knownCount > 0);
  let composerOpen = false;
  let showAll = false;
  let selectedTag = QUESTION_TAGS[0].id;
  let replyingTarget = null;
  let submitting = false;

  function syncCache() {
    if (backendStatus === 'cloud') {
      const snapshot = [...cloudItems];
      questionCommentsCache.set(cacheKey, { items: snapshot, status: 'cloud', at: Date.now() });
      savePersistedComments(cacheKey, snapshot);
      const sEntry = subjectCountsCache.get(subjectId);
      if (sEntry && sEntry.byQuestion) {
        sEntry.byQuestion[questionId] = cloudItems.length;
        savePersistedCounts(subjectId, sEntry);
      }
    }
  }

  function render() {
    if (isStale()) return;
    const savedNick = localStorage.getItem(NICK_KEY) || '';
    const { roots, totalCount, pendingOutboxCount, replyMap, likeCount, isLiked, canDelete } = buildCommentTree({
      subjectId,
      cloudItems,
      questionIdFilter: questionId,
      sortBy: 'hot'
    });

    const displayCount = backendStatus === 'loading' && knownCount !== null ? knownCount : totalCount;
    const visibleRoots = showAll ? roots : roots.slice(0, 3);
    const hasMore = !showAll && roots.length > 3;

    const statusPill =
      backendStatus === 'offline'
        ? '<span class="cmtSyncBadge warn">离线 · 未连通全站</span>'
        : backendStatus === 'loading'
          ? '<span class="cmtSyncBadge">加载中…</span>'
          : '<span class="cmtSyncBadge ok">☁ 全站互通</span>';

    const renderReply = (r, rootId) => `
      <div class="qDiscussReply">
        <div class="cmtMetaRow">
          <strong>${esc(r.author)}</strong>
          ${r.replyTo ? `<span class="cmtReplyTo">回复 @${esc(r.replyTo)}</span>` : ''}
          ${r.pendingUpload ? '<span class="pill warn" style="font-size:11px;padding:0 6px">仅本机待上传</span>' : ''}
          <small>${esc(formatTime(r.createdAt))}</small>
        </div>
        <div class="cmtText">${esc(r.body)}</div>
        <div class="cmtActionRow">
          <button type="button" class="cmtActBtn ${isLiked(r) ? 'liked' : ''}" data-like="${esc(r.id)}">${
            isLiked(r) ? '♥' : '♡'
          } ${likeCount(r) || '赞'}</button>
          <button type="button" class="cmtActBtn" data-reply-root="${esc(rootId)}" data-reply-author="${esc(r.author)}">回复</button>
          ${canDelete(r) ? `<button type="button" class="cmtActBtn danger" data-del-post="${esc(r.id)}">删除</button>` : ''}
        </div>
      </div>
    `;

    const renderItem = (p) => {
      const replies = replyMap.get(p.id) || [];
      const tagMeta = getTagMeta(p.tag);
      const isReplying = replyingTarget?.rootId === p.id;
      return `
        <article class="qDiscussItem ${p.pendingUpload ? 'isPendingUpload' : ''}">
          <div class="cmtMetaRow">
            <span class="cmtTag ${tagMeta.cls}">${esc(tagMeta.label)}</span>
            <strong>${esc(p.author)}</strong>
            ${p.pinned ? '<span class="pill gold" style="font-size:11px;padding:0 6px">📌 精选</span>' : ''}
            ${p.pendingUpload ? '<span class="pill warn" style="font-size:11px;padding:0 6px">⚠️ 仅本机·未上云</span>' : ''}
            <small>${esc(formatTime(p.createdAt))}</small>
          </div>
          <div class="cmtText">${esc(p.body)}</div>
          <div class="cmtActionRow">
            <button type="button" class="cmtActBtn ${isLiked(p) ? 'liked' : ''}" data-like="${esc(p.id)}">${
              isLiked(p) ? '♥' : '♡'
            } ${likeCount(p) || '有用'}</button>
            <button type="button" class="cmtActBtn ${isReplying ? 'active' : ''}" data-reply-root="${esc(p.id)}" data-reply-author="${esc(
              p.author
            )}">回复${replies.length ? ` (${replies.length})` : ''}</button>
            ${canDelete(p) ? `<button type="button" class="cmtActBtn danger" data-del-post="${esc(p.id)}">删除</button>` : ''}
          </div>
          ${
            isReplying
              ? `<div class="cmtReplyBox">
                  <textarea id="qReplyInput-${esc(p.id)}" rows="2" placeholder="回复 @${esc(replyingTarget.author)} ..."></textarea>
                  <div class="between" style="margin-top:6px">
                    <small>Ctrl+Enter 快捷发送</small>
                    <div class="row">
                      <button type="button" class="miniBtn" data-reply-cancel="1">取消</button>
                      <button type="button" class="miniBtn primary" data-reply-submit="${esc(p.id)}" ${submitting ? 'disabled' : ''}>发送</button>
                    </div>
                  </div>
                </div>`
              : ''
          }
          ${replies.length ? `<div class="qDiscussReplyList">${replies.map((r) => renderReply(r, p.id)).join('')}</div>` : ''}
        </article>
      `;
    };

    container.innerHTML = `
      <div class="qDiscussBox ${expanded ? 'open' : ''}">
        <div class="qDiscussHead between">
          <button type="button" class="qDiscussToggle" id="btnQDiscussToggle" aria-expanded="${expanded ? 'true' : 'false'}">
            <span class="qDiscussTitle">💬 本题讨论 / 巧记口诀</span>
            <span class="qDiscussCount ${displayCount > 0 ? 'hasItems' : ''}">${displayCount}</span>
            <span class="qDiscussChevron">${expanded ? '收起' : displayCount > 0 ? '查看同学思路' : '展开'}</span>
          </button>
          <div class="row" style="gap:6px">
            ${expanded ? statusPill : ''}
            <button type="button" class="miniBtn ${composerOpen ? 'on' : ''}" id="btnQDiscussWrite">${
              composerOpen ? '收起输入' : '✏️ 写条口诀/思路'
            }</button>
          </div>
        </div>

        ${
          expanded || composerOpen
            ? `<div class="qDiscussBody">
                ${renderOfflineNoticeHtml(backendStatus, pendingOutboxCount, true)}
                ${
                  composerOpen
                    ? `<div class="qDiscussComposer">
                        <div class="between" style="gap:8px;flex-wrap:wrap">
                          <div class="cmtTagPicker">
                            ${QUESTION_TAGS.map(
                              (t) =>
                                `<button type="button" class="cmtTagBtn ${selectedTag === t.id ? 'on' : ''}" data-q-tag="${esc(t.id)}">${esc(
                                  t.label
                                )}</button>`
                            ).join('')}
                          </div>
                          <input type="text" id="qDiscussNick" class="qDiscussNickInput" maxlength="20" placeholder="昵称（可选）" value="${esc(
                            savedNick
                          )}">
                        </div>
                        <textarea id="qDiscussInput" rows="2" placeholder="写下你的记忆口诀、速算步骤、易错坑，帮下一位刷到这题的同学秒懂…"></textarea>
                        <div class="between">
                          <small class="muted">免登录直发 · Ctrl+Enter 发送</small>
                          <button type="button" class="miniBtn primary" id="btnQDiscussSubmit" ${submitting ? 'disabled' : ''}>${
                            submitting ? '发布中…' : '发布到本题'
                          }</button>
                        </div>
                      </div>`
                    : ''
                }

                ${
                  visibleRoots.length
                    ? `<div class="qDiscussList">${visibleRoots.map(renderItem).join('')}</div>
                       ${
                         hasMore
                           ? `<button type="button" class="miniBtn" id="btnQDiscussMore" style="margin-top:8px">展开全部 ${roots.length} 条讨论</button>`
                           : ''
                       }`
                    : !composerOpen
                      ? `<p class="muted qDiscussEmpty">这题还没有同学留下助记口诀或解题捷径，点右上角「写条口诀/思路」做第一个贡献者吧。</p>`
                      : ''
                }
              </div>`
            : ''
        }
      </div>
    `;

    container.querySelector('#btnQDiscussToggle')?.addEventListener('click', () => {
      expanded = !expanded;
      render();
    });

    container.querySelector('#btnQDiscussWrite')?.addEventListener('click', () => {
      composerOpen = !composerOpen;
      if (composerOpen) expanded = true;
      render();
      if (composerOpen) container.querySelector('#qDiscussInput')?.focus();
    });

    container.querySelector('#btnQDiscussMore')?.addEventListener('click', () => {
      showAll = true;
      render();
    });

    container.querySelectorAll('[data-q-tag]').forEach((b) => {
      b.addEventListener('click', () => {
        selectedTag = b.dataset.qTag;
        render();
      });
    });

    const handleRetrySync = async () => {
      backendStatus = 'loading';
      render();
      const flushed = await flushOutbox(subjectId, { questionId });
      const res = await fetchCloudComments(subjectId, { questionId, bypassHttpCache: true });
      if (isStale()) return;
      cloudItems = res.items;
      backendStatus = res.status;
      syncCache();
      if (res.status === 'cloud') {
        onNotify?.(
          flushed.uploaded.length
            ? `✓ 已重连并将 ${flushed.uploaded.length} 条暂存留言上传到全站`
            : `✓ 已连接全站，本题共 ${res.items.length} 条讨论`
        );
      } else {
        onNotify?.('仍无法连接全站服务器，请检查网络或配置自定义域名');
      }
      render();
    };
    container.querySelector('[data-retry-sync]')?.addEventListener('click', handleRetrySync);

    const submitPost = async () => {
      if (submitting) return;
      const ta = container.querySelector('#qDiscussInput');
      const nickInput = container.querySelector('#qDiscussNick');
      const rawBody = (ta?.value || '').trim();
      if (!rawBody) {
        onNotify?.('请先输入口诀或思路内容');
        ta?.focus();
        return;
      }
      const bodyChk = validateCommentBodyLocal(rawBody);
      if (!bodyChk.ok) {
        onNotify?.(bodyChk.error);
        ta?.focus();
        return;
      }
      const rawAuthor = (nickInput?.value || '').trim();
      const authorChk = validateCommentAuthorLocal(rawAuthor);
      if (!authorChk.ok) {
        onNotify?.(authorChk.error);
        nickInput?.focus();
        return;
      }
      const body = bodyChk.body;
      const author = authorChk.author;
      if (rawAuthor) safeSetItem(NICK_KEY, author);

      const draft = {
        id: `loc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        questionId,
        questionLabel,
        parentId: null,
        replyTo: '',
        author,
        tag: selectedTag,
        body,
        createdAt: new Date().toISOString(),
        baseLikes: 0,
        pendingUpload: true
      };

      if (hasCloudBackend()) {
        submitting = true;
        render();
        const res = await createCloudComment(subjectId, draft);
        if (isStale()) return;
        submitting = false;
        if (res?.error) {
          onNotify?.(res.error);
          render();
          return;
        }
        if (res?.item) {
          backendStatus = 'cloud';
          composerOpen = false;
          if (res.pending) {
            onNotify?.('✓ 已提交，管理员审核通过后将对全站公开');
            render();
            return;
          }
          cloudItems.unshift(res.item);
          if (res.deleteToken) {
            const store = loadLocalStore(subjectId);
            store.tokens[res.item.id] = res.deleteToken;
            saveLocalStore(subjectId, store);
          }
          syncCache();
          onNotify?.('✓ 已发布到本题全站讨论区！');
          render();
          return;
        }
        backendStatus = 'offline';
      }

      const store = loadLocalStore(subjectId);
      store.outbox.unshift(draft);
      saveLocalStore(subjectId, store);
      composerOpen = false;
      onNotify?.('⚠️ 无法连接全站服务器：已暂存本机（别人暂不可见），连上后可一键重传');
      render();
    };

    container.querySelector('#btnQDiscussSubmit')?.addEventListener('click', submitPost);
    container.querySelector('#qDiscussInput')?.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        submitPost();
      }
    });

    // Likes
    container.querySelectorAll('[data-like]').forEach((b) => {
      b.addEventListener('click', async () => {
        const id = b.dataset.like;
        const store = loadLocalStore(subjectId);
        const willLike = !store.likes[id];
        const delta = willLike ? 1 : -1;
        if (willLike) store.likes[id] = true;
        else delete store.likes[id];
        saveLocalStore(subjectId, store);

        const cloudTarget = cloudItems.find((x) => x.id === id);
        if (cloudTarget) {
          cloudTarget.baseLikes = Math.max(0, Number(cloudTarget.baseLikes || 0) + delta);
          syncCache();
          render();
          const updated = await toggleCloudLike(id, delta);
          if (!isStale() && updated && typeof updated.likes === 'number') {
            cloudTarget.baseLikes = updated.likes;
            syncCache();
            render();
          }
          return;
        }
        render();
      });
    });

    // Reply toggle & submit
    container.querySelectorAll('[data-reply-root]').forEach((b) => {
      b.addEventListener('click', () => {
        const rootId = b.dataset.replyRoot;
        const author = b.dataset.replyAuthor || '同学';
        if (replyingTarget?.rootId === rootId && replyingTarget?.author === author) replyingTarget = null;
        else replyingTarget = { rootId, author };
        render();
        if (replyingTarget) container.querySelector(`#qReplyInput-${CSS.escape(rootId)}`)?.focus();
      });
    });

    container.querySelectorAll('[data-reply-cancel]').forEach((b) => {
      b.addEventListener('click', () => {
        replyingTarget = null;
        render();
      });
    });

    const handleReplySubmit = async (rootId) => {
      if (submitting) return;
      const ta = container.querySelector(`#qReplyInput-${CSS.escape(rootId)}`);
      const rawBody = (ta?.value || '').trim();
      if (!rawBody) {
        onNotify?.('请输入回复内容');
        ta?.focus();
        return;
      }
      const bodyChk = validateCommentBodyLocal(rawBody);
      if (!bodyChk.ok) {
        onNotify?.(bodyChk.error);
        ta?.focus();
        return;
      }
      const rawAuthor = (localStorage.getItem(NICK_KEY) || '').trim();
      const authorChk = validateCommentAuthorLocal(rawAuthor);
      if (!authorChk.ok) {
        onNotify?.(authorChk.error);
        return;
      }
      const body = bodyChk.body;
      const author = authorChk.author;
      const draftReply = {
        id: `loc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        questionId,
        questionLabel,
        parentId: rootId,
        replyTo: replyingTarget?.author || '',
        author,
        tag: '回复',
        body,
        createdAt: new Date().toISOString(),
        baseLikes: 0,
        pendingUpload: true
      };

      const parentIsCloud = cloudItems.some((x) => x.id === rootId);
      if (hasCloudBackend() && parentIsCloud) {
        submitting = true;
        render();
        const res = await createCloudComment(subjectId, draftReply);
        if (isStale()) return;
        submitting = false;
        if (res?.error) {
          onNotify?.(res.error);
          render();
          return;
        }
        if (res?.item) {
          replyingTarget = null;
          if (res.pending) {
            onNotify?.('✓ 回复已提交，审核通过后公开');
            render();
            return;
          }
          cloudItems.push(res.item);
          if (res.deleteToken) {
            const store = loadLocalStore(subjectId);
            store.tokens[res.item.id] = res.deleteToken;
            saveLocalStore(subjectId, store);
          }
          syncCache();
          onNotify?.('✓ 回复已发布到全站');
          render();
          return;
        }
        backendStatus = 'offline';
      }

      const store = loadLocalStore(subjectId);
      store.outbox.push(draftReply);
      saveLocalStore(subjectId, store);
      replyingTarget = null;
      onNotify?.('⚠️ 当前离线，回复仅暂存在本机（连上后可一键重传）');
      render();
    };

    container.querySelectorAll('[data-reply-submit]').forEach((b) => {
      b.addEventListener('click', () => handleReplySubmit(b.dataset.replySubmit));
    });
    if (replyingTarget) {
      const targetRootId = replyingTarget.rootId;
      container.querySelector(`#qReplyInput-${CSS.escape(targetRootId)}`)?.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault();
          handleReplySubmit(targetRootId);
        }
      });
    }

    // Delete
    container.querySelectorAll('[data-del-post]').forEach((b) => {
      b.addEventListener('click', async () => {
        const id = b.dataset.delPost;
        const store = loadLocalStore(subjectId);
        const token = store.tokens[id];
        const isCloud = cloudItems.some((x) => x.id === id);

        if (isCloud && token) {
          const ok = await deleteCloudComment(id, token);
          if (!ok) {
            onNotify?.('删除失败，请稍后重试');
            return;
          }
          cloudItems = cloudItems.filter((x) => x.id !== id && x.parentId !== id);
          delete store.tokens[id];
          delete store.likes[id];
          saveLocalStore(subjectId, store);
          syncCache();
          onNotify?.('已从全站删除该条讨论');
          render();
          return;
        }

        store.outbox = store.outbox.filter((x) => x.id !== id && x.parentId !== id);
        delete store.likes[id];
        saveLocalStore(subjectId, store);
        onNotify?.('已删除该条本机暂存留言');
        render();
      });
    });
  }

  render();

  if (activeQuestionWs) {
    activeQuestionWs.destroy();
    activeQuestionWs = null;
  }
  if (hasCloudBackend() && COMMENTS_CONFIG?.provider !== 'supabase') {
    activeQuestionWs = connectRealtimeSocket(
      `/ws/subject/${encodeURIComponent(subjectId)}?question_id=${encodeURIComponent(questionId)}`,
      {
        onEvent: (evt) => {
          if (isStale()) {
            activeQuestionWs?.destroy();
            activeQuestionWs = null;
            return;
          }
          if (evt?.type === 'comment:created' && evt.comment && String(evt.question_id || '') === questionId) {
            const c = evt.comment;
            const id = String(c.id);
            if (cloudItems.some((x) => x.id === id)) return;
            cloudItems = [
              {
                id,
                questionId: String(c.question_id || questionId),
                questionLabel: String(c.question_label || questionLabel || ''),
                parentId: c.parent_id ? String(c.parent_id) : null,
                replyTo: c.reply_to || '',
                author: c.author || '匿名同学',
                tag: c.tag || '巧记口诀',
                body: String(c.body || ''),
                createdAt: c.created_at || new Date().toISOString(),
                baseLikes: Number(c.likes || 0),
                pinned: Boolean(c.pinned),
                source: 'cloud'
              },
              ...cloudItems
            ];
            backendStatus = 'cloud';
            syncCache();
            expanded = true;
            onNotify?.(`⚡ 本题刚刚收到 ${c.author || '同学'} 的新助记/讨论`);
            render();
          }
        }
      }
    );
  }

  if (hasCloudBackend() && !hasFreshCache) {
    fetchCloudComments(subjectId, { questionId }).then(async (res) => {
      if (isStale()) return;
      if (res.status === 'cloud' || !hasAnyCache) {
        cloudItems = res.items;
        backendStatus = res.status;
      }
      if (res.status === 'cloud') {
        const flushed = await flushOutbox(subjectId, { questionId });
        if (isStale()) return;
        if (flushed.uploaded.length) {
          cloudItems = [...flushed.uploaded, ...cloudItems];
          onNotify?.(`✓ 已自动将 ${flushed.uploaded.length} 条离线助记同步到全站`);
        }
        syncCache();
        if (cloudItems.length > 0) expanded = true;
      }
      render();
    });
  }
}

/**
 * Mount the course-level aggregated discussion feed (combining per-question mnemonics/Q&A
 * with course-level tips & teacher reviews) on the Subject Overview page.
 */
export function mountCourseComments(container, { meta, onNotify, onJumpQuestion = null }) {
  if (!container || !meta) return;

  const subjectId = meta.id;
  const mountId = String(++mountSeq);
  container.dataset.cmtMountId = mountId;
  const isStale = () => !container.isConnected || container.dataset.cmtMountId !== mountId;

  const courseCacheKey = `course::${subjectId}`;
  const memCourseCached = courseCommentsCache.get(subjectId);
  const persistCourseCached = !memCourseCached ? getPersistedComments(courseCacheKey) : null;
  const initialCourseCache = memCourseCached || persistCourseCached;
  const hasCourseCache = Boolean(initialCourseCache && Array.isArray(initialCourseCache.items));

  let scopeFilter = 'all'; // 'all' | 'questions' | 'course'
  let sortBy = 'latest'; // 'latest' | 'hot'
  let activeTag = 'all';
  let selectedPostTag = '经验分享';
  let composerOpen = false;
  let replyingTarget = null;
  let cloudItems = hasCourseCache ? [...initialCourseCache.items] : [];
  let backendStatus = !hasCloudBackend() ? 'local' : hasCourseCache ? 'cloud' : 'loading';
  let submitting = false;

  function syncCourseCache() {
    if (backendStatus === 'cloud') {
      const snap = [...cloudItems];
      courseCommentsCache.set(subjectId, { items: snap, status: 'cloud', at: Date.now() });
      savePersistedComments(courseCacheKey, snap);
    }
  }

  function render() {
    if (isStale()) return;
    const savedNick = localStorage.getItem(NICK_KEY) || '';
    const { roots, totalCount, pendingOutboxCount, replyMap, likeCount, isLiked, canDelete } = buildCommentTree({
      subjectId,
      cloudItems,
      questionIdFilter: null,
      scopeFilter,
      activeTag,
      sortBy
    });

    const questionRootCount = cloudItems.filter((x) => !x.parentId && x.questionId).length;
    const courseRootCount = cloudItems.filter((x) => !x.parentId && !x.questionId).length;

    const statusBadge =
      backendStatus === 'cloud'
        ? `<span class="cmtSyncBadge ok">☁ 全站实时互通 · 免登录</span>`
        : backendStatus === 'loading'
          ? `<span class="cmtSyncBadge">正在连接全站讨论区…</span>`
          : backendStatus === 'offline'
            ? `<span class="cmtSyncBadge warn">⚠️ 未连通全站 · 仅本机</span>`
            : `<span class="cmtSyncBadge">免登录页内直发</span>`;

    const renderReplyItem = (r, rootId) => `
      <div class="cmtReplyItem">
        <div class="cmtAvatar sm">${esc(initials(r.author))}</div>
        <div class="cmtReplyBody">
          <div class="cmtMetaRow">
            <strong>${esc(r.author)}</strong>
            ${r.replyTo ? `<span class="cmtReplyTo">回复 @${esc(r.replyTo)}</span>` : ''}
            ${r.pendingUpload ? '<span class="pill warn" style="font-size:11px;padding:0 6px">仅本机待上传</span>' : ''}
            <small>${esc(formatTime(r.createdAt))}</small>
          </div>
          <div class="cmtText">${esc(r.body)}</div>
          <div class="cmtActionRow">
            <button type="button" class="cmtActBtn ${isLiked(r) ? 'liked' : ''}" data-like="${esc(r.id)}">
              <span>${isLiked(r) ? '♥' : '♡'}</span> <span>${likeCount(r) || '赞'}</span>
            </button>
            <button type="button" class="cmtActBtn" data-reply-root="${esc(rootId)}" data-reply-author="${esc(r.author)}">
              回复
            </button>
            ${
              canDelete(r)
                ? `<button type="button" class="cmtActBtn danger" data-del-post="${esc(r.id)}">删除</button>`
                : ''
            }
          </div>
        </div>
      </div>
    `;

    const renderPostCard = (p) => {
      const replies = replyMap.get(p.id) || [];
      const tagMeta = getTagMeta(p.tag);
      const isReplying = replyingTarget?.rootId === p.id;
      return `
        <article class="cmtCard ${p.pinned ? 'isPinned' : ''} ${p.pendingUpload ? 'isPendingUpload' : ''}">
          <div class="cmtAvatar">${esc(initials(p.author))}</div>
          <div class="cmtMain">
            ${
              p.questionId
                ? `<div class="cmtQuestionRefRow">
                    <button type="button" class="cmtQuestionRef" data-jump-qid="${esc(p.questionId)}" ${
                      onJumpQuestion ? '' : 'disabled'
                    }>
                      📌 ${esc(p.questionLabel || `题目 ${p.questionId}`)} ${onJumpQuestion ? '· 去刷这题 →' : ''}
                    </button>
                  </div>`
                : ''
            }
            <div class="cmtCardHead between">
              <div class="cmtMetaRow">
                <strong>${esc(p.author)}</strong>
                ${p.pinned ? '<span class="pill gold" style="font-size:11px;padding:1px 7px">📌 置顶</span>' : ''}
                <span class="cmtTag ${tagMeta.cls}">${esc(tagMeta.label)}</span>
                ${p.pendingUpload ? '<span class="pill warn" style="font-size:11px;padding:1px 7px">⚠️ 仅本机·未同步全站</span>' : ''}
                <small>${esc(formatTime(p.createdAt))}</small>
              </div>
            </div>
            <div class="cmtText">${esc(p.body)}</div>
            <div class="cmtActionRow">
              <button type="button" class="cmtActBtn ${isLiked(p) ? 'liked' : ''}" data-like="${esc(p.id)}">
                <span>${isLiked(p) ? '♥' : '♡'}</span> <span>${likeCount(p) || '有用'}</span>
              </button>
              <button type="button" class="cmtActBtn ${isReplying ? 'active' : ''}" data-reply-root="${esc(
                p.id
              )}" data-reply-author="${esc(p.author)}">
                💬 回复${replies.length ? ` (${replies.length})` : ''}
              </button>
              ${
                canDelete(p)
                  ? `<button type="button" class="cmtActBtn danger" data-del-post="${esc(p.id)}">删除</button>`
                  : ''
              }
            </div>

            ${
              isReplying
                ? `<div class="cmtReplyBox">
                    <textarea id="replyInput-${esc(p.id)}" rows="2" placeholder="回复 @${esc(
                      replyingTarget.author
                    )} ..."></textarea>
                    <div class="between" style="margin-top:8px">
                      <small>无需注册登录 · Ctrl+Enter 快捷发送</small>
                      <div class="row">
                        <button type="button" class="miniBtn" data-reply-cancel="1">取消</button>
                        <button type="button" class="miniBtn primary" data-reply-submit="${esc(p.id)}" ${
                          submitting ? 'disabled' : ''
                        }>发送回复</button>
                      </div>
                    </div>
                  </div>`
                : ''
            }

            ${replies.length ? `<div class="cmtReplyList">${replies.map((r) => renderReplyItem(r, p.id)).join('')}</div>` : ''}
          </div>
        </article>
      `;
    };

    container.innerHTML = `
      ${renderOfflineNoticeHtml(backendStatus, pendingOutboxCount, false)}

      <div class="cmtToolbar between">
        <div class="row" style="flex-wrap:wrap;gap:8px">
          <div class="segTabs compact">
            <button type="button" class="${scopeFilter === 'all' ? 'on' : ''}" data-scope="all">全部动态 (${totalCount})</button>
            <button type="button" class="${scopeFilter === 'questions' ? 'on' : ''}" data-scope="questions">单题助记 (${questionRootCount})</button>
            <button type="button" class="${scopeFilter === 'course' ? 'on' : ''}" data-scope="course">课程综合 (${courseRootCount})</button>
          </div>
          <div class="segTabs compact">
            <button type="button" class="${sortBy === 'latest' ? 'on' : ''}" data-sort="latest">最新</button>
            <button type="button" class="${sortBy === 'hot' ? 'on' : ''}" data-sort="hot">最热</button>
          </div>
          <select id="cmtTagFilter" class="cmtFilterSelect" aria-label="按标签筛选讨论">
            <option value="all" ${activeTag === 'all' ? 'selected' : ''}>全部标签</option>
            ${ALL_TAGS.map(
              (t) => `<option value="${esc(t.id)}" ${activeTag === t.id ? 'selected' : ''}>${esc(t.label)}</option>`
            ).join('')}
          </select>
        </div>
        <div class="row" style="gap:8px">
          ${statusBadge}
          ${
            hasCloudBackend()
              ? `<button type="button" class="miniBtn" id="btnRefreshComments" title="刷新全站最新讨论">↻ 刷新</button>`
              : ''
          }
          <button type="button" class="miniBtn primary" id="btnToggleCourseComposer">${
            composerOpen ? '收起发帖' : '✏️ 发课程讨论'
          }</button>
        </div>
      </div>

      ${
        composerOpen
          ? `<div class="cmtComposer">
              <div class="cmtComposerTop between">
                <div class="cmtTagPicker" role="radiogroup" aria-label="讨论话题标签">
                  ${COURSE_TAGS.map(
                    (t) =>
                      `<button type="button" class="cmtTagBtn ${selectedPostTag === t.id ? 'on' : ''}" data-pick-tag="${esc(
                        t.id
                      )}">${esc(t.label)}</button>`
                  ).join('')}
                </div>
                <div class="cmtNickWrap">
                  <input type="text" id="cmtNickInput" maxlength="20" placeholder="填个昵称（不填则匿名）" value="${esc(
                    savedNick
                  )}">
                </div>
              </div>

              <textarea id="cmtBodyInput" rows="3" placeholder="分享这门课的复习节奏、老师给分情况、考纲避坑提醒；针对具体题目的口诀与思路，推荐直接在刷题解析区下方发布！"></textarea>

              <div class="cmtComposerFoot between">
                <div class="cmtQuickPrompts">
                  <span>快捷模板：</span>
                  <button type="button" class="cmtPromptChip" data-prompt="【给分与考勤】授课老师是___，平时分占比___，期末复习建议___">给分与考勤</button>
                  <button type="button" class="cmtPromptChip" data-prompt="【考前避坑】这门课复习大约需要___天，最容易丢分的章节是___">考前避坑</button>
                  <button type="button" class="cmtPromptChip" data-prompt="【复习答疑】请教一下___这一章的核心考法：">复习答疑</button>
                </div>
                <button type="button" class="primary cmtSubmitBtn" id="btnPostComment" ${submitting ? 'disabled' : ''}>${
                  submitting ? '发布中…' : '发布到全站'
                }</button>
              </div>
            </div>`
          : ''
      }

      <div class="cmtList">
        ${
          roots.length
            ? roots.map(renderPostCard).join('')
            : `<div class="cmtEmpty">
                <p><strong>${
                  scopeFilter === 'questions'
                    ? '本课还没有单题助记或题下讨论'
                    : '本课讨论动态暂空'
                }</strong></p>
                <p class="muted">刷题时在任意题目解析区下方写下的「巧记口诀 / 解题思路 / 避坑提醒」会自动汇总到这里，也可以点击右上角「发课程讨论」分享整体复习经验。</p>
              </div>`
        }
      </div>
    `;

    // Toggle composer
    container.querySelector('#btnToggleCourseComposer')?.addEventListener('click', () => {
      composerOpen = !composerOpen;
      render();
      if (composerOpen) container.querySelector('#cmtBodyInput')?.focus();
    });

    // Jump to question from aggregated card
    container.querySelectorAll('[data-jump-qid]').forEach((b) => {
      b.addEventListener('click', () => {
        const qid = b.dataset.jumpQid;
        if (qid && onJumpQuestion) onJumpQuestion(qid);
      });
    });

    // Tag picker
    container.querySelectorAll('[data-pick-tag]').forEach((b) => {
      b.addEventListener('click', () => {
        selectedPostTag = b.dataset.pickTag;
        render();
      });
    });

    // Quick prompt chips
    container.querySelectorAll('[data-prompt]').forEach((b) => {
      b.addEventListener('click', () => {
        const ta = container.querySelector('#cmtBodyInput');
        if (!ta) return;
        ta.value = b.dataset.prompt;
        ta.focus();
      });
    });

    const handleRefreshAndFlush = async (showToast = true) => {
      backendStatus = 'loading';
      render();
      const flushed = await flushOutbox(subjectId);
      const res = await fetchCloudComments(subjectId, { bypassHttpCache: true });
      if (isStale()) return;
      cloudItems = res.items;
      backendStatus = res.status;
      if (res.status === 'cloud') {
        syncCourseCache();
      }
      if (showToast) {
        if (res.status === 'cloud') {
          onNotify?.(
            flushed.uploaded.length
              ? `✓ 已同步 ${flushed.uploaded.length} 条本机暂存留言，共 ${res.items.length} 条全站讨论`
              : `✓ 已刷新，共 ${res.items.length} 条全站讨论`
          );
        } else {
          onNotify?.('⚠️ 无法连接全站讨论服务器，请检查网络或确认是否需要绑定自定义域名');
        }
      }
      render();
    };

    container.querySelector('#btnRefreshComments')?.addEventListener('click', () => handleRefreshAndFlush(true));
    container.querySelector('[data-retry-sync]')?.addEventListener('click', () => handleRefreshAndFlush(true));

    const submitNewComment = async () => {
      if (submitting) return;
      const ta = container.querySelector('#cmtBodyInput');
      const nickInput = container.querySelector('#cmtNickInput');
      const rawBody = (ta?.value || '').trim();
      if (!rawBody) {
        onNotify?.('请先输入讨论内容');
        ta?.focus();
        return;
      }
      const bodyChk = validateCommentBodyLocal(rawBody);
      if (!bodyChk.ok) {
        onNotify?.(bodyChk.error);
        ta?.focus();
        return;
      }
      const rawAuthor = (nickInput?.value || '').trim();
      const authorChk = validateCommentAuthorLocal(rawAuthor);
      if (!authorChk.ok) {
        onNotify?.(authorChk.error);
        nickInput?.focus();
        return;
      }
      const body = bodyChk.body;
      const author = authorChk.author;
      if (rawAuthor) safeSetItem(NICK_KEY, author);

      const draftPost = {
        id: `loc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        questionId: '',
        questionLabel: '',
        parentId: null,
        replyTo: '',
        author,
        tag: selectedPostTag,
        body,
        createdAt: new Date().toISOString(),
        baseLikes: 0,
        pendingUpload: true
      };

      if (hasCloudBackend()) {
        submitting = true;
        render();
        const res = await createCloudComment(subjectId, draftPost);
        if (isStale()) return;
        submitting = false;
        if (res?.error) {
          onNotify?.(res.error);
          render();
          return;
        }
        if (res?.item) {
          backendStatus = 'cloud';
          composerOpen = false;
          if (res.pending) {
            onNotify?.('✓ 讨论已提交，管理员审核通过后将公开展示！');
            render();
            return;
          }
          cloudItems.unshift(res.item);
          if (res.deleteToken) {
            const store = loadLocalStore(subjectId);
            store.tokens[res.item.id] = res.deleteToken;
            saveLocalStore(subjectId, store);
          }
          syncCourseCache();
          onNotify?.('✓ 讨论已发布到全站！');
          render();
          return;
        }
        backendStatus = 'offline';
      }

      const store = loadLocalStore(subjectId);
      store.outbox.unshift(draftPost);
      saveLocalStore(subjectId, store);
      composerOpen = false;
      onNotify?.('⚠️ 无法连接全站服务器：已暂存在本机（别人暂不可见），连上后可一键上传');
      render();
    };

    container.querySelector('#btnPostComment')?.addEventListener('click', submitNewComment);
    container.querySelector('#cmtBodyInput')?.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        submitNewComment();
      }
    });

    // Scope, sort & filter
    container.querySelectorAll('[data-scope]').forEach((b) => {
      b.addEventListener('click', () => {
        scopeFilter = b.dataset.scope;
        render();
      });
    });
    container.querySelectorAll('[data-sort]').forEach((b) => {
      b.addEventListener('click', () => {
        sortBy = b.dataset.sort;
        render();
      });
    });
    container.querySelector('#cmtTagFilter')?.addEventListener('change', (e) => {
      activeTag = e.target.value;
      render();
    });

    // Like buttons
    container.querySelectorAll('[data-like]').forEach((b) => {
      b.addEventListener('click', async () => {
        const id = b.dataset.like;
        const store = loadLocalStore(subjectId);
        const willLike = !store.likes[id];
        const delta = willLike ? 1 : -1;
        if (willLike) store.likes[id] = true;
        else delete store.likes[id];
        saveLocalStore(subjectId, store);

        const cloudTarget = cloudItems.find((x) => x.id === id);
        if (cloudTarget) {
          cloudTarget.baseLikes = Math.max(0, Number(cloudTarget.baseLikes || 0) + delta);
          render();
          const updated = await toggleCloudLike(id, delta);
          if (!isStale() && updated && typeof updated.likes === 'number') {
            cloudTarget.baseLikes = updated.likes;
            render();
          }
          return;
        }
        render();
      });
    });

    // Reply toggle & submit
    container.querySelectorAll('[data-reply-root]').forEach((b) => {
      b.addEventListener('click', () => {
        const rootId = b.dataset.replyRoot;
        const author = b.dataset.replyAuthor || '同学';
        if (replyingTarget?.rootId === rootId && replyingTarget?.author === author) replyingTarget = null;
        else replyingTarget = { rootId, author };
        render();
        if (replyingTarget) container.querySelector(`#replyInput-${CSS.escape(rootId)}`)?.focus();
      });
    });

    container.querySelectorAll('[data-reply-cancel]').forEach((b) => {
      b.addEventListener('click', () => {
        replyingTarget = null;
        render();
      });
    });

    const handleReplySubmit = async (rootId) => {
      if (submitting) return;
      const ta = container.querySelector(`#replyInput-${CSS.escape(rootId)}`);
      const rawBody = (ta?.value || '').trim();
      if (!rawBody) {
        onNotify?.('请输入回复内容');
        ta?.focus();
        return;
      }
      const bodyChk = validateCommentBodyLocal(rawBody);
      if (!bodyChk.ok) {
        onNotify?.(bodyChk.error);
        ta?.focus();
        return;
      }
      const rawAuthor = (container.querySelector('#cmtNickInput')?.value || localStorage.getItem(NICK_KEY) || '').trim();
      const authorChk = validateCommentAuthorLocal(rawAuthor);
      if (!authorChk.ok) {
        onNotify?.(authorChk.error);
        return;
      }
      const body = bodyChk.body;
      const author = authorChk.author;
      const parentObj = cloudItems.find((x) => x.id === rootId);
      const draftReply = {
        id: `loc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        questionId: parentObj?.questionId || '',
        questionLabel: parentObj?.questionLabel || '',
        parentId: rootId,
        replyTo: replyingTarget?.author || '',
        author,
        tag: '回复',
        body,
        createdAt: new Date().toISOString(),
        baseLikes: 0,
        pendingUpload: true
      };

      if (hasCloudBackend() && parentObj) {
        submitting = true;
        render();
        const res = await createCloudComment(subjectId, draftReply);
        if (isStale()) return;
        submitting = false;
        if (res?.error) {
          onNotify?.(res.error);
          render();
          return;
        }
        if (res?.item) {
          replyingTarget = null;
          if (res.pending) {
            onNotify?.('✓ 回复已提交，管理员审核通过后将公开展示！');
            render();
            return;
          }
          cloudItems.push(res.item);
          if (res.deleteToken) {
            const store = loadLocalStore(subjectId);
            store.tokens[res.item.id] = res.deleteToken;
            saveLocalStore(subjectId, store);
          }
          onNotify?.('✓ 回复已发布到全站！');
          render();
          return;
        }
        backendStatus = 'offline';
      }

      const store = loadLocalStore(subjectId);
      store.outbox.push(draftReply);
      saveLocalStore(subjectId, store);
      replyingTarget = null;
      onNotify?.('⚠️ 无法连接全站服务器：回复仅暂存在本机，连上后可一键上传');
      render();
    };

    container.querySelectorAll('[data-reply-submit]').forEach((b) => {
      b.addEventListener('click', () => handleReplySubmit(b.dataset.replySubmit));
    });
    if (replyingTarget) {
      const targetRootId = replyingTarget.rootId;
      container.querySelector(`#replyInput-${CSS.escape(targetRootId)}`)?.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault();
          handleReplySubmit(targetRootId);
        }
      });
    }

    // Delete post
    container.querySelectorAll('[data-del-post]').forEach((b) => {
      b.addEventListener('click', async () => {
        const id = b.dataset.delPost;
        const store = loadLocalStore(subjectId);
        const token = store.tokens[id];
        const isCloud = cloudItems.some((x) => x.id === id);

        if (isCloud && token) {
          const ok = await deleteCloudComment(id, token);
          if (!ok) {
            onNotify?.('删除失败，请稍后重试');
            return;
          }
          cloudItems = cloudItems.filter((x) => x.id !== id && x.parentId !== id);
          delete store.tokens[id];
          delete store.likes[id];
          saveLocalStore(subjectId, store);
          syncCourseCache();
          onNotify?.('已从全站删除该条讨论');
          render();
          return;
        }

        store.outbox = store.outbox.filter((x) => x.id !== id && x.parentId !== id);
        delete store.likes[id];
        saveLocalStore(subjectId, store);
        onNotify?.('已删除该条本机暂存留言');
        render();
      });
    });
  }

  render();

  if (hasCloudBackend()) {
    fetchCloudComments(subjectId).then(async (res) => {
      if (isStale()) return;
      if (res.status === 'cloud' || !hasCourseCache) {
        cloudItems = res.items;
        backendStatus = res.status;
      }
      if (res.status === 'cloud') {
        const flushed = await flushOutbox(subjectId);
        if (isStale()) return;
        if (flushed.uploaded.length) {
          cloudItems = [...flushed.uploaded, ...cloudItems];
          onNotify?.(`✓ 已自动将 ${flushed.uploaded.length} 条离线留言同步到全站`);
        }
        syncCourseCache();
      }
      render();
    });
  }
}
