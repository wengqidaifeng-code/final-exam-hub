import { COMMENTS_CONFIG } from '../subjects/registry.js';
import { esc } from './render.js';

const STORAGE_PREFIX = 'feh-comments-v1:';
const NICK_KEY = 'feh-comment-nickname';

const TAGS = [
  { id: '经验分享', label: '经验分享', cls: 'tagExp' },
  { id: '老师评价', label: '老师评价', cls: 'tagTeacher' },
  { id: '复习答疑', label: '复习答疑', cls: 'tagQa' },
  { id: '题库勘误', label: '题库勘误', cls: 'tagFix' }
];

function loadLocalStore(subjectId) {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + subjectId);
    if (!raw) return { posts: [], likes: {}, tokens: {} };
    const parsed = JSON.parse(raw);
    return {
      posts: Array.isArray(parsed.posts) ? parsed.posts : [],
      likes: parsed.likes && typeof parsed.likes === 'object' ? parsed.likes : {},
      tokens: parsed.tokens && typeof parsed.tokens === 'object' ? parsed.tokens : {}
    };
  } catch {
    return { posts: [], likes: {}, tokens: {} };
  }
}

function saveLocalStore(subjectId, store) {
  try {
    localStorage.setItem(STORAGE_PREFIX + subjectId, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

function hasCloudBackend() {
  return Boolean(COMMENTS_CONFIG?.endpoint && COMMENTS_CONFIG.provider !== 'local');
}

function buildCloudHeaders(extra = {}) {
  const headers = { 'Content-Type': 'application/json', ...extra };
  if (COMMENTS_CONFIG?.provider === 'supabase' && COMMENTS_CONFIG.anonKey) {
    headers.apikey = COMMENTS_CONFIG.anonKey;
    headers.Authorization = `Bearer ${COMMENTS_CONFIG.anonKey}`;
  }
  return headers;
}

async function fetchCloudComments(subjectId) {
  if (!hasCloudBackend()) return { items: [], status: 'local' };
  const base = COMMENTS_CONFIG.endpoint.replace(/\/+$/, '');
  try {
    let url = `${base}/comments?subject_id=${encodeURIComponent(subjectId)}`;
    if (COMMENTS_CONFIG.provider === 'supabase') {
      url = `${base}/rest/v1/course_comments?subject_id=eq.${encodeURIComponent(subjectId)}&order=created_at.desc`;
    }
    const res = await fetch(url, { headers: buildCloudHeaders() });
    if (!res.ok) return { items: [], status: 'offline' };
    const rows = await res.json();
    const items = (Array.isArray(rows) ? rows : []).map((r) => ({
      id: String(r.id),
      parentId: r.parent_id ? String(r.parent_id) : null,
      replyTo: r.reply_to || '',
      author: r.author || '匿名同学',
      tag: r.tag || '经验分享',
      body: String(r.body || ''),
      createdAt: r.created_at || new Date().toISOString(),
      baseLikes: Number(r.likes || 0),
      pinned: Boolean(r.pinned),
      source: 'cloud'
    }));
    return { items, status: 'cloud' };
  } catch {
    return { items: [], status: 'offline' };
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
        parent_id: post.parentId || null,
        reply_to: post.replyTo || '',
        author: post.author,
        tag: post.tag,
        body: post.body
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
      item: {
        id: String(row.id),
        parentId: row.parent_id ? String(row.parent_id) : null,
        replyTo: row.reply_to || '',
        author: row.author || post.author,
        tag: row.tag || post.tag,
        body: String(row.body || post.body),
        createdAt: row.created_at || post.createdAt,
        baseLikes: Number(row.likes || 0),
        pinned: Boolean(row.pinned),
        source: 'cloud'
      },
      pending: Boolean(row.pending || row.status === 'pending'),
      deleteToken: row.delete_token || ''
    };
  } catch {
    return null;
  }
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

/**
 * Mount a pure in-page course discussion board (zero GitHub account / zero external redirects).
 * Backed by Cloudflare Workers + D1 when `COMMENTS_CONFIG.endpoint` is set,
 * with seamless offline local fallback.
 */
export function mountCourseComments(container, { meta, onNotify }) {
  if (!container || !meta) return;

  const subjectId = meta.id;
  let sortBy = 'hot'; // 'hot' | 'latest'
  let activeTag = 'all';
  let selectedPostTag = '经验分享';
  let replyingTarget = null; // { rootId, author }
  let cloudItems = [];
  let backendStatus = hasCloudBackend() ? 'loading' : 'local';
  let submitting = false;

  function getMergedTree() {
    const store = loadLocalStore(subjectId);
    const cloudIdSet = new Set(cloudItems.map((x) => x.id));
    const localOnly = store.posts
      .filter((p) => !cloudIdSet.has(p.id))
      .map((p) => ({ ...p, source: 'local', baseLikes: p.baseLikes || 0 }));
    const all = [...cloudItems, ...localOnly];

    // Cloud items already include synced likes on refresh; for local optimistic toggle, compute count cleanly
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

    const filtered = activeTag === 'all' ? roots : roots.filter((r) => r.tag === activeTag);
    filtered.sort((a, b) => {
      if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
      if (sortBy === 'hot') {
        const diff = likeCount(b) - likeCount(a);
        if (diff !== 0) return diff;
      }
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    return { roots: filtered, totalCount: all.length, replyMap, likeCount, isLiked, canDelete };
  }

  function render() {
    const savedNick = localStorage.getItem(NICK_KEY) || '';
    const { roots, totalCount, replyMap, likeCount, isLiked, canDelete } = getMergedTree();

    const statusBadge =
      backendStatus === 'cloud'
        ? `<span class="cmtSyncBadge ok">☁ 全站实时互通 · 免登录直发</span>`
        : backendStatus === 'loading'
          ? `<span class="cmtSyncBadge">正在连接全站讨论区…</span>`
          : backendStatus === 'offline'
            ? `<span class="cmtSyncBadge warn">当前离线 · 评论暂存本机</span>`
            : `<span class="cmtSyncBadge">免登录页内直发</span>`;

    const renderReplyItem = (r, rootId) => `
      <div class="cmtReplyItem">
        <div class="cmtAvatar sm">${esc(initials(r.author))}</div>
        <div class="cmtReplyBody">
          <div class="cmtMetaRow">
            <strong>${esc(r.author)}</strong>
            ${r.replyTo ? `<span class="cmtReplyTo">回复 @${esc(r.replyTo)}</span>` : ''}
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
      const tagMeta = TAGS.find((t) => t.id === p.tag) || TAGS[0];
      const isReplying = replyingTarget?.rootId === p.id;
      return `
        <article class="cmtCard ${p.pinned ? 'isPinned' : ''}">
          <div class="cmtAvatar">${esc(initials(p.author))}</div>
          <div class="cmtMain">
            <div class="cmtCardHead between">
              <div class="cmtMetaRow">
                <strong>${esc(p.author)}</strong>
                ${p.pinned ? '<span class="pill gold" style="font-size:11px;padding:1px 7px">📌 置顶</span>' : ''}
                <span class="cmtTag ${tagMeta.cls}">${esc(tagMeta.label)}</span>
                <small>${esc(formatTime(p.createdAt))}</small>
              </div>
            </div>
            <div class="cmtText">${esc(p.body)}</div>
            <div class="cmtActionRow">
              <button type="button" class="cmtActBtn ${isLiked(p) ? 'liked' : ''}" data-like="${esc(p.id)}">
                <span>${isLiked(p) ? '♥' : '♡'}</span> <span>${likeCount(p) || '点赞'}</span>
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
      <div class="cmtComposer">
        <div class="cmtComposerTop between">
          <div class="cmtTagPicker" role="radiogroup" aria-label="评论话题标签">
            ${TAGS.map(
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

        <textarea id="cmtBodyInput" rows="3" placeholder="无需注册登录，直接分享这门课的复习经验、老师给分情况、真题疑问或避坑提醒..."></textarea>

        <div class="cmtComposerFoot between">
          <div class="cmtQuickPrompts">
            <span>快捷模板：</span>
            <button type="button" class="cmtPromptChip" data-prompt="【给分与考勤】授课老师是___，平时分占比___，期末复习建议___">给分与考勤</button>
            <button type="button" class="cmtPromptChip" data-prompt="【考前避坑】这门课复习大约需要___天，最容易丢分的章节是___">考前避坑</button>
            <button type="button" class="cmtPromptChip" data-prompt="【题目答疑】请教一下___这题的思路：">题目答疑</button>
          </div>
          <button type="button" class="primary cmtSubmitBtn" id="btnPostComment" ${submitting ? 'disabled' : ''}>${
            submitting ? '发布中…' : '发布评论'
          }</button>
        </div>
      </div>

      <div class="cmtToolbar between">
        <div class="row">
          <div class="segTabs compact">
            <button type="button" class="${sortBy === 'hot' ? 'on' : ''}" data-sort="hot">最热</button>
            <button type="button" class="${sortBy === 'latest' ? 'on' : ''}" data-sort="latest">最新</button>
          </div>
          <select id="cmtTagFilter" class="cmtFilterSelect" aria-label="按标签筛选评论">
            <option value="all" ${activeTag === 'all' ? 'selected' : ''}>全部话题 (${totalCount})</option>
            ${TAGS.map(
              (t) => `<option value="${esc(t.id)}" ${activeTag === t.id ? 'selected' : ''}>${esc(t.label)}</option>`
            ).join('')}
          </select>
        </div>
        <div class="row">
          ${statusBadge}
          ${
            hasCloudBackend()
              ? `<button type="button" class="miniBtn" id="btnRefreshComments" title="刷新全站最新评论">↻ 刷新</button>`
              : ''
          }
        </div>
      </div>

      <div class="cmtList">
        ${
          roots.length
            ? roots.map(renderPostCard).join('')
            : `<div class="cmtEmpty">
                <p><strong>还没有同学在这里留言</strong></p>
                <p class="muted">无需注册账号，直接在上方写下你的「${esc(meta.shortName)}」复习心得、老师评价或提问，全站同学都可以实时看到并点赞回复！</p>
              </div>`
        }
      </div>
    `;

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

    const submitNewComment = async () => {
      if (submitting) return;
      const ta = container.querySelector('#cmtBodyInput');
      const nickInput = container.querySelector('#cmtNickInput');
      const body = (ta?.value || '').trim();
      if (!body) {
        onNotify?.('请先输入评论内容');
        ta?.focus();
        return;
      }
      const author = (nickInput?.value || '').trim() || '匿名同学';
      if (nickInput?.value?.trim()) {
        localStorage.setItem(NICK_KEY, author);
      }

      const draftPost = {
        id: `loc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        parentId: null,
        replyTo: '',
        author,
        tag: selectedPostTag,
        body,
        createdAt: new Date().toISOString(),
        baseLikes: 0
      };

      if (hasCloudBackend()) {
        submitting = true;
        render();
        const res = await createCloudComment(subjectId, draftPost);
        submitting = false;
        if (res?.error) {
          onNotify?.(res.error);
          render();
          return;
        }
        if (res?.item) {
          backendStatus = 'cloud';
          if (res.pending) {
            onNotify?.('✓ 评论已提交，管理员审核通过后将公开展示！');
            render();
            return;
          }
          cloudItems.unshift(res.item);
          if (res.deleteToken) {
            const store = loadLocalStore(subjectId);
            store.tokens[res.item.id] = res.deleteToken;
            saveLocalStore(subjectId, store);
          }
          onNotify?.('评论已发布到全站！');
          render();
          return;
        }
        backendStatus = 'offline';
      }

      const store = loadLocalStore(subjectId);
      store.posts.unshift(draftPost);
      saveLocalStore(subjectId, store);
      onNotify?.(hasCloudBackend() ? '当前离线，已暂存至本机' : '评论已发布！');
      render();
    };

    container.querySelector('#btnPostComment')?.addEventListener('click', submitNewComment);
    container.querySelector('#cmtBodyInput')?.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        submitNewComment();
      }
    });

    // Sort & filter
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

    container.querySelector('#btnRefreshComments')?.addEventListener('click', async () => {
      backendStatus = 'loading';
      render();
      const res = await fetchCloudComments(subjectId);
      cloudItems = res.items;
      backendStatus = res.status;
      onNotify?.(res.status === 'cloud' ? `已刷新，共 ${res.items.length} 条全站评论` : '网络暂不可用，已展示本地评论');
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
          if (updated && typeof updated.likes === 'number') {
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
        if (replyingTarget?.rootId === rootId && replyingTarget?.author === author) {
          replyingTarget = null;
        } else {
          replyingTarget = { rootId, author };
        }
        render();
        if (replyingTarget) {
          container.querySelector(`#replyInput-${CSS.escape(rootId)}`)?.focus();
        }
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
      const body = (ta?.value || '').trim();
      if (!body) {
        onNotify?.('请输入回复内容');
        ta?.focus();
        return;
      }
      const author =
        (container.querySelector('#cmtNickInput')?.value || localStorage.getItem(NICK_KEY) || '').trim() ||
        '匿名同学';
      const replyTo = replyingTarget?.author || '';
      const draftReply = {
        id: `loc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        parentId: rootId,
        replyTo,
        author,
        tag: '回复',
        body,
        createdAt: new Date().toISOString(),
        baseLikes: 0
      };

      const parentIsCloud = cloudItems.some((x) => x.id === rootId);
      if (hasCloudBackend() && parentIsCloud) {
        submitting = true;
        render();
        const res = await createCloudComment(subjectId, draftReply);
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
          onNotify?.('回复已发布到全站！');
          render();
          return;
        }
      }

      const store = loadLocalStore(subjectId);
      store.posts.push(draftReply);
      saveLocalStore(subjectId, store);
      replyingTarget = null;
      onNotify?.('回复已发送！');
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

    // Delete post (cloud via delete_token or local)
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
          onNotify?.('已从全站删除该条评论');
          render();
          return;
        }

        store.posts = store.posts.filter((x) => x.id !== id && x.parentId !== id);
        delete store.likes[id];
        saveLocalStore(subjectId, store);
        onNotify?.('已删除该条评论');
        render();
      });
    });
  }

  render();

  if (hasCloudBackend()) {
    fetchCloudComments(subjectId).then((res) => {
      cloudItems = res.items;
      backendStatus = res.status;
      render();
    });
  }
}
