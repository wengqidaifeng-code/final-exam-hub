import { esc } from '../core/escape.js';
import { SUBJECTS, getSubjectMeta } from '../subjects/registry.js';
import {
  adminApi,
  getStoredAdminToken,
  setStoredAdminToken,
  invalidateWikiOverrideCache
} from '../core/cloudApi.js';
import { adminMotivationApi } from '../core/motivationApi.js';

function subjectName(sid) {
  if (!sid || sid === '_hub') return '学院大厅 / 总览';
  const meta = getSubjectMeta(sid);
  if (!meta) return sid;
  if (meta.majorId && meta.majorId !== 'general' && meta.majorLabel && !meta.name.includes('(') && !meta.name.includes('（')) {
    return `${meta.name}（${meta.majorLabel}）`;
  }
  return meta.name;
}

const PAGE_LABELS = {
  hub: '全站大厅',
  portal: '学院入口大厅',
  college: '学院主页',
  'college:today': '今日学习计划',
  'college:courses': '本院课程目录',
  'college:review': '复习中心',
  'college:stats': '学习统计',
  'college:achievements': '自律与成就',
  'college:settings': '设置与同步',
  groups: '私密学习群',
  sync: '跨设备同步',
  overview: '课程主页',
  home: '刷题总览',
  chapters: '章节精读',
  sprint: '冲刺规划',
  special: '专项母题 / 导师',
  homework: '课后作业',
  types: '题型汇总',
  examples: '重点例题',
  subjective: '大题默写',
  cards: '速记闪卡',
  errors: '错题收藏',
  exams: '仿真模考',
  backup: '数据同步',
  guide: '复习指南',
  practice: '在线刷题',
  wrong: '错题本',
  wiki: '课程百科',
  comments: '课程讨论',
  notes: '笔记与资料',
  mock: '模拟考试'
};

function pageLabel(page) {
  if (!page) return '全站大厅';
  if (PAGE_LABELS[page]) return PAGE_LABELS[page];
  if (page.startsWith('college:')) {
    const sub = page.slice(8);
    return PAGE_LABELS[`college:${sub}`] || `学院 · ${sub}`;
  }
  return page;
}

function fmtDuration(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  if (s < 60) return `${s}秒`;
  const m = Math.floor(s / 60);
  const remS = s % 60;
  if (m < 60) return remS > 0 ? `${m}分${remS}秒` : `${m}分钟`;
  const h = Math.floor(m / 60);
  const remM = m % 60;
  return remM > 0 ? `${h}小时${remM}分` : `${h}小时`;
}

function fmtTotalMinutes(mins) {
  const m = Math.max(0, Math.round(Number(mins) || 0));
  if (m < 60) return `${m} 分钟`;
  const h = (m / 60).toFixed(1);
  return `${h} 小时`;
}

function fmtTimeOnly(msOrIso) {
  if (!msOrIso) return '';
  const d = new Date(msOrIso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}`;
}

function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

const ADMIN_PAGE_SIZE = 30;

function renderPagerBar({ total = 0, limit = ADMIN_PAGE_SIZE, offset = 0, key }) {
  const safeTotal = Math.max(0, Number(total) || 0);
  if (safeTotal <= limit && offset === 0) return '';
  const curPage = Math.floor(offset / limit) + 1;
  const totalPages = Math.max(1, Math.ceil(safeTotal / limit));
  const hasPrev = offset > 0;
  const hasNext = offset + limit < safeTotal;
  return `
    <div class="adminPagerBar">
      <span class="muted">共 <b>${safeTotal}</b> 条记录 · 第 <b>${curPage}</b> / ${totalPages} 页</span>
      <div class="row" style="gap:8px">
        <button type="button" class="miniBtn" data-pager-key="${esc(key)}" data-pager-dir="prev" ${
          hasPrev ? '' : 'disabled'
        }>← 上一页</button>
        <button type="button" class="miniBtn" data-pager-key="${esc(key)}" data-pager-dir="next" ${
          hasNext ? '' : 'disabled'
        }>下一页 →</button>
      </div>
    </div>
  `;
}

export function renderAdminDashboard(root, { onNotify, onPresenceSettingChanged }) {
  const state = {
    authed: Boolean(getStoredAdminToken()),
    loading: false,
    error: '',
    tab: 'comments', // 'comments' | 'wiki' | 'reports' | 'motivation'
    overview: null,
    comments: [],
    cTotal: 0,
    cOffset: 0,
    wikiSubs: [],
    wTotal: 0,
    wOffset: 0,
    reports: [],
    rTotal: 0,
    rOffset: 0,
    motivation: null,
    mrStatus: 'all',
    mrOffset: 0,
    mbOffset: 0,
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
        q: state.cQuery,
        paged: true,
        limit: ADMIN_PAGE_SIZE,
        offset: state.cOffset
      });
      if (r.ok) {
        const items = Array.isArray(r.data) ? r.data : Array.isArray(r.data?.items) ? r.data.items : [];
        state.comments = items;
        state.cTotal = Number(r.data?.total ?? items.length);
      }
    } else if (state.tab === 'wiki') {
      const r = await adminApi.listWikiSubmissions({
        status: state.wStatus,
        paged: true,
        limit: ADMIN_PAGE_SIZE,
        offset: state.wOffset
      });
      if (r.ok) {
        const items = Array.isArray(r.data) ? r.data : Array.isArray(r.data?.items) ? r.data.items : [];
        state.wikiSubs = items;
        state.wTotal = Number(r.data?.total ?? items.length);
      }
    } else if (state.tab === 'reports') {
      const r = await adminApi.listReports({
        status: state.rStatus,
        subjectId: state.rSubject,
        paged: true,
        limit: ADMIN_PAGE_SIZE,
        offset: state.rOffset
      });
      if (r.ok) {
        const items = Array.isArray(r.data) ? r.data : Array.isArray(r.data?.items) ? r.data.items : [];
        state.reports = items;
        state.rTotal = Number(r.data?.total ?? items.length);
      }
    } else if (state.tab === 'motivation') {
      const r = await adminMotivationApi.getBoardAndReports({
        rStatus: state.mrStatus,
        rLimit: ADMIN_PAGE_SIZE,
        rOffset: state.mrOffset,
        bLimit: ADMIN_PAGE_SIZE,
        bOffset: state.mbOffset
      });
      if (r.ok) state.motivation = r.data;
    }
    if (redraw) draw();
  }

  function renderLogin() {
    root.innerHTML = `
      <section class="adminLoginCard">
        <span class="pill blue">🛡️ 管理员审查中心</span>
        <h1 style="margin:10px 0 6px">期末自习室 · 管理员后台</h1>
        <p class="muted" style="margin:0 0 16px">输入 Cloudflare Worker 中配置的 <code>ADMIN_TOKEN</code> 登录。验证通过后将签发 12 小时独立管理员会话令牌（校园网共享 NAT 下安全防误锁），口令仅存于当前浏览器会话。</p>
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
      state.loading = true;
      state.error = '';
      draw();
      const sessRes = await adminApi.createSession(val);
      if (!sessRes.ok) {
        state.loading = false;
        state.error = sessRes.error || '管理员口令验证失败';
        draw();
        return;
      }
      setStoredAdminToken(sessRes.data?.session_token || val);
      await refreshAll();
      if (state.authed) onNotify?.('✓ 管理员验证通过（已启用独立防误锁会话）');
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
                        ${
                          c.question_id
                            ? `<span class="pill" title="${esc(c.question_id)}">📌 ${esc(c.question_label || c.question_id)}</span>`
                            : ''
                        }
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
              .join('')}</div>
              ${renderPagerBar({ total: state.cTotal, offset: state.cOffset, key: 'comments' })}`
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
                    ${
                      w.review_note
                        ? `<div class="adminReviewNoteBanner">📝 审核备注：${esc(w.review_note)}</div>`
                        : ''
                    }
                    <div class="row" style="margin-top:10px;flex-wrap:wrap">
                      ${
                        w.status === 'pending'
                          ? `<input type="text" class="adminReviewNoteInput" data-w-note="${esc(w.id)}" maxlength="300" placeholder="填写通过/驳回备注（选填）…">
                             <button type="button" class="miniBtn primary" data-w-act="approve" data-id="${esc(w.id)}" data-sid="${esc(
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
              .join('')}</div>
              ${renderPagerBar({ total: state.wTotal, offset: state.wOffset, key: 'wiki' })}`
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
                    ${
                      r.review_note
                        ? `<div class="adminReviewNoteBanner">📝 处理备注：${esc(r.review_note)}</div>`
                        : ''
                    }
                    <div class="row" style="margin-top:10px;flex-wrap:wrap">
                      ${
                        r.status === 'open'
                          ? `<input type="text" class="adminReviewNoteInput" data-r-note="${esc(r.id)}" value="${esc(
                              r.review_note || ''
                            )}" maxlength="300" placeholder="处理说明 / 修订记录（选填）…">`
                          : ''
                      }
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
              .join('')}</div>
              ${renderPagerBar({ total: state.rTotal, offset: state.rOffset, key: 'reports' })}`
      }
    `;
  }

  function renderMotivationTab() {
    const m = state.motivation;
    if (!m) return '<p class="muted" style="text-align:center;padding:24px 0">正在加载激励榜单与昵称举报记录…</p>';
    const showBeacon = m.settings?.show_study_beacon !== false;
    const targetHours = Math.round((Number(m.settings?.daily_pool_target_min) || 6000) / 60);
    const reports = m.reports || [];
    const board = m.board || [];
    const reportsTotal = Number(m.reportsTotal ?? reports.length);
    const boardTotal = Number(m.boardTotal ?? board.length);
    const openReportsCnt = Number(m.reportsOpenCount ?? reports.filter((x) => x.status === 'open').length);
    return `
      <div class="adminToggleGrid" style="margin-bottom:14px">
        <div class="adminToggleItem">
          <div>
            <b>全站「今日自习灯塔」与榜单展示</b>
            <div class="muted" style="font-size:13px">${showBeacon ? '当前已开启全站展示' : '当前已隐藏，随时可重新开启'}</div>
          </div>
          <div class="segTabs">
            <button type="button" class="miniBtn ${showBeacon ? 'on' : ''}" data-mot-beacon="1">开启展示</button>
            <button type="button" class="miniBtn ${!showBeacon ? 'on' : ''}" data-mot-beacon="0">全站隐藏</button>
          </div>
        </div>
        <div class="adminToggleItem">
          <div>
            <b>全站共学能量池每日目标（小时）</b>
            <div class="muted" style="font-size:13px">当前目标：${targetHours} 小时/天</div>
          </div>
          <div class="row" style="gap:6px">
            <input type="number" id="adminPoolHoursInput" min="1" max="1500" value="${targetHours}" style="width:92px">
            <button type="button" class="miniBtn primary" id="btnSavePoolHours">保存</button>
          </div>
        </div>
      </div>

      <div class="between" style="flex-wrap:wrap;gap:8px;margin:12px 0 8px">
        <h3 style="margin:0">🚩 违规昵称 / 宣言举报队列 (${openReportsCnt} 待处理)</h3>
        <div class="row">
          ${[
            ['all', '全部'],
            ['open', '待处理'],
            ['resolved', '已处理'],
            ['ignored', '已忽略']
          ]
            .map(
              ([id, label]) =>
                `<button type="button" class="miniBtn ${state.mrStatus === id ? 'on' : ''}" data-mr-status="${id}">${label}</button>`
            )
            .join('')}
        </div>
      </div>
      ${
        reports.length
          ? `<div class="adminList" style="margin-bottom:10px">${reports
              .map(
                (r) => `
              <article class="adminItemCard ${r.status === 'open' ? 'isPending' : ''}">
                <div class="between" style="margin-bottom:6px">
                  <div class="row">
                    <span class="pill ${r.status === 'open' ? 'warn' : 'ok'}">${esc(r.status)}</span>
                    <b>被举报内容：${esc(r.reported_nickname)}</b>
                    <small class="muted">设备 ${esc(r.target_client_id.slice(0, 12))}…</small>
                  </div>
                  <small class="muted">${esc(fmtDate(r.created_at))}</small>
                </div>
                <div class="muted" style="font-size:13.5px;margin-bottom:8px">${esc(r.reason)}</div>
                <div class="row">
                  <button type="button" class="miniBtn bad" data-mot-act="ban_nickname" data-cid="${esc(r.target_client_id)}">🚫 禁自定义昵称与宣言</button>
                  <button type="button" class="miniBtn" data-mot-act="reset_nickname" data-cid="${esc(r.target_client_id)}">重置为匿名</button>
                  <button type="button" class="miniBtn" data-mot-act="reset_motto" data-cid="${esc(r.target_client_id)}">重置宣言</button>
                  ${
                    r.status === 'open'
                      ? `<button type="button" class="miniBtn good" data-mot-act="resolve_report" data-rid="${esc(r.id)}">✓ 标记已处理</button>
                         <button type="button" class="miniBtn" data-mot-act="ignore_report" data-rid="${esc(r.id)}">忽略</button>`
                      : ''
                  }
                </div>
              </article>`
              )
              .join('')}</div>
              ${renderPagerBar({ total: reportsTotal, offset: state.mrOffset, key: 'mot_reports' })}`
          : '<p class="muted" style="margin:6px 0 16px">当前筛选下暂无违规昵称举报。</p>'
      }

      <h3 style="margin:18px 0 8px">🏆 今日有效专注排行（共 ${boardTotal} 人 · ${esc(m.dayKey || '')}）</h3>
      ${
        board.length
          ? `<div class="adminList">${board
              .map(
                (b, idx) => `
              <article class="adminItemCard ${b.hidden_from_board ? 'isHidden' : b.suspicious_flags > 0 ? 'isPending' : ''}">
                <div class="between" style="flex-wrap:wrap;gap:6px">
                  <div class="row">
                    <span class="pill ${state.mbOffset + idx === 0 ? 'gold' : 'blue'}">#${state.mbOffset + idx + 1}</span>
                    <b>${esc(b.public_display_name || (b.display_mode === 'nickname' && b.nickname ? b.nickname : b.anon_alias) || '匿名同学')}</b>
                    <span class="pill">${b.display_mode === 'nickname' ? '自定义昵称' : '匿名'}</span>
                    ${
                      b.display_mode !== 'nickname' && b.nickname
                        ? `<small class="muted">（曾存昵称：${esc(b.nickname)}）</small>`
                        : ''
                    }
                    ${b.is_custom_motto ? '<span class="pill blue">自定义宣言</span>' : ''}
                    ${b.nickname_banned ? '<span class="pill bad">已禁自定义</span>' : ''}
                    ${b.hidden_from_board ? '<span class="pill warn">已下榜</span>' : ''}
                    ${b.suspicious_flags > 0 ? `<span class="pill warn">⚠️ 异常标记 ${b.suspicious_flags}</span>` : ''}
                  </div>
                  <span><b>${esc(fmtDuration(b.effective_sec))}</b> · ${b.answered_count} 题 · ${esc(subjectName(b.active_subject_id))}</span>
                </div>
                ${b.motto_text ? `<div class="muted" style="font-size:13px;margin-top:6px">灯塔宣言：“${esc(b.motto_text)}”</div>` : ''}
                <div class="row" style="margin-top:8px">
                  ${
                    b.display_mode === 'nickname' && b.nickname
                      ? `<button type="button" class="miniBtn" data-mot-act="reset_nickname" data-cid="${esc(b.client_id)}">强制匿名</button>`
                      : ''
                  }
                  ${
                    b.is_custom_motto
                      ? `<button type="button" class="miniBtn" data-mot-act="reset_motto" data-cid="${esc(b.client_id)}">重置宣言</button>`
                      : ''
                  }
                  ${
                    b.nickname_banned
                      ? `<button type="button" class="miniBtn good" data-mot-act="unban_nickname" data-cid="${esc(b.client_id)}">解除禁限</button>`
                      : `<button type="button" class="miniBtn bad" data-mot-act="ban_nickname" data-cid="${esc(b.client_id)}">禁自定义昵称与宣言</button>`
                  }
                  ${
                    b.hidden_from_board
                      ? `<button type="button" class="miniBtn good" data-mot-act="unhide_entry" data-cid="${esc(b.client_id)}">恢复上榜</button>`
                      : `<button type="button" class="miniBtn" data-mot-act="hide_entry" data-cid="${esc(b.client_id)}">移出今日榜</button>`
                  }
                </div>
              </article>`
              )
              .join('')}</div>
              ${renderPagerBar({ total: boardTotal, offset: state.mbOffset, key: 'mot_board' })}`
          : '<p class="muted">今日暂无上榜记录。</p>'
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
      active15m: 0,
      dauToday: 0,
      wau7d: 0,
      newUsersToday: 0,
      returningUsersToday: 0,
      avgDurationSec: 0,
      medianDurationSec: 0,
      avgSessionDurationSec: 0,
      currentOnlineAvgSec: 0,
      totalStudyMinutesToday: 0,
      avgSessionsPerUser: 0,
      peakOnlineToday: 0,
      peakOnlineAt: 0,
      onlineWindowMinutes: 3,
      durationBuckets: [],
      onlineBySubject: [],
      todayBySubject: [],
      todayByPage: [],
      dailyTrend: [],
      schemaUpgraded: true,
      settings: { comment_moderation_mode: 'post_review', show_public_online: true },
      counts: { commentsTotal: 0, commentsPending: 0, commentsHidden: 0, wikiPending: 0, reportsOpen: 0 }
    };
    const isPreReview = ov.settings?.comment_moderation_mode === 'pre_review';
    const showPublicOnline = Boolean(ov.settings?.show_public_online);
    const windowMin = ov.onlineWindowMinutes || 3;
    const returnRate = ov.dauToday > 0 ? Math.round(((ov.returningUsersToday || 0) / ov.dauToday) * 100) : 0;
    const peakTimeText = ov.peakOnlineAt ? ` (${fmtTimeOnly(ov.peakOnlineAt)})` : '';
    const maxBucket = Math.max(1, ...(ov.durationBuckets || []).map((b) => b.count || 0));
    const maxSubDau = Math.max(1, ...(ov.todayBySubject || []).map((s) => s.dau || 0));
    const maxPageCnt = Math.max(1, ...(ov.todayByPage || []).map((p) => p.count || 0));
    const maxTrendDau = Math.max(1, ...(ov.dailyTrend || []).map((d) => d.dau || 0));

    root.innerHTML = `
      <section class="adminHero">
        <div class="between" style="flex-wrap:wrap;gap:12px">
          <div>
            <span class="pill blue">🛡️ 管理员控制台 · 实时连线 D1</span>
            <h1 style="margin:6px 0 4px">审核审查 & 在线监控后台</h1>
            <small class="muted">管理全站评论、免登录课程百科投稿、刷题勘误队列与前台实时开关${
              ov.serverTime ? ` · 更新于 ${esc(fmtTimeOnly(ov.serverTime))}` : ''
            }</small>
          </div>
          <div class="row">
            <button type="button" class="primary miniBtn" id="btnAdminRefresh" ${state.loading ? 'disabled' : ''}>${
              state.loading ? '刷新中…' : '↻ 刷新实时数据'
            }</button>
            <button type="button" class="miniBtn" id="btnAdminLogout">退出登录</button>
          </div>
        </div>

        ${
          ov.schemaUpgraded === false
            ? `<div class="warn" style="margin-top:12px;font-size:13px">
                ⚠️ 检测到云端 D1 尚未执行 <code>0004_presence_analytics.sql</code> 迁移，当前使用兼容估算模式。请在 <code>workers/comments-api</code> 目录执行 <code>npx wrangler d1 migrations apply final-exam-hub-comments-db --remote</code> 以启用精确会话时长、离线即时感知与 7 日峰值趋势。
              </div>`
            : ''
        }

        <div class="adminKpiGrid">
          <div class="adminKpiCard live">
            <small>🟢 当前实时在线（近 ${windowMin} 分钟）</small>
            <strong>${ov.onlineTotal}</strong>
            <span class="adminKpiSub" title="每 ${ov.peakSamplingSec || 30} 秒全天候自动采样峰值，不受前台展示开关影响">近 15 分钟活跃 ${ov.active15m ?? ov.onlineTotal} · 今日采样峰值 ${ov.peakOnlineToday ?? ov.onlineTotal}${esc(peakTimeText)}</span>
          </div>
          <div class="adminKpiCard">
            <small>👥 今日活跃人数（DAU）</small>
            <strong>${ov.dauToday}</strong>
            <span class="adminKpiSub">近 7 日活跃 ${ov.wau7d ?? ov.dauToday} · 新访客 ${ov.newUsersToday ?? 0} / 回访 ${ov.returningUsersToday ?? 0} (${returnRate}%)</span>
          </div>
          <div class="adminKpiCard">
            <small>⏱️ 今日人均活跃时长（3分钟无操作停表）</small>
            <strong>${esc(fmtDuration(ov.avgDurationSec))}</strong>
            <span class="adminKpiSub">中位 ${esc(fmtDuration(ov.medianDurationSec))} · 次均 ${esc(fmtDuration(ov.avgSessionDurationSec))} · 人均 ${ov.avgSessionsPerUser ?? 0} 次</span>
          </div>
          <div class="adminKpiCard">
            <small>🔥 今日全站累计活跃</small>
            <strong>${esc(fmtTotalMinutes(ov.totalStudyMinutesToday))}</strong>
            <span class="adminKpiSub">${
              ov.effectiveStudyToday
                ? `灯塔认证有效刷题 ${esc(fmtTotalMinutes(ov.effectiveStudyToday.totalMinutes))}（${ov.effectiveStudyToday.answeredCount} 题）`
                : `当前在线本轮已学 ${esc(fmtDuration(ov.currentOnlineAvgSec))}`
            }</span>
          </div>
        </div>

        <div class="adminKpiGrid adminKpiGridCompact">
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
          <div class="adminKpiCard ${ov.counts.nicknameReportsOpen ? 'alert' : ''}">
            <small>🪪 待处理昵称/宣言举报</small>
            <strong>${ov.counts.nicknameReportsOpen || 0}</strong>
          </div>
        </div>

        <div class="adminPresenceStrip">
          <small class="muted">当前各科在线分布（已自动排除管理员后台）：</small>
          <div class="row" style="margin-top:6px">
            ${
              ov.onlineBySubject?.length
                ? ov.onlineBySubject
                    .map(
                      (x) =>
                        `<span class="pill ok">🟢 ${esc(subjectName(x.subject_id))} · <b>${x.count}</b> 人</span>`
                    )
                    .join('')
                : '<span class="muted" style="font-size:13px">当前暂无学生在线</span>'
            }
          </div>
        </div>
      </section>

      <section class="adminAnalyticsCard">
        <div class="between" style="flex-wrap:wrap;gap:8px;margin-bottom:12px">
          <h2 style="margin:0">📊 在线时长与学习深度分析</h2>
          <small class="muted">仅统计真实学生访问 · 页面关闭自动上报离线</small>
        </div>

        <div class="adminAnalyticsGrid">
          <div class="adminAnalyticsBox">
            <h3>⏳ 今日停留时长分布</h3>
            ${
              ov.durationBuckets?.length && ov.dauToday > 0
                ? `<div class="adminBarList">
                    ${ov.durationBuckets
                      .map((b) => {
                        const pct = Math.round((b.count / ov.dauToday) * 100);
                        const width = Math.max(b.count > 0 ? 6 : 0, Math.round((b.count / maxBucket) * 100));
                        return `<div class="adminBarRow">
                          <span class="adminBarLabel">${esc(b.label)}</span>
                          <div class="adminBarTrack"><div class="adminBarFill" style="width:${width}%"></div></div>
                          <span class="adminBarVal"><b>${b.count}</b> 人 (${pct}%)</span>
                        </div>`;
                      })
                      .join('')}
                  </div>`
                : '<p class="muted" style="margin:8px 0 0;font-size:13px">今日暂无时长分布数据</p>'
            }
          </div>

          <div class="adminAnalyticsBox">
            <h3>📚 今日各科活跃 & 人均时长</h3>
            ${
              ov.todayBySubject?.length
                ? `<div class="adminBarList">
                    ${ov.todayBySubject
                      .slice(0, 8)
                      .map((s) => {
                        const width = Math.max(8, Math.round((s.dau / maxSubDau) * 100));
                        return `<div class="adminBarRow">
                          <span class="adminBarLabel" title="${esc(subjectName(s.subject_id))}">${esc(subjectName(s.subject_id))}</span>
                          <div class="adminBarTrack"><div class="adminBarFill sub" style="width:${width}%"></div></div>
                          <span class="adminBarVal"><b>${s.dau}</b> 人 · ${esc(fmtDuration(s.avgDurationSec))}</span>
                        </div>`;
                      })
                      .join('')}
                  </div>`
                : '<p class="muted" style="margin:8px 0 0;font-size:13px">今日暂无各科活跃记录</p>'
            }
          </div>

          <div class="adminAnalyticsBox">
            <h3>🧭 今日功能模块分布</h3>
            ${
              ov.todayByPage?.length
                ? `<div class="adminBarList">
                    ${ov.todayByPage
                      .slice(0, 8)
                      .map((p) => {
                        const width = Math.max(8, Math.round((p.count / maxPageCnt) * 100));
                        return `<div class="adminBarRow">
                          <span class="adminBarLabel" title="${esc(pageLabel(p.page))}">${esc(pageLabel(p.page))}</span>
                          <div class="adminBarTrack"><div class="adminBarFill page" style="width:${width}%"></div></div>
                          <span class="adminBarVal"><b>${p.count}</b> 人${
                            p.totalActiveSec ? ` · ${esc(fmtDuration(Math.round(p.totalActiveSec / Math.max(1, p.count))))}` : ''
                          }</span>
                        </div>`;
                      })
                      .join('')}
                  </div>`
                : '<p class="muted" style="margin:8px 0 0;font-size:13px">今日暂无页面分布数据</p>'
            }
          </div>

          <div class="adminAnalyticsBox isWideTrend">
            <h3>📈 近 7 日活跃与自习趋势（每日明细独立落盘 · 30s 采样峰值）</h3>
            ${
              ov.dailyTrend?.length
                ? `<div class="adminTrendTable">
                    <div class="adminTrendHead">
                      <span>日期</span>
                      <span>DAU</span>
                      <span>采样峰值</span>
                      <span>人均时长</span>
                      <span>总活跃</span>
                    </div>
                    ${ov.dailyTrend
                      .map((d) => {
                        const barW = Math.max(d.dau > 0 ? 6 : 0, Math.round((d.dau / maxTrendDau) * 100));
                        return `<div class="adminTrendRow">
                          <span>${esc(d.day_key.slice(5))}</span>
                          <span class="adminTrendDau"><span class="adminTrendTrack"><i style="width:${barW}%"></i></span><b class="adminTrendNum">${d.dau}</b></span>
                          <span>${d.peak_online}</span>
                          <span>${esc(fmtDuration(d.avgDurationSec))}</span>
                          <span>${esc(fmtTotalMinutes(d.totalStudyMinutes))}</span>
                        </div>`;
                      })
                      .join('')}
                  </div>`
                : '<p class="muted" style="margin:8px 0 0;font-size:13px">暂无近 7 日趋势数据</p>'
            }
          </div>
        </div>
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
          <button type="button" class="${state.tab === 'motivation' ? 'on' : ''}" data-admin-tab="motivation">
            🏆 灯塔榜与昵称治理${ov.counts.nicknameReportsOpen ? ` (${ov.counts.nicknameReportsOpen} 待审)` : ''}
          </button>
        </div>

        ${
          state.tab === 'comments'
            ? renderCommentsTab()
            : state.tab === 'wiki'
            ? renderWikiTab()
            : state.tab === 'reports'
            ? renderReportsTab()
            : renderMotivationTab()
        }
      </section>
    `;

    // Bind top & settings controls
    root.querySelector('#btnAdminRefresh')?.addEventListener('click', refreshAll);
    root.querySelector('#btnAdminLogout')?.addEventListener('click', async () => {
      await adminApi.destroySession().catch(() => {});
      setStoredAdminToken('');
      state.authed = false;
      state.overview = null;
      draw();
      onNotify?.('已退出管理员登录并销毁服务端会话');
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
        state.cOffset = 0;
        await refreshActiveTab(true);
      });
    });
    root.querySelector('#adminCSubject')?.addEventListener('change', async (e) => {
      state.cSubject = e.target.value;
      state.cOffset = 0;
      await refreshActiveTab(true);
    });
    root.querySelector('#btnSearchComments')?.addEventListener('click', async () => {
      state.cQuery = root.querySelector('#adminCSearch')?.value?.trim() || '';
      state.cOffset = 0;
      await refreshActiveTab(true);
    });
    root.querySelectorAll('[data-c-act]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const act = btn.dataset.cAct;
        if (act === 'delete') {
          const ok = typeof confirm === 'function'
            ? confirm('确定要永久删除这条评论（及其名下所有子回复）吗？此操作不可撤销。')
            : true;
          if (!ok) return;
        }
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
        state.wOffset = 0;
        await refreshActiveTab(true);
      });
    });
    root.querySelectorAll('[data-w-act]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const sid = btn.dataset.sid;
        const action = btn.dataset.wAct;
        const noteEl = root.querySelector(`[data-w-note="${id}"]`);
        const reviewNote = noteEl?.value?.trim() || '';
        const r = await adminApi.reviewWikiSubmission(id, { action, reviewNote });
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
        state.rOffset = 0;
        await refreshActiveTab(true);
      });
    });
    root.querySelector('#adminRSubject')?.addEventListener('change', async (e) => {
      state.rSubject = e.target.value;
      state.rOffset = 0;
      await refreshActiveTab(true);
    });
    root.querySelectorAll('[data-r-act]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const noteEl = root.querySelector(`[data-r-note="${id}"]`);
        const patch = { status: btn.dataset.rAct };
        if (noteEl) patch.review_note = noteEl.value.trim();
        const r = await adminApi.updateReport(id, patch);
        if (!r.ok) return onNotify?.(r.error);
        onNotify?.('✓ 勘误状态已更新');
        await refreshAll();
      });
    });
    root.querySelectorAll('[data-r-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const ok = typeof confirm === 'function'
          ? confirm('确定要永久删除这条题库勘误记录吗？此操作不可撤销。')
          : true;
        if (!ok) return;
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

    // Motivation moderation tab handlers
    root.querySelectorAll('[data-mot-beacon]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const show = btn.dataset.motBeacon === '1';
        const r = await adminMotivationApi.moderate({ action: 'update_settings', show_study_beacon: show });
        if (!r.ok) return onNotify?.(r.error || '更新失败');
        onNotify?.(show ? '已开启全站灯塔榜展示' : '已隐藏全站灯塔榜');
        await refreshActiveTab(true);
      });
    });
    root.querySelector('#btnSavePoolHours')?.addEventListener('click', async () => {
      const h = Number(root.querySelector('#adminPoolHoursInput')?.value) || 100;
      const r = await adminMotivationApi.moderate({
        action: 'update_settings',
        daily_pool_target_min: Math.round(h * 60)
      });
      if (!r.ok) return onNotify?.(r.error || '保存失败');
      onNotify?.(`✓ 已更新每日共学目标为 ${h} 小时`);
      await refreshActiveTab(true);
    });
    root.querySelectorAll('[data-mot-act]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const r = await adminMotivationApi.moderate({
          action: btn.dataset.motAct,
          client_id: btn.dataset.cid || '',
          report_id: btn.dataset.rid || ''
        });
        if (!r.ok) return onNotify?.(r.error || '操作失败');
        onNotify?.('✓ 已执行治理操作');
        await refreshAll();
      });
    });
    root.querySelectorAll('[data-mr-status]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        state.mrStatus = btn.dataset.mrStatus;
        state.mrOffset = 0;
        await refreshActiveTab(true);
      });
    });
    root.querySelectorAll('[data-pager-key]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = btn.dataset.pagerKey;
        const delta = btn.dataset.pagerDir === 'next' ? ADMIN_PAGE_SIZE : -ADMIN_PAGE_SIZE;
        if (key === 'comments') state.cOffset = Math.max(0, state.cOffset + delta);
        else if (key === 'wiki') state.wOffset = Math.max(0, state.wOffset + delta);
        else if (key === 'reports') state.rOffset = Math.max(0, state.rOffset + delta);
        else if (key === 'mot_reports') state.mrOffset = Math.max(0, state.mrOffset + delta);
        else if (key === 'mot_board') state.mbOffset = Math.max(0, state.mbOffset + delta);
        await refreshActiveTab(true);
      });
    });
  }

  if (state.authed) {
    refreshAll();
  } else {
    draw();
  }
}
