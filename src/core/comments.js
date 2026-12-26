import { REPO_CONFIG } from '../subjects/registry.js';
import { esc } from './render.js';
import { mountGiscus } from './giscus.js';

const STORAGE_PREFIX = 'feh-comments-v1:';
const NICK_KEY = 'feh-comment-nickname';
const CACHE_PREFIX = 'feh-gh-comments-cache:';
const CACHE_TTL_MS = 5 * 60 * 1000;

const TAGS = [
  { id: '经验分享', label: '经验分享', cls: 'tagExp' },
  { id: '老师评价', label: '老师评价', cls: 'tagTeacher' },
  { id: '复习答疑', label: '复习答疑', cls: 'tagQa' },
  { id: '题库勘误', label: '题库勘误', cls: 'tagFix' }
];

function loadLocalStore(subjectId) {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + subjectId);
    if (!raw) return { posts: [], likes: {} };
    const parsed = JSON.parse(raw);
    return {
      posts: Array.isArray(parsed.posts) ? parsed.posts : [],
      likes: parsed.likes && typeof parsed.likes === 'object' ? parsed.likes : {}
    };
  } catch {
    return { posts: [], likes: {} };
  }
}

function saveLocalStore(subjectId, store) {
  try {
    localStorage.setItem(STORAGE_PREFIX + subjectId, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

function parseRemoteComment(item) {
  const rawBody = String(item.body || '').trim();
  let tag = '经验分享';
  let body = rawBody;
  let parentId = null;

  const tagMatch = body.match(/^\[([^\]]{2,8})\]\s*/);
  if (tagMatch && TAGS.some((t) => t.id === tagMatch[1])) {
    tag = tagMatch[1];
    body = body.slice(tagMatch[0].length);
  }

  const replyMatch = body.match(/^>\s*回复\s*@([^\s#]+)\s*\(#([\w-]+)\)\s*\n+/);
  if (replyMatch) {
    parentId = replyMatch[2];
    body = body.slice(replyMatch[0].length);
  }

  const reactions = item.reactions || {};
  const remoteLikes =
    (reactions['+1'] || 0) + (reactions.heart || 0) + (reactions.hooray || 0);

  return {
    id: `gh-${item.id}`,
    parentId,
    source: 'github',
    author: item.user?.login || 'GitHub 同学',
    avatar: item.user?.avatar_url || '',
    authorUrl: item.user?.html_url || '',
    htmlUrl: item.html_url || '',
    tag,
    body,
    createdAt: item.created_at || new Date().toISOString(),
    baseLikes: remoteLikes
  };
}

async function fetchRemoteComments(issueNumber, force = false) {
  if (!issueNumber) return { items: [], status: 'local-only' };
  const cacheKey = `${CACHE_PREFIX}${issueNumber}`;
  if (!force) {
    try {
      const cached = JSON.parse(sessionStorage.getItem(cacheKey) || 'null');
      if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
        return { items: cached.items, status: 'synced' };
      }
    } catch {
      // ignore
    }
  }

  const url = `https://api.github.com/repos/${REPO_CONFIG.owner}/${REPO_CONFIG.name}/issues/${issueNumber}/comments?per_page=100`;
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/vnd.github+json' }
    });
    if (!res.ok) {
      return { items: [], status: res.status === 403 ? 'rate-limited' : 'offline' };
    }
    const data = await res.json();
    const items = Array.isArray(data) ? data.map(parseRemoteComment) : [];
    try {
      sessionStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), items }));
    } catch {
      // ignore
    }
    return { items, status: 'synced' };
  } catch {
    return { items: [], status: 'offline' };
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

function buildGithubIssueCommentUrl(issueNumber) {
  if (issueNumber) {
    return `${REPO_CONFIG.url}/issues/${issueNumber}#new_comment_field`;
  }
  return `${REPO_CONFIG.url}/discussions`;
}

/**
 * Mount a full-featured interactive course discussion section:
 * - Immediate posting, likes, threaded replies, topic tags & hot/latest sort
 * - Live read sync with the course's public GitHub Issue thread (zero-auth)
 * - One-click sync/publish to GitHub public thread + optional Giscus mode toggle
 */
export function mountCourseComments(container, { meta, onNotify }) {
  if (!container || !meta) return;

  const subjectId = meta.id;
  const issueNumber = meta.commentIssue || null;
  const issueUrl = buildGithubIssueCommentUrl(issueNumber);

  let mode = 'native'; // 'native' | 'giscus'
  let sortBy = 'hot'; // 'hot' | 'latest'
  let activeTag = 'all';
  let selectedPostTag = '经验分享';
  let replyingToId = null;
  let remoteItems = [];
  let syncStatus = issueNumber ? 'loading' : 'local-only';

  function getMergedTree() {
    const store = loadLocalStore(subjectId);
    const all = [
      ...remoteItems,
      ...store.posts.map((p) => ({ ...p, source: 'local', baseLikes: p.baseLikes || 0 }))
    ];

    const likeCount = (item) => (item.baseLikes || 0) + (store.likes[item.id] ? 1 : 0);
    const isLiked = (item) => Boolean(store.likes[item.id]);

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
      if (sortBy === 'hot') {
        const diff = likeCount(b) - likeCount(a);
        if (diff !== 0) return diff;
      }
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    return { roots: filtered, totalCount: all.length, replyMap, likeCount, isLiked };
  }

  function render() {
    const savedNick = localStorage.getItem(NICK_KEY) || '';
    const { roots, totalCount, replyMap, likeCount, isLiked } = getMergedTree();

    const statusBadge =
      syncStatus === 'synced'
        ? `<span class="cmtSyncBadge ok">☁ 已连接全站讨论（#${issueNumber}）</span>`
        : syncStatus === 'loading'
          ? `<span class="cmtSyncBadge">正在同步全站评论...</span>`
          : `<span class="cmtSyncBadge warn">本地互动模式（可一键同步至全站）</span>`;

    if (mode === 'giscus') {
      container.innerHTML = `
        <div class="cmtModeBar between">
          <div class="row">
            <span class="cmtSyncBadge ok">GitHub Discussions 实时版（Giscus）</span>
            <small>需登录 GitHub 账号；若提示未安装应用请切回自习室讨论区或前往安装 Giscus App</small>
          </div>
          <div class="row">
            <a class="miniLinkBtn" href="https://github.com/apps/giscus" target="_blank" rel="noopener noreferrer">授权 Giscus App ↗</a>
            <button type="button" class="miniBtn" id="btnSwitchToNative">← 切回自习室讨论区</button>
          </div>
        </div>
        <div id="giscusInnerHost" class="giscusHost"></div>
      `;
      container.querySelector('#btnSwitchToNative')?.addEventListener('click', () => {
        mode = 'native';
        render();
      });
      mountGiscus(container.querySelector('#giscusInnerHost'), {
        term: `subject:${subjectId}`,
        theme: 'light'
      });
      return;
    }

    const renderReplyItem = (r) => `
      <div class="cmtReplyItem">
        <div class="cmtAvatar sm">${
          r.avatar ? `<img src="${esc(r.avatar)}" alt="">` : esc(initials(r.author))
        }</div>
        <div class="cmtReplyBody">
          <div class="cmtMetaRow">
            <strong>${esc(r.author)}</strong>
            ${r.source === 'github' ? '<span class="cmtOriginPill">全站</span>' : '<span class="cmtOriginPill local">本机</span>'}
            <small>${esc(formatTime(r.createdAt))}</small>
          </div>
          <div class="cmtText">${esc(r.body)}</div>
          <div class="cmtActionRow">
            <button type="button" class="cmtActBtn ${isLiked(r) ? 'liked' : ''}" data-like="${esc(r.id)}">
              <span>${isLiked(r) ? '♥' : '♡'}</span> <span>${likeCount(r) || '赞'}</span>
            </button>
            ${
              r.source === 'local'
                ? `<button type="button" class="cmtActBtn" data-sync-post="${esc(r.id)}">同步全站 ↗</button>
                   <button type="button" class="cmtActBtn danger" data-del-post="${esc(r.id)}">删除</button>`
                : ''
            }
          </div>
        </div>
      </div>
    `;

    const renderPostCard = (p) => {
      const replies = replyMap.get(p.id) || [];
      const tagMeta = TAGS.find((t) => t.id === p.tag) || TAGS[0];
      const isReplying = replyingToId === p.id;
      return `
        <article class="cmtCard">
          <div class="cmtAvatar">${
            p.avatar ? `<img src="${esc(p.avatar)}" alt="">` : esc(initials(p.author))
          }</div>
          <div class="cmtMain">
            <div class="cmtCardHead between">
              <div class="cmtMetaRow">
                <strong>${esc(p.author)}</strong>
                <span class="cmtTag ${tagMeta.cls}">${esc(tagMeta.label)}</span>
                ${
                  p.source === 'github'
                    ? '<span class="cmtOriginPill">全站公开</span>'
                    : '<span class="cmtOriginPill local">本机发布</span>'
                }
                <small>${esc(formatTime(p.createdAt))}</small>
              </div>
            </div>
            <div class="cmtText">${esc(p.body)}</div>
            <div class="cmtActionRow">
              <button type="button" class="cmtActBtn ${isLiked(p) ? 'liked' : ''}" data-like="${esc(p.id)}">
                <span>${isLiked(p) ? '♥' : '♡'}</span> <span>${likeCount(p) || '点赞'}</span>
              </button>
              <button type="button" class="cmtActBtn ${isReplying ? 'active' : ''}" data-reply-toggle="${esc(p.id)}">
                💬 回复${replies.length ? ` (${replies.length})` : ''}
              </button>
              ${
                p.source === 'local'
                  ? `<button type="button" class="cmtActBtn" data-sync-post="${esc(p.id)}">☁ 同步到全站 ↗</button>
                     <button type="button" class="cmtActBtn danger" data-del-post="${esc(p.id)}">删除</button>`
                  : p.htmlUrl
                    ? `<a class="cmtActLink" href="${esc(p.htmlUrl)}" target="_blank" rel="noopener noreferrer">在 GitHub 查看 ↗</a>`
                    : ''
              }
            </div>

            ${
              isReplying
                ? `<div class="cmtReplyBox">
                    <textarea id="replyInput-${esc(p.id)}" rows="2" placeholder="回复 @${esc(p.author)} ..."></textarea>
                    <div class="between" style="margin-top:8px">
                      <small>支持 Ctrl+Enter 快捷发送</small>
                      <div class="row">
                        <button type="button" class="miniBtn" data-reply-cancel="1">取消</button>
                        <button type="button" class="miniBtn primary" data-reply-submit="${esc(p.id)}">发送回复</button>
                      </div>
                    </div>
                  </div>`
                : ''
            }

            ${replies.length ? `<div class="cmtReplyList">${replies.map(renderReplyItem).join('')}</div>` : ''}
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
            <input type="text" id="cmtNickInput" maxlength="20" placeholder="你的昵称（可选）" value="${esc(savedNick)}">
          </div>
        </div>

        <textarea id="cmtBodyInput" rows="3" placeholder="聊聊这门课的复习经验、老师给分情况、哪道真题有坑，或者向学长学姐提问..."></textarea>

        <div class="cmtComposerFoot between">
          <div class="cmtQuickPrompts">
            <span>快捷话题：</span>
            <button type="button" class="cmtPromptChip" data-prompt="【给分与考勤】授课老师是___，平时分占比___，期末复习建议___">给分与考勤</button>
            <button type="button" class="cmtPromptChip" data-prompt="【考前避坑】这门课复习大约需要___天，最容易丢分的章节是___">考前避坑</button>
            <button type="button" class="cmtPromptChip" data-prompt="【题目答疑】请教一下___这题的思路：">题目答疑</button>
          </div>
          <div class="row">
            <button type="button" class="miniBtn" id="btnPostAndSync" title="发布到本地并复制内容前往全站公开帖">发布并同步全站 ↗</button>
            <button type="button" class="primary cmtSubmitBtn" id="btnPostLocal">发布评论</button>
          </div>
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
            issueNumber
              ? `<button type="button" class="miniBtn" id="btnRefreshComments" title="拉取最新全站评论">↻ 刷新</button>`
              : ''
          }
          <button type="button" class="miniBtn" id="btnSwitchToGiscus" title="切换 GitHub Discussions 实时版">Giscus 实时版</button>
        </div>
      </div>

      <div class="cmtList">
        ${
          roots.length
            ? roots.map(renderPostCard).join('')
            : `<div class="cmtEmpty">
                <p><strong>还没有同学在这里发言</strong></p>
                <p class="muted">写下你的第一条「${esc(meta.shortName)}」学习笔记、老师评价或提问，可以直接点赞、盖楼回复，也能一键同步到全站公开讨论帖让下一届同学看到。</p>
                <a class="miniLinkBtn" href="${esc(issueUrl)}" target="_blank" rel="noopener noreferrer">前往全站公开讨论帖 #${issueNumber || ''} ↗</a>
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

    const submitNewComment = async (alsoSyncGithub = false) => {
      const ta = container.querySelector('#cmtBodyInput');
      const nickInput = container.querySelector('#cmtNickInput');
      const body = (ta?.value || '').trim();
      if (!body) {
        onNotify?.('请先输入评论内容');
        ta?.focus();
        return;
      }
      const author = (nickInput?.value || '').trim() || '自习室同学';
      if (nickInput?.value?.trim()) {
        localStorage.setItem(NICK_KEY, author);
      }

      const store = loadLocalStore(subjectId);
      const newPost = {
        id: `loc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        parentId: null,
        author,
        tag: selectedPostTag,
        body,
        createdAt: new Date().toISOString(),
        baseLikes: 0
      };
      store.posts.unshift(newPost);
      saveLocalStore(subjectId, store);

      if (alsoSyncGithub) {
        const formatted = `[${selectedPostTag}] ${body}`;
        try {
          await navigator.clipboard.writeText(formatted);
          onNotify?.('已发布并复制内容，正在打开全站公开讨论帖粘贴提交！');
        } catch {
          onNotify?.('已发布！请在新窗口粘贴提交到全站公开区');
        }
        window.open(issueUrl, '_blank', 'noopener,noreferrer');
      } else {
        onNotify?.('评论已发布！');
      }
      render();
    };

    container.querySelector('#btnPostLocal')?.addEventListener('click', () => submitNewComment(false));
    container.querySelector('#btnPostAndSync')?.addEventListener('click', () => submitNewComment(true));
    container.querySelector('#cmtBodyInput')?.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        submitNewComment(false);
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

    // Refresh & Giscus toggle
    container.querySelector('#btnRefreshComments')?.addEventListener('click', async () => {
      syncStatus = 'loading';
      render();
      const res = await fetchRemoteComments(issueNumber, true);
      remoteItems = res.items;
      syncStatus = res.status;
      onNotify?.(res.status === 'synced' ? `已刷新，共同步 ${res.items.length} 条全站评论` : '暂无法连接 GitHub，已保留本地评论');
      render();
    });
    container.querySelector('#btnSwitchToGiscus')?.addEventListener('click', () => {
      mode = 'giscus';
      render();
    });

    // Like buttons
    container.querySelectorAll('[data-like]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.like;
        const store = loadLocalStore(subjectId);
        if (store.likes[id]) delete store.likes[id];
        else store.likes[id] = true;
        saveLocalStore(subjectId, store);
        render();
      });
    });

    // Reply toggle & submit
    container.querySelectorAll('[data-reply-toggle]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.replyToggle;
        replyingToId = replyingToId === id ? null : id;
        render();
        if (replyingToId) {
          container.querySelector(`#replyInput-${CSS.escape(replyingToId)}`)?.focus();
        }
      });
    });
    container.querySelectorAll('[data-reply-cancel]').forEach((b) => {
      b.addEventListener('click', () => {
        replyingToId = null;
        render();
      });
    });

    const handleReplySubmit = (parentId) => {
      const ta = container.querySelector(`#replyInput-${CSS.escape(parentId)}`);
      const body = (ta?.value || '').trim();
      if (!body) {
        onNotify?.('请输入回复内容');
        ta?.focus();
        return;
      }
      const author = (container.querySelector('#cmtNickInput')?.value || localStorage.getItem(NICK_KEY) || '').trim() || '自习室同学';
      const store = loadLocalStore(subjectId);
      store.posts.push({
        id: `loc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        parentId,
        author,
        tag: '回复',
        body,
        createdAt: new Date().toISOString(),
        baseLikes: 0
      });
      saveLocalStore(subjectId, store);
      replyingToId = null;
      onNotify?.('回复已发送！');
      render();
    };

    container.querySelectorAll('[data-reply-submit]').forEach((b) => {
      b.addEventListener('click', () => handleReplySubmit(b.dataset.replySubmit));
    });
    if (replyingToId) {
      container.querySelector(`#replyInput-${CSS.escape(replyingToId)}`)?.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault();
          handleReplySubmit(replyingToId);
        }
      });
    }

    // Sync single local post to GitHub Issue
    container.querySelectorAll('[data-sync-post]').forEach((b) => {
      b.addEventListener('click', async () => {
        const id = b.dataset.syncPost;
        const store = loadLocalStore(subjectId);
        const item = store.posts.find((x) => x.id === id);
        if (!item) return;
        const parent = item.parentId
          ? [...remoteItems, ...store.posts].find((x) => x.id === item.parentId)
          : null;
        const text = parent
          ? `> 回复 @${parent.author} (#${parent.id})\n\n${item.body}`
          : `[${item.tag || '经验分享'}] ${item.body}`;
        try {
          await navigator.clipboard.writeText(text);
          onNotify?.('已复制评论格式，请在新打开的全站讨论帖中粘贴提交！');
        } catch {
          onNotify?.('正在打开全站讨论帖，请粘贴提交！');
        }
        window.open(issueUrl, '_blank', 'noopener,noreferrer');
      });
    });

    // Delete local post
    container.querySelectorAll('[data-del-post]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.delPost;
        const store = loadLocalStore(subjectId);
        store.posts = store.posts.filter((x) => x.id !== id && x.parentId !== id);
        saveLocalStore(subjectId, store);
        onNotify?.('已删除该条本地评论');
        render();
      });
    });
  }

  render();

  if (issueNumber) {
    fetchRemoteComments(issueNumber).then((res) => {
      remoteItems = res.items;
      syncStatus = res.status;
      if (mode === 'native') render();
    });
  }
}
