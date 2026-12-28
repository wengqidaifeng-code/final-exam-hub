import { esc } from '../core/render.js';
import { SUBJECTS, getSubjectMeta } from '../subjects/registry.js';
import {
  adminApi,
  getStoredAdminToken,
  setStoredAdminToken,
  invalidateWikiOverrideCache
} from '../core/cloudApi.js';

function subjectName(sid) {
  if (!sid || sid === '_hub') return '学院大厅 / 总览';
  return getSubjectMeta(sid)?.name || sid;
}

function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function renderAdminDashboard(root, { onNotify, onPresenceSettingChanged }) {
  const state = {
    authed: Boolean(getStoredAdminToken()),
    loading: false,
    error: '',
    tab: 'comments', // 'comments' | 'wiki' | 'reports'
    overview: null,
    comments: [],
    wikiSubs: [],
    reports: [],
    cStatus: 'all',
    cSubject: '',
    cQuery: '',
    wStatus: 'pending',
    rStatus: 'open',
    rSubject: ''
  };

  async function refreshAll() {
    state.loading = true;
    state.error = '';
    draw();

    const ov = await adminApi.getOverview();
    if (!ov.ok) {
      state.loading = false;
      if (ov.status === 401) {
        setStoredAdminToken('');
        state.authed = false;
      }
      state.error = ov.error || '加载管理后台失败';
      draw();
      return;
    }

    state.authed = true;
    state.overview = ov.data;
    await refreshActiveTab(false);
    state.loading = false;
    draw();
  }

  async function refreshActiveTab(redraw = true) {
    if (state.tab === 'comments') {
      const r = await adminApi.listComments({
        status: state.cStatus,
        subjectId: state.cSubject,
        q: state.cQuery
      });
      if (r.ok) state.comments = Array.isArray(r.data) ? r.data : [];
    } else if (state.tab === 'wiki') {
      const r = await adminApi.listWikiSubmissions(state.wStatus);
      if (r.ok) state.wikiSubs = Array.isArray(r.data) ? r.data : [];
    } else if (state.tab === 'reports') {
      const r = await adminApi.listReports({ status: state.rStatus, subjectId: state.rSubject });
      if (r.ok) state.reports = Array.isArray(r.data) ? r.data : [];
    }
    if (redraw) draw();
  }

  function renderLogin() {
    root.innerHTML = `
      <section class="adminLoginCard">
        <span class="pill blue">🛡️ 管理员审查中心</span>
        <h1 style="margin:10px 0 6px">期末自习室 · 管理员后台</h1>
        <p class="muted" style="margin:0 0 16px">输入 Cloudflare Worker 中配置的 <code>ADMIN_TOKEN</code> 登录，查看实时在线人数、审核课程百科投稿、管理评论与处理刷题勘误。口令仅存于当前浏览器会话，不会明文保存在源码中。</p>
        ${state.error ? `<div class="warn" style="margin:0 0 12px">${esc(state.error)}</div>` : ''}
        <form id="adminLoginForm" class="row" style="align-items:stretch">
          <input type="password" id="adminTokenInput" placeholder="输入管理员口令 (ADMIN_TOKEN)" autocomplete="current-password" style="flex:1;min-width:220px" required>
          <button type="submit" class="primary" ${state.loading ? 'disabled' : ''}>${
            state.loading ? '验证中…' : '登录后台 →'
          }</button>
        </form>
      </section>
    `;
    root.querySelector('#adminLoginForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const val = root.querySelector('#adminTokenInput')?.value?.trim() || '';
      if (!val) return;
      setStoredAdminToken(val);
      await refreshAll();
      if (state.authed) onNotify?.('✓ 管理员验证通过');
    });
  }

  function renderCommentsTab() {
    const subOpts =
      '<option value="">全部科目</option>' +
      SUBJECTS.map(
        (s) => `<option value="${esc(s.id)}" ${state.cSubject === s.id ? 'selected' : ''}>${esc(s.name)}</option>`
      ).join('');

    return `
      <div class="adminFilterBar">
        <div class="row">
          ${[
            ['all', '全部'],
            ['pending', '待审核'],
            ['approved', '已公开'],
            ['hidden', '已隐藏']
          ]
            .map(
              ([id, label]) =>
                `<button type="button" class="miniBtn ${state.cStatus === id ? 'on' : ''}" data-c-status="${id}">${label}</button>`
            )
            .join('')}
        </div>
        <div class="row">
          <select id="adminCSubject">${subOpts}</select>
          <input type="search" id="adminCSearch" value="${esc(state.cQuery)}" placeholder="搜索评论内容或昵称…" style="min-width:180px">
          <button type="button" class="miniBtn" id="btnSearchComments">筛选</button>
        </div>
      </div>

      ${
        !state.comments.length
          ? '<p class="muted" style="text-align:center;padding:24px 0">当前筛选下暂无评论。</p>'
          : `<div class="adminList">${state.comments
              .map((c) => {
                const stLabel =
                  c.status === 'pending'
                    ? '<span class="pill warn">待审核</span>'
                    : c.status === 'hidden'
                    ? '<span class="pill">已隐藏</span>'
                    : '<span class="pill ok">已公开</span>';
                return `
                  <article class="adminItemCard ${c.status === 'pending' ? 'isPending' : c.status === 'hidden' ? 'isHidden' : ''}">
                    <div class="between" style="margin-bottom:6px">
                      <div class="row">
                        ${stLabel}
                        ${c.pinned ? '<span class="pill gold">📌 置顶</span>' : ''}
                        <span class="pill blue">${esc(subjectName(c.subject_id))}</span>
                        <b>${esc(c.author)}</b>
                        <span class="pill">${esc(c.tag)}</span>
                        ${c.reply_to ? `<small class="muted">回复 @${esc(c.reply_to)}</small>` : ''}
                      </div>
                      <small class="muted">${esc(fmtDate(c.created_at))} · ♥ ${Number(c.likes || 0)}</small>
                    </div>
                    <div class="adminItemBody">${esc(c.body)}</div>
                    <div class="row" style="margin-top:10px">
                      ${
                        c.status !== 'approved'
                          ? `<button type="button" class="miniBtn good" data-c-act="approve" data-id="${esc(c.id)}">✓ 通过公开</button>`
                          : `<button type="button" class="miniBtn" data-c-act="hide" data-id="${esc(c.id)}">🙈 隐藏</button>`
                      }
                      <button type="button" class="miniBtn ${c.pinned ? 'on' : ''}" data-c-act="pin" data-pinned="${
                  c.pinned ? '1' : '0'
                }" data-id="${esc(c.id)}">${c.pinned ? '取消置顶' : '📌 置顶'}</button>
                      <button type="button" class="miniBtn bad" data-c-act="delete" data-id="${esc(c.id)}">🗑 永久删除</button>
                    </div>
                  </article>`;
              })
              .join('')}</div>`
      }
    `;
  }

  function renderWikiTab() {
    const fieldLabels = {
      teacher: '授课教师',
      major: '适用专业 / 年级',
      studyDuration: '建议复习时长',
      difficulty: '难度体感',
      examFormat: '考核方式',
      scopeSummary: '考纲与重点'
    };

    return `
      <div class="adminFilterBar">
        <div class="row">
          ${[
            ['pending', '待审核'],
            ['approved', '已通过生效'],
            ['rejected', '已驳回'],
            ['all', '全部']
          ]
            .map(
              ([id, label]) =>
                `<button type="button" class="miniBtn ${state.wStatus === id ? 'on' : ''}" data-w-status="${id}">${label}</button>`
            )
            .join('')}
        </div>
      </div>

      ${
        !state.wikiSubs.length
          ? '<p class="muted" style="text-align:center;padding:24px 0">当前筛选下暂无课程百科投稿。</p>'
          : `<div class="adminList">${state.wikiSubs
              .map((w) => {
                const patch = w.patch || {};
                const filledFields = Object.entries(fieldLabels).filter(([k]) => Boolean(patch[k]));
                const stPill =
                  w.status === 'pending'
                    ? '<span class="pill warn">待审核</span>'
                    : w.status === 'approved'
                    ? '<span class="pill ok">已通过生效</span>'
                    : '<span class="pill">已驳回</span>';
                return `
                  <article class="adminItemCard ${w.status === 'pending' ? 'isPending' : ''}">
                    <div class="between" style="margin-bottom:8px">
                      <div class="row">
                        ${stPill}
                        <span class="pill blue">${esc(subjectName(w.subject_id))}</span>
                        <b>投稿人：${esc(w.author)}</b>
                      </div>
                      <small class="muted">${esc(fmtDate(w.created_at))}</small>
                    </div>
                    ${
                      filledFields.length
                        ? `<div class="adminWikiGrid">${filledFields
                            .map(
                              ([k, label]) =>
                                `<div class="adminWikiCell"><small class="muted">${esc(label)}</small><div>${esc(
                                  patch[k]
                                )}</div></div>`
                            )
                            .join('')}</div>`
                        : ''
                    }
                    ${
                      patch.newTip?.content
                        ? `<div class="adminTipPreview">
                            <div class="row" style="margin-bottom:4px">
                              <span class="pill gold">新增经验</span>
                              <b>${esc(patch.newTip.title || '复习经验')}</b>
                              <span class="pill">${esc(patch.newTip.tag || '')}</span>
                            </div>
                            <div class="adminItemBody">${esc(patch.newTip.content)}</div>
                          </div>`
                        : ''
                    }
                    <div class="row" style="margin-top:10px">
                      ${
                        w.status === 'pending'
                          ? `<button type="button" class="miniBtn primary" data-w-act="approve" data-id="${esc(w.id)}" data-sid="${esc(
                              w.subject_id
                            )}">✓ 通过并全站生效</button>
                             <button type="button" class="miniBtn bad" data-w-act="reject" data-id="${esc(w.id)}" data-sid="${esc(
                              w.subject_id
                            )}">✕ 驳回</button>`
                          : ''
                      }
                      <button type="button" class="miniBtn" data-w-copy="${esc(w.id)}">📋 复制投稿 JSON</button>
                    </div>
                  </article>`;
              })
              .join('')}</div>`
      }
    `;
  }

  function renderReportsTab() {
    const subOpts =
      '<option value="">全部科目</option>' +
      SUBJECTS.map(
        (s) => `<option value="${esc(s.id)}" ${state.rSubject === s.id ? 'selected' : ''}>${esc(s.name)}</option>`
      ).join('');

    return `
      <div class="adminFilterBar">
        <div class="row">
          ${[
            ['open', '待处理'],
            ['resolved', '已解决'],
            ['ignored', '已忽略'],
            ['all', '全部']
          ]
            .map(
              ([id, label]) =>
                `<button type="button" class="miniBtn ${state.rStatus === id ? 'on' : ''}" data-r-status="${id}">${label}</button>`
            )
            .join('')}
        </div>
        <select id="adminRSubject">${subOpts}</select>
      </div>

      ${
        !state.reports.length
          ? '<p class="muted" style="text-align:center;padding:24px 0">当前筛选下暂无勘误反馈。</p>'
          : `<div class="adminList">${state.reports
              .map((r) => {
                const stPill =
                  r.status === 'open'
                    ? '<span class="pill warn">待处理</span>'
                    : r.status === 'resolved'
                    ? '<span class="pill ok">已解决</span>'
                    : '<span class="pill">已忽略</span>';
                return `
                  <article class="adminItemCard ${r.status === 'open' ? 'isPending' : ''}">
                    <div class="between" style="margin-bottom:6px">
                      <div class="row">
                        ${stPill}
                        <span class="pill blue">${esc(subjectName(r.subject_id))}</span>
                        <span class="pill gold">${esc(r.question_id)}</span>
                        <span class="pill warn">${esc(r.category)}</span>
                        ${r.question_label ? `<small class="muted">${esc(r.question_label)}</small>` : ''}
                      </div>
                      <small class="muted">${esc(r.reporter)} · ${esc(fmtDate(r.created_at))}</small>
                    </div>
                    ${
                      r.question_snippet
                        ? `<div class="adminSnippet">原题摘录：${esc(r.question_snippet)}</div>`
                        : ''
                    }
                    <div class="adminItemBody">${esc(r.detail)}</div>
                    <div class="row" style="margin-top:10px">
                      ${
                        r.status !== 'resolved'
                          ? `<button type="button" class="miniBtn good" data-r-act="resolved" data-id="${esc(r.id)}">✓ 标为已解决</button>`
                          : `<button type="button" class="miniBtn" data-r-act="open" data-id="${esc(r.id)}">↺ 重新打开</button>`
                      }
                      ${
                        r.status === 'open'
                          ? `<button type="button" class="miniBtn" data-r-act="ignored" data-id="${esc(r.id)}">忽略</button>`
                          : ''
                      }
                      <button type="button" class="miniBtn" data-r-copy="${esc(r.id)}">📋 复制题号与详情</button>
                      <button type="button" class="miniBtn bad" data-r-del="${esc(r.id)}">🗑 删除</button>
                    </div>
                  </article>`;
              })
              .join('')}</div>`
      }
    `;
  }

  function draw() {
    if (!state.authed) {
      renderLogin();
      return;
    }

    const ov = state.overview || {
      onlineTotal: 0,
      dauToday: 0,
      onlineBySubject: [],
      settings: { comment_moderation_mode: 'post_review', show_public_online: true },
      counts: { commentsTotal: 0, commentsPending: 0, commentsHidden: 0, wikiPending: 0, reportsOpen: 0 }
    };
    const isPreReview = ov.settings?.comment_moderation_mode === 'pre_review';
    const showPublicOnline = Boolean(ov.settings?.show_public_online);

    root.innerHTML = `
      <section class="adminHero">
        <div class="between" style="flex-wrap:wrap;gap:12px">
          <div>
            <span class="pill blue">🛡️ 管理员控制台 · 实时连线 D1</span>
            <h1 style="margin:6px 0 4px">审核审查 & 在线监控后台</h1>
            <small class="muted">管理全站评论、免登录课程百科投稿、刷题勘误队列与前台实时开关</small>
          </div>
          <div class="row">
            <button type="button" class="primary miniBtn" id="btnAdminRefresh" ${state.loading ? 'disabled' : ''}>${
              state.loading ? '刷新中…' : '↻ 刷新实时数据'
            }</button>
            <button type="button" class="miniBtn" id="btnAdminLogout">退出登录</button>
          </div>
        </div>

        <div class="adminKpiGrid">
          <div class="adminKpiCard live">
            <small>🟢 当前实时在线（近 3 分钟）</small>
            <strong>${ov.onlineTotal}</strong>
          </div>
          <div class="adminKpiCard">
            <small>👥 今日活跃人数（DAU）</small>
            <strong>${ov.dauToday}</strong>
          </div>
          <div class="adminKpiCard ${ov.counts.commentsPending ? 'alert' : ''}">
            <small>💬 待审评论 / 总评论</small>
            <strong>${ov.counts.commentsPending} <small>/ ${ov.counts.commentsTotal}</small></strong>
          </div>
          <div class="adminKpiCard ${ov.counts.wikiPending ? 'alert' : ''}">
            <small>📚 待审课程百科投稿</small>
            <strong>${ov.counts.wikiPending}</strong>
          </div>
          <div class="adminKpiCard ${ov.counts.reportsOpen ? 'alert' : ''}">
            <small>🚩 待处理题库勘误</small>
            <strong>${ov.counts.reportsOpen}</strong>
          </div>
        </div>

        ${
          ov.onlineBySubject?.length
            ? `<div class="adminPresenceStrip">
                <small class="muted">当前各科在线分布：</small>
                <div class="row" style="margin-top:6px">
                  ${ov.onlineBySubject
                    .map(
                      (x) =>
                        `<span class="pill ok">🟢 ${esc(subjectName(x.subject_id))} · <b>${x.count}</b> 人</span>`
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }
      </section>

      <section class="adminSettingsCard">
        <h2 style="margin:0 0 12px">⚙️ 全站实时运营开关</h2>
        <div class="adminToggleGrid">
          <div class="adminToggleItem">
            <div>
              <b>评论审核策略</b>
              <div class="muted" style="font-size:13px">${
                isPreReview
                  ? '当前为「先审后发」：新评论进入待审队列，需在此通过后公开'
                  : '当前为「先发后审（默认）」：新评论直接公开，可随时一键隐藏或删除'
              }</div>
            </div>
            <div class="segTabs">
              <button type="button" class="miniBtn ${!isPreReview ? 'on' : ''}" data-set-mod="post_review">先发后审</button>
              <button type="button" class="miniBtn ${isPreReview ? 'on' : ''}" data-set-mod="pre_review">先审后发</button>
            </div>
          </div>

          <div class="adminToggleItem">
            <div>
              <b>前端页眉展示「当前在线人数」徽章</b>
              <div class="muted" style="font-size:13px">${
                showPublicOnline
                  ? '当前已开启：所有同学可在顶部看到「🟢 N 人正在自习」'
                  : '当前已关闭：前端隐藏在线人数，仅本管理员后台可见'
              }</div>
            </div>
            <div class="segTabs">
              <button type="button" class="miniBtn ${showPublicOnline ? 'on' : ''}" data-set-online="1">开启展示</button>
              <button type="button" class="miniBtn ${!showPublicOnline ? 'on' : ''}" data-set-online="0">仅后台可见</button>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div class="segTabs" style="margin-bottom:14px">
          <button type="button" class="${state.tab === 'comments' ? 'on' : ''}" data-admin-tab="comments">
            💬 评论管理${ov.counts.commentsPending ? ` (${ov.counts.commentsPending} 待审)` : ''}
          </button>
          <button type="button" class="${state.tab === 'wiki' ? 'on' : ''}" data-admin-tab="wiki">
            📚 百科投稿审核 (${ov.counts.wikiPending})
          </button>
          <button type="button" class="${state.tab === 'reports' ? 'on' : ''}" data-admin-tab="reports">
            🚩 刷题勘误队列 (${ov.counts.reportsOpen})
          </button>
        </div>

        ${
          state.tab === 'comments'
            ? renderCommentsTab()
            : state.tab === 'wiki'
            ? renderWikiTab()
            : renderReportsTab()
        }
      </section>
    `;

    // Bind top & settings controls
    root.querySelector('#btnAdminRefresh')?.addEventListener('click', refreshAll);
    root.querySelector('#btnAdminLogout')?.addEventListener('click', () => {
      setStoredAdminToken('');
      state.authed = false;
      state.overview = null;
      draw();
      onNotify?.('已退出管理员登录');
    });

    root.querySelectorAll('[data-set-mod]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const mode = btn.dataset.setMod;
        const r = await adminApi.updateSettings({ comment_moderation_mode: mode });
        if (!r.ok) return onNotify?.(r.error);
        state.overview.settings = r.data.settings;
        onNotify?.(mode === 'pre_review' ? '已切换为「先审后发」模式' : '已切换为「先发后审」模式');
        draw();
      });
    });

    root.querySelectorAll('[data-set-online]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const show = btn.dataset.setOnline === '1';
        const r = await adminApi.updateSettings({ show_public_online: show });
        if (!r.ok) return onNotify?.(r.error);
        state.overview.settings = r.data.settings;
        onPresenceSettingChanged?.({ showPublicOnline: show, onlineCount: show ? state.overview.onlineTotal : null });
        onNotify?.(show ? '已开启前台在线人数展示' : '已关闭前台在线人数展示（仅后台可见）');
        draw();
      });
    });

    // Tab switching
    root.querySelectorAll('[data-admin-tab]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        state.tab = btn.dataset.adminTab;
        draw();
        await refreshActiveTab(true);
      });
    });

    // Comments tab handlers
    root.querySelectorAll('[data-c-status]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        state.cStatus = btn.dataset.cStatus;
        await refreshActiveTab(true);
      });
    });
    root.querySelector('#adminCSubject')?.addEventListener('change', async (e) => {
      state.cSubject = e.target.value;
      await refreshActiveTab(true);
    });
    root.querySelector('#btnSearchComments')?.addEventListener('click', async () => {
      state.cQuery = root.querySelector('#adminCSearch')?.value?.trim() || '';
      await refreshActiveTab(true);
    });
    root.querySelectorAll('[data-c-act]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const act = btn.dataset.cAct;
        let r;
        if (act === 'approve') r = await adminApi.updateComment(id, { status: 'approved' });
        else if (act === 'hide') r = await adminApi.updateComment(id, { status: 'hidden' });
        else if (act === 'pin') r = await adminApi.updateComment(id, { pinned: btn.dataset.pinned !== '1' });
        else if (act === 'delete') r = await adminApi.deleteComment(id);
        if (!r?.ok) return onNotify?.(r?.error || '操作失败');
        onNotify?.('✓ 评论状态已更新');
        await refreshAll();
      });
    });

    // Wiki tab handlers
    root.querySelectorAll('[data-w-status]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        state.wStatus = btn.dataset.wStatus;
        await refreshActiveTab(true);
      });
    });
    root.querySelectorAll('[data-w-act]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const sid = btn.dataset.sid;
        const action = btn.dataset.wAct;
        const r = await adminApi.reviewWikiSubmission(id, { action });
        if (!r.ok) return onNotify?.(r.error);
        if (action === 'approve') invalidateWikiOverrideCache(sid);
        onNotify?.(action === 'approve' ? '✓ 已审核通过并全站实时生效！' : '已驳回该条百科投稿');
        await refreshAll();
      });
    });
    root.querySelectorAll('[data-w-copy]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const item = state.wikiSubs.find((x) => x.id === btn.dataset.wCopy);
        if (!item) return;
        try {
          await navigator.clipboard.writeText(JSON.stringify(item.patch || {}, null, 2));
          onNotify?.('✓ 已复制投稿 JSON');
        } catch {
          onNotify?.('复制失败');
        }
      });
    });

    // Reports tab handlers
    root.querySelectorAll('[data-r-status]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        state.rStatus = btn.dataset.rStatus;
        await refreshActiveTab(true);
      });
    });
    root.querySelector('#adminRSubject')?.addEventListener('change', async (e) => {
      state.rSubject = e.target.value;
      await refreshActiveTab(true);
    });
    root.querySelectorAll('[data-r-act]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const r = await adminApi.updateReport(btn.dataset.id, { status: btn.dataset.rAct });
        if (!r.ok) return onNotify?.(r.error);
        onNotify?.('✓ 勘误状态已更新');
        await refreshAll();
      });
    });
    root.querySelectorAll('[data-r-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const r = await adminApi.deleteReport(btn.dataset.rDel);
        if (!r.ok) return onNotify?.(r.error);
        onNotify?.('已删除该条勘误记录');
        await refreshAll();
      });
    });
    root.querySelectorAll('[data-r-copy]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const item = state.reports.find((x) => x.id === btn.dataset.rCopy);
        if (!item) return;
        const txt = `[${item.subject_id}] ${item.question_id} (${item.question_label}) | ${item.category}\n${item.detail}`;
        try {
          await navigator.clipboard.writeText(txt);
          onNotify?.('✓ 已复制题号与勘误详情');
        } catch {
          onNotify?.('复制失败');
        }
      });
    });
  }

  if (state.authed) {
    refreshAll();
  } else {
    draw();
  }
}
