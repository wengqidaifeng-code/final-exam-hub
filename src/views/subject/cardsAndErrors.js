import { esc, renderRich } from '../../core/render.js';
import { svgIcon, renderBookCover } from '../../core/uiAssets.js';
import { pageHeading, questionStem } from '../studyPanels.js';
import { openShareToGroupModal } from '../shareToGroupModal.js';

export function renderCardsView(ctx) {
  const { root, cfg, CARDS, unique, ids, shuffle, bar, fold, due, wrong, countDone, countMastered, view, start } = ctx;
  const cats = cfg.cardCategories?.length ? cfg.cardCategories : unique(CARDS.map((c) => c.cat));
  const dueC = CARDS.filter(due);
  const wrongC = CARDS.filter(wrong);

  view(`
    <div class="pageIntro spread">
      <div>
        <h1>高频考点速记闪卡（${CARDS.length} 张）</h1>
        <p class="muted">碎片时间翻卡回忆，自动衔接考期感知间隔复习</p>
      </div>
      <button type="button" class="secondaryBtn noPrint" id="btnCardsCram">打印急救闪卡</button>
    </div>
    <section class="sheet">
      <div class="row" style="gap:10px">
        <button type="button" class="primary" id="btnDueCards" ${!dueC.length ? 'disabled' : ''}>到期复习卡片（${dueC.length}）</button>
        <button type="button" class="secondaryBtn" id="btnWrongCards" ${!wrongC.length ? 'disabled' : ''}>待巩固卡片（${wrongC.length}）</button>
        <button type="button" class="secondaryBtn" id="btnAllCards" ${!CARDS.length ? 'disabled' : ''}>全部随机抽背（${CARDS.length}）</button>
      </div>
    </section>
    <div class="grid">
      ${cats
        .map((cat) => {
          const a = CARDS.filter((c) => c.cat === cat);
          const d = countDone(a);
          const m = countMastered(a);
          return `
            <section class="sheet">
              <div class="between"><h2 style="margin:0">${esc(cat)}</h2><span class="tag">${a.length} 张</span></div>
              <small class="muted" style="display:block;margin-top:6px">已背 ${d} / ${a.length} · 已掌握 ${m}</small>
              ${bar(d, a.length)}
              <div class="row" style="margin-top:10px">
                <button type="button" class="primary miniBtn" data-card-seq="${esc(cat)}">顺序背诵</button>
                <button type="button" class="miniBtn" data-card-rand="${esc(cat)}">随机抽卡</button>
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

  root.querySelector('#btnCardsCram')?.addEventListener('click', () => ctx.openCramPrint());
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

export function renderErrorsView(ctx) {
  const {
    root,
    meta,
    Q,
    CHAPTERS,
    TYPES,
    byCh,
    ids,
    shuffle,
    stat,
    wrong,
    due,
    isStarred,
    getNote,
    getDb,
    qLabel,
    fold,
    view,
    start,
    go,
    chState,
    errState
  } = ctx;

  const db = getDb();
  const chNotesEntries = Object.entries(db.chNotes || {})
    .filter(([, text]) => String(text || '').trim())
    .map(([chKey, text]) => ({
      ch: Number(chKey),
      chapter: CHAPTERS.find((c) => c.ch === Number(chKey)),
      text: String(text).trim()
    }))
    .filter((x) => x.chapter);

  const allWrong = Q.filter(wrong).sort((a, b) => stat(b).errors - stat(a).errors);
  const allDue = Q.filter(due);
  const repeatWrong = Q.filter((x) => (stat(x).errors || 0) >= 2).sort((a, b) => stat(b).errors - stat(a).errors);
  const allStarred = Q.filter((x) => isStarred(x.id));
  const allNoted = Q.filter((x) => Boolean(getNote(x.id)));

  if (TYPES.includes(errState.filter) && !allWrong.some((q) => q.t === errState.filter)) {
    errState.filter = 'all';
  }
  let shownList = allWrong;
  if (errState.filter === 'due') shownList = allDue;
  else if (errState.filter === 'repeat') shownList = repeatWrong;
  else if (errState.filter === 'starred') shownList = allStarred;
  else if (errState.filter === 'noted') shownList = allNoted;
  else if (errState.filter !== 'all') shownList = allWrong.filter((x) => x.t === errState.filter);

  const masteredOld = Q.filter((x) => stat(x).errors > 0 && !wrong(x));
  const weakChs = CHAPTERS.map((c) => ({ c, w: byCh(c.ch).filter(wrong) }))
    .filter((o) => o.w.length > 0)
    .sort((a, b) => b.w.length - a.w.length);

  const filters = [
    ['all', '待巩固', allWrong.length],
    ['repeat', '反复错', repeatWrong.length],
    ['due', '到期', allDue.length],
    ['starred', '收藏', allStarred.length],
    ['noted', '笔记', allNoted.length + chNotesEntries.length]
  ];
  const errorTypes = TYPES.map((name) => ({ name, count: allWrong.filter((q) => q.t === name).length }))
    .filter((type) => type.count);
  const inType = errorTypes.some((type) => type.name === errState.filter);
  const listLabel = filters.find(([id]) => errState.filter === id)?.[1] || errState.filter;
  const emptyMessage = {
    all: '答错的题会自动收进这里，连续独立答对后可以在历史中回看。',
    repeat: '同一道题累计答错两次后，会出现在这里。',
    due: '到了下次复习时间，题目就会出现在这里。',
    starred: '练习时点击书签，就能把重点题留在这里。',
    noted: '刷题时记下提醒，或在章节精读中添加笔记。'
  };
  view(`
    <div class="studyPage notebookPage">
    ${pageHeading('错题与收藏', meta.shortName, `<button type="button" class="flatBtn noPrint" id="btnErrCramPrint">${svgIcon('file')}考前打印</button>`)}
    <section class="studyPanel notebookSheet">
      <div class="notebookTabs" role="group" aria-label="按记录类型筛选">
        ${filters.map(([id, name, count]) => `<button type="button" data-err-filter="${id}" aria-pressed="${
          id === errState.filter || (id === 'all' && inType)
        }"><b>${count}</b><span>${name}</span></button>`).join('')}
      </div>
      <div class="notebookActions">
        <div class="notebookSelection">
          ${(errState.filter === 'all' || inType) && errorTypes.length
            ? `<select id="errType" aria-label="筛选待巩固题型">
                <option value="all">全部题型</option>
                ${errorTypes.map((t) => `<option value="${esc(t.name)}" ${t.name === errState.filter ? 'selected' : ''}>${esc(t.name)}（${t.count}）</option>`).join('')}
              </select>`
            : `<b>${esc(listLabel)}</b>`}
          ${shownList.length ? `<button type="button" class="flatBtn" id="btnShuffleErr">${svgIcon('sync')}随机重练</button>` : ''}
        </div>
        ${shownList.length ? `<div class="studyActions">
          <button type="button" class="secondaryBtn noPrint" id="btnShareErrToGroup">分享到学习群</button>
          <button type="button" class="secondaryBtn" id="btnReciteErr">${svgIcon('eye', false, 'ic-sm')}背诵 ${shownList.length} 题</button>
          <button type="button" class="primary" id="btnRetryErr">${svgIcon('play', true)}重练 ${shownList.length} 题</button>
        </div>` : ''}
      </div>
      ${weakChs.length && errState.filter === 'all'
        ? `<details class="studyDetails weakChapters">
            <summary>按薄弱章节重练 <small>共 ${weakChs.length} 章</small></summary>
            <div class="studyActions">${weakChs.map(({ c, w }) =>
              `<button type="button" class="miniBtn" data-weak-ch="${c.ch}" title="${esc(c.title)}">${esc(c.code)} · ${w.length} 题</button>`
            ).join('')}</div>
          </details>`
        : ''}
      ${
        errState.filter === 'noted' && chNotesEntries.length
          ? `<div class="errSectionBlock">
              <div class="subtle" style="margin-bottom:8px">章节精读笔记（${chNotesEntries.length} 条）</div>
              <div class="errRowList">
                ${chNotesEntries
                  .map(
                    (cn) => `<button type="button" class="errItemRow" data-jump-ch-note="${cn.ch}">
                      ${renderBookCover(meta.id, 'sm')}
                      <span class="errItemText">
                        <strong>${esc(`${cn.chapter.code} · ${cn.chapter.title}`)}</strong>
                        <small>${esc(cn.text)}</small>
                      </span>
                      <span class="tag">章节笔记</span>
                      ${svgIcon('next')}
                    </button>`
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }

      ${
        shownList.length
          ? `<div class="errRowList">
              ${shownList
                .map((x, i) => {
                  const note = getNote(x.id);
                  const st = stat(x);
                  const badges = [];
                  if (wrong(x)) badges.push(`<span class="statusPill isWrong">答错${st.errors > 1 ? ` ${st.errors} 次` : ''}</span>`);
                  if (isStarred(x.id)) badges.push('<span class="statusPill isStar">已收藏</span>');
                  if (due(x)) badges.push('<span class="statusPill isDue">待复习</span>');
                  const rawQ = String(questionStem(x) || '').replace(/\s+/g, ' ').trim();
                  return `<button type="button" class="errItemRow" data-err-idx="${i}">
                    ${renderBookCover(meta.id, 'sm')}
                    <span class="errItemText">
                      <span class="errPreview">${renderRich(rawQ, [])}</span>
                      <small>${esc(`${x.t} · ${qLabel(x)}`)}${note ? ` · 笔记：${esc(note)}` : ''}</small>
                    </span>
                    <span class="errItemBadges">${badges.join('')}</span>
                    ${svgIcon('next')}
                  </button>`;
                })
                .join('')}
            </div>`
          : errState.filter === 'noted' && chNotesEntries.length
            ? ''
            : `<div class="emptySheetState">
                ${svgIcon('mark')}
                <h3>这里还没有题目</h3>
                <p class="muted">${esc(emptyMessage[errState.filter] || emptyMessage.all)}</p>
                <button type="button" class="primary" id="btnErrGoHome">去选一套练习</button>
              </div>`
      }

      ${
        masteredOld.length
          ? `<div style="margin-top:18px">${fold(
              `历史已攻克错题（连续独立答对移出 · ${masteredOld.length} 题）`,
              `<div class="errRowList">${masteredOld
                .map(
                  (x, i) =>
                    `<button type="button" class="errItemRow" data-old-idx="${i}">
                      ${renderBookCover(meta.id, 'sm')}
                      <span class="errItemText">
                        <span class="errPreview">${renderRich(questionStem(x), [])}</span>
                        <small>${esc(`${x.t} · ${qLabel(x)}`)}</small>
                      </span>
                      <span class="statusPill isOk">已掌握</span>
                      ${svgIcon('next')}
                    </button>`
                )
                .join('')}</div>`
            )}</div>`
          : ''
      }
    </section>
    </div>
  `);

  root.querySelector('#errType')?.addEventListener('change', (event) => {
    errState.filter = event.target.value;
    errState.lastScrollY = 0;
    renderErrorsView(ctx);
    root.querySelector('#errType')?.focus({ preventScroll: true });
  });
  root.querySelector('#btnShareErrToGroup')?.addEventListener('click', () => {
    if (!shownList.length) return;
    openShareToGroupModal({
      mode: 'pack',
      subjectId: meta.id,
      subjectName: meta.shortName || meta.name,
      packTitle: `${meta.shortName || meta.name} 错题单（${shownList.length} 题）`,
      packItems: shownList.map((x) => ({
        id: x.id,
        label: qLabel(x),
        preview: String(x.q || '').replace(/\s+/g, ' ').trim(),
        note: getNote(x.id) || ''
      })),
      onNotify: ctx.onNotify,
      onOpenGroups: () => {
        location.hash = '#/groups';
      }
    });
  });
  root.querySelector('#btnErrCramPrint')?.addEventListener('click', () => ctx.openCramPrint());
  root.querySelector('#btnErrGoHome')?.addEventListener('click', () => go('home'));
  root.querySelectorAll('[data-err-filter]').forEach((b) => {
    b.addEventListener('click', () => {
      errState.filter = b.dataset.errFilter;
      errState.lastScrollY = 0;
      renderErrorsView(ctx);
      root.querySelector('[data-err-filter][aria-pressed=true]')?.focus({ preventScroll: true });
    });
  });
  root.querySelector('#btnRetryErr')?.addEventListener('click', () => start(ids(shownList), 0, { taskTitle: `${meta.shortName} · 错题收藏重练` }));
  root.querySelector('#btnReciteErr')?.addEventListener('click', () => start(ids(shownList), 0, { reciteMode: true, taskTitle: `${meta.shortName} · ${listLabel}背诵` }));
  root.querySelector('#btnShuffleErr')?.addEventListener('click', () => start(shuffle(ids(shownList)), 0, { taskTitle: `${meta.shortName} · 随机重练` }));
  root.querySelectorAll('[data-weak-ch]').forEach((b) => {
    b.addEventListener('click', () => start(ids(byCh(Number(b.dataset.weakCh)).filter(wrong)), 0, { taskTitle: `${meta.shortName} · 薄弱章错题` }));
  });
  root.querySelectorAll('[data-err-idx]').forEach((b) => {
    b.addEventListener('click', () => start(ids(shownList), Number(b.dataset.errIdx), { taskTitle: `${meta.shortName} · 错题收藏重练` }));
  });
  root.querySelectorAll('[data-old-idx]').forEach((b) => {
    b.addEventListener('click', () => start(ids(masteredOld), Number(b.dataset.oldIdx), { taskTitle: `${meta.shortName} · 历史错题复查` }));
  });
  root.querySelectorAll('[data-jump-ch-note]').forEach((b) => {
    b.addEventListener('click', () => {
      const idx = CHAPTERS.findIndex((c) => c.ch === Number(b.dataset.jumpChNote));
      if (idx >= 0) chState.ch = idx;
      go('chapters');
    });
  });
}
