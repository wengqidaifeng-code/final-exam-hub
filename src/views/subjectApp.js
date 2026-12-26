import { esc, renderRich, renderRichBlock, renderRichHtml, renderImageGallery } from '../core/render.js';
import { mountGiscus } from '../core/giscus.js';
import { REPO_CONFIG } from '../subjects/registry.js';
import {
  mergeWikiWithDraft,
  saveWikiDraft,
  openWikiEditorModal
} from './wikiEditorModal.js';
import {
  getMode,
  isSubjective,
  evaluateFill,
  judgeObjective,
  formatCorrectAnswer,
  isAnswered
} from '../core/judge.js';
import {
  loadSubjectDB,
  saveSubjectDB,
  defaultSubjectDB,
  getExamDate,
  daysUntil,
  normalizeIncomingPayload,
  previewAndMergeBundle,
  commitMergedBundle
} from '../core/storage.js';

function unique(a) {
  return [...new Set(a)];
}

function shuffle(a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

function bar(i, n) {
  const pct = n ? Math.min(100, (100 * i) / n) : 0;
  return `<div class="bar"><div style="width:${pct}%"></div></div>`;
}

function fold(title, body, open = false) {
  return `<details ${open ? 'open' : ''}><summary>${esc(title)}</summary>${body}</details>`;
}

export function createSubjectController({
  root,
  navEl,
  meta,
  data,
  initialTab = 'overview',
  onNotify,
  onOpenSync
}) {
  const CHAPTERS = data.chapters || [];
  const Q = data.questions || [];
  const EXAMPLES = data.examples || [];
  const CARDS = data.cards || [];
  const cfg = data.meta || {};

  const QMAP = new Map(Q.map((x) => [x.id, x]));
  const CMAP = new Map(CARDS.map((x) => [x.id, x]));
  const get = (id) => QMAP.get(id);
  const byId = (id) => QMAP.get(id) || CMAP.get(id);
  const ids = (a) => a.map((x) => x.id);
  const TYPES = cfg.types?.length ? cfg.types : unique(Q.map((x) => x.t));
  const TYPE_META = cfg.typeMeta || {};
  const byType = (t) => Q.filter((x) => x.t === t);
  const byCh = (c) => Q.filter((x) => x.ch === c);
  const SUB_TYPES = TYPES.filter((t) => byType(t).some(isSubjective));

  const TABS = [
    { id: 'overview', label: '课程主页' },
    { id: 'home', label: '刷题总览' },
    { id: 'types', label: cfg.tabLabels?.types || '分题型汇总' },
    { id: 'examples', label: cfg.tabLabels?.examples || '重点例题' },
    { id: 'subjective', label: cfg.tabLabels?.subjective || '大题默写' },
    { id: 'cards', label: cfg.tabLabels?.cards || '速记闪卡' },
    { id: 'chapters', label: cfg.tabLabels?.chapters || '章节要点' },
    { id: 'errors', label: '错题本' },
    { id: 'exams', label: '仿真模考' },
    { id: 'backup', label: '数据同步' }
  ];

  let db = loadSubjectDB(meta.id);
  let tab = TABS.some((t) => t.id === initialTab) ? initialTab : 'overview';
  let inPractice = false;
  let queue = [];
  let idx = 0;
  let draft = [];
  let shown = false;
  let result = null;
  let cardMode = false;
  let lastStatSnap = null;

  let typeState = {
    t: TYPES[0] || '',
    ch: -1,
    src: 'all',
    q: '',
    conceal: false,
    page: 1,
    allTypes: false
  };
  let subState = { t: 'all', ch: -1, q: '', conceal: false, onlyMark: '' };
  let chState = { ch: 0 };
  let errFilter = 'all';
  let examTimer = null;

  function save() {
    if (!saveSubjectDB(meta.id, db)) {
      onNotify('本地保存失败，建议点击顶部“同步进度”导出备份');
    }
  }

  function stopTimer() {
    if (examTimer) {
      clearInterval(examTimer);
      examTimer = null;
    }
  }

  const stat = (x) => db.stats[x.id] || { tries: 0, errors: 0, streak: 0, due: 0 };
  const done = (x) => stat(x).tries > 0;
  const wrong = (x) => stat(x).errors > 0 && stat(x).streak < 3;
  const due = (x) => stat(x).tries > 0 && stat(x).due <= Date.now();
  const mastered = (x) => stat(x).streak >= 3;
  const level = (x) => ['待巩固', '初识', '熟悉', '已掌握'][Math.min(3, stat(x).streak)];
  const countDone = (a) => a.filter(done).length;
  const countMastered = (a) => a.filter(mastered).length;

  function qLabel(x) {
    const parts = [x.chCode || `第${(x.ch ?? 0) + 1}章`];
    if (x.ky) parts.push('考研真题');
    else if (x.origType) parts.push(x.origType);
    if (x.n != null) parts.push(`#${x.n}`);
    if (x.pg) parts.push(`P${x.pg}`);
    return parts.join(' · ');
  }

  function logAttempt(x, ok) {
    const s = { ...stat(x) };
    const now = Date.now();
    s.tries++;
    if (!ok) s.errors++;
    s.streak = ok ? s.streak + 1 : 0;
    s.due = now + (ok ? [1, 3, 7, 14][Math.min(s.streak - 1, 3)] * 86400000 : 600000);
    db.stats[x.id] = s;
    save();
  }

  function renderNav() {
    navEl.innerHTML = TABS.map(
      (t) =>
        `<button type="button" class="${!inPractice && tab === t.id ? 'on' : ''}" data-tab="${t.id}">${esc(
          t.label
        )}</button>`
    ).join('');
    navEl.querySelectorAll('[data-tab]').forEach((b) => {
      b.addEventListener('click', () => go(b.dataset.tab));
    });
  }

  function view(html, top = true) {
    renderNav();
    root.innerHTML = html;
    if (top) {
      window.scrollTo(0, 0);
      const on = navEl.querySelector('.on');
      if (on) navEl.scrollLeft = on.offsetLeft - (navEl.clientWidth - on.clientWidth) / 2;
    }
  }

  function go(id) {
    stopTimer();
    tab = id;
    inPractice = false;
    cardMode = false;
    const renderers = {
      overview: renderOverview,
      home: renderHome,
      types: renderTypes,
      examples: renderExamples,
      subjective: renderSubjective,
      cards: renderCards,
      chapters: renderChapters,
      errors: renderErrors,
      exams: renderExams,
      backup: renderBackup
    };
    (renderers[id] || renderOverview)();
  }

  /* ================= COURSE OVERVIEW (课程主页 · 百科与讨论区) ================= */
  function renderOverview() {
    const n = countDone(Q);
    const m = countMastered(Q);
    const pct = Q.length ? Math.round((n / Q.length) * 100) : 0;
    const examDate = getExamDate(meta.id);
    const days = daysUntil(examDate);
    const dayText =
      days === null ? '未设定考试日' : days > 0 ? `距考试 ${days} 天` : days === 0 ? '今日考试' : '自主复习';

    const { wiki, hasDraft } = mergeWikiWithDraft(data.wiki, meta.id);

    const profileFields = [
      { label: '授课教师', value: wiki.teacher, icon: '👨‍🏫', empty: '暂未填写，欢迎补充' },
      { label: '适用专业 / 年级', value: wiki.major, icon: '🎓', empty: '暂未填写，欢迎补充' },
      { label: '建议认真复习时长', value: wiki.studyDuration, icon: '⏱️', empty: '暂未填写，欢迎学长学姐估算' },
      { label: '难度体感 / 挂科预警', value: wiki.difficulty, icon: '🧭', empty: '暂未填写，欢迎补充真实体感' },
      { label: '考核方式与题库依赖', value: wiki.examFormat, icon: '📝', empty: '暂未填写（如是否只考题库、闭卷规则等）', wide: true },
      { label: '考纲范围与重点提醒', value: wiki.scopeSummary, icon: '📚', empty: '暂未填写，欢迎补充考纲范围', wide: true }
    ];

    const tips = Array.isArray(wiki.tips) ? wiki.tips : [];
    const contributors = Array.isArray(wiki.contributors) ? wiki.contributors : [];
    const discussionUrl = `${REPO_CONFIG.url}/discussions`;

    view(`
      <div class="hero coursePortalHero">
        <div>
          <div class="row" style="margin-bottom:6px">
            <span class="portalBadge">${esc(meta.statusLabel)}</span>
            <span class="portalBadge subtle">${esc(dayText)}</span>
          </div>
          <h1>${esc(meta.name)}</h1>
          <p class="portalDesc">${esc(cfg.subtitle || meta.tagline)}</p>
          <div class="portalStatStrip">
            <span><b>${Q.length}</b> 题库总量</span>
            <span><b>${CHAPTERS.length}</b> 章节要点</span>
            <span><b>${CARDS.length}</b> 速记闪卡</span>
            <span><b>${m}</b> 已掌握</span>
          </div>
          <div class="row" style="margin-top:16px">
            <button type="button" class="cta" id="btnPortalStudy">${n > 0 ? '继续刷题复习 →' : '进入刷题自习室 →'}</button>
            <button type="button" class="ghost" id="btnPortalExam">进入仿真模考</button>
            <button type="button" class="ghost" id="btnPortalEditWiki">✏️ 编辑 / 补充课程百科</button>
          </div>
        </div>
        <div class="ring" style="--p:${pct}%"><div>${pct}%<small>刷题进度</small></div></div>
      </div>

      ${
        hasDraft
          ? `<div class="examBanner">
              <div class="between">
                <div><b>本地百科草稿预览中：</b>你当前的编辑仅在本机可见，提交管理员审核通过后才会对所有同学公开。</div>
                <div class="row">
                  <button type="button" class="primary miniBtn" id="btnReopenEditor">继续编辑 / 提交审核</button>
                  <button type="button" class="miniBtn" id="btnDiscardDraft">恢复官方版</button>
                </div>
              </div>
            </div>`
          : ''
      }

      <section class="wikiSection">
        <div class="between wikiSectionHead">
          <div>
            <h2>课程档案与考情百科</h2>
            <small>由同学们与学长学姐共同维护 · 未知信息默认留空 · 所有编辑经管理员审核通过后生效</small>
          </div>
          <button type="button" class="primary miniBtn" id="btnEditWikiCard">✏️ 编辑 / 补充信息</button>
        </div>

        <div class="wikiProfileGrid">
          ${profileFields
            .map(
              (f) => `
              <div class="wikiFieldCard ${f.wide ? 'wide' : ''} ${!f.value ? 'isEmpty' : ''}" data-open-wiki-editor="1" title="点击补充或修改该项">
                <div class="wikiFieldLabel"><span>${f.icon}</span> ${esc(f.label)}</div>
                <div class="wikiFieldVal">${f.value ? renderRich(f.value) : `<span class="emptyHint">${esc(f.empty)}</span>`}</div>
              </div>`
            )
            .join('')}
        </div>

        <div class="wikiTipsWrap">
          <div class="between" style="margin-bottom:10px">
            <h3 style="margin:0">学长学姐复习攻略与避坑指南（${tips.length}）</h3>
            ${wiki.updatedAt ? `<small>最近审核更新：${esc(wiki.updatedAt)}</small>` : ''}
          </div>
          ${
            tips.length
              ? `<div class="wikiTipList">${tips
                  .map(
                    (tip) => `
                  <article class="wikiTipCard">
                    <div class="between">
                      <strong>${esc(tip.title || '复习经验')}</strong>
                      <span class="pill">${esc(tip.tag || '学长学姐经验')}</span>
                    </div>
                    <div class="txt">${renderRich(tip.content)}</div>
                    <small>贡献者：${esc(tip.author || '匿名同学')}${tip.date ? ` · ${esc(tip.date)}` : ''}</small>
                  </article>`
                  )
                  .join('')}</div>`
              : `<div class="wikiEmptyBox">
                  <p><b>目前还没有学长学姐写下本科复习攻略</b></p>
                  <p class="muted">考完或复习完这门课的同学，欢迎点击下方按钮分享“只刷题库够不够”“大概需要认真学几天”“哪几章最容易挂科”等实用经验，管理员审核通过后将永久留在这里帮助下一届！</p>
                  <button type="button" id="btnWriteFirstTip">✏️ 我来写第一条百科经验（提交审核）</button>
                </div>`
          }
          ${
            contributors.length
              ? `<div class="contributorRow"><small>本课百科贡献者致谢：</small>${contributors
                  .map((c) => `<span class="pill ok">${esc(c)}</span>`)
                  .join('')}</div>`
              : ''
          }
        </div>
      </section>

      <section class="portalQuickModules">
        <div class="between">
          <h2>本课复习模块快捷入口</h2>
          <small>点击直达对应刷题或背诵工具</small>
        </div>
        <div class="portalModuleGrid">
          <button type="button" class="portalModBtn" data-jump-tab="home"><strong>📊 刷题总览</strong><small>进度环、到期复习与分章进度</small></button>
          <button type="button" class="portalModBtn" data-jump-tab="types"><strong>📖 ${esc(cfg.tabLabels?.types || '分题型汇总')}</strong><small>全库 ${Q.length} 题 · 支持遮罩自测与打印</small></button>
          <button type="button" class="portalModBtn" data-jump-tab="cards"><strong>⚡ ${esc(cfg.tabLabels?.cards || '速记闪卡')}</strong><small>${CARDS.length} 张高频卡片间隔记忆</small></button>
          <button type="button" class="portalModBtn" data-jump-tab="exams"><strong>⏱️ 仿真模考</strong><small>按真实考卷结构限时自测</small></button>
        </div>
      </section>

      <section class="commentsSection">
        <div class="between" style="margin-bottom:12px">
          <div>
            <h2>课程讨论区（点赞与回复）</h2>
            <small>由 GitHub Discussions 驱动 · 支持点赞（Reactions）、楼中楼回复、Markdown 与管理员置顶管理</small>
          </div>
          <a class="extLinkBtn" href="${esc(discussionUrl)}" target="_blank" rel="noopener noreferrer">在 GitHub Discussions 查看 ↗</a>
        </div>
        <div id="giscusMount" class="giscusHost"></div>
        <p class="muted" style="margin-top:12px;font-size:13px">
          提示：首次发表评论或点赞需登录 GitHub 账号；若页面内暂未显示输入框，请管理员前往
          <a href="https://github.com/apps/giscus" target="_blank" rel="noopener noreferrer">github.com/apps/giscus</a>
          为本仓库授权一次即可永久启用页内评论与点赞。
        </p>
      </section>
    `);

    const openEditor = () =>
      openWikiEditorModal({
        meta,
        officialWiki: data.wiki,
        onDraftChanged: () => renderOverview(),
        onNotify
      });

    root.querySelector('#btnPortalStudy')?.addEventListener('click', () => go('home'));
    root.querySelector('#btnPortalExam')?.addEventListener('click', () => go('exams'));
    root.querySelector('#btnPortalEditWiki')?.addEventListener('click', openEditor);
    root.querySelector('#btnEditWikiCard')?.addEventListener('click', openEditor);
    root.querySelector('#btnWriteFirstTip')?.addEventListener('click', openEditor);
    root.querySelector('#btnReopenEditor')?.addEventListener('click', openEditor);
    root.querySelector('#btnDiscardDraft')?.addEventListener('click', () => {
      saveWikiDraft(meta.id, null);
      onNotify('已恢复官方审核版课程百科');
      renderOverview();
    });
    root.querySelectorAll('[data-open-wiki-editor]').forEach((el) => {
      el.addEventListener('click', openEditor);
    });
    root.querySelectorAll('[data-jump-tab]').forEach((b) => {
      b.addEventListener('click', () => go(b.dataset.jumpTab));
    });

    mountGiscus(root.querySelector('#giscusMount'), {
      term: `subject:${meta.id}`,
      theme: 'light'
    });
  }

  function start(qIds, i = 0) {
    if (!qIds || !qIds.length) {
      onNotify('当前没有可练的题目');
      return;
    }
    stopTimer();
    inPractice = true;
    queue = [...qIds];
    cardMode = !get(queue[0]);
    move(Math.max(0, Math.min(i, queue.length - 1)));
  }

  function move(i) {
    idx = i;
    draft = [];
    shown = false;
    result = null;
    lastStatSnap = null;
    if (i >= queue.length) {
      inPractice = false;
      view(`
        <section>
          <h2>本轮练习已完成！</h2>
          <p>共完成 <b>${queue.length}</b> 题。坚持按题型刷题 + 复盘错题，考前稳步提分。</p>
          <div class="row">
            <button type="button" class="primary" id="btnRetryRound">再练一遍</button>
            <button type="button" id="btnBackTab">返回上一页</button>
          </div>
        </section>
      `);
      root.querySelector('#btnRetryRound')?.addEventListener('click', () => start(queue, 0));
      root.querySelector('#btnBackTab')?.addEventListener('click', () => go(tab));
      return;
    }
    if (!cardMode) {
      db.last = queue[i];
      save();
    }
    renderPractice(true);
  }

  /* ================= HOME ================= */
  function renderHome() {
    const n = countDone(Q);
    const m = countMastered(Q);
    const pct = Q.length ? Math.round((n / Q.length) * 100) : 0;
    const dueQs = Q.filter(due);
    const wrongQs = Q.filter(wrong);
    const next = (db.last && get(db.last) && !done(get(db.last)) ? get(db.last) : Q.find((x) => !done(x))) || Q[0];
    const examDate = getExamDate(meta.id);
    const days = daysUntil(examDate);
    const dayInfo =
      days === null
        ? ''
        : days > 0
          ? ` · 距考试还有 ${days} 天`
          : days === 0
            ? ' · 今日考试'
            : '';

    const overviewCards =
      cfg.examOverview && cfg.examOverview.length
        ? cfg.examOverview
        : TYPES.map((t) => ({
            type: t,
            countText: String(byType(t).length),
            exam: TYPE_META[t]?.exam || `收录 ${byType(t).length} 题`
          }));

    const hasKaoyan = Q.some((x) => x.ky);

    view(`
      <div class="hero">
        <div>
          <small>${esc(cfg.subtitle || meta.tagline)}${esc(dayInfo)}</small>
          <h1>${esc(cfg.heroTitle || meta.name)}</h1>
          <p>收录 <b>${CHAPTERS.length}</b> 章共 <b>${Q.length}</b> 道题${
            hasKaoyan ? `（含 ${Q.filter((x) => x.ky).length} 道考研真题）` : ''
          } · 已练 ${n} 题 · 已掌握 ${m} 题</p>
          <div class="row">
            <button type="button" class="cta" id="btnGoTypes">按题型浏览汇总 →</button>
            ${
              EXAMPLES.length
                ? `<button type="button" class="ghost" id="btnGoExamples">${esc(
                    cfg.tabLabels?.examples || '重点例题'
                  )}（${EXAMPLES.length}）</button>`
                : ''
            }
            ${
              next
                ? `<button type="button" class="ghost" id="btnContinueNext">继续刷题：${esc(next.chCode)} ${esc(
                    next.t
                  )}</button>`
                : ''
            }
          </div>
        </div>
        <div class="ring" style="--p:${pct}%"><div>${pct}%<small>总进度</small></div></div>
      </div>

      ${cfg.examNotice ? `<div class="examBanner">${renderRichHtml(cfg.examNotice)}</div>` : ''}

      ${
        db.exam
          ? `<section><div class="between">
              <div><b>检测到未完成的仿真模考草稿</b><br><small>${esc(db.exam.title)} · 已答 ${
                Object.keys(db.exam.a || {}).length
              } / ${db.exam.q.length} 题</small></div>
              <button type="button" class="primary" id="btnResumeExam">继续模考 →</button>
            </div></section>`
          : ''
      }

      <section>
        <div class="between">
          <h2>按考试题型快速直达</h2>
          <button type="button" class="primary" id="btnGoExams">进入仿真模考</button>
        </div>
        <div class="statGrid">
          ${overviewCards
            .map(
              (x) => `
            <button type="button" class="statCard" data-open-type="${esc(x.type)}">
              <span class="pill">${esc(x.type)}</span>
              <div class="numBig">${esc(String(x.countText))}</div>
              <div class="subInfo">${esc(x.exam)}</div>
            </button>`
            )
            .join('')}
        </div>
        <div class="row">
          <button type="button" class="primary" id="btnStartDue" ${!dueQs.length ? 'disabled' : ''}>到期复习 · ${
            dueQs.length
          }</button>
          <button type="button" id="btnGoErrors" ${!wrongQs.length ? 'disabled' : ''}>错题本 · ${
            wrongQs.length
          }</button>
          <button type="button" id="btnRandObj" ${!Q.some((x) => !isSubjective(x)) ? 'disabled' : ''}>随机刷客观题</button>
          ${hasKaoyan ? `<button type="button" id="btnKaoyan">专刷考研真题</button>` : ''}
          ${CARDS.length ? `<button type="button" id="btnGoCards">背诵 ${CARDS.length} 张速记闪卡</button>` : ''}
        </div>
      </section>

      <section>
        <div class="between">
          <h2>全书 ${CHAPTERS.length} 章学习进度</h2>
          <small>点击任意章节查看重点难点或直接刷本章题</small>
        </div>
        <div class="grid">
          ${CHAPTERS.map((c) => {
            const a = byCh(c.ch);
            const d = countDone(a);
            return `
              <section class="chapterCard">
                <div class="between">
                  <span class="pill">${esc(c.code)}</span>
                  <small>共 ${a.length} 题 · 已练 ${d}</small>
                </div>
                <h3 style="margin:8px 0 6px">${esc(c.title)}</h3>
                ${bar(d, a.length)}
                <div class="row">
                  <button type="button" class="primary" data-ch-start="${c.ch}" ${!a.length ? 'disabled' : ''}>刷本章题</button>
                  <button type="button" data-ch-view="${c.ch}">本章要点</button>
                </div>
              </section>`;
          }).join('')}
        </div>
      </section>
    `);

    root.querySelector('#btnGoTypes')?.addEventListener('click', () => go('types'));
    root.querySelector('#btnGoExamples')?.addEventListener('click', () => go('examples'));
    root.querySelector('#btnGoExams')?.addEventListener('click', () => go('exams'));
    root.querySelector('#btnResumeExam')?.addEventListener('click', () => go('exams'));
    root.querySelector('#btnContinueNext')?.addEventListener('click', () => start(ids(Q), Q.indexOf(next)));
    root.querySelector('#btnStartDue')?.addEventListener('click', () => start(ids(dueQs)));
    root.querySelector('#btnGoErrors')?.addEventListener('click', () => go('errors'));
    root.querySelector('#btnRandObj')?.addEventListener('click', () => {
      const pool = Q.filter((x) => !isSubjective(x));
      start(shuffle(ids(pool)).slice(0, Math.min(20, pool.length)));
    });
    root.querySelector('#btnKaoyan')?.addEventListener('click', () => {
      typeState = { ...typeState, t: TYPES[0], ch: -1, src: 'kaoyan', q: '', page: 1, allTypes: true };
      go('types');
    });
    root.querySelector('#btnGoCards')?.addEventListener('click', () => go('cards'));

    root.querySelectorAll('[data-open-type]').forEach((b) => {
      b.addEventListener('click', () => {
        typeState = { ...typeState, t: b.dataset.openType, ch: -1, src: 'all', q: '', page: 1, allTypes: false };
        go('types');
      });
    });
    root.querySelectorAll('[data-ch-start]').forEach((b) => {
      b.addEventListener('click', () => start(ids(byCh(Number(b.dataset.chStart)))));
    });
    root.querySelectorAll('[data-ch-view]').forEach((b) => {
      b.addEventListener('click', () => {
        chState.ch = Number(b.dataset.chView);
        go('chapters');
      });
    });
  }

  /* ================= TYPES SUMMARY (分题型汇总) ================= */
  function filteredTypeList() {
    const s = typeState;
    const kw = s.q.trim().toLowerCase();
    return Q.filter((x) => {
      if (!s.allTypes && x.t !== s.t) return false;
      if (s.ch !== -1 && x.ch !== s.ch) return false;
      if (s.src === 'normal' && x.ky) return false;
      if (s.src === 'kaoyan' && !x.ky) return false;
      if (s.src === 'example' && !x.ex) return false;
      if (s.src === 'wrong' && !wrong(x)) return false;
      if (s.src.startsWith('paper:') && x.paper !== s.src.slice(6)) return false;
      if (!kw) return true;
      const hay = [
        x.id,
        x.chCode,
        x.t,
        x.paper,
        x.paperLabel,
        x.pg ? `p${x.pg}` : '',
        x.q,
        x.mat,
        ...(x.o || []),
        ...(x.a || []),
        x.ans,
        x.key,
        x.kyTag,
        x.ex
      ]
        .join(' ')
        .toLowerCase();
      return kw.split(/\s+/).every((k) => hay.includes(k));
    });
  }

  function renderWalkthrough(walk) {
    if (!walk || !walk.lines?.length) return '';
    const stepsHtml = walk.lines
      .map(
        (pair, i) => `
        <div class="step">
          <span>${i + 1}</span>
          <div>
            <div class="stepFormula">${renderRich(pair[0])}</div>
            ${pair[1] ? `<div class="txt">${renderRich(pair[1])}</div>` : ''}
          </div>
        </div>`
      )
      .join('');
    return fold(`分步拆解 · ${walk.title || `${walk.lines.length} 步`}`, `<div class="steps">${stepsHtml}</div>`);
  }

  function renderSummaryCard(x, seq) {
    const isChoice = (x.o || []).length > 0;
    const longOpt = isChoice && x.o.some((o) => String(o).length > 26);
    const ansStr = formatCorrectAnswer(x);
    return `
      <article class="qCard ${x.ex ? 'isEx' : ''}" id="card-${esc(x.id)}">
        <div class="qHead">
          <div class="row">
            <span class="pill">${seq} · ${esc(typeState.allTypes ? `${x.t} · ` : '')}${esc(x.chCode)}</span>
            ${x.pg ? `<small>P${esc(x.pg)}</small>` : ''}
            ${x.paperLabel ? `<span class="pill blue">${esc(x.paperLabel)}</span>` : ''}
            ${x.ky ? `<span class="pill blue">考研真题 · ${esc(x.kyTag)}</span>` : ''}
            ${x.ex ? `<span class="pill gold">★ ${esc(x.ex)}</span>` : ''}
            ${x.warn ? `<span class="pill warn">⚠ 勘误提示</span>` : ''}
            ${done(x) ? `<span class="pill ${wrong(x) ? 'warn' : 'ok'}">${level(x)}</span>` : ''}
          </div>
          <button type="button" class="noPrint miniBtn" data-solo="${esc(x.id)}">单练此题</button>
        </div>
        ${x.mat ? `<div class="matBox"><b>【材料 / 原文】</b>\n${renderRich(x.mat, x.img)}</div>` : ''}
        <div class="qStem">${renderRich(x.q, x.img)}</div>
        ${renderImageGallery(x.img, `${x.mat || ''} ${x.q || ''}`)}
        ${
          isChoice
            ? `<div class="optList ${longOpt ? 'singleCol' : ''}">${x.o
                .map((o, j) => {
                  const L = 'ABCDEFGH'[j];
                  const hit = (x.a || []).includes(L);
                  return `<div class="optItem ${hit ? 'ansHit' : ''}"><b>${L}.</b><span>${renderRich(o, x.img)}</span></div>`;
                })
                .join('')}</div>`
            : ''
        }
        ${x.warn ? `<div class="warn"><b>勘误提醒：</b>${renderRich(x.warn)}</div>` : ''}
        <div class="ansPanel">
          ${
            ansStr
              ? `<div><b>参考答案：${renderRich(ansStr)}</b>${
                  x.jNote ? ` <span class="pill warn">${esc(x.jNote)}</span>` : ''
                }</div>`
              : `<div><b>参考答案</b></div>`
          }
          ${x.ans ? `<div class="ansText">${renderRich(x.ans, x.img)}</div>` : ''}
          ${renderWalkthrough(x.walk)}
          ${x.key ? `<div class="keyTag">速记：${renderRich(x.key)}</div>` : ''}
        </div>
        <button type="button" class="peekBtn noPrint" data-peek="1">显示本题答案</button>
      </article>
    `;
  }

  function bindSummaryInteractions(container) {
    container.querySelectorAll('[data-solo]').forEach((b) => {
      b.addEventListener('click', () => start([b.dataset.solo]));
    });
    container.querySelectorAll('[data-peek]').forEach((b) => {
      b.addEventListener('click', () => b.parentNode.classList.add('peek'));
    });
  }

  function renderTypes() {
    const s = typeState;
    const list = filteredTypeList();
    const pageSize = 40;
    const pages = Math.max(1, Math.ceil(list.length / pageSize));
    if (s.page > pages) s.page = 1;
    const slice = list.slice((s.page - 1) * pageSize, s.page * pageSize);
    const tMeta = s.allTypes
      ? { exam: `全库共 ${Q.length} 题`, desc: '跨题型检索本科全部题目' }
      : TYPE_META[s.t] || { exam: `共 ${byType(s.t).length} 题`, desc: '' };

    const sourceFilters = cfg.sourceFilters || [
      { id: 'all', label: '全部来源' },
      { id: 'example', label: '仅重点例题' },
      { id: 'wrong', label: '仅待巩固错题' }
    ];

    const tabsHtml = `<div class="typeTabs">${TYPES.map(
      (t) =>
        `<button type="button" class="${!s.allTypes && s.t === t ? 'on' : ''}" data-pick-type="${esc(t)}">${esc(
          t
        )} (${byType(t).length})</button>`
    ).join('')}</div>`;

    const chOpts =
      `<option value="-1">全部章节（${CHAPTERS.length}章）</option>` +
      CHAPTERS.map(
        (c) => `<option value="${c.ch}" ${s.ch === c.ch ? 'selected' : ''}>${esc(`${c.code} · ${c.title}`)}</option>`
      ).join('');

    const cardsHtml = slice.length
      ? slice.map((x, i) => renderSummaryCard(x, (s.page - 1) * pageSize + i + 1)).join('')
      : `<section><p class="muted">当前筛选条件下暂无题目，请切换来源或清空关键词。</p><button type="button" id="btnResetTypeFilter">重置筛选</button></section>`;

    const pagerHtml =
      pages > 1
        ? `<div class="pager noPrint">
            <button type="button" id="btnPrevPage" ${s.page <= 1 ? 'disabled' : ''}>上一页</button>
            <small>第 ${s.page} / ${pages} 页（共 ${list.length} 题）</small>
            <button type="button" id="btnNextPage" ${s.page >= pages ? 'disabled' : ''}>下一页</button>
          </div>`
        : '';

    view(`
      <div class="bookTop">
        <div>
          <small>分题型全量汇总 · 既可直接阅读/打印背诵，也可遮住答案自测或进入交互刷题</small>
          <h1>${s.allTypes ? `全库总汇（共 ${Q.length} 题）` : `${esc(s.t)}总汇（共 ${byType(s.t).length} 题）`}</h1>
          <p>${esc(tMeta.exam)}${tMeta.desc ? `　|　${esc(tMeta.desc)}` : ''}</p>
        </div>
      </div>
      ${tabsHtml}
      <div class="bookTools noPrint">
        <div class="row">
          <select id="selTypeCh" aria-label="按章筛选">${chOpts}</select>
          <select id="selTypeSrc" aria-label="按来源筛选">
            ${sourceFilters
              .map(
                (f) => `<option value="${esc(f.id)}" ${s.src === f.id ? 'selected' : ''}>${esc(f.label)}</option>`
              )
              .join('')}
          </select>
          <button type="button" id="btnToggleAllTypes" class="${s.allTypes ? 'on' : ''}">${
            s.allTypes ? `✓ 正搜全库 ${Q.length} 题` : '跨题型搜全库'
          }</button>
          <input type="search" id="typeSearch" placeholder="搜题干、答案、页码、关键词..." value="${esc(s.q)}">
        </div>
        <div class="between" style="margin-top:12px">
          <small id="typeCount">当前匹配 <b>${list.length}</b> 题</small>
          <div class="row">
            <button type="button" id="btnConcealTypes" class="${s.conceal ? 'on' : ''}">${
              s.conceal ? '✓ 已遮住答案（点击展开）' : '遮住答案自测'
            }</button>
            <button type="button" class="primary" id="btnStartFiltered" ${!list.length ? 'disabled' : ''}>顺序刷当前结果 →</button>
            <button type="button" id="btnShuffleFiltered" ${!list.length ? 'disabled' : ''}>随机抽刷</button>
            <button type="button" id="btnPrintPage">打印当前页</button>
          </div>
        </div>
      </div>
      <div id="typeWrap" class="${s.conceal ? 'conceal' : ''}">${cardsHtml}${pagerHtml}</div>
    `);

    const wrap = root.querySelector('#typeWrap');
    bindSummaryInteractions(wrap);

    root.querySelectorAll('[data-pick-type]').forEach((b) => {
      b.addEventListener('click', () => {
        typeState.allTypes = false;
        typeState.t = b.dataset.pickType;
        typeState.page = 1;
        renderTypes();
      });
    });
    root.querySelector('#selTypeCh')?.addEventListener('change', (e) => {
      typeState.ch = Number(e.target.value);
      typeState.page = 1;
      renderTypes();
    });
    root.querySelector('#selTypeSrc')?.addEventListener('change', (e) => {
      typeState.src = e.target.value;
      typeState.page = 1;
      renderTypes();
    });
    root.querySelector('#btnToggleAllTypes')?.addEventListener('click', () => {
      typeState.allTypes = !typeState.allTypes;
      typeState.page = 1;
      renderTypes();
    });
    root.querySelector('#typeSearch')?.addEventListener('input', (e) => {
      typeState.q = e.target.value;
      typeState.page = 1;
      const cur = filteredTypeList();
      root.querySelector('#typeCount').innerHTML = `当前匹配 <b>${cur.length}</b> 题`;
      wrap.innerHTML =
        (cur.length
          ? cur.slice(0, pageSize).map((x, i) => renderSummaryCard(x, i + 1)).join('')
          : '<section><p class="muted">没有匹配的题目。</p></section>') +
        (cur.length > pageSize
          ? `<div class="pager noPrint"><small>仅显示前 ${pageSize} 题，输入更精确关键词可进一步缩小范围</small></div>`
          : '');
      bindSummaryInteractions(wrap);
    });
    root.querySelector('#btnConcealTypes')?.addEventListener('click', () => {
      typeState.conceal = !typeState.conceal;
      renderTypes();
    });
    root.querySelector('#btnStartFiltered')?.addEventListener('click', () => start(ids(filteredTypeList())));
    root.querySelector('#btnShuffleFiltered')?.addEventListener('click', () => start(shuffle(ids(filteredTypeList()))));
    root.querySelector('#btnPrintPage')?.addEventListener('click', () => window.print());
    root.querySelector('#btnPrevPage')?.addEventListener('click', () => {
      typeState.page--;
      renderTypes();
    });
    root.querySelector('#btnNextPage')?.addEventListener('click', () => {
      typeState.page++;
      renderTypes();
    });
    root.querySelector('#btnResetTypeFilter')?.addEventListener('click', () => {
      typeState.ch = -1;
      typeState.src = 'all';
      typeState.q = '';
      renderTypes();
    });
  }

  /* ================= EXAMPLES (重点例题 / 考纲策略) ================= */
  function renderExamples() {
    const templates = cfg.examTemplates || [];
    view(`
      <div class="bookTop">
        <div>
          <small>考纲规则、高频题型与精选典型例题精讲</small>
          <h1>${esc(cfg.tabLabels?.examples || '重点例题')}与应试策略</h1>
          <p>共收录 ${EXAMPLES.length} 道精选重点例题 / 范例解析</p>
        </div>
      </div>

      ${
        cfg.examStrategyHtml
          ? `<section>
              <h2>一、考试题型与备考策略</h2>
              <div class="examBanner">${renderRichHtml(cfg.examStrategyHtml)}</div>
              ${
                templates.length
                  ? `<div class="row">${templates
                      .slice(0, 2)
                      .map(
                        (tpl, i) =>
                          `<button type="button" class="${i === 0 ? 'primary' : ''}" data-start-tpl="${esc(
                            tpl.id
                          )}">${esc(tpl.title)}</button>`
                      )
                      .join('')}</div>`
                  : ''
              }
            </section>`
          : ''
      }

      ${
        EXAMPLES.length
          ? EXAMPLES.map(
              (ex) => `
              <section>
                <div class="between">
                  <div class="row">
                    <span class="pill gold">★ ${esc(ex.kind)}</span>
                    ${ex.score ? `<span class="pill">${esc(ex.score)}</span>` : ''}
                  </div>
                  <small>${esc(ex.source || '')}</small>
                </div>
                <h2 style="margin-top:10px">${renderRich(ex.title)}</h2>
                ${
                  ex.teacherKeys
                    ? `<div class="hint"><b>核心得分点 / 关键词</b><br>${renderRich(ex.teacherKeys)}</div>`
                    : ''
                }
                ${ex.material ? `<div class="matBox"><b>【材料 / 原文】</b>\n${renderRich(ex.material)}</div>` : ''}
                ${ex.subQ ? `<div class="qStem"><b>【题目设问】</b>\n${renderRich(ex.subQ)}</div>` : ''}
                ${fold(
                  '展开完整参考答案与解析',
                  `<div class="ansPanel"><div class="ansText">${renderRich(ex.fullAns)}</div></div>`,
                  true
                )}
                ${ex.tips ? `<div class="warn"><b>答题模板与技巧：</b>${renderRich(ex.tips)}</div>` : ''}
                ${fold(
                  '考前手打默写（本页临时练习）',
                  '<textarea placeholder="试着按核心得分点默写或试译，再对照上方参考答案检查遗漏..."></textarea>'
                )}
                ${
                  ex.linkId && get(ex.linkId)
                    ? `<div style="margin-top:12px"><button type="button" class="primary" data-solo-ex="${esc(
                        ex.linkId
                      )}">进入本题交互练习 →</button></div>`
                    : ''
                }
              </section>`
            ).join('')
          : `<section><p class="muted">本科目重点例题持续整理扩充中，可先前往「章节要点」与「分题型汇总」刷题。</p></section>`
      }
    `);

    root.querySelectorAll('[data-start-tpl]').forEach((b) => {
      b.addEventListener('click', () => beginExamTemplate(b.dataset.startTpl));
    });
    root.querySelectorAll('[data-solo-ex]').forEach((b) => {
      b.addEventListener('click', () => start([b.dataset.soloEx]));
    });
  }

  /* ================= SUBJECTIVE (大题背诵 / 默写) ================= */
  function filteredSubs() {
    const s = subState;
    const kw = s.q.trim().toLowerCase();
    return Q.filter((x) => {
      if (!isSubjective(x)) return false;
      if (s.t !== 'all' && x.t !== s.t) return false;
      if (s.ch !== -1 && x.ch !== s.ch) return false;
      if (s.onlyMark === 'done' && db.subMarks[x.id] !== 'done') return false;
      if (s.onlyMark === 'review' && db.subMarks[x.id] !== 'review') return false;
      if (s.onlyMark === 'todo' && db.subMarks[x.id] === 'done') return false;
      if (!kw) return true;
      return [x.chCode, x.pg ? `p${x.pg}` : '', x.q, x.mat, x.ans, x.key].join(' ').toLowerCase().includes(kw);
    });
  }

  function renderSubCards(list) {
    if (!list.length) return '<section><p class="muted">当前条件下暂无主观题。</p></section>';
    return list
      .map((x, i) => {
        const mk = db.subMarks[x.id] || '';
        return `
          <article class="qCard ${x.ex ? 'isEx' : ''}">
            <div class="qHead">
              <div class="row">
                <span class="pill">${i + 1} · ${esc(x.t)}</span>
                <span class="pill blue">${esc(x.chCode)}${x.pg ? ` · P${esc(x.pg)}` : ''}</span>
                ${x.ky ? `<span class="pill blue">${esc(x.kyTag)}</span>` : ''}
                ${x.ex ? `<span class="pill gold">★ ${esc(x.ex)}</span>` : ''}
              </div>
              <div class="row">
                <button type="button" class="miniBtn ${mk === 'done' ? 'good' : ''}" data-sub-mark="${esc(
                  x.id
                )}" data-tag="done">${mk === 'done' ? '✓ 已掌握' : '标已掌握'}</button>
                <button type="button" class="miniBtn ${mk === 'review' ? 'bad' : ''}" data-sub-mark="${esc(
                  x.id
                )}" data-tag="review">${mk === 'review' ? '↻ 再背中' : '标再背'}</button>
              </div>
            </div>
            ${x.mat ? `<div class="matBox"><b>【材料 / 原文】</b>\n${renderRich(x.mat, x.img)}</div>` : ''}
            <div class="qStem">${renderRich(x.q, x.img)}</div>
            ${renderImageGallery(x.img, `${x.mat || ''} ${x.q || ''}`)}
            ${x.key ? `<div class="keyTag">得分关键词：${renderRich(x.key)}</div>` : ''}
            <div class="ansPanel">
              <b>完整参考答案</b>
              <div class="ansText">${renderRich(x.ans, x.img)}</div>
              ${renderWalkthrough(x.walk)}
            </div>
            <button type="button" class="peekBtn noPrint" data-peek="1">展开参考答案</button>
          </article>
        `;
      })
      .join('');
  }

  function bindSubInteractions(wrap) {
    wrap.querySelectorAll('[data-sub-mark]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.subMark;
        const tag = b.dataset.tag;
        db.subMarks[id] = db.subMarks[id] === tag ? '' : tag;
        save();
        renderSubjective(false);
      });
    });
    wrap.querySelectorAll('[data-peek]').forEach((b) => {
      b.addEventListener('click', () => b.parentNode.classList.add('peek'));
    });
  }

  function renderSubjective(top = true) {
    const allSubs = Q.filter(isSubjective);
    const doneCnt = allSubs.filter((x) => db.subMarks[x.id] === 'done').length;
    const revCnt = allSubs.filter((x) => db.subMarks[x.id] === 'review').length;
    const list = filteredSubs();
    const s = subState;

    view(
      `
      <div class="bookTop">
        <div>
          <small>攻克主观大题 / 翻译 / 推导计算 · 共 ${allSubs.length} 题</small>
          <h1>${esc(cfg.tabLabels?.subjective || '大题背诵与默写本')}</h1>
          <p>已掌握 ${doneCnt} / ${allSubs.length} 题　·　标记再背 ${revCnt} 题</p>
        </div>
      </div>
      <div class="bookTools noPrint">
        <div class="row">
          <button type="button" class="${s.t === 'all' ? 'on' : ''}" data-sub-type="all">全部主观 (${allSubs.length})</button>
          ${SUB_TYPES.map(
            (t) =>
              `<button type="button" class="${s.t === t ? 'on' : ''}" data-sub-type="${esc(t)}">${esc(t)} (${
                byType(t).filter(isSubjective).length
              })</button>`
          ).join('')}
        </div>
        <div class="row" style="margin-top:10px">
          <select id="selSubCh" aria-label="章节">
            <option value="-1">全部章节</option>
            ${CHAPTERS.map(
              (c) => `<option value="${c.ch}" ${s.ch === c.ch ? 'selected' : ''}>${esc(`${c.code} · ${c.title}`)}</option>`
            ).join('')}
          </select>
          <select id="selSubMark" aria-label="掌握状态">
            <option value="" ${s.onlyMark === '' ? 'selected' : ''}>全部状态</option>
            <option value="todo" ${s.onlyMark === 'todo' ? 'selected' : ''}>未掌握</option>
            <option value="review" ${s.onlyMark === 'review' ? 'selected' : ''}>↻ 重点再背 (${revCnt})</option>
            <option value="done" ${s.onlyMark === 'done' ? 'selected' : ''}>✓ 已掌握 (${doneCnt})</option>
          </select>
          <input type="search" id="subSearch" placeholder="搜索大题关键词、页码..." value="${esc(s.q)}">
        </div>
        <div class="between" style="margin-top:10px">
          <small id="subCount">当前显示 <b>${list.length}</b> 道主观题</small>
          <div class="row">
            <button type="button" id="btnConcealSub" class="${s.conceal ? 'on' : ''}">${
              s.conceal ? '✓ 已遮正文（只看关键词）' : '遮住正文背诵'
            }</button>
            <button type="button" class="primary" id="btnStartSub" ${!list.length ? 'disabled' : ''}>顺序默写练习 →</button>
            <button type="button" id="btnShuffleSub" ${!list.length ? 'disabled' : ''}>随机抽背</button>
          </div>
        </div>
      </div>
      <div id="subWrap" class="${s.conceal ? 'conceal' : ''}">${renderSubCards(list)}</div>
    `,
      top
    );

    const wrap = root.querySelector('#subWrap');
    bindSubInteractions(wrap);

    root.querySelectorAll('[data-sub-type]').forEach((b) => {
      b.addEventListener('click', () => {
        subState.t = b.dataset.subType;
        renderSubjective();
      });
    });
    root.querySelector('#selSubCh')?.addEventListener('change', (e) => {
      subState.ch = Number(e.target.value);
      renderSubjective();
    });
    root.querySelector('#selSubMark')?.addEventListener('change', (e) => {
      subState.onlyMark = e.target.value;
      renderSubjective();
    });
    root.querySelector('#subSearch')?.addEventListener('input', (e) => {
      subState.q = e.target.value;
      const cur = filteredSubs();
      root.querySelector('#subCount').innerHTML = `当前显示 <b>${cur.length}</b> 道主观题`;
      wrap.innerHTML = renderSubCards(cur);
      bindSubInteractions(wrap);
    });
    root.querySelector('#btnConcealSub')?.addEventListener('click', () => {
      subState.conceal = !subState.conceal;
      renderSubjective(false);
    });
    root.querySelector('#btnStartSub')?.addEventListener('click', () => start(ids(filteredSubs())));
    root.querySelector('#btnShuffleSub')?.addEventListener('click', () => start(shuffle(ids(filteredSubs()))));
  }

  /* ================= FLASHCARDS (速记闪卡) ================= */
  function renderCards() {
    const cats = cfg.cardCategories?.length ? cfg.cardCategories : unique(CARDS.map((c) => c.cat));
    const dueC = CARDS.filter(due);
    const wrongC = CARDS.filter(wrong);

    view(`
      <div class="bookTop">
        <div>
          <small>碎片时间高频记忆 · 点击翻转卡片并间隔复习（1 / 3 / 7 / 14 天）</small>
          <h1>高频考点速记闪卡（${CARDS.length} 张）</h1>
          <p>覆盖核心概念、公式定理、易错辨析与得分口诀</p>
        </div>
      </div>
      <section>
        <h2>快速开刷</h2>
        <div class="row">
          <button type="button" class="primary" id="btnDueCards" ${!dueC.length ? 'disabled' : ''}>到期复习卡片 · ${
            dueC.length
          }</button>
          <button type="button" id="btnWrongCards" ${!wrongC.length ? 'disabled' : ''}>待巩固卡片 · ${
            wrongC.length
          }</button>
          <button type="button" id="btnAllCards" ${!CARDS.length ? 'disabled' : ''}>全部 ${
            CARDS.length
          } 张随机抽背</button>
        </div>
      </section>
      <div class="grid">
        ${cats
          .map((cat) => {
            const a = CARDS.filter((c) => c.cat === cat);
            const d = countDone(a);
            const m = countMastered(a);
            return `
              <section>
                <div class="between"><h2>${esc(cat)}</h2><span class="pill">${a.length} 张</span></div>
                <small>已背 ${d} / ${a.length} · 已掌握 ${m}</small>
                ${bar(d, a.length)}
                <div class="row">
                  <button type="button" class="primary" data-card-seq="${esc(cat)}">顺序背诵</button>
                  <button type="button" data-card-rand="${esc(cat)}">随机抽卡</button>
                </div>
                ${fold(
                  '展开本组卡片目录',
                  a
                    .map(
                      (c) =>
                        `<div class="cardDirItem"><b>${renderRich(c.ask)}</b><div class="txt cardDirBack">${renderRich(
                          c.back
                        )}</div>${c.tip ? `<small>${renderRich(c.tip)}</small>` : ''}</div>`
                    )
                    .join('')
                )}
              </section>`;
          })
          .join('')}
      </div>
    `);

    root.querySelector('#btnDueCards')?.addEventListener('click', () => start(ids(dueC)));
    root.querySelector('#btnWrongCards')?.addEventListener('click', () => start(ids(wrongC)));
    root.querySelector('#btnAllCards')?.addEventListener('click', () => start(shuffle(ids(CARDS))));
    root.querySelectorAll('[data-card-seq]').forEach((b) => {
      b.addEventListener('click', () => start(ids(CARDS.filter((c) => c.cat === b.dataset.cardSeq))));
    });
    root.querySelectorAll('[data-card-rand]').forEach((b) => {
      b.addEventListener('click', () => start(shuffle(ids(CARDS.filter((c) => c.cat === b.dataset.cardRand)))));
    });
  }

  /* ================= CHAPTERS (章节要点) ================= */
  function renderChapters() {
    if (!CHAPTERS.length) {
      view('<section><h2>章节要点</h2><p class="muted">暂无章节目录。</p></section>');
      return;
    }
    const c = CHAPTERS[chState.ch] || CHAPTERS[0];
    const qs = byCh(c.ch);
    const mk = db.chMarks[c.ch] || '';
    const grouped = TYPES.map((t) => [t, qs.filter((x) => x.t === t)]).filter(([, a]) => a.length);

    view(`
      <div class="bookTop">
        <div>
          <small>按章梳理框架 · 重点难点 + 逻辑结构 + 本章全题对照</small>
          <h1>全书章节知识要点</h1>
          <p>共 ${CHAPTERS.length} 章 · 系统梳理知识脉络</p>
        </div>
      </div>
      <div class="bookLayout">
        <aside>
          <h3>全书 ${CHAPTERS.length} 章</h3>
          ${CHAPTERS.map((it, i) => {
            const st = db.chMarks[it.ch];
            const tag = st === 'done' ? ' ✓' : st === 'review' ? ' ↻' : '';
            const shortTitle = it.title.length > 10 ? it.title.slice(0, 10) + '…' : it.title;
            return `<button type="button" class="${i === chState.ch ? 'selected' : ''}" data-pick-ch="${i}">${esc(
              `${it.code} ${shortTitle}${tag}`
            )}</button>`;
          }).join('')}
        </aside>
        <div>
          <select class="chapterPick" id="selChMobile" aria-label="选择章节">
            ${CHAPTERS.map(
              (it, i) =>
                `<option value="${i}" ${i === chState.ch ? 'selected' : ''}>${esc(`${it.code} · ${it.title}`)}</option>`
            ).join('')}
          </select>
          <section>
            <div class="between">
              <span class="pill">${esc(c.code)}</span>
              <div class="row">
                <button type="button" class="${mk === 'done' ? 'good' : ''}" data-ch-mark="done">${
                  mk === 'done' ? '✓ 本章已学完' : '标记已学完'
                }</button>
                <button type="button" class="${mk === 'review' ? 'bad' : ''}" data-ch-mark="review">${
                  mk === 'review' ? '↻ 还要再看' : '标再看一遍'
                }</button>
              </div>
            </div>
            <h1 style="margin-top:8px">${esc(c.title)}</h1>
            <p>${renderRich(c.summary)}</p>
            <div class="grid">
              <div class="hint" style="margin:0">
                <b>本章重点</b>
                <ul class="bulletList">${(c.focus || []).map((f) => `<li>${renderRich(f)}</li>`).join('')}</ul>
              </div>
              <div class="warn" style="margin:0">
                <b>本章难点</b>
                <ul class="bulletList">${(c.difficult || []).map((f) => `<li>${renderRich(f)}</li>`).join('')}</ul>
              </div>
            </div>
            ${c.logic ? `<div style="margin-top:12px"><b>逻辑结构：</b>${renderRich(c.logic)}</div>` : ''}
            <hr>
            <div class="between">
              <div class="row">
                <button type="button" class="primary" id="btnChAll" ${!qs.length ? 'disabled' : ''}>顺序刷本章全部 ${
                  qs.length
                } 题 →</button>
                <button type="button" id="btnChObj" ${!qs.some((x) => !isSubjective(x)) ? 'disabled' : ''}>只刷本章客观题</button>
                <button type="button" id="btnChSub" ${!qs.some(isSubjective) ? 'disabled' : ''}>只背本章主观题</button>
              </div>
              <div class="row">
                <button type="button" id="btnPrevCh" ${chState.ch === 0 ? 'disabled' : ''}>上一章</button>
                <button type="button" id="btnNextCh" ${chState.ch >= CHAPTERS.length - 1 ? 'disabled' : ''}>下一章 →</button>
              </div>
            </div>
          </section>
          <section id="chQuestionsBox">
            <h2>本章题目按题型速览（共 ${qs.length} 题）</h2>
            ${
              grouped.length
                ? grouped
                    .map(([t, a]) =>
                      fold(
                        `${t} · ${a.length} 题`,
                        `<div style="margin:8px 0"><button type="button" class="primary" data-ch-type="${esc(
                          t
                        )}">专刷本章${esc(t)} (${a.length}题)</button></div>${a
                          .map((x, i) => renderSummaryCard(x, i + 1))
                          .join('')}`
                      )
                    )
                    .join('')
                : '<p class="muted">本章题库正在补充中，可先记忆上方重点难点与核心框架。</p>'
            }
          </section>
        </div>
      </div>
    `);

    bindSummaryInteractions(root.querySelector('#chQuestionsBox'));

    root.querySelectorAll('[data-pick-ch]').forEach((b) => {
      b.addEventListener('click', () => {
        chState.ch = Number(b.dataset.pickCh);
        renderChapters();
      });
    });
    root.querySelector('#selChMobile')?.addEventListener('change', (e) => {
      chState.ch = Number(e.target.value);
      renderChapters();
    });
    root.querySelectorAll('[data-ch-mark]').forEach((b) => {
      b.addEventListener('click', () => {
        const tag = b.dataset.chMark;
        db.chMarks[c.ch] = db.chMarks[c.ch] === tag ? '' : tag;
        save();
        renderChapters();
      });
    });
    root.querySelector('#btnChAll')?.addEventListener('click', () => start(ids(qs)));
    root.querySelector('#btnChObj')?.addEventListener('click', () => start(ids(qs.filter((x) => !isSubjective(x)))));
    root.querySelector('#btnChSub')?.addEventListener('click', () => start(ids(qs.filter(isSubjective))));
    root.querySelector('#btnPrevCh')?.addEventListener('click', () => {
      chState.ch--;
      renderChapters();
    });
    root.querySelector('#btnNextCh')?.addEventListener('click', () => {
      chState.ch++;
      renderChapters();
    });
    root.querySelectorAll('[data-ch-type]').forEach((b) => {
      b.addEventListener('click', () => start(ids(qs.filter((x) => x.t === b.dataset.chType))));
    });
  }

  /* ================= PRACTICE ENGINE (交互刷题) ================= */
  function toggleOpt(k) {
    if (shown) return;
    const x = get(queue[idx]);
    const mode = getMode(x);
    if (mode === 'multi') {
      const p = draft.indexOf(k);
      if (p >= 0) draft.splice(p, 1);
      else draft.push(k);
      draft.sort();
    } else {
      draft = [k];
    }
    renderPractice(false);
  }

  function reveal() {
    if (shown) return;
    shown = true;
    const x = byId(queue[idx]);
    if (!cardMode && !isSubjective(x) && isAnswered(x, draft)) {
      lastStatSnap = JSON.stringify(stat(x));
      result = judgeObjective(x, draft);
      logAttempt(x, result);
    }
    renderPractice(false);
    root.querySelector('#answerBox')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function selfMark(ok) {
    if (result !== null) return;
    const x = byId(queue[idx]);
    lastStatSnap = JSON.stringify(stat(x));
    result = ok;
    logAttempt(x, ok);
    renderPractice(false);
  }

  function flipMark() {
    if (result === null || !lastStatSnap) return;
    const x = byId(queue[idx]);
    db.stats[x.id] = JSON.parse(lastStatSnap);
    result = !result;
    logAttempt(x, result);
    renderPractice(false);
  }

  function renderPractice(top = true) {
    const x = byId(queue[idx]);
    let body = '';

    if (cardMode) {
      body = `
        <span class="pill gold">闪卡 · ${esc(x.cat)}</span>
        <div class="flashCard">
          <div class="large" style="margin:0">${renderRich(x.ask)}</div>
          ${
            shown
              ? `<div class="flashBack"><b>记忆答案：</b>\n${renderRich(x.back)}</div>${
                  x.tip ? `<div class="hint">${renderRich(x.tip)}</div>` : ''
                }`
              : '<p class="muted" style="margin-top:14px">先在心里回想一遍，再点击“翻转看答案”</p>'
          }
        </div>
      `;
    } else {
      const mode = getMode(x);
      const tags = `<div class="row">
        <span class="pill">${esc(x.t)}</span>
        <span class="pill blue">${esc(qLabel(x))}</span>
        ${x.ky ? `<span class="pill blue">${esc(x.kyTag)}</span>` : ''}
        ${x.ex ? `<span class="pill gold">★ ${esc(x.ex)}</span>` : ''}
        ${x.warn ? `<span class="pill warn">⚠ 勘误提示</span>` : ''}
      </div>`;

      let ctrl = '';
      if (mode === 'single' || mode === 'multi') {
        const isMulti = mode === 'multi';
        ctrl =
          (isMulti && !shown ? '<small>多选题：可点击多个选项（全部选对才得分）</small>' : '') +
          x.o
            .map((o, j) => {
              const k = 'ABCDEFGH'[j];
              const sel = draft.includes(k);
              const isRight = (x.a || []).includes(k);
              let cls = sel ? 'on ' : '';
              let mk = '';
              if (shown) {
                if (isRight && sel) {
                  cls = 'right';
                  mk = '✓ 选对';
                } else if (isRight && !sel) {
                  cls = isMulti ? 'missed' : 'right';
                  mk = isMulti ? '○ 漏选' : '✓ 正确答案';
                } else if (!isRight && sel) {
                  cls = 'wrong';
                  mk = '✕ 选错';
                }
              }
              return `<button type="button" class="opt ${cls}" ${shown ? 'disabled' : ''} data-opt="${k}">
                <span class="k">${k}</span>
                <div class="oTxt">${renderRich(o, x.img)}</div>
                ${mk ? `<span class="optMark">${mk}</span>` : ''}
              </button>`;
            })
            .join('');
      } else if (mode === 'judge') {
        ctrl = `<div class="judgeRow">${['对', '错']
          .map((v) => {
            const sel = draft[0] === v;
            const isRight = x.a[0] === v;
            let cls = sel ? 'on ' : '';
            let mk = '';
            if (shown) {
              if (isRight) {
                cls = 'right';
                mk = ' ✓ 正确';
              } else if (sel) {
                cls = 'wrong';
                mk = ' ✕ 错误';
              }
            }
            return `<button type="button" class="opt ${cls}" ${shown ? 'disabled' : ''} data-opt="${v}">${
              v === '对' ? '✓ 正确（对）' : '✕ 错误（错）'
            }${mk ? `<span class="optMark">${mk}</span>` : ''}</button>`;
          })
          .join('')}</div>`;
      } else if (mode === 'fill') {
        ctrl =
          `<small>${x.any ? '可乱序作答' : '按题干顺序填写'}</small>` +
          x.a
            .map(
              (_, i) =>
                `<label><input type="text" data-fill-idx="${i}" ${shown ? 'readonly' : ''} placeholder="第 ${
                  i + 1
                } 空" value="${esc(draft[i] || '')}"></label>`
            )
            .join('');
      } else {
        ctrl =
          `<textarea id="subDraftArea" placeholder="在此默写答题要点、译文或推导思路（或用纸笔作答），完成后点下方展开参考答案..." ${
            shown ? 'readonly' : ''
          }>${esc(draft[0] || '')}</textarea>` +
          (!shown && x.key ? fold('偷看得分关键词提示', `<div class="keyTag">${renderRich(x.key)}</div>`) : '');
      }

      body = `
        ${tags}
        ${x.mat ? `<div class="matBox"><b>【材料 / 原文】</b>\n${renderRich(x.mat, x.img)}</div>` : ''}
        <div class="large">${renderRich(x.q, x.img)}</div>
        ${renderImageGallery(x.img, `${x.mat || ''} ${x.q || ''}`)}
        ${ctrl}
      `;
    }

    let actions = '';
    if (!shown) {
      actions = `<button type="button" class="primary" id="btnReveal">${
        cardMode ? '翻转看答案' : isSubjective(x) ? '展开参考答案' : '核对答案'
      }</button>`;
    } else if (result === null) {
      actions = `<div class="row">
        <button type="button" class="bad" id="btnMarkBad">没记住 / 记入错题</button>
        <button type="button" class="good" id="btnMarkGood">✓ 已掌握 / 答对</button>
      </div>`;
    } else {
      actions = `<b>${result ? '✓ 回答正确' : '✕ 已记入错题本'} · ${level(
        x
      )}</b><button type="button" id="btnFlipMark">更正自评</button>`;
    }

    const nextLabel = !shown ? '跳过' : idx + 1 >= queue.length ? '结束本轮' : '下一题 →';
    const nextBtnHtml = `<button type="button" class="${shown ? 'primary' : ''}" data-next-q="1">${nextLabel}</button>`;

    let explainHtml = '';
    if (shown && !cardMode) {
      const mode = getMode(x);
      let fillNote = '';
      if (mode === 'fill' && isAnswered(x, draft)) {
        const res = evaluateFill(x, draft);
        const eq = res.flatMap((v, i) => (v === 'equivalent' ? [i + 1] : [])).join('、');
        const miss = res.flatMap((v, i) => (v === 'miss' ? [i + 1] : [])).join('、');
        if (eq) fillNote += `<div class="txt">第 ${eq} 空已按等价写法识别正确。</div>`;
        if (miss) fillNote += `<div class="txt">第 ${miss} 空未匹配标准写法，请核对后决定是否更正自评。</div>`;
      }
      const ansLabel = formatCorrectAnswer(x);
      explainHtml = `
        <div class="ansPanel" id="answerBox">
          ${x.warn ? `<div class="warn" style="margin-top:0"><b>勘误提醒：</b>${renderRich(x.warn)}</div>` : ''}
          ${fillNote}
          <div><b>${ansLabel ? `标准答案：${renderRich(ansLabel)}` : '完整参考答案'}</b>${
            x.jNote ? ` <span class="pill warn">${esc(x.jNote)}</span>` : ''
          }</div>
          ${x.ans ? `<div class="ansText">${renderRich(x.ans, x.img)}</div>` : ''}
          ${renderWalkthrough(x.walk)}
          ${x.key ? `<div class="keyTag">速记关键词：${renderRich(x.key)}</div>` : ''}
        </div>
      `;
    }

    view(
      `
      <section>
        <div class="between">
          <button type="button" id="btnExitPractice">‹ 退出练习</button>
          <small>第 ${idx + 1} / ${queue.length} 题　·　${done(x) ? level(x) : '首次练习'}</small>
        </div>
        ${bar(idx + 1, queue.length)}
        ${body}
        <div class="practiceActions">${shown ? actions + nextBtnHtml : nextBtnHtml + actions}</div>
        ${explainHtml}
        ${
          shown
            ? `<hr><div class="practiceActions"><button type="button" id="btnPrevQ" ${
                idx === 0 ? 'disabled' : ''
              }>← 上一题</button>${nextBtnHtml}</div>`
            : ''
        }
      </section>
    `,
      top
    );

    root.querySelector('#btnExitPractice')?.addEventListener('click', () => go(tab));
    root.querySelector('#btnReveal')?.addEventListener('click', reveal);
    root.querySelector('#btnMarkBad')?.addEventListener('click', () => selfMark(false));
    root.querySelector('#btnMarkGood')?.addEventListener('click', () => selfMark(true));
    root.querySelector('#btnFlipMark')?.addEventListener('click', flipMark);
    root.querySelector('#btnPrevQ')?.addEventListener('click', () => move(idx - 1));
    root.querySelectorAll('[data-next-q]').forEach((b) => b.addEventListener('click', () => move(idx + 1)));
    root.querySelectorAll('[data-opt]').forEach((b) => {
      b.addEventListener('click', () => toggleOpt(b.dataset.opt));
    });
    root.querySelectorAll('[data-fill-idx]').forEach((inp) => {
      inp.addEventListener('input', () => {
        draft[Number(inp.dataset.fillIdx)] = inp.value;
      });
    });
    root.querySelector('#subDraftArea')?.addEventListener('input', (e) => {
      draft[0] = e.target.value;
    });
  }

  /* ================= ERRORS (错题本) ================= */
  function renderErrors() {
    const allWrong = Q.filter(wrong).sort((a, b) => stat(b).errors - stat(a).errors);
    const shownList = errFilter === 'all' ? allWrong : allWrong.filter((x) => x.t === errFilter);
    const masteredOld = Q.filter((x) => stat(x).errors > 0 && !wrong(x));
    const weakChs = CHAPTERS.map((c) => ({ c, w: byCh(c.ch).filter(wrong) }))
      .filter((o) => o.w.length > 0)
      .sort((a, b) => b.w.length - a.w.length);

    view(`
      <div class="bookTop">
        <div>
          <small>自动收集做错与未背熟的题目 · 连续答对 3 次自动移出</small>
          <h1>我的错题本（待巩固 ${allWrong.length} 题）</h1>
          <p>历史攻克错题 ${masteredOld.length} 题</p>
        </div>
      </div>
      <section>
        <div class="row">
          <button type="button" class="${errFilter === 'all' ? 'on' : ''}" data-err-filter="all">全部待巩固 (${
            allWrong.length
          })</button>
          ${TYPES.map((t) => {
            const cnt = allWrong.filter((x) => x.t === t).length;
            return cnt
              ? `<button type="button" class="${errFilter === t ? 'on' : ''}" data-err-filter="${esc(t)}">${esc(
                  t
                )} (${cnt})</button>`
              : '';
          }).join('')}
        </div>
        <div class="row" style="margin-top:12px">
          <button type="button" class="primary" id="btnRetryErr" ${!shownList.length ? 'disabled' : ''}>立即重刷当前错题 (${
            shownList.length
          })</button>
          <button type="button" id="btnShuffleErr" ${!shownList.length ? 'disabled' : ''}>随机重刷</button>
        </div>
        ${
          weakChs.length
            ? `<div style="margin-top:12px"><small>薄弱章节分布：</small><div class="row">${weakChs
                .map(
                  (o) =>
                    `<button type="button" data-weak-ch="${o.c.ch}">${esc(o.c.code)} · 错 ${o.w.length} 题</button>`
                )
                .join('')}</div></div>`
            : ''
        }
        <hr>
        ${
          shownList.length
            ? shownList
                .map(
                  (x, i) =>
                    `<button type="button" class="list" data-err-idx="${i}">${esc(
                      `${x.t} · ${qLabel(x)} · 错 ${stat(x).errors} 次\n${x.q.slice(0, 80)}`
                    )}</button>`
                )
                .join('')
            : '<p class="muted">目前没有待巩固错题，继续保持！</p>'
        }
        ${
          masteredOld.length
            ? fold(
                `已连续答对 3 次移出的历史错题 (${masteredOld.length} 题)`,
                masteredOld
                  .map(
                    (x, i) =>
                      `<button type="button" class="list" data-old-idx="${i}">${esc(
                        `${x.t} · ${qLabel(x)} · 已掌握\n${x.q.slice(0, 80)}`
                      )}</button>`
                  )
                  .join('')
              )
            : ''
        }
      </section>
    `);

    root.querySelectorAll('[data-err-filter]').forEach((b) => {
      b.addEventListener('click', () => {
        errFilter = b.dataset.errFilter;
        renderErrors();
      });
    });
    root.querySelector('#btnRetryErr')?.addEventListener('click', () => start(ids(shownList)));
    root.querySelector('#btnShuffleErr')?.addEventListener('click', () => start(shuffle(ids(shownList))));
    root.querySelectorAll('[data-weak-ch]').forEach((b) => {
      b.addEventListener('click', () => start(ids(byCh(Number(b.dataset.weakCh)).filter(wrong))));
    });
    root.querySelectorAll('[data-err-idx]').forEach((b) => {
      b.addEventListener('click', () => start(ids(shownList), Number(b.dataset.errIdx)));
    });
    root.querySelectorAll('[data-old-idx]').forEach((b) => {
      b.addEventListener('click', () => start(ids(masteredOld), Number(b.dataset.oldIdx)));
    });
  }

  /* ================= EXAMS (仿真模考) ================= */
  function defaultExamWeight(x) {
    if (x.w != null) return x.w;
    return isSubjective(x) ? 20 : 1;
  }

  function examWeight(e, x) {
    if (e?.weights && e.weights[x.id] != null) return e.weights[x.id];
    return defaultExamWeight(x);
  }

  function beginExamTemplate(tplId, chIdx = -1) {
    if (db.exam) {
      go('exams');
      onNotify('请先完成或放弃当前未交卷的模考');
      return;
    }

    let qs = [];
    let title = '';
    let cardMin = 60;
    const weights = {};

    if (tplId === '__chapter__') {
      const c = CHAPTERS[chIdx];
      qs = byCh(c.ch);
      title = `${c.code} 章节综合测验（${qs.length}题）`;
      cardMin = 30;
      for (const x of qs) weights[x.id] = defaultExamWeight(x);
    } else if (tplId === '__random__') {
      qs = shuffle(Q).slice(0, Math.min(20, Q.length));
      title = `全库随机综合模拟（${qs.length}题）`;
      cardMin = 40;
      for (const x of qs) weights[x.id] = defaultExamWeight(x);
    } else {
      const tpl = (cfg.examTemplates || []).find((t) => t.id === tplId);
      if (!tpl) return;
      title = tpl.title;
      cardMin = tpl.cardMin || 50;
      const pickedIds = new Set();
      for (const rule of tpl.rules || []) {
        let pool = Q.filter((x) => !pickedIds.has(x.id));
        if (rule.types) pool = pool.filter((x) => rule.types.includes(x.t));
        else if (rule.type) pool = pool.filter((x) => x.t === rule.type);
        if (rule.paper) pool = pool.filter((x) => x.paper === rule.paper);
        if (rule.onlyKaoyan) pool = pool.filter((x) => x.ky);
        if (rule.onlyHighlight) pool = pool.filter((x) => Boolean(x.ex));
        if (rule.excludeHighlight) pool = pool.filter((x) => !x.ex);
        const ordered = rule.keepOrder ? pool : shuffle(pool);
        const picked = rule.count ? ordered.slice(0, rule.count) : ordered;
        for (const x of picked) {
          pickedIds.add(x.id);
          qs.push(x);
          if (rule.weight != null) weights[x.id] = rule.weight;
          else if (x.w != null) weights[x.id] = x.w;
        }
      }
    }

    if (!qs.length) {
      onNotify('该模式暂无题目');
      return;
    }

    db.exam = {
      title,
      q: ids(qs),
      weights,
      a: {},
      pos: 0,
      submitted: false,
      marks: {},
      time: Date.now(),
      cardMin
    };
    save();
    go('exams');
  }

  function updateExamClock() {
    const el = root.querySelector('#examClock');
    if (!el || !db.exam || db.exam.submitted) return;
    const elapsed = Math.floor((Date.now() - db.exam.time) / 1000);
    const limit = (db.exam.cardMin || 50) * 60;
    const rem = limit - elapsed;
    const fmt = (sec) => {
      const s = Math.abs(sec);
      return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    };
    if (rem >= 0) {
      el.className = `timerBox${rem < 300 ? ' urgent' : ''}`;
      el.textContent = `⏱ 倒计时剩余 ${fmt(rem)}（已用 ${fmt(elapsed)}）`;
    } else {
      el.className = 'timerBox urgent';
      el.textContent = `⚠ 已达时限（超时 ${fmt(rem)}）· 总用时 ${fmt(elapsed)}`;
    }
  }

  function examSummary(e) {
    const m = e.q.reduce((s, id) => {
      const x = get(id);
      return s + (x ? examWeight(e, x) : 0);
    }, 0);
    const got = e.q.reduce((s, id) => s + (e.marks[id] || 0), 0);
    return `${got} / ${m} 分 · ${m ? ((100 * got) / m).toFixed(1) : '0'}%`;
  }

  function renderExamReport(i) {
    const e = db.history[i];
    if (!e) return renderExams();
    const all = e.q.map(get).filter(Boolean);
    const lost = all.filter((x) => (e.marks[x.id] || 0) < examWeight(e, x));
    const byT = TYPES.map((t) => {
      const g = all.filter((x) => x.t === t);
      if (!g.length) return '';
      const max = g.reduce((s, x) => s + examWeight(e, x), 0);
      const got = g.reduce((s, x) => s + (e.marks[x.id] || 0), 0);
      return `<div class="between" style="padding:6px 0;border-bottom:1px dashed var(--line)"><b>${esc(t)}（${
        g.length
      }题）</b><span>${got} / ${max} 分</span></div>`;
    }).join('');

    view(`
      <section>
        <small>${esc(e.title)}　·　${new Date(e.end).toLocaleString()}</small>
        <h1>${examSummary(e)}</h1>
        <p>共 ${all.length} 题，失分 ${lost.length} 题。</p>
        <div class="row">
          <button type="button" id="btnBackExams">返回模考首页</button>
          <button type="button" class="primary" id="btnRetryLost" ${!lost.length ? 'disabled' : ''}>立即重练本场失分题 (${
            lost.length
          })</button>
        </div>
      </section>
      <section><h2>分题型得分统计</h2>${byT}</section>
      <section>
        <h2>逐题解析复盘（失分题置顶）</h2>
        ${[...lost, ...all.filter((x) => !lost.includes(x))]
          .map((x) => {
            const w = examWeight(e, x);
            const g = e.marks[x.id] || 0;
            const ua = e.a[x.id] || [];
            return fold(
              `${g < w ? '✕ ' : '✓ '}${x.t} · ${qLabel(x)} · ${g}/${w} 分`,
              `
                ${x.mat ? `<div class="matBox">${renderRich(x.mat, x.img)}</div>` : ''}
                <div class="qStem">${renderRich(x.q, x.img)}</div>
                ${
                  x.o?.length
                    ? `<div class="optList singleCol">${x.o
                        .map(
                          (o, j) =>
                            `<div class="optItem ${(x.a || []).includes('ABCDEFGH'[j]) ? 'ansHit' : ''}"><b>${
                              'ABCDEFGH'[j]
                            }.</b><span>${renderRich(o, x.img)}</span></div>`
                        )
                        .join('')}</div>`
                    : ''
                }
                <div class="txt"><b>你的作答：</b>${esc(ua.length ? ua.join(' / ') : '未作答')}</div>
                <div class="ansPanel">
                  <b>标准答案：${renderRich(formatCorrectAnswer(x) || '见下方解析')}</b>
                  ${x.ans ? `<div class="ansText">${renderRich(x.ans, x.img)}</div>` : ''}
                </div>
              `
            );
          })
          .join('')}
      </section>
    `);

    root.querySelector('#btnBackExams')?.addEventListener('click', () => go('exams'));
    root.querySelector('#btnRetryLost')?.addEventListener('click', () => start(ids(lost)));
  }

  function renderExams(top = true) {
    stopTimer();
    const e = db.exam;
    if (!e) {
      const templates = cfg.examTemplates || [];
      view(`
        <div class="bookTop">
          <div>
            <small>贴合真实考卷结构 · 客观题自动判分 + 主观题自评复盘</small>
            <h1>仿真模拟考试</h1>
            <p>${esc(cfg.examSummaryLine || `全库共 ${Q.length} 题，支持标准组卷、随机模拟与按章测验`)}</p>
          </div>
        </div>
        <div class="grid">
          ${
            templates.length
              ? templates
                  .map(
                    (tpl, i) => `
                  <section>
                    ${tpl.badge ? `<span class="pill ${i === 0 ? 'gold' : ''}">${esc(tpl.badge)}</span>` : ''}
                    <h2>${esc(tpl.title)}</h2>
                    <p>${esc(tpl.desc)}</p>
                    <button type="button" class="${i === 0 ? 'primary' : ''}" data-tpl="${esc(
                      tpl.id
                    )}">开始本场模考 →</button>
                  </section>`
                  )
                  .join('')
              : `<section>
                  <span class="pill gold">随机模拟</span>
                  <h2>全库随机综合模拟</h2>
                  <p>从当前题库随机抽取最多 20 题进行限时自测。</p>
                  <button type="button" class="primary" data-tpl="__random__">开始随机模拟 →</button>
                </section>`
          }
        </div>
        <section>
          <h2>按章专项测验</h2>
          <div class="row">
            ${CHAPTERS.map(
              (c) =>
                `<button type="button" data-ch-exam="${c.ch}" ${!byCh(c.ch).length ? 'disabled' : ''}>${esc(
                  c.code
                )} (${byCh(c.ch).length}题)</button>`
            ).join('')}
          </div>
        </section>
        <section>
          <h2>历史模考成绩（${db.history.length} 场）</h2>
          ${
            db.history.length
              ? db.history
                  .map(
                    (r, i) =>
                      `<button type="button" class="list" data-report="${i}">${esc(
                        `${r.title} · ${examSummary(r)} · ${new Date(r.end).toLocaleString()}`
                      )}</button>`
                  )
                  .join('')
              : '<p class="muted">暂无历史成绩，现在就开始第一场仿真模考吧！</p>'
          }
        </section>
      `);

      root.querySelectorAll('[data-tpl]').forEach((b) => {
        b.addEventListener('click', () => beginExamTemplate(b.dataset.tpl));
      });
      root.querySelectorAll('[data-ch-exam]').forEach((b) => {
        b.addEventListener('click', () => beginExamTemplate('__chapter__', Number(b.dataset.chExam)));
      });
      root.querySelectorAll('[data-report]').forEach((b) => {
        b.addEventListener('click', () => renderExamReport(Number(b.dataset.report)));
      });
      return;
    }

    const a = e.q.map(get).filter(Boolean);
    if (!a.length) {
      db.exam = null;
      save();
      renderExams();
      return;
    }
    const x = a[Math.min(e.pos, a.length - 1)];

    if (e.submitted) {
      const objQs = a.filter((t) => !isSubjective(t));
      const subQs = a.filter(isSubjective);
      const objGot = objQs.reduce((s, t) => s + (e.marks[t.id] || 0), 0);
      const objMax = objQs.reduce((s, t) => s + examWeight(e, t), 0);
      const left = a.filter((t) => e.marks[t.id] == null).length;

      view(`
        <section>
          <h2>${esc(e.title)} · 交卷复核</h2>
          <div class="hint">
            客观题已自动判分：<b>${objGot} / ${objMax} 分</b>（共 ${objQs.length} 题）。${
              subQs.length
                ? `请对照下方参考答案为主观题自评打分，待评分 <b id="pendingCnt">${left}</b> 题。`
                : '全部题目已自动判分，点击下方保存成绩查看失分报告！'
            }
          </div>
        </section>
        ${subQs
          .map((t) => {
            const w = examWeight(e, t);
            const cur = e.marks[t.id];
            return `
              <section>
                <div class="between"><span class="pill">${esc(t.t)} · ${w} 分</span><small>${esc(qLabel(t))}</small></div>
                ${t.mat ? `<div class="matBox">${renderRich(t.mat, t.img)}</div>` : ''}
                <div class="qStem">${renderRich(t.q, t.img)}</div>
                <div class="txt"><b>你的作答：</b>\n${esc((e.a[t.id] || [''])[0] || '（纸笔作答 / 未输入）')}</div>
                <div class="ansPanel"><b>参考答案</b><div class="ansText">${renderRich(t.ans, t.img)}</div></div>
                <hr>
                <label><b>本题自评得分（0 ~ ${w} 分）：</b>
                  <select data-sub-score="${esc(t.id)}">
                    <option disabled ${cur == null ? 'selected' : ''}>请选择得分</option>
                    ${Array.from(
                      { length: w + 1 },
                      (_, j) => `<option value="${j}" ${cur === j ? 'selected' : ''}>${j} 分</option>`
                    ).join('')}
                  </select>
                </label>
              </section>`;
          })
          .join('')}
        <section>
          <div class="row">
            <button type="button" class="primary" id="finishBtn" ${left ? 'disabled' : ''}>保存并查看成绩报告 →</button>
            <button type="button" id="discardBtn">放弃本场</button>
          </div>
        </section>
      `);

      root.querySelectorAll('[data-sub-score]').forEach((sel) => {
        sel.addEventListener('change', () => {
          db.exam.marks[sel.dataset.subScore] = Number(sel.value);
          save();
          const pending = a.filter((t) => db.exam.marks[t.id] == null).length;
          const pEl = root.querySelector('#pendingCnt');
          if (pEl) pEl.textContent = pending;
          const fBtn = root.querySelector('#finishBtn');
          if (fBtn) fBtn.disabled = pending > 0;
        });
      });
      root.querySelector('#finishBtn')?.addEventListener('click', () => {
        if (a.some((t) => db.exam.marks[t.id] == null)) return;
        db.exam.end = Date.now();
        for (const t of a) {
          const w = examWeight(db.exam, t);
          logAttempt(t, db.exam.marks[t.id] >= w * (isSubjective(t) ? 0.7 : 1));
        }
        db.history.unshift(db.exam);
        db.exam = null;
        save();
        renderExamReport(0);
      });
      root.querySelector('#discardBtn')?.addEventListener('click', () => {
        if (confirm('确定放弃本场仿真模考及答题草稿吗？')) {
          stopTimer();
          db.exam = null;
          save();
          renderExams(true);
        }
      });
      return;
    }

    const ua = e.a[x.id] || [];
    const mode = getMode(x);
    let ctrl = '';
    if (mode === 'single' || mode === 'multi') {
      ctrl =
        (mode === 'multi' ? '<small>多选题：点击可勾选多项</small>' : '') +
        x.o
          .map((o, j) => {
            const k = 'ABCDEFGH'[j];
            const sel = ua.includes(k);
            return `<button type="button" class="opt ${sel ? 'on' : ''}" data-ex-opt="${k}"><span class="k">${k}</span><div class="oTxt">${renderRich(
              o,
              x.img
            )}</div></button>`;
          })
          .join('');
    } else if (mode === 'judge') {
      ctrl = `<div class="judgeRow">${['对', '错']
        .map(
          (v) =>
            `<button type="button" class="opt ${ua[0] === v ? 'on' : ''}" data-ex-opt="${v}">${
              v === '对' ? '✓ 正确（对）' : '✕ 错误（错）'
            }</button>`
        )
        .join('')}</div>`;
    } else if (mode === 'fill') {
      ctrl = x.a
        .map(
          (_, i) =>
            `<label><input type="text" data-ex-fill="${i}" placeholder="第 ${i + 1} 空" value="${esc(
              ua[i] || ''
            )}"></label>`
        )
        .join('');
    } else {
      ctrl = `<textarea id="exSubInput" placeholder="在此输入答题要点，或使用纸笔作答（交卷后对照参考答案自评）...">${esc(
        ua[0] || ''
      )}</textarea>`;
    }

    view(
      `
      <section>
        <div class="between"><h2>${esc(e.title)}</h2><div id="examClock" class="timerBox"></div></div>
        <div class="between"><small>第 ${e.pos + 1} / ${a.length} 题 · 本题 ${examWeight(e, x)} 分</small><span class="pill">${esc(
          `${x.t} · ${x.chCode}`
        )}</span></div>
        ${bar(e.pos + 1, a.length)}
        ${x.mat ? `<div class="matBox"><b>【材料 / 原文】</b>\n${renderRich(x.mat, x.img)}</div>` : ''}
        <div class="large">${renderRich(x.q, x.img)}</div>
        ${renderImageGallery(x.img, `${x.mat || ''} ${x.q || ''}`)}
        ${ctrl}
        <div class="practiceActions">
          <button type="button" id="exPrev" ${e.pos === 0 ? 'disabled' : ''}>← 上一题</button>
          <button type="button" class="primary" id="exNext" ${e.pos >= a.length - 1 ? 'disabled' : ''}>下一题 →</button>
          <button type="button" class="good" id="exSubmit">交卷判分</button>
        </div>
      </section>
      <section>
        <div class="between"><h2>答题卡</h2><small>主题色=当前题 · 浅绿=已作答 · 草稿自动保存</small></div>
        <div class="row">
          ${a
            .map(
              (t, i) =>
                `<button type="button" class="num ${
                  e.pos === i ? 'on' : isAnswered(t, e.a[t.id]) ? 'good' : ''
                }" data-ex-jump="${i}">${i + 1}${isSubjective(t) ? '*' : ''}</button>`
            )
            .join('')}
        </div>
        <div style="margin-top:12px"><button type="button" id="exDiscard">放弃本场模考</button></div>
      </section>
    `,
      top
    );

    root.querySelectorAll('[data-ex-opt]').forEach((b) => {
      b.addEventListener('click', () => {
        const k = b.dataset.exOpt;
        if (mode === 'multi') {
          const arr = [...(db.exam.a[x.id] || [])];
          const p = arr.indexOf(k);
          if (p >= 0) arr.splice(p, 1);
          else arr.push(k);
          arr.sort();
          db.exam.a[x.id] = arr;
        } else {
          db.exam.a[x.id] = [k];
        }
        save();
        renderExams(false);
      });
    });
    root.querySelectorAll('[data-ex-fill]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const arr = [...(db.exam.a[x.id] || [])];
        arr[Number(inp.dataset.exFill)] = inp.value;
        db.exam.a[x.id] = arr;
        save();
      });
    });
    root.querySelector('#exSubInput')?.addEventListener('input', (ev) => {
      db.exam.a[x.id] = [ev.target.value];
      save();
    });
    root.querySelector('#exPrev')?.addEventListener('click', () => {
      db.exam.pos--;
      save();
      renderExams(true);
    });
    root.querySelector('#exNext')?.addEventListener('click', () => {
      db.exam.pos++;
      save();
      renderExams(true);
    });
    root.querySelectorAll('[data-ex-jump]').forEach((b) => {
      b.addEventListener('click', () => {
        db.exam.pos = Number(b.dataset.exJump);
        save();
        renderExams(true);
      });
    });
    root.querySelector('#exDiscard')?.addEventListener('click', () => {
      if (confirm('确定放弃本场仿真模考及答题草稿吗？')) {
        stopTimer();
        db.exam = null;
        save();
        renderExams(true);
      }
    });
    root.querySelector('#exSubmit')?.addEventListener('click', () => {
      const blank = a.filter((t) => !isAnswered(t, db.exam.a[t.id])).length;
      if (
        !confirm(
          `${blank ? `还有 ${blank} 题未作答（含纸笔作答的主观题）。` : '全部题目已填写。'}交卷后不可修改客观题，确认交卷吗？`
        )
      ) {
        return;
      }
      stopTimer();
      db.exam.submitted = true;
      for (const t of a) {
        if (!isSubjective(t)) {
          const w = examWeight(db.exam, t);
          if (getMode(t) === 'fill') {
            const hits = evaluateFill(t, db.exam.a[t.id] || []).filter((v) => v !== 'miss').length;
            db.exam.marks[t.id] = Math.round((w * hits) / t.a.length);
          } else {
            db.exam.marks[t.id] = judgeObjective(t, db.exam.a[t.id] || []) ? w : 0;
          }
        }
      }
      save();
      renderExams(true);
    });

    updateExamClock();
    examTimer = setInterval(updateExamClock, 1000);
  }

  /* ================= BACKUP & SYNC (数据同步) ================= */
  function renderBackup() {
    const tries = Q.reduce((s, x) => s + stat(x).tries, 0);
    const errs = Q.reduce((s, x) => s + stat(x).errors, 0);
    const rate = tries ? `${(((tries - errs) * 100) / tries).toFixed(1)}%` : '—';

    view(`
      <div class="bookTop">
        <div>
          <small>本地持久化保存 · 支持跨设备进度码无冲突合并与旧版 JSON 导入</small>
          <h1>${esc(meta.shortName)} · 统计与数据同步</h1>
          <p>累计作答 ${tries} 次 · 正确率 ${rate} · 题库进度 ${countDone(Q)} / ${Q.length} · 模考 ${
            db.history.length
          } 场</p>
        </div>
      </div>

      <section>
        <h2>跨设备合并进度（推荐）</h2>
        <p class="muted">无需注册登录。生成压缩进度码或 JSON 进度包，在手机/平板/电脑之间双向无冲突合并，重复导入不会多算。</p>
        <div class="row">
          <button type="button" class="primary" id="btnOpenTransfer">打开跨设备合并面板</button>
          <button type="button" id="btnExportSolo">导出本科 JSON 备份</button>
          <button type="button" class="bad" id="btnResetSubject">清空本科本地记录</button>
        </div>
        <label class="fileLabel" style="margin-top:14px">
          <span>快速导入本科备份（兼容旧版单文件 JSON）</span>
          <input type="file" id="soloImportInput" accept=".json,application/json">
        </label>
      </section>

      <div class="grid">
        <section>
          <h2>分题型掌握情况</h2>
          ${TYPES.map((t) => {
            const a = byType(t);
            const d = countDone(a);
            const m = countMastered(a);
            return `<div style="margin:10px 0"><div class="between"><b>${esc(t)}</b><small>已练 ${d}/${
              a.length
            } · 掌握 ${m} · 待巩固 ${a.filter(wrong).length}</small></div>${bar(d, a.length)}</div>`;
          }).join('')}
        </section>
        <section>
          <h2>分章节掌握情况</h2>
          ${CHAPTERS.map((c) => {
            const a = byCh(c.ch);
            const d = countDone(a);
            const m = countMastered(a);
            return `<div style="margin:10px 0"><div class="between"><b>${esc(c.code)}</b><small>已练 ${d}/${
              a.length
            } · 掌握 ${m} · 待巩固 ${a.filter(wrong).length}</small></div>${bar(d, a.length)}</div>`;
          }).join('')}
        </section>
      </div>
    `);

    root.querySelector('#btnOpenTransfer')?.addEventListener('click', () => onOpenSync());
    root.querySelector('#btnExportSolo')?.addEventListener('click', () => {
      const url = URL.createObjectURL(new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${meta.id}-progress-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 20000);
      onNotify(`已导出 ${meta.shortName} 本地进度备份`);
    });
    root.querySelector('#btnResetSubject')?.addEventListener('click', () => {
      if (confirm(`确认清空「${meta.name}」的全部刷题进度、错题本和模考成绩吗？建议先导出备份！`)) {
        db = defaultSubjectDB();
        save();
        renderBackup();
        onNotify('已重置本科本地进度');
      }
    });
    root.querySelector('#soloImportInput')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        const bundle = normalizeIncomingPayload(parsed, meta.id);
        const { changes, mergedMap } = previewAndMergeBundle(bundle);
        if (!changes.some((c) => c.changed)) {
          onNotify('当前已是最新进度，无新增合并项');
          return;
        }
        commitMergedBundle(bundle, mergedMap);
        db = loadSubjectDB(meta.id);
        renderBackup();
        onNotify('已合并导入备份！');
      } catch {
        onNotify('备份文件格式无效，未改动当前数据');
      }
    });
  }

  /* ================= KEYBOARD SHORTCUTS ================= */
  function onKeyDown(e) {
    if (!inPractice || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    const x = byId(queue[idx]);
    if (!x) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!shown) reveal();
      else move(idx + 1);
      return;
    }
    if (shown || cardMode) return;
    const mode = getMode(x);
    if ((mode === 'single' || mode === 'multi') && '1234abcdABCD'.includes(e.key)) {
      const map = { '1': 'A', '2': 'B', '3': 'C', '4': 'D' };
      const k = map[e.key] || e.key.toUpperCase();
      if (x.o['ABCDEFGH'.indexOf(k)]) toggleOpt(k);
    } else if (mode === 'judge' && (e.key === '1' || e.key === '2')) {
      toggleOpt(e.key === '1' ? '对' : '错');
    }
  }

  return {
    mount() {
      document.addEventListener('keydown', onKeyDown);
      go(tab);
    },
    reloadFromStorage() {
      db = loadSubjectDB(meta.id);
      if (!inPractice) go(tab);
    },
    destroy() {
      stopTimer();
      document.removeEventListener('keydown', onKeyDown);
    }
  };
}
