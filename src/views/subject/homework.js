import { esc } from '../../core/render.js';
import { getCollegeMeta } from '../../subjects/registry.js';
import { isHomeworkQuestion, isHomeworkAllowedForSubject } from '../../core/homeworkScope.js';
import {
  findSavedQueueSession,
  clearSavedQueueSession,
  hasSessionProgress
} from '../../core/studySession.js';
import { renderSummaryCard, bindSummaryInteractions } from './browse.js';

export { isHomeworkQuestion, isHomeworkAllowedForSubject };

/**
 * Dedicated Homework Workspace Tab (`📝 课后作业`):
 * Groups textbook homework problems cleanly by chapter (第1章, 第2章, 第3章, 第4章...),
 * with per-chapter progress bars, self-test answer concealing, search, print, and instant practice.
 */
export function renderHomeworkView(ctx) {
  const {
    root,
    meta,
    cfg,
    Q,
    CHAPTERS,
    ids,
    shuffle,
    done,
    mastered,
    wrong,
    isStarred,
    countDone,
    countMastered,
    bar,
    view,
    start,
    hwState
  } = ctx;

  if (!isHomeworkAllowedForSubject(meta, cfg)) {
    view('<section><h2>当前科目暂无课后作业专区</h2><p class="muted">该课后作业仅限对应学院与专业使用。</p></section>');
    return;
  }

  const allHw = Q.filter(isHomeworkQuestion);
  if (!allHw.length) {
    view('<section><h2>暂无课后作业</h2><p class="muted">当前科目尚未收录章节课后作业。</p></section>');
    return;
  }

  const collegeMeta = getCollegeMeta(meta.collegeId);
  const scopeLabel =
    cfg?.homeworkScope?.label ||
    [collegeMeta?.name, meta.majorLabel ? `${meta.majorLabel}专属` : ''].filter(Boolean).join(' · ');

  // Group homework questions by chapter index in ascending order
  const chapterGroups = [];
  const seenCh = [...new Set(allHw.map((q) => q.ch))].sort((a, b) => a - b);
  for (const chIdx of seenCh) {
    const items = allHw
      .filter((q) => q.ch === chIdx)
      .sort((a, b) => (a.n || 0) - (b.n || 0));
    const chMeta = CHAPTERS.find((c) => c.ch === chIdx) || {
      ch: chIdx,
      code: items[0]?.chCode || `第${chIdx + 1}章`,
      title: ''
    };
    const label = items[0]?.paperLabel || `${chMeta.code}课后作业`;
    const pageMatch = label.match(/\((P\d+)\)/i);
    chapterGroups.push({
      ch: chIdx,
      code: chMeta.code,
      title: chMeta.title,
      paper: items[0]?.paper || `HW${chIdx + 1}`,
      paperLabel: label,
      pageTag: pageMatch ? pageMatch[1] : '',
      items
    });
  }

  // Default to Chapter 1 (first available homework chapter)
  if (hwState.ch === -2 || (hwState.ch !== -1 && !chapterGroups.some((g) => g.ch === hwState.ch))) {
    hwState.ch = chapterGroups[0].ch;
  }

  const activeGroup = hwState.ch === -1 ? null : chapterGroups.find((g) => g.ch === hwState.ch);
  const scopeItems = activeGroup ? activeGroup.items : allHw;

  function filterItems() {
    const kw = (hwState.q || '').trim().toLowerCase();
    return scopeItems.filter((x) => {
      if (hwState.filter === 'unseen' && done(x)) return false;
      if (hwState.filter === 'wrong' && !wrong(x)) return false;
      if (hwState.filter === 'starred' && !isStarred(x.id)) return false;
      if (!kw) return true;
      const hay = [x.id, x.chCode, x.paper, x.paperLabel, `#${x.n}`, `第${x.n}题`, x.q, x.ans, x.key]
        .join(' ')
        .toLowerCase();
      return kw.split(/\s+/).every((k) => hay.includes(k));
    });
  }

  const totalDone = countDone(allHw);
  const totalMastered = countMastered(allHw);
  const totalWrong = allHw.filter(wrong).length;
  const shownList = filterItems();

  function renderCardsHtml(list) {
    if (!list.length) {
      return '<section><p class="muted">当前筛选条件下暂无作业题，可切换筛选或清空关键词。</p></section>';
    }
    return list.map((x) => renderSummaryCard(ctx, x, x.n ?? '')).join('');
  }

  view(`
    <div class="bookTop">
      <div class="between" style="width:100%">
        <div>
          <div class="row" style="margin-bottom:6px">
            <span class="pill gold">课后作业专区 · 共 ${chapterGroups.length} 章 ${allHw.length} 题</span>
            ${scopeLabel ? `<span class="pill blue">仅限：${esc(scopeLabel)}</span>` : ''}
          </div>
          <h1>${esc(meta.shortName)} · 课后作业</h1>
          <p>${scopeLabel ? `<b>${esc(scopeLabel)}</b> · ` : ''}按教材章节独立整理（已练 ${totalDone}/${allHw.length} · 已掌握 ${totalMastered}${
            totalWrong ? ` · 待巩固 ${totalWrong}` : ''
          }），不与历年真题混排，专攻每章课后基础与计算。</p>
        </div>
        <button type="button" class="ghost noPrint" id="btnHwCheat">📐 公式与分布速查</button>
      </div>
    </div>

    <div class="segTabs noPrint" style="margin-bottom:14px">
      ${chapterGroups
        .map(
          (g) =>
            `<button type="button" class="${hwState.ch === g.ch ? 'on' : ''}" data-hw-ch="${g.ch}">${esc(
              g.code
            )}${g.pageTag ? ` ${esc(g.pageTag)}` : ''} (${g.items.length}题)</button>`
        )
        .join('')}
      <button type="button" class="${hwState.ch === -1 ? 'on' : ''}" data-hw-ch="-1">全部作业 (${allHw.length}题)</button>
    </div>

    ${
      activeGroup
        ? `<section style="margin-bottom:14px">
            <div class="between">
              <div>
                <span class="pill blue">${esc(activeGroup.paperLabel)}</span>
                <h2 style="margin:6px 0 4px">${esc(activeGroup.code)} · ${esc(activeGroup.title)}</h2>
              </div>
              <small class="muted">已练 ${countDone(activeGroup.items)}/${activeGroup.items.length} · 掌握 ${countMastered(
                activeGroup.items
              )}</small>
            </div>
            ${bar(countMastered(activeGroup.items), activeGroup.items.length)}
            ${(() => {
              const chKey = `hw:${meta.id}:ch=${activeGroup.ch}:order`;
              const chSaved = findSavedQueueSession(meta.id, { queueKey: chKey, queue: ids(activeGroup.items) });
              const chCanResume =
                Boolean(chSaved) && hasSessionProgress(chSaved) && chSaved.queue.some((id) => Boolean(ctx.byId(id)));
              const chPos = chCanResume ? Math.min((Number(chSaved.idx) || 0) + 1, chSaved.queue.length) : 1;
              return `<div class="row noPrint" style="margin-top:10px">
                <button type="button" class="primary" id="btnHwChOrder">${
                  chCanResume
                    ? `继续刷本章作业（第 ${chPos}/${chSaved.queue.length} 题）→`
                    : `顺序刷本章作业 (${activeGroup.items.length}题) →`
                }</button>
                <button type="button" id="btnHwChRestart" ${!chCanResume ? 'hidden' : ''}>从头重刷</button>
                <button type="button" id="btnHwChRand">🎲 随机抽刷本章</button>
                <button type="button" id="btnHwChUnseen" ${
                  activeGroup.items.every(done) ? 'disabled' : ''
                }>只刷未练 (${activeGroup.items.filter((x) => !done(x)).length})</button>
              </div>`;
            })()}
          </section>`
        : `<section style="margin-bottom:14px">
            <div class="grid">
              ${chapterGroups
                .map(
                  (g) => `
                  <div class="qCard" style="margin:0;padding:14px 16px">
                    <div class="between">
                      <span class="pill blue">${esc(g.paperLabel)}</span>
                      <small>${countDone(g.items)}/${g.items.length} 题</small>
                    </div>
                    <h3 style="margin:6px 0">${esc(g.code)} ${esc(g.title)}</h3>
                    ${bar(countMastered(g.items), g.items.length)}
                    <div class="row noPrint" style="margin-top:8px">
                      <button type="button" class="primary miniBtn" data-hw-ch="${g.ch}">查看本章 (${g.items.length})</button>
                      <button type="button" class="miniBtn" data-hw-start="${g.ch}">直接开刷 →</button>
                    </div>
                  </div>`
                )
                .join('')}
            </div>
          </section>`
    }

    <div class="bookTools noPrint">
      <div class="row">
        <select id="hwFilterSel" aria-label="按状态筛选">
          <option value="all" ${hwState.filter === 'all' ? 'selected' : ''}>全部作业题 (${scopeItems.length})</option>
          <option value="unseen" ${hwState.filter === 'unseen' ? 'selected' : ''}>仅未练 (${
            scopeItems.filter((x) => !done(x)).length
          })</option>
          <option value="wrong" ${hwState.filter === 'wrong' ? 'selected' : ''}>仅待巩固错题 (${
            scopeItems.filter(wrong).length
          })</option>
          <option value="starred" ${hwState.filter === 'starred' ? 'selected' : ''}>★ 仅收藏 (${
            scopeItems.filter((x) => isStarred(x.id)).length
          })</option>
        </select>
        <input type="search" id="hwSearchInput" placeholder="搜索题号（如 第14题）、知识点、公式关键词..." value="${esc(
          hwState.q
        )}">
      </div>
      <div class="between" style="margin-top:10px">
        <small id="hwCountLabel">当前显示 <b>${shownList.length}</b> 道作业题</small>
        <div class="row">
          <button type="button" id="btnHwConceal" class="${hwState.conceal ? 'on' : ''}">${
            hwState.conceal ? '✓ 已遮住解析（点单题可偷看）' : '遮住解析自测'
          }</button>
          <button type="button" class="primary" id="btnHwStartFiltered" ${!shownList.length ? 'disabled' : ''}>刷当前列表 →</button>
          <button type="button" id="btnHwPrint">打印当前作业</button>
        </div>
      </div>
    </div>

    <div id="hwListWrap" class="${hwState.conceal ? 'conceal' : ''}">
      ${renderCardsHtml(shownList)}
    </div>
  `);

  const wrap = root.querySelector('#hwListWrap');
  bindSummaryInteractions(ctx, wrap);

  root.querySelector('#btnHwCheat')?.addEventListener('click', () => ctx.openCheatsheet());
  root.querySelectorAll('[data-hw-ch]').forEach((b) => {
    b.addEventListener('click', () => {
      hwState.ch = Number(b.dataset.hwCh);
      ctx.persistBrowseState?.();
      renderHomeworkView(ctx);
    });
  });
  root.querySelectorAll('[data-hw-start]').forEach((b) => {
    b.addEventListener('click', () => {
      const g = chapterGroups.find((x) => x.ch === Number(b.dataset.hwStart));
      if (!g) return;
      const chKey = `hw:${meta.id}:ch=${g.ch}:order`;
      const qIds = ids(g.items);
      const saved = findSavedQueueSession(meta.id, { queueKey: chKey, queue: qIds });
      if (saved && hasSessionProgress(saved) && saved.queue.some((id) => Boolean(ctx.byId(id)))) {
        ctx.resumeSession(saved);
        return;
      }
      start(qIds, 0, { taskTitle: `${meta.shortName} · ${g.paperLabel}`, queueKey: chKey });
    });
  });

  if (activeGroup) {
    const activeChKey = `hw:${meta.id}:ch=${activeGroup.ch}:order`;
    root.querySelector('#btnHwChOrder')?.addEventListener('click', () => {
      const qIds = ids(activeGroup.items);
      const saved = findSavedQueueSession(meta.id, { queueKey: activeChKey, queue: qIds });
      if (saved && hasSessionProgress(saved) && saved.queue.some((id) => Boolean(ctx.byId(id)))) {
        ctx.resumeSession(saved);
        return;
      }
      start(qIds, 0, { taskTitle: `${meta.shortName} · ${activeGroup.paperLabel}`, queueKey: activeChKey });
    });
    root.querySelector('#btnHwChRestart')?.addEventListener('click', () => {
      const qIds = ids(activeGroup.items);
      clearSavedQueueSession(meta.id, { queueKey: activeChKey, queue: qIds });
      start(qIds, 0, { taskTitle: `${meta.shortName} · ${activeGroup.paperLabel}`, queueKey: activeChKey });
    });
    root.querySelector('#btnHwChRand')?.addEventListener('click', () => {
      start(shuffle(ids(activeGroup.items)), 0, { taskTitle: `${meta.shortName} · ${activeGroup.code}作业随机抽刷` });
    });
    root.querySelector('#btnHwChUnseen')?.addEventListener('click', () => {
      const u = activeGroup.items.filter((x) => !done(x));
      if (u.length) start(ids(u), 0, { taskTitle: `${meta.shortName} · ${activeGroup.code}未练作业` });
    });
  }

  root.querySelector('#hwFilterSel')?.addEventListener('change', (e) => {
    hwState.filter = e.target.value;
    ctx.persistBrowseState?.();
    renderHomeworkView(ctx);
  });

  root.querySelector('#hwSearchInput')?.addEventListener('input', (e) => {
    hwState.q = e.target.value;
    ctx.persistBrowseState?.();
    const filtered = filterItems();
    const countEl = root.querySelector('#hwCountLabel');
    if (countEl) countEl.innerHTML = `当前显示 <b>${filtered.length}</b> 道作业题`;
    const startBtn = root.querySelector('#btnHwStartFiltered');
    if (startBtn) startBtn.disabled = !filtered.length;
    if (wrap) {
      wrap.innerHTML = renderCardsHtml(filtered);
      bindSummaryInteractions(ctx, wrap);
    }
  });

  root.querySelector('#btnHwConceal')?.addEventListener('click', () => {
    hwState.conceal = !hwState.conceal;
    ctx.persistBrowseState?.();
    renderHomeworkView(ctx);
  });
  root.querySelector('#btnHwStartFiltered')?.addEventListener('click', () => {
    const filtered = filterItems();
    if (filtered.length) {
      const fKey = `hw:${meta.id}:ch=${hwState.ch}:f=${hwState.filter}:q=${hwState.q.trim().toLowerCase()}`;
      const qIds = ids(filtered);
      const saved = findSavedQueueSession(meta.id, { queueKey: fKey, queue: qIds });
      if (saved && hasSessionProgress(saved) && saved.queue.some((id) => Boolean(ctx.byId(id)))) {
        ctx.resumeSession(saved);
        return;
      }
      start(qIds, 0, {
        taskTitle: activeGroup ? `${meta.shortName} · ${activeGroup.paperLabel}` : `${meta.shortName} · 课后作业`,
        queueKey: fKey
      });
    }
  });
  root.querySelector('#btnHwPrint')?.addEventListener('click', () => window.print());
}
