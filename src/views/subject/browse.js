import { esc, renderRich, renderRichHtml, renderImageGallery } from '../../core/render.js';
import { isSubjective, formatCorrectAnswer } from '../../core/judge.js';
import {
  renderBilingualFlipHtml,
  bindBilingualFlip,
  renderClozeAnswerHtml,
  bindClozeInteractions
} from '../../core/studyTools.js';
import { hasVariantGenerator } from '../../core/variantEngine.js';
import {
  findSavedQueueSession,
  clearSavedQueueSession,
  hasSessionProgress,
  countSessionResolved
} from '../../core/studySession.js';
import { formatStructuredExplanation } from '../../core/uiAssets.js';
import { renderVideoBannerHtml } from './specialAnalog.js';
import { renderStudyGuideView } from './studyGuide.js';
import {
  isEnglishSubject,
  enableClickableEnglishWords,
  wrapRevealedEnglishElement
} from '../wordPopover.js';

export function renderWalkthrough(walk, fold, open = false) {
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
  return fold(`分步拆解 · ${walk.title || `${walk.lines.length} 步`}`, `<div class="steps">${stepsHtml}</div>`, open);
}

export function renderSummaryCard(ctx, x, seq) {
  const { typeState, done, wrong, level, isStarred, getNote, fold } = ctx;
  const isChoice = (x.o || []).length > 0;
  const longOpt = isChoice && x.o.some((o) => String(o).length > 26);
  const ansStr = formatCorrectAnswer(x);
  const starred = isStarred(x.id);
  const note = getNote(x.id);

  return `
    <article class="qCard ${x.ex ? 'isEx' : ''} ${starred ? 'isStarred' : ''}" id="card-${esc(x.id)}">
      <div class="qHead">
        <div class="row">
          <span class="pill">${seq} · ${esc(typeState.allTypes ? `${x.t} · ` : '')}${esc(x.chCode)}</span>
          ${x.pg ? `<small>P${esc(x.pg)}</small>` : ''}
          ${x.paperLabel ? `<span class="pill blue">${esc(x.paperLabel)}</span>` : ''}
          ${Array.isArray(x.alsoFrom) && x.alsoFrom.length ? `<span class="pill">另见 ${esc(x.alsoFrom.join(' / '))}</span>` : ''}
          ${x.ky ? `<span class="pill blue">考研真题 · ${esc(x.kyTag)}</span>` : ''}
          ${x.ex ? `<span class="pill gold">★ ${esc(x.ex)}</span>` : ''}
          ${x.warn ? `<span class="pill warn">⚠ 勘误提示</span>` : ''}
          ${done(x) ? `<span class="pill ${wrong(x) ? 'warn' : 'ok'}">${level(x)}</span>` : ''}
        </div>
        <div class="row noPrint">
          ${
            hasVariantGenerator(ctx.meta.id, x.id)
              ? `<button type="button" class="miniBtn" data-var-q="${esc(x.id)}">🎲 改数</button>`
              : ''
          }
          <button type="button" class="miniBtn starBtn ${starred ? 'starred' : ''}" data-star-q="${esc(x.id)}" title="收藏考前必看">${
            starred ? '★ 已收藏' : '☆ 收藏'
          }</button>
          <button type="button" class="miniBtn" data-solo="${esc(x.id)}">单练此题</button>
        </div>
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
      ${note ? `<div class="personalNotePill">📝 我的避坑笔记：${esc(note)}</div>` : ''}
      <div class="ansPanel">
        ${
          ansStr
            ? `<div><b>参考答案：${renderRich(ansStr)}</b>${
                x.jNote ? ` <span class="pill warn">${esc(x.jNote)}</span>` : ''
              }</div>`
            : String(x.ans || '').includes('【参考答案】')
              ? ''
              : `<div><b>参考答案</b></div>`
        }
        ${x.ans ? formatStructuredExplanation(x.ans, renderRich, x.img) : ''}
        ${renderVideoBannerHtml(x.video)}
        ${renderWalkthrough(x.walk, fold)}
        ${x.key ? `<div class="keyTag">速记：${renderRich(x.key)}</div>` : ''}
      </div>
      <button type="button" class="peekBtn noPrint" data-peek="1">显示本题答案</button>
    </article>
  `;
}

export function bindSummaryInteractions(ctx, container) {
  if (!container) return;
  container.querySelectorAll('[data-solo]').forEach((b) => {
    b.addEventListener('click', () => ctx.start([b.dataset.solo]));
  });
  container.querySelectorAll('[data-var-q]').forEach((b) => {
    b.addEventListener('click', () => {
      const q = ctx.get(b.dataset.varQ);
      if (q) ctx.openVariant(q);
    });
  });
  container.querySelectorAll('[data-peek]').forEach((b) => {
    b.addEventListener('click', () => {
      const card = b.parentNode;
      card.classList.add('peek');
      if (isEnglishSubject(ctx.meta?.id)) {
        wrapRevealedEnglishElement(card);
      }
    });
  });
  container.querySelectorAll('[data-star-q]').forEach((b) => {
    b.addEventListener('click', () => {
      const nowStar = ctx.toggleStar(b.dataset.starQ);
      b.classList.toggle('starred', nowStar);
      b.textContent = nowStar ? '★ 已收藏' : '☆ 收藏';
      b.closest('.qCard')?.classList.toggle('isStarred', nowStar);
    });
  });

  if (isEnglishSubject(ctx.meta?.id)) {
    const concealed = container.classList?.contains('conceal');
    const saveWordCb = (info) => {
      const db = ctx.getDb();
      db.savedWords = db.savedWords || {};
      const key = String(info.lemma || info.displayWord || '').toLowerCase();
      if (!key) return false;
      if (db.savedWords[key]) {
        delete db.savedWords[key];
        ctx.save();
        return false;
      }
      db.savedWords[key] = {
        word: info.displayWord,
        lemma: info.lemma,
        ipa: info.ipa || '',
        pos: info.pos || '',
        zh: info.courseNote || info.phraseMatch?.zh || info.zh || '',
        updatedAt: Date.now()
      };
      ctx.save();
      return true;
    };
    const isWordSavedCb = (lemma) => Boolean(ctx.getDb()?.savedWords?.[String(lemma || '').toLowerCase()]);
    const getQuestionForEl = (el) => {
      const card = el.closest?.('.qCard');
      const cardId = card?.id?.replace(/^card-/, '');
      if (cardId) return ctx.get(cardId) || null;
      const biBox = el.closest?.('[data-bi-box]');
      if (biBox?.dataset?.biBox) return ctx.get(biBox.dataset.biBox) || null;
      return null;
    };

    const includeSelector = concealed
      ? '.qCard.peek .matBox, .qCard.peek .qStem, .qCard.peek .optItem, .qCard.peek .ansPanel .ansText, .qCard.peek .ansPanel .keyTag, .biRow.open .biSrc, .biRow.open .biTgt'
      : '.matBox, .qStem, .optItem, .ansPanel .ansText, .ansPanel .keyTag, .biSrc, .biTgt';

    enableClickableEnglishWords(container, {
      subjectId: ctx.meta.id,
      includeSelector,
      getQuestionForEl,
      onSaveWord: saveWordCb,
      isWordSaved: isWordSavedCb,
      onNotify: ctx.onNotify
    });
  }
}

export function renderTypesView(ctx) {
  const { root, meta, cfg, Q, CHAPTERS, TYPES, TYPE_META, byType, ids, shuffle, wrong, isStarred, getNote, view, start, typeState } = ctx;

  const filteredTypeList = () => {
    const s = typeState;
    const kw = s.q.trim().toLowerCase();
    return Q.filter((x) => {
      if (!s.allTypes && x.t !== s.t) return false;
      if (s.ch !== -1 && x.ch !== s.ch) return false;
      if (s.src === 'normal' && x.ky) return false;
      if (s.src === 'kaoyan' && !x.ky) return false;
      if (s.src === 'example' && !x.ex) return false;
      if (s.src === 'wrong' && !wrong(x)) return false;
      if (s.src === 'starred' && !isStarred(x.id)) return false;
      if (s.src === 'noted' && !getNote(x.id)) return false;
      if (s.src.startsWith('paper:') && x.paper !== s.src.slice(6) && !x.alsoFrom?.includes(s.src.slice(6))) return false;
      if (!kw) return true;
      const hay = [
        x.id, x.chCode, x.t, x.paper, ...(x.alsoFrom || []), x.paperLabel, x.pg ? `p${x.pg}` : '',
        x.q, x.mat, ...(x.o || []), ...(x.a || []), x.ans, x.key, x.kyTag, x.ex, getNote(x.id)
      ].join(' ').toLowerCase();
      return kw.split(/\s+/).every((k) => hay.includes(k));
    });
  };

  const s = typeState;
  const list = filteredTypeList();
  const buildTypesQueueInfo = (curList) => {
    const scopeLabel = s.allTypes ? '全库' : s.t;
    const chObj = s.ch !== -1 ? CHAPTERS.find((c) => c.ch === s.ch) : null;
    const chLabel = chObj ? chObj.code : s.ch !== -1 ? `第${s.ch + 1}章` : '';
    const queueTitle = [meta.shortName, scopeLabel, chLabel, '顺序刷'].filter(Boolean).join(' · ');
    const queueKey = `types:${meta.id}:${s.allTypes ? 'all' : s.t}:ch=${s.ch}:src=${s.src}:q=${s.q.trim().toLowerCase()}`;
    const queueIds = ids(curList);
    const saved = findSavedQueueSession(meta.id, { queueKey, queue: queueIds });
    const resumable =
      Boolean(saved) && hasSessionProgress(saved) && saved.queue.some((id) => Boolean(ctx.byId(id))) ? saved : null;
    return { queueTitle, queueKey, queueIds, resumable };
  };
  const qInfo = buildTypesQueueInfo(list);
  const resumePos = qInfo.resumable ? Math.min((Number(qInfo.resumable.idx) || 0) + 1, qInfo.resumable.queue.length) : 1;
  const resumeAnswered = qInfo.resumable ? countSessionResolved(qInfo.resumable) : 0;
  const resumeRecited = qInfo.resumable && Array.isArray(qInfo.resumable.recitedIds) ? qInfo.resumable.recitedIds.length : 0;
  const resumeMetaText = qInfo.resumable
    ? qInfo.resumable.reciteMode && resumeAnswered === 0
      ? ` · 上次背诵到第 <b>${resumePos}/${qInfo.resumable.queue.length}</b> 题（已背览 ${resumeRecited} 题）`
      : ` · 上次刷到第 <b>${resumePos}/${qInfo.resumable.queue.length}</b> 题（已答 ${resumeAnswered} 题）`
    : '';

  const pageSize = 40;
  const pages = Math.max(1, Math.ceil(list.length / pageSize));
  if (s.page > pages) s.page = 1;
  const slice = list.slice((s.page - 1) * pageSize, s.page * pageSize);
  const tMeta = s.allTypes
    ? { exam: `全库共 ${Q.length} 题`, desc: '跨题型检索本科全部题目' }
    : TYPE_META[s.t] || { exam: `共 ${byType(s.t).length} 题`, desc: '' };

  const baseFilters = cfg.sourceFilters || [
    { id: 'all', label: '全部来源' },
    { id: 'example', label: '仅重点例题' },
    { id: 'wrong', label: '仅待巩固错题' }
  ];
  const sourceFilters = [
    ...baseFilters,
    { id: 'starred', label: '★ 仅星标收藏' },
    { id: 'noted', label: '📝 仅含个人笔记' }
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
    ? slice.map((x, i) => renderSummaryCard(ctx, x, (s.page - 1) * pageSize + i + 1)).join('')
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
      <div class="between" style="width:100%">
        <div>
          <small>分题型全量汇总 · 既可直接阅读/打印背诵，也可遮住答案自测或收藏标注</small>
          <h1>${s.allTypes ? `全库总汇（共 ${Q.length} 题）` : `${esc(s.t)}总汇（共 ${byType(s.t).length} 题）`}</h1>
          <p>${renderRich(tMeta.exam)}${tMeta.desc ? `　|　${renderRich(tMeta.desc)}` : ''}</p>
        </div>
        ${
          meta.id === 'english-translation'
            ? `<button type="button" class="ghost noPrint" id="btnOpenVocabCheat">📑 划线词速背表</button>`
            : `<button type="button" class="ghost noPrint" id="btnOpenVocabCheat">📐 公式/要点速查</button>`
        }
      </div>
    </div>
    ${tabsHtml}
    <div class="bookTools noPrint">
      <div class="row">
        <select id="selTypeCh" aria-label="按章筛选">${chOpts}</select>
        <select id="selTypeSrc" aria-label="按来源筛选">
          ${sourceFilters
            .map((f) => `<option value="${esc(f.id)}" ${s.src === f.id ? 'selected' : ''}>${esc(f.label)}</option>`)
            .join('')}
        </select>
        <button type="button" id="btnToggleAllTypes" class="${s.allTypes ? 'on' : ''}">${
          s.allTypes ? `✓ 正搜全库 ${Q.length} 题` : '跨题型搜全库'
        }</button>
        <input type="search" id="typeSearch" placeholder="搜题干、答案、页码、个人笔记..." value="${esc(s.q)}">
      </div>
      <div class="between" style="margin-top:12px">
        <small id="typeCount">当前匹配 <b>${list.length}</b> 题${resumeMetaText}</small>
        <div class="row">
          <button type="button" id="btnConcealTypes" class="${s.conceal ? 'on' : ''}">${
            s.conceal ? '✓ 已遮住答案（点击展开）' : '遮住答案自测'
          }</button>
          <button type="button" class="primary" id="btnStartFiltered" ${!list.length && !qInfo.resumable ? 'disabled' : ''}>${
            qInfo.resumable ? `继续顺序刷（第 ${resumePos}/${qInfo.resumable.queue.length} 题）→` : '顺序刷当前结果 →'
          }</button>
          <button type="button" id="btnRestartFiltered" ${!qInfo.resumable ? 'hidden' : ''} ${!list.length ? 'disabled' : ''}>从头重刷</button>
          <button type="button" id="btnShuffleFiltered" ${!list.length ? 'disabled' : ''}>随机抽刷</button>
          <button type="button" id="btnPrintPage">打印当前页</button>
        </div>
      </div>
    </div>
    <div id="typeWrap" class="${s.conceal ? 'conceal' : ''}">${cardsHtml}${pagerHtml}</div>
  `);

  const wrap = root.querySelector('#typeWrap');
  bindSummaryInteractions(ctx, wrap);

  root.querySelector('#btnOpenVocabCheat')?.addEventListener('click', () => ctx.openCheatsheet());
  root.querySelectorAll('[data-pick-type]').forEach((b) => {
    b.addEventListener('click', () => {
      typeState.allTypes = false;
      typeState.t = b.dataset.pickType;
      typeState.page = 1;
      ctx.persistBrowseState?.();
      renderTypesView(ctx);
    });
  });
  root.querySelector('#selTypeCh')?.addEventListener('change', (e) => {
    typeState.ch = Number(e.target.value);
    typeState.page = 1;
    ctx.persistBrowseState?.();
    renderTypesView(ctx);
  });
  root.querySelector('#selTypeSrc')?.addEventListener('change', (e) => {
    typeState.src = e.target.value;
    typeState.page = 1;
    ctx.persistBrowseState?.();
    renderTypesView(ctx);
  });
  root.querySelector('#btnToggleAllTypes')?.addEventListener('click', () => {
    typeState.allTypes = !typeState.allTypes;
    typeState.page = 1;
    ctx.persistBrowseState?.();
    renderTypesView(ctx);
  });
  root.querySelector('#typeSearch')?.addEventListener('input', (e) => {
    typeState.q = e.target.value;
    typeState.page = 1;
    ctx.persistBrowseState?.();
    const cur = filteredTypeList();
    const curInfo = buildTypesQueueInfo(cur);
    const curPos = curInfo.resumable ? Math.min((Number(curInfo.resumable.idx) || 0) + 1, curInfo.resumable.queue.length) : 1;
    const curAns = curInfo.resumable ? countSessionResolved(curInfo.resumable) : 0;
    const curRec = curInfo.resumable && Array.isArray(curInfo.resumable.recitedIds) ? curInfo.resumable.recitedIds.length : 0;
    root.querySelector('#typeCount').innerHTML = `当前匹配 <b>${cur.length}</b> 题${
      curInfo.resumable
        ? curInfo.resumable.reciteMode && curAns === 0
          ? ` · 上次背诵到第 <b>${curPos}/${curInfo.resumable.queue.length}</b> 题（已背览 ${curRec} 题）`
          : ` · 上次刷到第 <b>${curPos}/${curInfo.resumable.queue.length}</b> 题（已答 ${curAns} 题）`
        : ''
    }`;
    const startBtn = root.querySelector('#btnStartFiltered');
    if (startBtn) {
      startBtn.disabled = !cur.length && !curInfo.resumable;
      startBtn.textContent = curInfo.resumable
        ? `继续顺序刷（第 ${curPos}/${curInfo.resumable.queue.length} 题）→`
        : '顺序刷当前结果 →';
    }
    const restartBtn = root.querySelector('#btnRestartFiltered');
    if (restartBtn) {
      restartBtn.hidden = !curInfo.resumable;
      restartBtn.disabled = !cur.length;
    }
    const shuffleBtn = root.querySelector('#btnShuffleFiltered');
    if (shuffleBtn) shuffleBtn.disabled = !cur.length;
    wrap.innerHTML =
      (cur.length
        ? cur.slice(0, pageSize).map((x, i) => renderSummaryCard(ctx, x, i + 1)).join('')
        : '<section><p class="muted">没有匹配的题目。</p></section>') +
      (cur.length > pageSize
        ? `<div class="pager noPrint"><small>仅显示前 ${pageSize} 题，输入更精确关键词可进一步缩小范围</small></div>`
        : '');
    bindSummaryInteractions(ctx, wrap);
  });
  root.querySelector('#btnConcealTypes')?.addEventListener('click', () => {
    typeState.conceal = !typeState.conceal;
    ctx.persistBrowseState?.();
    renderTypesView(ctx);
  });
  root.querySelector('#btnStartFiltered')?.addEventListener('click', () => {
    const curInfo = buildTypesQueueInfo(filteredTypeList());
    if (curInfo.resumable) {
      ctx.resumeSession(curInfo.resumable);
      return;
    }
    start(curInfo.queueIds, 0, { taskTitle: curInfo.queueTitle, queueKey: curInfo.queueKey });
  });
  root.querySelector('#btnRestartFiltered')?.addEventListener('click', () => {
    const curInfo = buildTypesQueueInfo(filteredTypeList());
    clearSavedQueueSession(meta.id, { queueKey: curInfo.queueKey, queue: curInfo.queueIds });
    start(curInfo.queueIds, 0, { taskTitle: curInfo.queueTitle, queueKey: curInfo.queueKey });
  });
  root.querySelector('#btnShuffleFiltered')?.addEventListener('click', () => {
    const curInfo = buildTypesQueueInfo(filteredTypeList());
    start(shuffle(curInfo.queueIds), 0, { taskTitle: curInfo.queueTitle.replace('顺序刷', '随机抽刷') });
  });
  root.querySelector('#btnPrintPage')?.addEventListener('click', () => window.print());
  root.querySelector('#btnPrevPage')?.addEventListener('click', () => {
    typeState.page--;
    ctx.persistBrowseState?.();
    renderTypesView(ctx);
  });
  root.querySelector('#btnNextPage')?.addEventListener('click', () => {
    typeState.page++;
    ctx.persistBrowseState?.();
    renderTypesView(ctx);
  });
  root.querySelector('#btnResetTypeFilter')?.addEventListener('click', () => {
    typeState.ch = -1;
    typeState.src = 'all';
    typeState.q = '';
    ctx.persistBrowseState?.();
    renderTypesView(ctx);
  });
}

export function renderExamplesView(ctx) {
  const { root, cfg, EXAMPLES, get, fold, view, start, beginExamTemplate } = ctx;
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
        ? EXAMPLES.map((ex) => {
            const linkedQ = ex.linkId ? get(ex.linkId) : null;
            const exImgs = Array.isArray(ex.img) && ex.img.length ? ex.img : Array.isArray(linkedQ?.img) ? linkedQ.img : [];
            const subQText = ex.subQ || '';
            const fullAnsText = ex.fullAns || ex.ans || linkedQ?.ans || '';
            return `
            <section>
              <div class="between">
                <div class="row">
                  <span class="pill gold">★ ${esc(ex.kind)}</span>
                  ${ex.score ? `<span class="pill">${esc(ex.score)}</span>` : ''}
                </div>
                <small>${esc(ex.source || '')}</small>
              </div>
              <h2 style="margin-top:10px">${renderRich(ex.title, exImgs)}</h2>
              ${
                ex.teacherKeys
                  ? `<div class="hint"><b>核心得分点 / 关键词</b><br>${renderRich(ex.teacherKeys, exImgs)}</div>`
                  : ''
              }
              ${ex.material ? `<div class="matBox"><b>【材料 / 原文】</b>\n${renderRich(ex.material, exImgs)}</div>` : ''}
              ${subQText ? `<div class="qStem"><b>【题目设问】</b>\n${renderRich(subQText, exImgs)}</div>` : ''}
              ${renderImageGallery(exImgs, `${ex.title || ''} ${ex.material || ''} ${subQText}`)}
              ${fold(
                '展开完整参考答案与解析',
                `<div class="ansPanel">${formatStructuredExplanation(fullAnsText, renderRich, exImgs, { expandDetails: true })}</div>`,
                true
              )}
              ${ex.tips ? `<div class="warn"><b>答题模板与技巧：</b>${renderRich(ex.tips, exImgs)}</div>` : ''}
              ${fold(
                '考前手打默写（本页临时练习）',
                '<textarea placeholder="试着按核心得分点默写或试译，再对照上方参考答案检查遗漏..."></textarea>'
              )}
              ${
                linkedQ
                  ? `<div style="margin-top:12px"><button type="button" class="primary" data-solo-ex="${esc(
                      ex.linkId
                    )}">进入本题交互练习 →</button></div>`
                  : ''
              }
            </section>`;
          }).join('')
        : `<section><p class="muted">本科目重点例题持续整理扩充中，可先前往「章节要点」与「分题型汇总」刷题。</p></section>`
    }
  `);

  root.querySelectorAll('[data-start-tpl]').forEach((b) => {
    b.addEventListener('click', () => beginExamTemplate(b.dataset.startTpl));
  });
  root.querySelectorAll('[data-solo-ex]').forEach((b) => {
    b.addEventListener('click', () => start([b.dataset.soloEx]));
  });

  if (isEnglishSubject(ctx.meta?.id)) {
    enableClickableEnglishWords(root, {
      subjectId: ctx.meta.id,
      includeSelector: '.matBox, .qStem, .ansPanel .ansText, .hint, .warn',
      onNotify: ctx.onNotify
    });
  }
}

export function renderSubjectiveView(ctx, top = true) {
  const { root, meta, cfg, Q, CHAPTERS, SUB_TYPES, byType, ids, shuffle, getDb, save, isStarred, getNote, fold, view, start, subState } = ctx;
  const db = getDb();

  const filteredSubs = () => {
    const s = subState;
    const kw = s.q.trim().toLowerCase();
    return Q.filter((x) => {
      if (!isSubjective(x)) return false;
      if (s.t !== 'all' && x.t !== s.t) return false;
      if (s.ch !== -1 && x.ch !== s.ch) return false;
      if (s.onlyMark === 'done' && db.subMarks[x.id] !== 'done') return false;
      if (s.onlyMark === 'review' && db.subMarks[x.id] !== 'review') return false;
      if (s.onlyMark === 'todo' && db.subMarks[x.id] === 'done') return false;
      if (s.onlyMark === 'starred' && !isStarred(x.id)) return false;
      if (!kw) return true;
      return [x.chCode, x.pg ? `p${x.pg}` : '', x.q, x.mat, x.ans, x.key, getNote(x.id)]
        .join(' ')
        .toLowerCase()
        .includes(kw);
    });
  };

  const isTranslationSub = (x) =>
    isEnglishSubject(meta.id) &&
    Boolean(x.mat) &&
    Boolean(x.ans) &&
    (Array.isArray(x.pairs) || ['英译汉', '汉译英', '英译中'].includes(x.t));

  const renderSubCards = (list) => {
    if (!list.length) return '<section><p class="muted">当前条件下暂无主观题。</p></section>';
    return list
      .map((x, i) => {
        const mk = db.subMarks[x.id] || '';
        const starred = isStarred(x.id);
        const note = getNote(x.id);
        const showBilingual = subState.studyMode === 'bilingual' && isTranslationSub(x);
        const showCloze = subState.studyMode === 'cloze' && Boolean(x.ans);
        return `
          <article class="qCard ${x.ex ? 'isEx' : ''} ${starred ? 'isStarred' : ''}" id="card-${esc(x.id)}">
            <div class="qHead">
              <div class="row">
                <span class="pill">${i + 1} · ${esc(x.t)}</span>
                <span class="pill blue">${esc(x.chCode)}${x.pg ? ` · P${esc(x.pg)}` : ''}</span>
                ${x.ky ? `<span class="pill blue">${esc(x.kyTag)}</span>` : ''}
                ${x.ex ? `<span class="pill gold">★ ${esc(x.ex)}</span>` : ''}
              </div>
              <div class="row">
                <button type="button" class="miniBtn" data-sub-scratch="${esc(x.id)}" title="在题目旁展开触控笔自由答题纸演算此题">✍️ 答题纸作答</button>
                <button type="button" class="miniBtn starBtn ${starred ? 'starred' : ''}" data-star-q="${esc(x.id)}">${
                  starred ? '★' : '☆'
                }</button>
                <button type="button" class="miniBtn ${mk === 'done' ? 'good' : ''}" data-sub-mark="${esc(
                  x.id
                )}" data-tag="done">${mk === 'done' ? '✓ 已掌握' : '标已掌握'}</button>
                <button type="button" class="miniBtn ${mk === 'review' ? 'bad' : ''}" data-sub-mark="${esc(
                  x.id
                )}" data-tag="review">${mk === 'review' ? '↻ 再背中' : '标再背'}</button>
              </div>
            </div>
            ${!showBilingual && x.mat ? `<div class="matBox"><b>【材料 / 原文】</b>\n${renderRich(x.mat, x.img)}</div>` : ''}
            <div class="qStem">${renderRich(x.q, x.img)}</div>
            ${renderImageGallery(x.img, `${x.mat || ''} ${x.q || ''}`)}
            ${x.key ? `<div class="keyTag">得分关键词：${renderRich(x.key)}</div>` : ''}
            ${note ? `<div class="personalNotePill">📝 我的笔记：${esc(note)}</div>` : ''}
            ${
              showBilingual
                ? renderBilingualFlipHtml(x.mat, x.ans, x.id, x.pairs)
                : `<div class="ansPanel">
                    ${String(x.ans || '').includes('【参考答案】') ? '' : '<b>完整参考答案</b>'}
                    ${showCloze ? renderClozeAnswerHtml(x.ans, x.key, x.img) : formatStructuredExplanation(x.ans, renderRich, x.img, { expandDetails: true })}
                    ${renderWalkthrough(x.walk, fold)}
                  </div>
                  <button type="button" class="peekBtn noPrint" data-peek="1">展开参考答案</button>`
            }
          </article>
        `;
      })
      .join('');
  };

  const bindSubInteractions = (wrap) => {
    bindSummaryInteractions(ctx, wrap);
    bindBilingualFlip(wrap);
    bindClozeInteractions(wrap);
    wrap.querySelectorAll('[data-sub-scratch]').forEach((b) => {
      b.addEventListener('click', () => {
        ctx.start([b.dataset.subScratch], 0, {
          openScratchpad: true,
          taskTitle: `${meta.shortName} · 大题自由答题纸演算`
        });
      });
    });
    wrap.querySelectorAll('[data-sub-mark]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.subMark;
        const tag = b.dataset.tag;
        db.subMarks[id] = db.subMarks[id] === tag ? '' : tag;
        save();
        renderSubjectiveView(ctx, false);
      });
    });
  };

  const allSubs = Q.filter(isSubjective);
  const doneCnt = allSubs.filter((x) => db.subMarks[x.id] === 'done').length;
  const revCnt = allSubs.filter((x) => db.subMarks[x.id] === 'review').length;
  const list = filteredSubs();
  const s = subState;
  const buildSubQueueInfo = (curList) => {
    const scopeLabel = s.t === 'all' ? '大题默写' : s.t;
    const queueTitle = `${meta.shortName} · ${scopeLabel}顺序默写`;
    const queueKey = `sub:${meta.id}:${s.t}:ch=${s.ch}:mark=${s.onlyMark}:q=${s.q.trim().toLowerCase()}`;
    const queueIds = ids(curList);
    const saved = findSavedQueueSession(meta.id, { queueKey, queue: queueIds });
    const resumable =
      Boolean(saved) && hasSessionProgress(saved) && saved.queue.some((id) => Boolean(ctx.byId(id))) ? saved : null;
    return { queueTitle, queueKey, queueIds, resumable };
  };
  const subQInfo = buildSubQueueInfo(list);
  const subResumePos = subQInfo.resumable
    ? Math.min((Number(subQInfo.resumable.idx) || 0) + 1, subQInfo.resumable.queue.length)
    : 1;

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
          <option value="starred" ${s.onlyMark === 'starred' ? 'selected' : ''}>★ 仅收藏</option>
        </select>
        <input type="search" id="subSearch" placeholder="搜索大题关键词、页码..." value="${esc(s.q)}">
      </div>
      <div class="between" style="margin-top:10px">
        <small id="subCount">当前显示 <b>${list.length}</b> 道主观题</small>
        <div class="row">
          <button type="button" id="btnSubCloze" class="${s.studyMode === 'cloze' ? 'on' : ''}">🧩 关键词挖空背诵</button>
          ${
            isEnglishSubject(meta.id)
              ? `<button type="button" id="btnSubBi" class="${s.studyMode === 'bilingual' ? 'on' : ''}">🔁 逐句双语翻牌</button>`
              : ''
          }
          <button type="button" id="btnConcealSub" class="${s.conceal ? 'on' : ''}">${
            s.conceal ? '✓ 已遮正文' : '遮住正文背诵'
          }</button>
          <button type="button" class="primary" id="btnStartSub" ${!list.length && !subQInfo.resumable ? 'disabled' : ''}>${
            subQInfo.resumable ? `继续默写（第 ${subResumePos}/${subQInfo.resumable.queue.length} 题）→` : '顺序默写练习 →'
          }</button>
          <button type="button" id="btnRestartSub" ${!subQInfo.resumable ? 'hidden' : ''} ${!list.length ? 'disabled' : ''}>从头重练</button>
          <button type="button" id="btnShuffleSub" ${!list.length ? 'disabled' : ''}>随机抽背</button>
        </div>
      </div>
    </div>
    <div id="subWrap" class="${s.conceal && s.studyMode !== 'bilingual' ? 'conceal' : ''}">${renderSubCards(list)}</div>
  `,
    top
  );

  const wrap = root.querySelector('#subWrap');
  bindSubInteractions(wrap);

  root.querySelectorAll('[data-sub-type]').forEach((b) => {
    b.addEventListener('click', () => {
      subState.t = b.dataset.subType;
      ctx.persistBrowseState?.();
      renderSubjectiveView(ctx);
    });
  });
  root.querySelector('#selSubCh')?.addEventListener('change', (e) => {
    subState.ch = Number(e.target.value);
    ctx.persistBrowseState?.();
    renderSubjectiveView(ctx);
  });
  root.querySelector('#selSubMark')?.addEventListener('change', (e) => {
    subState.onlyMark = e.target.value;
    ctx.persistBrowseState?.();
    renderSubjectiveView(ctx);
  });
  root.querySelector('#subSearch')?.addEventListener('input', (e) => {
    subState.q = e.target.value;
    ctx.persistBrowseState?.();
    const cur = filteredSubs();
    const curInfo = buildSubQueueInfo(cur);
    const curPos = curInfo.resumable
      ? Math.min((Number(curInfo.resumable.idx) || 0) + 1, curInfo.resumable.queue.length)
      : 1;
    root.querySelector('#subCount').innerHTML = `当前显示 <b>${cur.length}</b> 道主观题`;
    const startBtn = root.querySelector('#btnStartSub');
    if (startBtn) {
      startBtn.disabled = !cur.length && !curInfo.resumable;
      startBtn.textContent = curInfo.resumable
        ? `继续默写（第 ${curPos}/${curInfo.resumable.queue.length} 题）→`
        : '顺序默写练习 →';
    }
    const restartBtn = root.querySelector('#btnRestartSub');
    if (restartBtn) {
      restartBtn.hidden = !curInfo.resumable;
      restartBtn.disabled = !cur.length;
    }
    wrap.innerHTML = renderSubCards(cur);
    bindSubInteractions(wrap);
  });
  root.querySelector('#btnSubCloze')?.addEventListener('click', () => {
    subState.studyMode = subState.studyMode === 'cloze' ? 'normal' : 'cloze';
    if (subState.studyMode === 'cloze') subState.conceal = false;
    ctx.persistBrowseState?.();
    renderSubjectiveView(ctx, false);
  });
  root.querySelector('#btnSubBi')?.addEventListener('click', () => {
    subState.studyMode = subState.studyMode === 'bilingual' ? 'normal' : 'bilingual';
    if (subState.studyMode === 'bilingual') subState.conceal = false;
    ctx.persistBrowseState?.();
    renderSubjectiveView(ctx, false);
  });
  root.querySelector('#btnConcealSub')?.addEventListener('click', () => {
    subState.conceal = !subState.conceal;
    if (subState.conceal) subState.studyMode = 'normal';
    ctx.persistBrowseState?.();
    renderSubjectiveView(ctx, false);
  });
  root.querySelector('#btnStartSub')?.addEventListener('click', () => {
    const curInfo = buildSubQueueInfo(filteredSubs());
    if (curInfo.resumable) {
      ctx.resumeSession(curInfo.resumable);
      return;
    }
    start(curInfo.queueIds, 0, { taskTitle: curInfo.queueTitle, queueKey: curInfo.queueKey });
  });
  root.querySelector('#btnRestartSub')?.addEventListener('click', () => {
    const curInfo = buildSubQueueInfo(filteredSubs());
    clearSavedQueueSession(meta.id, { queueKey: curInfo.queueKey, queue: curInfo.queueIds });
    start(curInfo.queueIds, 0, { taskTitle: curInfo.queueTitle, queueKey: curInfo.queueKey });
  });
  root.querySelector('#btnShuffleSub')?.addEventListener('click', () => {
    const curInfo = buildSubQueueInfo(filteredSubs());
    start(shuffle(curInfo.queueIds), 0, { taskTitle: curInfo.queueTitle.replace('顺序默写', '随机抽背') });
  });
}

export function renderChaptersView(ctx) {
  return renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
}
