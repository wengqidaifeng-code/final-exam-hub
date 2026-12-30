import { esc, renderRich, renderGuideHtml } from '../../core/render.js';
import { isSubjective } from '../../core/judge.js';
import { isChapterReadyForDiagnostic } from '../../core/chapterDiagnostic.js';
import {
  svgIcon,
  renderBookCover,
  getReadFontSize,
  setReadFontSize,
  READ_FONT_SIZES
} from '../../core/uiAssets.js';

/**
 * Editorial Lecture Study Guide Workbench (章节精读).
 *
 * Desktop: sticky left chapter directory + calm lecture prose (~32–42 CJK chars/line).
 * Mobile: clean chapter drawer modal + single unified reading/recall toolbar.
 * Preserves 100% of checklists (`kpMarks`), cloze active recall, cross-book search,
 * inline flashcards & templates, personal chapter notes (`chNotes`), closed-book
 * chapter diagnostic, and reading position restoration after launching practice.
 */

const SG_PREFS_KEY = 'feh-sg-prefs-v1';

function loadSgPrefs() {
  try {
    const raw = JSON.parse(localStorage.getItem(SG_PREFS_KEY) || '{}');
    return {
      clozeStyle: ['mask', 'underline'].includes(raw.clozeStyle) ? raw.clozeStyle : 'mask',
      onlyKey: Boolean(raw.onlyKey)
    };
  } catch {
    return { clozeStyle: 'mask', onlyKey: false };
  }
}

function saveSgPrefs(prefs) {
  try {
    localStorage.setItem(SG_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

function stripHtml(html) {
  return String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchChapterCards(ch, cards) {
  if (!cards?.length) return [];
  const code = String(ch.code || '').trim();
  const numMatch = code.match(/\d+/);
  const numStr = numMatch ? numMatch[0] : '';
  const titleTokens = String(ch.title || '')
    .split(/[、，,（()）·\s/与和及]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);

  const direct = cards.filter((card) => {
    if (card.ch != null && Number(card.ch) === ch.ch) return true;
    const cat = String(card.cat || '');
    if (code && cat.includes(code)) return true;
    if (numStr) {
      const re = new RegExp(`(第\\s*${numStr}\\s*章|Unit\\s*${numStr}\\b|CH\\s*${numStr}\\b|\\b${numStr}\\.\\d)`, 'i');
      if (re.test(cat) || re.test(String(card.ask || ''))) return true;
    }
    return false;
  });
  if (direct.length) return direct;

  if (!titleTokens.length) return [];
  return cards.filter((card) => {
    const hay = `${card.cat || ''} ${card.ask || ''}`;
    return titleTokens.some((tok) => hay.includes(tok));
  });
}

function matchChapterExamples(ch, examples) {
  if (!examples?.length) return [];
  const code = String(ch.code || '').trim();
  const numMatch = code.match(/\d+/);
  const numStr = numMatch ? numMatch[0] : '';
  return examples.filter((ex) => {
    const hay = `${ex.kind || ''} ${ex.source || ''} ${ex.title || ''}`;
    if (code && hay.includes(code)) return true;
    if (numStr && new RegExp(`(第\\s*${numStr}\\s*章|Unit\\s*${numStr}\\b)`, 'i').test(hay)) return true;
    return false;
  });
}

function computeChapterKpStats(ch, kpMarks) {
  const sections = Array.isArray(ch.studySections) ? ch.studySections : [];
  const focus = Array.isArray(ch.focus) ? ch.focus : [];
  const diff = Array.isArray(ch.difficult) ? ch.difficult : [];

  const keys = sections.length
    ? sections.map((s) => s.id)
    : [...focus.map((_, i) => `ch${ch.ch}-f${i}`), ...diff.map((_, i) => `ch${ch.ch}-d${i}`)];

  const total = keys.length;
  let done = 0;
  let review = 0;
  for (const k of keys) {
    if (kpMarks[k] === 'done') done += 1;
    else if (kpMarks[k] === 'review') review += 1;
  }
  return { total, done, review, pct: total ? Math.round((done / total) * 100) : 0 };
}

function estimateReadMinutes(html) {
  const plain = stripHtml(html).replace(/\$[^$]*\$/g, ' 公式 ');
  const len = plain.length;
  if (!len) return 0;
  return Math.max(1, Math.round(len / 420));
}

function countWorkedExamples(html) {
  const matches = String(html || '').match(/class="[^"]*\bsgExample\b[^"]*"/g);
  return matches ? matches.length : 0;
}

function applyGuideCloze(container, active) {
  if (!container) return;
  container.classList.toggle('sgClozeActive', Boolean(active));
  const targets = container.querySelectorAll('.sgBody strong, .sgBody b, .sgBody code, .kpItemText strong, .kpItemText code');
  targets.forEach((el) => {
    if (el.closest('pre, .sgBoxTitle, .sgExHead, .sgExStep > summary, thead')) return;
    const text = el.textContent?.trim() || '';
    if (text.length < 2 || text.length > 72) return;
    if (active) {
      el.classList.add('sgClozeTerm');
      el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'button');
      el.setAttribute('title', '点击揭晓或重新遮住关键术语');
    } else {
      el.classList.remove('sgClozeTerm', 'revealed');
      el.removeAttribute('tabindex');
      el.removeAttribute('role');
      el.removeAttribute('title');
    }
  });
}

function applyExampleSolutionsState(container, hideSolutions) {
  if (!container) return;
  container.querySelectorAll('details.sgExStep').forEach((det) => {
    if (hideSolutions) det.removeAttribute('open');
    else det.setAttribute('open', '');
  });
}

export function renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions, scrollTop = true }) {
  const {
    root,
    meta,
    cfg,
    CHAPTERS,
    TYPES,
    CARDS,
    EXAMPLES,
    byCh,
    ids,
    done,
    wrong,
    mastered,
    getDb,
    save,
    bar,
    fold,
    view,
    start,
    chState,
    onNotify
  } = ctx;

  const db = getDb();
  if (!db.kpMarks || typeof db.kpMarks !== 'object') db.kpMarks = {};
  if (!db.chNotes || typeof db.chNotes !== 'object') db.chNotes = {};

  if (!CHAPTERS.length) {
    view('<section><h2>章节精读</h2><p class="muted">暂无章节目录。</p></section>');
    return;
  }

  const prefs = loadSgPrefs();
  const readSize = getReadFontSize();

  if (chState.query === undefined) chState.query = '';
  if (chState.cloze === undefined) chState.cloze = false;
  if (chState.onlyOmitted === undefined) chState.onlyOmitted = false;
  if (chState.expandAll === undefined) chState.expandAll = true;
  if (chState.hideExSolutions === undefined) chState.hideExSolutions = false;
  if (chState.subView === undefined) chState.subView = 'guide';
  if (chState.searchScope === undefined) chState.searchScope = 'chapter';
  if (!chState.flippedCards) chState.flippedCards = new Set();

  const c = CHAPTERS[chState.ch] || CHAPTERS[0];
  const qs = byCh(c.ch);
  const mk = db.chMarks[c.ch] || '';
  const chCards = matchChapterCards(c, CARDS);
  const chExamples = matchChapterExamples(c, EXAMPLES);
  const sections = Array.isArray(c.studySections) ? c.studySections : [];
  const hasRichGuide = sections.length > 0;
  const kpStat = computeChapterKpStats(c, db.kpMarks);

  const qMastered = qs.filter((x) => mastered(x)).length;
  const qWeakOrNew = qs.filter((x) => wrong(x) || !done(x));
  const diagStatus = isChapterReadyForDiagnostic(c, qs, db);
  const grouped = TYPES.map((t) => [t, qs.filter((x) => x.t === t)]).filter(([, a]) => a.length);

  const kw = String(chState.query || '').trim().toLowerCase();
  const matchesKw = (text) => !kw || String(text || '').toLowerCase().includes(kw);

  let crossHitsHtml = '';
  if (kw && chState.searchScope === 'all') {
    const hits = [];
    CHAPTERS.forEach((ch, idx) => {
      const secs = Array.isArray(ch.studySections) ? ch.studySections : [];
      secs.forEach((s) => {
        if (matchesKw(`${s.title} ${s.badge} ${stripHtml(s.html)}`)) {
          hits.push({ chIdx: idx, chCode: ch.code, secTitle: s.title, badge: s.badge });
        }
      });
      (ch.focus || []).forEach((f) => {
        if (matchesKw(f)) {
          hits.push({ chIdx: idx, chCode: ch.code, secTitle: `高频考点：${f.slice(0, 60)}`, badge: '高频考点' });
        }
      });
      (ch.difficult || []).forEach((d) => {
        if (matchesKw(d)) {
          hits.push({ chIdx: idx, chCode: ch.code, secTitle: `易错难点：${d.slice(0, 60)}`, badge: '易错难点' });
        }
      });
    });

    crossHitsHtml = `
      <div class="sgSearchResults">
        <div class="between" style="margin-bottom:8px">
          <b>全书检索「${esc(chState.query)}」命中 ${hits.length} 处</b>
          <button type="button" class="miniBtn" id="btnCloseCrossSearch">返回本章</button>
        </div>
        ${
          hits.length
            ? `<div class="sgHitList">${hits
                .slice(0, 30)
                .map(
                  (h) => `
                  <button type="button" class="sgHitItem" data-jump-ch="${h.chIdx}">
                    <span class="tag">${esc(h.chCode)}</span>
                    <span class="sgHitTitle">${renderRich(h.secTitle)}</span>
                    ${h.badge ? `<small class="muted">${esc(h.badge)}</small>` : ''}
                  </button>`
                )
                .join('')}</div>`
            : `<p class="muted" style="margin:6px 0 0">全书知识点中未找到匹配内容。</p>`
        }
      </div>`;
  }

  const isKeySection = (s) => /重点|必考|核心|高频/.test(String(s.badge || ''));
  const omittedCount = kpStat.total - kpStat.done;
  const filteredSections = sections.filter((s) => {
    if (!matchesKw(`${s.title} ${s.badge} ${stripHtml(s.html)}`)) return false;
    if (chState.onlyOmitted && db.kpMarks[s.id] === 'done') return false;
    if (prefs.onlyKey && !isKeySection(s)) return false;
    return true;
  });
  const focusList = (c.focus || [])
    .map((text, i) => ({ key: `ch${c.ch}-f${i}`, text }))
    .filter((x) => matchesKw(x.text) && (!chState.onlyOmitted || db.kpMarks[x.key] !== 'done'));
  const diffList = (c.difficult || [])
    .map((text, i) => ({ key: `ch${c.ch}-d${i}`, text }))
    .filter((x) => matchesKw(x.text) && (!chState.onlyOmitted || db.kpMarks[x.key] !== 'done'));

  const totalBookKp = CHAPTERS.reduce((s, ch) => s + computeChapterKpStats(ch, db.kpMarks).total, 0);
  const doneBookKp = CHAPTERS.reduce((s, ch) => s + computeChapterKpStats(ch, db.kpMarks).done, 0);
  const bookKpPct = totalBookKp ? Math.round((doneBookKp / totalBookKp) * 100) : 0;

  const renderChapterDirButtons = () =>
    CHAPTERS.map((it, i) => {
      const st = db.chMarks[it.ch];
      const kps = computeChapterKpStats(it, db.kpMarks);
      const tag = st === 'done' ? '已学' : st === 'review' ? '复看' : kps.total ? `${kps.done}/${kps.total}` : '';
      return `<button type="button" class="dirBtn ${i === chState.ch ? 'sel' : ''} ${st === 'done' ? 'chDone' : ''}" data-pick-ch="${i}">
        <span class="dirBtnLabel">${esc(`${it.code} ${it.title}`)}</span>
        ${tag ? `<span class="dirBtnTag">${esc(tag)}</span>` : ''}
      </button>`;
    }).join('');

  const chapterReadMin = sections.reduce((sum, s) => sum + estimateReadMinutes(s.html), 0);
  const chapterExCount = sections.reduce((sum, s) => sum + countWorkedExamples(s.html), 0);

  const renderSectionToc = () => {
    if (!hasRichGuide || filteredSections.length < 2) return '';
    return `
      <nav class="sgTocStrip noPrint" aria-label="本章精讲小节导航">
        <div class="sgTocHead">
          <span>本章精讲导览 · 共 ${filteredSections.length} 讲${chapterReadMin ? ` · 约 ${chapterReadMin} 分钟` : ''}${chapterExCount ? ` · 含 ${chapterExCount} 道精讲例题` : ''}</span>
          ${chapterExCount ? `<button type="button" class="miniBtn ${chState.hideExSolutions ? 'on' : ''}" id="btnSgToggleExSol">${chState.hideExSolutions ? '例题已藏解（点此展开）' : '例题藏解自练'}</button>` : ''}
        </div>
        <div class="sgTocPills">
          ${filteredSections
            .map((sec, idx) => {
              const st = db.kpMarks[sec.id] || '';
              return `<button type="button" class="sgTocPill ${st === 'done' ? 'isDone' : st === 'review' ? 'isReview' : ''}" data-toc-sec="${esc(sec.id)}">
                <span class="sgTocIdx">${idx + 1}</span>
                <span class="sgTocLabel">${renderRich(sec.title)}</span>
              </button>`;
            })
            .join('')}
        </div>
      </nav>`;
  };

  const renderSectionCards = () => {
    if (!hasRichGuide) return '';
    if (!filteredSections.length) {
      if (chState.onlyOmitted && !kw) {
        return `<div class="sgEmptyFilter">本章知识点已全部掌握。<button type="button" class="miniBtn" id="btnShowAllFromOmitted">查看全部考点</button></div>`;
      }
      return `<div class="sgEmptyFilter">当前筛选条件下暂无匹配考点。<button type="button" class="miniBtn" id="btnClearSgQuery">重置筛选</button></div>`;
    }
    return `
      ${renderSectionToc()}
      <div class="sgSectionsList">
        ${filteredSections
          .map((sec, idx) => {
            const st = db.kpMarks[sec.id] || '';
            const readMin = estimateReadMinutes(sec.html);
            const exNum = countWorkedExamples(sec.html);
            const openAttr = chState.expandAll || Boolean(kw) || idx === 0 ? 'open' : '';
            return `
              <details class="sgCard ${st === 'done' ? 'isDone' : st === 'review' ? 'isReview' : ''}" id="sg-sec-${esc(sec.id)}" data-sg-id="${esc(sec.id)}" ${openAttr}>
                <summary class="sgCardHead">
                  <div class="sgCardTitleRow">
                    <span class="sgCardIdx">${idx + 1}</span>
                    <span class="sgCardTitle">${renderRich(sec.title)}</span>
                    ${sec.badge ? `<span class="tag">${esc(sec.badge)}</span>` : ''}
                    ${readMin >= 2 ? `<span class="sgSecMeta">约 ${readMin} 分钟${exNum ? ` · ${exNum} 例题` : ''}</span>` : ''}
                  </div>
                  <div class="sgCardMarks" onclick="event.stopPropagation()">
                    <button type="button" class="miniBtn ${st === 'done' ? 'good' : ''}" data-kp-mark="${esc(sec.id)}" data-kp-val="done">${
                      st === 'done' ? '已掌握' : '标掌握'
                    }</button>
                    <button type="button" class="miniBtn ${st === 'review' ? 'bad' : ''}" data-kp-mark="${esc(sec.id)}" data-kp-val="review">${
                      st === 'review' ? '需复看' : '复看'
                    }</button>
                  </div>
                </summary>
                <div class="sgBody lectureProse">${renderGuideHtml(sec.html)}</div>
              </details>`;
          })
          .join('')}
      </div>`;
  };

  const renderChecklistSection = () => {
    if (!focusList.length && !diffList.length && !c.logic) return '';
    return `
      <div class="sgChecklistWrap">
        ${
          focusList.length
            ? `<div class="lectureBlock isFocus">
                <h2>本章要点（${focusList.length}）</h2>
                <ul class="kpCheckList">
                  ${focusList
                    .map((it) => {
                      const st = db.kpMarks[it.key] || '';
                      return `<li class="kpCheckItem ${st === 'done' ? 'isDone' : ''}">
                        <button type="button" class="kpTickBtn" data-kp-toggle="${esc(it.key)}" aria-label="勾选掌握">${
                          st === 'done' ? svgIcon('check') : ''
                        }</button>
                        <div class="kpItemText">${renderRich(it.text)}</div>
                      </li>`;
                    })
                    .join('')}
                </ul>
              </div>`
            : ''
        }
        ${
          diffList.length
            ? `<div class="lectureBlock isPitfall">
                <h2>容易混淆与易错点（${diffList.length}）</h2>
                <ul class="kpCheckList">
                  ${diffList
                    .map((it) => {
                      const st = db.kpMarks[it.key] || '';
                      return `<li class="kpCheckItem ${st === 'done' ? 'isDone' : ''}">
                        <button type="button" class="kpTickBtn" data-kp-toggle="${esc(it.key)}" aria-label="勾选排雷">${
                          st === 'done' ? svgIcon('check') : ''
                        }</button>
                        <div class="kpItemText">${renderRich(it.text)}</div>
                      </li>`;
                    })
                    .join('')}
                </ul>
              </div>`
            : ''
        }
        ${c.logic ? `<div class="conceptBox"><strong>本章脉络：</strong>${renderRich(c.logic)}</div>` : ''}
      </div>`;
  };

  const renderInlineCardsAndExamples = () => {
    if (!chCards.length && !chExamples.length) {
      return '<div class="emptySheetState"><p class="muted">本章暂无独立归属闪卡，可前往顶部「速记闪卡」查看全书卡片，或在精读正文开启「重点全隐」挖空自测。</p></div>';
    }
    return `
      <div class="sgRecallDeck">
        <div class="spread" style="flex-wrap:wrap;gap:8px;margin-bottom:14px">
          <div>
            <h2 style="margin:0">本章关联速记闪卡${chExamples.length ? '与典型例题' : ''}</h2>
            <small class="muted">点击卡片翻面自测，或一键进入沉浸背卡</small>
          </div>
          ${
            chCards.length
              ? `<button type="button" class="miniBtn primary" id="btnDrillChCards">背诵本章 ${chCards.length} 张闪卡</button>`
              : ''
          }
        </div>
        ${
          chCards.length
            ? `<div class="sgMiniCardGrid">
                ${chCards
                  .map((card) => {
                    const flipped = chState.flippedCards.has(card.id);
                    return `
                      <div class="sgFlipCard ${flipped ? 'isFlipped' : ''}" data-flip-card="${esc(card.id)}" role="button" tabindex="0">
                        <div class="sgFlipHead">
                          <span class="tag">${esc(card.cat || c.code)}</span>
                          <small class="muted">${flipped ? '收起' : '翻转看答案'}</small>
                        </div>
                        <div class="sgFlipAsk">${renderRich(card.ask)}</div>
                        ${
                          flipped
                            ? `<div class="sgFlipBack">
                                <div>${renderRich(card.back)}</div>
                                ${card.tip ? `<div class="sgFlipTip">${renderRich(card.tip)}</div>` : ''}
                              </div>`
                            : ''
                        }
                      </div>`;
                  })
                  .join('')}
              </div>`
            : ''
        }
        ${
          chExamples.length
            ? `<div class="sgExStrip">
                ${chExamples
                  .map((ex) =>
                    fold(
                      `${ex.kind || '必考模板'} · ${ex.title}`,
                      `<div class="txt">${renderRich(ex.subQ || '')}</div>
                       ${ex.teacherKeys ? `<div class="keyTag">得分关键词：${renderRich(ex.teacherKeys)}</div>` : ''}
                       ${ex.fullAns ? `<div class="ansText" style="margin-top:8px">${renderRich(ex.fullAns)}</div>` : ''}`
                    )
                  )
                  .join('')}
              </div>`
            : ''
        }
      </div>`;
  };

  const renderChapterNotes = () => `
    <div class="sgNoteBox">
      <div class="spread" style="margin-bottom:8px">
        <label for="chPersonalNote"><b>本章个人笔记</b></label>
        <small class="muted" id="chNoteSavedHint">自动保存 · 随进度码同步</small>
      </div>
      <textarea id="chPersonalNote" rows="3" placeholder="记下老师强调的重点、易忘公式或考前口诀…">${esc(
        db.chNotes[c.ch] || ''
      )}</textarea>
    </div>`;

  const renderChapterQuestions = () => `
    <div id="chQuestionsBox" class="sgQuestionsWrap">
      <div class="spread" style="flex-wrap:wrap;gap:8px;margin-bottom:14px">
        <div>
          <h2 style="margin:0">本章配套练习（共 ${qs.length} 题 · 已掌握 ${qMastered} 题）</h2>
          <small class="muted">精读完立刻做题检验，巩固记忆</small>
        </div>
        <div class="row">
          <button type="button" class="primary miniBtn" id="btnChWeak" ${!qWeakOrNew.length ? 'disabled' : ''}>刷未掌握 (${qWeakOrNew.length})</button>
          <button type="button" class="miniBtn" id="btnChAll" ${!qs.length ? 'disabled' : ''}>顺序刷全章 (${qs.length})</button>
        </div>
      </div>
      ${
        grouped.length
          ? grouped
              .map(([t, a]) =>
                fold(
                  `${t} · ${a.length} 题`,
                  `<div style="margin:8px 0"><button type="button" class="primary miniBtn" data-ch-type="${esc(
                    t
                  )}">专刷本章${esc(t)} (${a.length}题)</button></div>${a
                    .map((x, i) => renderSummaryCard(ctx, x, i + 1))
                    .join('')}`
                )
              )
              .join('')
          : '<p class="muted">本章暂无对应题目。</p>'
      }
    </div>`;

  view(`
    <div class="readerTopBar noPrint">
      <button type="button" class="secondaryBtn mobileDirTrigger" id="btnOpenChapterDrawer">${svgIcon('list')}章节目录 · ${esc(c.code)}</button>
      <div class="row" style="margin-left:auto">
        <button type="button" class="miniBtn" id="btnSgCheat">速查表</button>
        <button type="button" class="miniBtn" id="btnSgPrint">打印本章</button>
      </div>
    </div>

    <div class="readerLayout chapterReader">
      <aside class="sheet readerSidebar noPrint">
        <div class="bookline">
          ${renderBookCover(meta.id, 'sm')}
          <div>
            <h2>${esc(meta.shortName)}</h2>
            <span class="subtle">已掌握 ${doneBookKp}/${totalBookKp}（${bookKpPct}%）</span>
          </div>
        </div>
        ${bar(doneBookKp, Math.max(1, totalBookKp))}
        <hr class="sideHr">
        <div class="directoryList">${renderChapterDirButtons()}</div>
        <hr class="sideHr">
        <button type="button" class="primary" style="width:100%" id="btnSidebarPractice" ${!qs.length ? 'disabled' : ''}>${svgIcon('play', true)}即学即测</button>
      </aside>

      <article class="sheet readerPaper">
        <div class="spread" style="flex-wrap:wrap;gap:8px">
          <div class="topicline" style="color:var(--brand)">${svgIcon('book')}<span>${esc(meta.shortName)}</span><i></i><span>${esc(c.code)}</span></div>
          <div class="row" style="gap:6px">
            <button type="button" class="miniBtn ${mk === 'done' ? 'good' : ''}" data-ch-mark="done" aria-pressed="${mk === 'done'}">${mk === 'done' ? '本章已学完' : '标为已学'}</button>
            <button type="button" class="miniBtn ${mk === 'review' ? 'bad' : ''}" data-ch-mark="review" aria-pressed="${mk === 'review'}">${mk === 'review' ? '已标复看' : '考前复看'}</button>
          </div>
        </div>

        <h1 class="readTitle">${esc(c.title)}</h1>
        <div class="chapterProgress noPrint">
          <span>第 ${chState.ch + 1} / ${CHAPTERS.length} 章</span>
          ${kpStat.total ? `<progress aria-label="本章考点掌握进度" value="${kpStat.done}" max="${kpStat.total}"></progress><span>已掌握 ${kpStat.done} / ${kpStat.total} 个考点</span>` : ''}
        </div>
        <div class="chapterMode noPrint">
            <div class="sgSubTabs">
              <button type="button" class="${chState.subView === 'guide' ? 'on' : ''}" data-sg-sub="guide" aria-pressed="${chState.subView === 'guide'}">正文</button>
              <button type="button" class="${chState.subView === 'cards' ? 'on' : ''}" data-sg-sub="cards" aria-pressed="${chState.subView === 'cards'}">闪卡 (${chCards.length + chExamples.length})</button>
              <button type="button" class="${chState.subView === 'questions' ? 'on' : ''}" data-sg-sub="questions" aria-pressed="${chState.subView === 'questions'}">习题 (${qs.length})</button>
            </div>
          <button type="button" class="primary miniBtn" id="btnHeaderPractice" ${!qs.length ? 'disabled' : ''}>${svgIcon('play', true)}即学即测</button>
        </div>
        <details class="chapterTools noPrint" ${chState.toolsOpen ? 'open' : ''}>
          <summary>${svgIcon('settings')}搜索与阅读设置
            <small>${chState.cloze ? '挖空' : '全显'}${chState.onlyOmitted ? ' · 未掌握' : ''}${prefs.onlyKey ? ' · 仅必考' : ''}${chState.query ? ' · 搜索中' : ''}</small>
            ${svgIcon('down')}
          </summary>
        <div class="unifiedReadToolbar noPrint">
          <div class="urtRow">
            <div class="urtSeg">
              <button type="button" class="miniBtn ${!chState.cloze ? 'on' : ''}" id="btnSgShowAll">${svgIcon('eye')}全显</button>
              <button type="button" class="miniBtn ${chState.cloze ? 'on' : ''}" id="btnSgCloze">${svgIcon('eyeOff')}挖空</button>
              <button type="button" class="miniBtn ${chState.onlyOmitted ? 'on' : ''}" id="btnSgOmitted">${svgIcon('filter')}未掌握 (${omittedCount})</button>
              ${hasRichGuide ? `<button type="button" class="miniBtn ${prefs.onlyKey ? 'on' : ''}" id="btnToggleOnlyKey">仅必考</button>` : ''}
              ${hasRichGuide ? `<button type="button" class="miniBtn" id="btnSgExpandToggle">${chState.expandAll ? '全折叠' : '全展开'}</button>` : ''}
            </div>
            <div class="urtSeg">
              <label class="urtSelectWrap" title="调整正文字号">
                <span>字号</span>
                <select id="selSgReadSize" aria-label="精读正文字号">
                  ${READ_FONT_SIZES.map((n) => `<option value="${n}" ${readSize === n ? 'selected' : ''}>${n}px</option>`).join('')}
                </select>
              </label>
              ${
                chState.cloze
                  ? `<button type="button" class="miniBtn" id="btnToggleClozeStyle">${prefs.clozeStyle === 'mask' ? '遮罩样式' : '下划线样式'}</button>`
                  : ''
              }
            </div>
          </div>
          <div class="urtRow urtSearchRow">
            <div class="sgSearchBox">
              <input type="search" id="sgSearchInput" aria-label="搜索考点、公式或术语" placeholder="搜索考点、公式或术语" value="${esc(chState.query)}">
              <select id="sgSearchScope" aria-label="搜索范围">
                <option value="chapter" ${chState.searchScope === 'chapter' ? 'selected' : ''}>搜本章</option>
                <option value="all" ${chState.searchScope === 'all' ? 'selected' : ''}>搜全书</option>
              </select>
            </div>
          </div>
        </div>

        </details>
        ${crossHitsHtml}
        ${chState.subView === 'guide' && !chState.query && !chState.onlyOmitted && !prefs.onlyKey ? `
        ${c.summary ? `<p class="readLead">${renderRich(c.summary)}</p>` : ''}
        ${cfg.studyGuideNotice ? `<div class="conceptBox">${renderRich(cfg.studyGuideNotice)}</div>` : ''}

        ` : ''}

        <div id="sgContentRoot" class="lectureContent sgClozeStyle-${esc(prefs.clozeStyle)}">
          ${
            chState.subView === 'guide'
              ? `${renderSectionCards()}${renderChecklistSection()}${renderChapterNotes()}`
              : chState.subView === 'cards'
                ? `${renderInlineCardsAndExamples()}${renderChapterNotes()}`
                : `${renderChapterQuestions()}`
          }
        </div>

        ${
          diagStatus.recommended && qs.length
            ? `<div class="diagReadyBanner noPrint">
                <div class="spread" style="flex-wrap:wrap;gap:8px">
                  <div>
                    <span class="tag">推荐闭卷诊断</span>
                    <b style="margin-left:8px">隐藏章节提示与混排变式，检验本章是否真正掌握</b>
                  </div>
                  <button type="button" class="primary miniBtn" id="btnBannerDiagnostic">开始闭卷诊断</button>
                </div>
              </div>`
            : ''
        }

        <div class="readerFootActions noPrint">
          <div class="row" style="gap:8px">
            <button type="button" class="primary" id="btnFooterPractice" ${!qs.length ? 'disabled' : ''}>${svgIcon('play', true)}${
              qWeakOrNew.length ? `即学即测（未掌握 ${qWeakOrNew.length} 题）` : `刷本章全部 ${qs.length} 题`
            }</button>
            <button type="button" class="secondaryBtn" id="btnFooterDiagnostic" ${!qs.length ? 'disabled' : ''}>闭卷诊断${
              diagStatus.latestRecord?.independentRate != null ? ` (${diagStatus.latestRecord.independentRate}%)` : ''
            }</button>
            <button type="button" class="flatBtn" id="btnChObj" ${!qs.some((x) => !isSubjective(x)) ? 'disabled' : ''}>仅客观题</button>
            <button type="button" class="flatBtn" id="btnChSub" ${!qs.some(isSubjective) ? 'disabled' : ''}>仅主观题</button>
          </div>
          <div class="row" style="gap:8px">
            <button type="button" class="secondaryBtn" id="btnPrevCh" ${chState.ch === 0 ? 'disabled' : ''}>上一章</button>
            <button type="button" class="secondaryBtn" id="btnNextCh" ${chState.ch >= CHAPTERS.length - 1 ? 'disabled' : ''}>下一章</button>
          </div>
        </div>
      </article>
    </div>
  `, scrollTop);

  const tools = root.querySelector('.chapterTools');
  tools.addEventListener('toggle', () => {
    if (tools.isConnected) chState.toolsOpen = tools.open;
  });
  const contentRoot = root.querySelector('#sgContentRoot');
  applyGuideCloze(contentRoot, chState.cloze);
  applyExampleSolutionsState(contentRoot, chState.hideExSolutions);

  root.querySelectorAll('[data-toc-sec]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = root.querySelector(`details[data-sg-id="${CSS.escape(btn.dataset.tocSec)}"]`);
      if (!target) return;
      target.setAttribute('open', '');
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
  root.querySelector('#btnSgToggleExSol')?.addEventListener('click', () => {
    chState.hideExSolutions = !chState.hideExSolutions;
    applyExampleSolutionsState(contentRoot, chState.hideExSolutions);
    const btn = root.querySelector('#btnSgToggleExSol');
    if (btn) {
      btn.classList.toggle('on', chState.hideExSolutions);
      btn.textContent = chState.hideExSolutions ? '例题已藏解（点此展开）' : '例题藏解自练';
    }
    onNotify(chState.hideExSolutions ? '已折叠所有例题详解，可先独立思考再展开核对' : '已展开本章全部例题详解');
  });

  if (chState.subView === 'questions') {
    bindSummaryInteractions(ctx, root.querySelector('#chQuestionsBox'));
  }

  // Click-to-reveal cloze terms
  contentRoot?.addEventListener('click', (e) => {
    const term = e.target.closest('.sgClozeTerm');
    if (!term) return;
    term.classList.toggle('revealed');
  });
  contentRoot?.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const term = e.target.closest('.sgClozeTerm');
    if (!term) return;
    e.preventDefault();
    term.classList.toggle('revealed');
  });

  // Mobile Chapter Directory Drawer Dialog
  root.querySelector('#btnOpenChapterDrawer')?.addEventListener('click', () => {
    const old = document.getElementById('chapterDrawerDialog');
    if (old) old.remove();
    const dlg = document.createElement('dialog');
    dlg.id = 'chapterDrawerDialog';
    dlg.className = 'cleanDialog mobileSheetDialog';
    dlg.innerHTML = `
      <div class="between" style="margin-bottom:12px">
        <div>
          <h2 style="margin:0;font-size:19px">${esc(meta.shortName)} · 章节目录</h2>
          <small class="muted">已掌握 ${doneBookKp}/${totalBookKp}（${bookKpPct}%）</small>
        </div>
        <button type="button" class="iconBtn" id="cdCloseBtn" aria-label="关闭">${svgIcon('close')}</button>
      </div>
      <div class="directoryList">${renderChapterDirButtons()}</div>
    `;
    dlg.querySelector('#cdCloseBtn')?.addEventListener('click', () => dlg.close());
    dlg.querySelectorAll('[data-pick-ch]').forEach((b) => {
      b.addEventListener('click', () => {
        chState.ch = Number(b.dataset.pickCh);
        chState.lastScrollY = 0;
        dlg.close();
        renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
      });
    });
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
  });

  // Desktop chapter nav
  root.querySelectorAll('[data-pick-ch]').forEach((b) => {
    b.addEventListener('click', () => {
      chState.ch = Number(b.dataset.pickCh);
      chState.lastScrollY = 0;
      renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
    });
  });
  root.querySelectorAll('[data-jump-ch]').forEach((b) => {
    b.addEventListener('click', () => {
      chState.ch = Number(b.dataset.jumpCh);
      chState.searchScope = 'chapter';
      chState.subView = 'guide';
      chState.expandAll = true;
      renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
    });
  });
  root.querySelector('#btnCloseCrossSearch')?.addEventListener('click', () => {
    chState.searchScope = 'chapter';
    renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
  });

  const rerenderInPlace = () =>
    renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions, scrollTop: false });

  // Chapter & granular mastery marks
  root.querySelectorAll('[data-ch-mark]').forEach((b) => {
    b.addEventListener('click', () => {
      const tag = b.dataset.chMark;
      db.chMarks[c.ch] = db.chMarks[c.ch] === tag ? '' : tag;
      save();
      rerenderInPlace();
    });
  });
  root.querySelectorAll('[data-kp-mark]').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const id = b.dataset.kpMark;
      const val = b.dataset.kpVal;
      db.kpMarks[id] = db.kpMarks[id] === val ? '' : val;
      save();
      rerenderInPlace();
    });
  });
  root.querySelectorAll('[data-kp-toggle]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.dataset.kpToggle;
      db.kpMarks[id] = db.kpMarks[id] === 'done' ? '' : 'done';
      save();
      rerenderInPlace();
    });
  });

  // Search
  let searchDebounce = null;
  root.querySelector('#sgSearchInput')?.addEventListener('input', (e) => {
    chState.query = e.target.value;
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(() => {
      if (ctx.getTab() !== 'chapters' || ctx.pState.inPractice) return;
      rerenderInPlace();
      const inp = root.querySelector('#sgSearchInput');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    }, 180);
  });
  root.querySelector('#sgSearchScope')?.addEventListener('change', (e) => {
    chState.searchScope = e.target.value;
    rerenderInPlace();
  });
  root.querySelector('#btnClearSgQuery')?.addEventListener('click', () => {
    chState.query = '';
    chState.onlyOmitted = false;
    if (prefs.onlyKey) {
      prefs.onlyKey = false;
      saveSgPrefs(prefs);
    }
    rerenderInPlace();
  });
  root.querySelector('#btnShowAllFromOmitted')?.addEventListener('click', () => {
    chState.onlyOmitted = false;
    rerenderInPlace();
  });

  // Unified reading/recall controls
  root.querySelector('#btnSgShowAll')?.addEventListener('click', () => {
    chState.cloze = false;
    rerenderInPlace();
  });
  root.querySelector('#btnSgCloze')?.addEventListener('click', () => {
    const wasCloze = chState.cloze;
    chState.cloze = true;
    if (wasCloze) {
      contentRoot?.querySelectorAll('.sgClozeTerm').forEach((el) => el.classList.remove('revealed'));
      onNotify('已重新遮住全部重点词');
      return;
    }
    onNotify('已开启挖空回忆模式，点击遮罩逐个揭晓');
    rerenderInPlace();
  });
  root.querySelector('#btnSgOmitted')?.addEventListener('click', () => {
    chState.onlyOmitted = !chState.onlyOmitted;
    rerenderInPlace();
  });
  root.querySelector('#btnToggleOnlyKey')?.addEventListener('click', () => {
    prefs.onlyKey = !prefs.onlyKey;
    saveSgPrefs(prefs);
    rerenderInPlace();
  });
  root.querySelector('#btnSgExpandToggle')?.addEventListener('click', () => {
    chState.expandAll = !chState.expandAll;
    rerenderInPlace();
  });
  root.querySelector('#selSgReadSize')?.addEventListener('change', (e) => {
    const px = setReadFontSize(Number(e.target.value));
    onNotify(`阅读字号已调整为 ${px} px`);
  });
  root.querySelector('#btnToggleClozeStyle')?.addEventListener('click', () => {
    prefs.clozeStyle = prefs.clozeStyle === 'mask' ? 'underline' : 'mask';
    saveSgPrefs(prefs);
    rerenderInPlace();
  });

  root.querySelectorAll('[data-sg-sub]').forEach((b) => {
    b.addEventListener('click', () => {
      chState.subView = b.dataset.sgSub;
      rerenderInPlace();
    });
  });

  // Inline flashcard flips
  root.querySelectorAll('[data-flip-card]').forEach((cardEl) => {
    const flip = () => {
      const cid = cardEl.dataset.flipCard;
      if (chState.flippedCards.has(cid)) chState.flippedCards.delete(cid);
      else chState.flippedCards.add(cid);
      rerenderInPlace();
    };
    cardEl.addEventListener('click', flip);
    cardEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        flip();
      }
    });
  });

  root.querySelector('#btnDrillChCards')?.addEventListener('click', () => {
    if (chCards.length) {
      start(chCards.map((x) => x.id), 0, { cardMode: true, taskTitle: `${c.code} 关联速记闪卡` });
    }
  });

  // Chapter personal notes auto-save
  let noteTimer = null;
  root.querySelector('#chPersonalNote')?.addEventListener('input', (e) => {
    const val = e.target.value;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => {
      if (val.trim()) db.chNotes[c.ch] = val;
      else delete db.chNotes[c.ch];
      save();
      const hint = root.querySelector('#chNoteSavedHint');
      if (hint) hint.textContent = '已自动保存';
    }, 300);
  });

  // Practice actions (automatically preserves chState.ch & scrollY via start())
  const launchChapterPractice = () =>
    start(ids(qWeakOrNew.length ? qWeakOrNew : qs), 0, { taskTitle: `${c.code} 精读即测` });

  root.querySelector('#btnSgCheat')?.addEventListener('click', () => ctx.openCheatsheet());
  root.querySelector('#btnSgPrint')?.addEventListener('click', () => window.print());
  root.querySelector('#btnChWeak')?.addEventListener('click', () => start(ids(qWeakOrNew)));
  root.querySelector('#btnChAll')?.addEventListener('click', () => start(ids(qs)));
  root.querySelector('#btnHeaderPractice')?.addEventListener('click', launchChapterPractice);
  root.querySelector('#btnSidebarPractice')?.addEventListener('click', launchChapterPractice);
  root.querySelector('#btnFooterPractice')?.addEventListener('click', launchChapterPractice);
  root.querySelector('#btnFooterDiagnostic')?.addEventListener('click', () => ctx.openChapterDiagnostic?.(c));
  root.querySelector('#btnBannerDiagnostic')?.addEventListener('click', () => ctx.openChapterDiagnostic?.(c));
  root.querySelector('#btnChObj')?.addEventListener('click', () => start(ids(qs.filter((x) => !isSubjective(x)))));
  root.querySelector('#btnChSub')?.addEventListener('click', () => start(ids(qs.filter(isSubjective))));
  root.querySelector('#btnPrevCh')?.addEventListener('click', () => {
    chState.ch = Math.max(0, chState.ch - 1);
    chState.lastScrollY = 0;
    renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
  });
  root.querySelector('#btnNextCh')?.addEventListener('click', () => {
    chState.ch = Math.min(CHAPTERS.length - 1, chState.ch + 1);
    chState.lastScrollY = 0;
    renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
  });
  root.querySelectorAll('[data-ch-type]').forEach((b) => {
    b.addEventListener('click', () => start(ids(qs.filter((x) => x.t === b.dataset.chType))));
  });
}
