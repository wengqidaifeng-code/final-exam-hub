import { esc, renderRich, renderGuideHtml } from '../../core/render.js';
import { isSubjective } from '../../core/judge.js';
import { isChapterReadyForDiagnostic } from '../../core/chapterDiagnostic.js';

/**
 * Interactive Knowledge Study Workbench (知识精读与系统复习工作台)
 *
 * Replaces the bare outline-only chapter page and natively absorbs all original HTML handbooks
 * (Computer Networks, Database Principles, Linux OS) plus enriched deep guides (OOP Java, CSAPP)
 * while upgrading ALL 10 subjects into a true "Learn -> Active Recall -> Verify" review workflow:
 *   1. Granular Knowledge Point Mastery Checklist (per studySection + per focus/difficult point)
 *   2. Active-Recall Cloze Mode (click-to-reveal cloze masks on <strong> & <code> key terms)
 *   3. Instant Chapter & Cross-Book Keyword Search
 *   4. Inline Chapter Flashcards & Example Templates (flip right inside the guide)
 *   5. Persistent Chapter Personal Notes (`db.chNotes`)
 *   6. One-click Verification Practice (Weak/Unfinished Qs, Chapter Cards, Objective/Subjective)
 */

const SG_PREFS_KEY = 'feh-sg-prefs-v1';

function loadSgPrefs() {
  try {
    const raw = JSON.parse(localStorage.getItem(SG_PREFS_KEY) || '{}');
    return {
      fontSize: ['sm', 'md', 'lg'].includes(raw.fontSize) ? raw.fontSize : 'md',
      density: ['compact', 'normal', 'relaxed'].includes(raw.density) ? raw.density : 'normal',
      clozeStyle: ['mask', 'underline'].includes(raw.clozeStyle) ? raw.clozeStyle : 'mask',
      onlyKey: Boolean(raw.onlyKey)
    };
  } catch {
    return { fontSize: 'md', density: 'normal', clozeStyle: 'mask', onlyKey: false };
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

function getChapterKeywords(ch) {
  const tokens = new Set();
  const code = String(ch.code || '').trim();
  if (code) {
    tokens.add(code);
    const numMatch = code.match(/\d+/);
    if (numMatch) {
      const n = numMatch[0];
      tokens.add(`第${n}章`);
      tokens.add(`第 ${n} 章`);
      tokens.add(`ch${n}`);
      tokens.add(`unit ${n}`);
      tokens.add(`unit${n}`);
    }
  }
  const titleParts = String(ch.title || '')
    .split(/[、，,（()）·\s/与和及]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);
  titleParts.forEach((p) => tokens.add(p));
  return [...tokens];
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

  // Pass 1: explicit chapter/unit number match in card.cat or card.ch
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

  // Pass 2: keyword match against card category/ask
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

/**
 * Interactive DOM cloze enhancer for Active-Recall reading mode.
 * Turns <strong>, <b>, and inline <code> inside study guide bodies into click-to-reveal blanks.
 */
function applyGuideCloze(container, active) {
  if (!container) return;
  container.classList.toggle('sgClozeActive', Boolean(active));
  const targets = container.querySelectorAll('.sgBody strong, .sgBody b, .sgBody code, .kpItemText strong, .kpItemText code');
  targets.forEach((el) => {
    if (el.closest('pre')) return; // Keep multi-line code blocks readable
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

export function renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions }) {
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
    view('<section><h2>知识精读</h2><p class="muted">暂无章节目录。</p></section>');
    return;
  }

  // Initialize study-guide UI state on chState
  const prefs = loadSgPrefs();
  if (chState.query === undefined) chState.query = '';
  if (chState.cloze === undefined) chState.cloze = false;
  if (chState.onlyOmitted === undefined) chState.onlyOmitted = false;
  if (chState.showSettings === undefined) chState.showSettings = false;
  if (chState.expandAll === undefined) chState.expandAll = true;
  if (chState.subView === undefined) chState.subView = 'guide'; // 'guide' | 'cards' | 'questions'
  if (chState.searchScope === undefined) chState.searchScope = 'chapter'; // 'chapter' | 'all'
  if (!chState.flippedCards) chState.flippedCards = new Set();

  const c = CHAPTERS[chState.ch] || CHAPTERS[0];
  const qs = byCh(c.ch);
  const mk = db.chMarks[c.ch] || '';
  const chCards = matchChapterCards(c, CARDS);
  const chExamples = matchChapterExamples(c, EXAMPLES);
  const sections = Array.isArray(c.studySections) ? c.studySections : [];
  const hasRichGuide = sections.length > 0;
  const kpStat = computeChapterKpStats(c, db.kpMarks);

  const qDone = qs.filter((x) => done(x)).length;
  const qMastered = qs.filter((x) => mastered(x)).length;
  const qWeakOrNew = qs.filter((x) => wrong(x) || !done(x));
  const diagStatus = isChapterReadyForDiagnostic(c, qs, db);
  const grouped = TYPES.map((t) => [t, qs.filter((x) => x.t === t)]).filter(([, a]) => a.length);

  // Global search across all chapters when searchScope === 'all' and query is non-empty
  const kw = String(chState.query || '').trim().toLowerCase();
  const matchesKw = (text) => !kw || String(text || '').toLowerCase().includes(kw);

  let crossHitsHtml = '';
  if (kw && chState.searchScope === 'all') {
    const hits = [];
    CHAPTERS.forEach((ch, idx) => {
      const secs = Array.isArray(ch.studySections) ? ch.studySections : [];
      secs.forEach((s) => {
        if (matchesKw(`${s.title} ${s.badge} ${stripHtml(s.html)}`)) {
          hits.push({ chIdx: idx, chCode: ch.code, chTitle: ch.title, secTitle: s.title, badge: s.badge });
        }
      });
      (ch.focus || []).forEach((f) => {
        if (matchesKw(f)) {
          hits.push({ chIdx: idx, chCode: ch.code, chTitle: ch.title, secTitle: `高频考点：${f.slice(0, 60)}`, badge: '高频考点' });
        }
      });
      (ch.difficult || []).forEach((d) => {
        if (matchesKw(d)) {
          hits.push({ chIdx: idx, chCode: ch.code, chTitle: ch.title, secTitle: `易错难点：${d.slice(0, 60)}`, badge: '易错难点' });
        }
      });
    });

    crossHitsHtml = `
      <section class="sgSearchResults">
        <div class="between" style="margin-bottom:8px">
          <b>🔍 全书检索「${esc(chState.query)}」命中 ${hits.length} 处</b>
          <button type="button" class="miniBtn" id="btnCloseCrossSearch">返回本章精读</button>
        </div>
        ${
          hits.length
            ? `<div class="sgHitList">${hits
                .slice(0, 30)
                .map(
                  (h) => `
                  <button type="button" class="sgHitItem" data-jump-ch="${h.chIdx}">
                    <span class="pill">${esc(h.chCode)}</span>
                    <span class="sgHitTitle">${renderRich(h.secTitle)}</span>
                    ${h.badge ? `<small class="muted">${esc(h.badge)}</small>` : ''}
                  </button>`
                )
                .join('')}</div>`
            : `<p class="muted" style="margin:6px 0 0">全书知识点中未找到匹配内容，可尝试更短关键词或前往「分题型汇总」搜全库题目。</p>`
        }
      </section>`;
  }

  // Filter current chapter's studySections, focus & difficult points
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

  // Total book-wide study progress
  const totalBookKp = CHAPTERS.reduce((s, ch) => s + computeChapterKpStats(ch, db.kpMarks).total, 0);
  const doneBookKp = CHAPTERS.reduce((s, ch) => s + computeChapterKpStats(ch, db.kpMarks).done, 0);
  const bookKpPct = totalBookKp ? Math.round((doneBookKp / totalBookKp) * 100) : 0;

  const renderSectionCards = () => {
    if (!hasRichGuide) return '';
    if (!filteredSections.length) {
      if (chState.onlyOmitted && !kw) {
        return `<div class="sgEmptyFilter">🎉 本章知识点已全部掌握，暂无遗漏考点！<button type="button" class="miniBtn" id="btnShowAllFromOmitted">查看全部考点</button></div>`;
      }
      return `<div class="sgEmptyFilter">当前筛选条件下暂无匹配考点。<button type="button" class="miniBtn" id="btnClearSgQuery">重置筛选</button></div>`;
    }
    return `
      <div class="sgSectionsList">
        ${filteredSections
          .map((sec, idx) => {
            const st = db.kpMarks[sec.id] || '';
            const openAttr = chState.expandAll || Boolean(kw) || idx === 0 ? 'open' : '';
            return `
              <details class="sgCard ${st === 'done' ? 'isDone' : st === 'review' ? 'isReview' : ''}" data-sg-id="${esc(sec.id)}" ${openAttr}>
                <summary class="sgCardHead">
                  <div class="sgCardTitleRow">
                    <span class="sgCardIdx">${idx + 1}</span>
                    <span class="sgCardTitle">${renderRich(sec.title)}</span>
                    ${sec.badge ? `<span class="pill ${/必考|核心/.test(sec.badge) ? 'gold' : ''}">${esc(sec.badge)}</span>` : ''}
                  </div>
                  <div class="sgCardMarks" onclick="event.stopPropagation()">
                    <button type="button" class="miniBtn ${st === 'done' ? 'good' : ''}" data-kp-mark="${esc(sec.id)}" data-kp-val="done" title="标记该考点已掌握">${
                      st === 'done' ? '✓ 已掌握' : '已掌握'
                    }</button>
                    <button type="button" class="miniBtn ${st === 'review' ? 'bad' : ''}" data-kp-mark="${esc(sec.id)}" data-kp-val="review" title="标记考前再复看">${
                      st === 'review' ? '↻ 需复看' : '再看'
                    }</button>
                  </div>
                </summary>
                <div class="sgBody">${renderGuideHtml(sec.html)}</div>
              </details>`;
          })
          .join('')}
      </div>`;
  };

  const renderChecklistSection = () => {
    if (!focusList.length && !diffList.length && !c.logic) return '';
    return `
      <section class="sgChecklistBox">
        <div class="between" style="margin-bottom:8px;flex-wrap:wrap;gap:6px">
          <div>
            <h2 style="margin:0">${hasRichGuide ? '📌 本章考前速览 & 高频避坑清单' : '📌 本章核心考点与易错难点（逐条打卡）'}</h2>
            <small class="muted">点击每条左侧圆圈标记掌握状态 · 开启上方「🧠 关键词挖空」可自测背诵</small>
          </div>
        </div>
        <div class="grid">
          ${
            focusList.length
              ? `<div class="hint sgListPanel" style="margin:0">
                  <b>★ 高频考点（${focusList.length} 条）</b>
                  <ul class="kpCheckList">
                    ${focusList
                      .map((it) => {
                        const st = db.kpMarks[it.key] || '';
                        return `<li class="kpCheckItem ${st === 'done' ? 'isDone' : ''}">
                          <button type="button" class="kpTickBtn" data-kp-toggle="${esc(it.key)}" aria-label="勾选掌握">${
                            st === 'done' ? '✓' : ''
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
              ? `<div class="warn sgListPanel" style="margin:0">
                  <b>⚠ 易错难点与排雷（${diffList.length} 条）</b>
                  <ul class="kpCheckList">
                    ${diffList
                      .map((it) => {
                        const st = db.kpMarks[it.key] || '';
                        return `<li class="kpCheckItem ${st === 'done' ? 'isDone' : ''}">
                          <button type="button" class="kpTickBtn" data-kp-toggle="${esc(it.key)}" aria-label="勾选排雷">${
                            st === 'done' ? '✓' : ''
                          }</button>
                          <div class="kpItemText">${renderRich(it.text)}</div>
                        </li>`;
                      })
                      .join('')}
                  </ul>
                </div>`
              : ''
          }
        </div>
        ${c.logic ? `<div class="sgLogicBox"><b>🧭 本章知识脉络：</b>${renderRich(c.logic)}</div>` : ''}
      </section>`;
  };

  const renderInlineCardsAndExamples = () => {
    if (!chCards.length && !chExamples.length) return '';
    return `
      <section class="sgRecallDeck">
        <div class="between" style="flex-wrap:wrap;gap:8px;margin-bottom:10px">
          <div>
            <h2 style="margin:0">⚡ 本章关联速记闪卡${chExamples.length ? ' & 必考模板' : ''}</h2>
            <small class="muted">边学边背：直接点击卡片翻面自测，或一键进入沉浸背卡</small>
          </div>
          ${
            chCards.length
              ? `<button type="button" class="miniBtn primary" id="btnDrillChCards">⚡ 进入本章 ${chCards.length} 张闪卡背诵 →</button>`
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
                          <span class="pill">${esc(card.cat || c.code)}</span>
                          <small>${flipped ? '点击翻回问题' : '点击揭晓答案'}</small>
                        </div>
                        <div class="sgFlipAsk">${renderRich(card.ask)}</div>
                        ${
                          flipped
                            ? `<div class="sgFlipBack">
                                <div>${renderRich(card.back)}</div>
                                ${card.tip ? `<div class="sgFlipTip">💡 ${renderRich(card.tip)}</div>` : ''}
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
                  .map(
                    (ex) =>
                      fold(
                        `📝 ${ex.kind || '必考模板'} · ${ex.title}`,
                        `<div class="txt">${renderRich(ex.subQ || '')}</div>
                         ${ex.teacherKeys ? `<div class="keyTag">得分关键词：${renderRich(ex.teacherKeys)}</div>` : ''}
                         ${ex.fullAns ? `<div class="ansText" style="margin-top:8px">${renderRich(ex.fullAns)}</div>` : ''}`
                      )
                  )
                  .join('')}
              </div>`
            : ''
        }
      </section>`;
  };

  const renderChapterNotes = () => `
    <section class="sgNoteSection">
      <div class="between" style="margin-bottom:6px">
        <label for="chPersonalNote"><b>📝 本章个人复习笔记 / 老师划重点</b></label>
        <small class="muted" id="chNoteSavedHint">自动保存 · 随跨设备进度码同步</small>
      </div>
      <textarea id="chPersonalNote" rows="3" placeholder="在这里记下本章老师课堂强调的必考点、自己易忘的公式或口诀...">${esc(
        db.chNotes[c.ch] || ''
      )}</textarea>
    </section>`;

  const renderChapterQuestions = () => `
    <section id="chQuestionsBox">
      <div class="between" style="flex-wrap:wrap;gap:8px;margin-bottom:10px">
        <div>
          <h2 style="margin:0">🎯 本章配套真题与习题验证（共 ${qs.length} 题 · 已掌握 ${qMastered} 题）</h2>
          <small class="muted">看完知识点立刻做题检验，避免“看懂了但考场写不出”</small>
        </div>
        <div class="row">
          <button type="button" class="primary miniBtn" id="btnChWeak" ${!qWeakOrNew.length ? 'disabled' : ''}>
            🎯 攻克本章未掌握 (${qWeakOrNew.length}题)
          </button>
          <button type="button" class="miniBtn" id="btnChAll" ${!qs.length ? 'disabled' : ''}>顺序刷全章 (${qs.length}题)</button>
        </div>
      </div>
      ${
        grouped.length
          ? grouped
              .map(([t, a]) =>
                fold(
                  `${t} · ${a.length} 题`,
                  `<div style="margin:8px 0"><button type="button" class="primary" data-ch-type="${esc(
                    t
                  )}">专刷本章${esc(t)} (${a.length}题)</button></div>${a
                    .map((x, i) => renderSummaryCard(ctx, x, i + 1))
                    .join('')}`
                )
              )
              .join('')
          : '<p class="muted">本章暂无对应题目，可先完成上方知识点精读打卡与闪卡背诵。</p>'
      }
    </section>`;

  view(`
    <div class="bookTop sgTopHero">
      <div class="between" style="width:100%;flex-wrap:wrap;gap:12px">
        <div>
          <small>${esc(meta.name)} · 系统知识复习工作台（精读 → 挖空回忆 → 闪卡记忆 → 真题验证）</small>
          <h1>📚 知识精读手册${hasRichGuide ? ' · 全考点深度融合版' : ''}</h1>
          <p>全书共 ${CHAPTERS.length} 章 · 已掌握知识点 <b>${doneBookKp} / ${totalBookKp}</b>（${bookKpPct}%）</p>
        </div>
        <div class="row noPrint">
          <button type="button" class="ghost" id="btnSgCheat">📐 考场速查表</button>
          <button type="button" class="ghost" id="btnSgPrint">🖨️ 打印本章精读</button>
        </div>
      </div>
    </div>

    <div class="bookLayout sgLayout">
      <aside class="sgSidebar">
        <div class="between" style="margin-bottom:8px">
          <h3 style="margin:0">全书 ${CHAPTERS.length} 章</h3>
          <small class="muted">${bookKpPct}%</small>
        </div>
        ${bar(doneBookKp, Math.max(1, totalBookKp))}
        <div class="sgChapterNav" style="margin-top:10px">
          ${CHAPTERS.map((it, i) => {
            const st = db.chMarks[it.ch];
            const kps = computeChapterKpStats(it, db.kpMarks);
            const tag = st === 'done' ? '✓' : st === 'review' ? '↻' : kps.total ? `${kps.done}/${kps.total}` : '';
            const shortTitle = it.title.length > 11 ? it.title.slice(0, 11) + '…' : it.title;
            return `<button type="button" class="sgChBtn ${i === chState.ch ? 'selected' : ''} ${
              st === 'done' ? 'chDone' : ''
            }" data-pick-ch="${i}">
              <span class="sgChBtnName">${esc(`${it.code} ${shortTitle}`)}</span>
              ${tag ? `<span class="sgChBtnTag">${esc(tag)}</span>` : ''}
            </button>`;
          }).join('')}
        </div>
      </aside>

      <div class="sgMainCol">
        <select class="chapterPick" id="selChMobile" aria-label="选择章节">
          ${CHAPTERS.map((it, i) => {
            const kps = computeChapterKpStats(it, db.kpMarks);
            return `<option value="${i}" ${i === chState.ch ? 'selected' : ''}>${esc(
              `${it.code} · ${it.title} (${kps.done}/${kps.total})`
            )}</option>`;
          }).join('')}
        </select>

        <section class="sgChapterHeader">
          <div class="between" style="flex-wrap:wrap;gap:8px">
            <div class="row">
              <span class="pill gold">${esc(c.code)}</span>
              ${hasRichGuide ? `<span class="pill blue">📖 ${sections.length} 节深度精讲</span>` : ''}
              ${chCards.length ? `<span class="pill">⚡ ${chCards.length} 张关联闪卡</span>` : ''}
              <span class="pill ${qMastered === qs.length && qs.length ? 'ok' : ''}">🎯 真题 ${qMastered}/${qs.length} 掌握</span>
            </div>
            <div class="row">
              <button type="button" class="miniBtn ${mk === 'done' ? 'good' : ''}" data-ch-mark="done">${
                mk === 'done' ? '✓ 本章已学完' : '标记本章已学完'
              }</button>
              <button type="button" class="miniBtn ${mk === 'review' ? 'bad' : ''}" data-ch-mark="review">${
                mk === 'review' ? '↻ 考前再看' : '标再看一遍'
              }</button>
            </div>
          </div>

          <h1 style="margin:10px 0 6px">${esc(c.title)}</h1>
          <p class="sgSummary">${renderRich(c.summary)}</p>
          ${cfg.studyGuideNotice ? `<div class="sgNoticeBanner">💡 ${renderRich(cfg.studyGuideNotice)}</div>` : ''}

          <div class="sgProgressStrip">
            <div class="between" style="margin-bottom:4px">
              <small>本章考点精读进度：<b>${kpStat.done} / ${kpStat.total}</b> 已掌握${
                kpStat.review ? ` · <span class="warnTxt">${kpStat.review} 处待复看</span>` : ''
              }</small>
              <small><b>${kpStat.pct}%</b></small>
            </div>
            ${bar(kpStat.done, Math.max(1, kpStat.total))}
          </div>

          <div class="sgToolbar noPrint">
            <div class="sgSearchBox">
              <input type="search" id="sgSearchInput" placeholder="搜索本章或全书知识点、术语、命令、公式..." value="${esc(
                chState.query
              )}">
              <select id="sgSearchScope" aria-label="搜索范围">
                <option value="chapter" ${chState.searchScope === 'chapter' ? 'selected' : ''}>搜本章</option>
                <option value="all" ${chState.searchScope === 'all' ? 'selected' : ''}>搜全书</option>
              </select>
            </div>
            <div class="row">
              <button type="button" class="miniBtn ${!chState.cloze ? 'on' : ''}" id="btnSgShowAll" title="显示全部加粗重点关键词">
                👁 重点全显
              </button>
              <button type="button" class="miniBtn ${chState.cloze ? 'on' : ''}" id="btnSgCloze" title="隐藏全部加粗重点词，点击单个灰块逐个揭晓自测">
                🙈 重点全隐
              </button>
              <button type="button" class="miniBtn ${chState.onlyOmitted ? 'on' : ''}" id="btnSgOmitted" title="只看未掌握或标为再看的遗漏考点">
                🎯 筛选遗漏 (${omittedCount})
              </button>
              ${
                hasRichGuide
                  ? `<button type="button" class="miniBtn" id="btnSgExpandToggle">${
                      chState.expandAll ? '折叠全部' : '展开全部'
                    }</button>`
                  : ''
              }
            </div>
          </div>

          <div class="sgSubTabs noPrint">
            <button type="button" class="${chState.subView === 'guide' ? 'on' : ''}" data-sg-sub="guide">
              📖 深度精读 (${hasRichGuide ? sections.length : focusList.length + diffList.length})
            </button>
            <button type="button" class="${chState.subView === 'cards' ? 'on' : ''}" data-sg-sub="cards">
              ⚡ 闪卡与模板 (${chCards.length + chExamples.length})
            </button>
            <button type="button" class="${chState.subView === 'questions' ? 'on' : ''}" data-sg-sub="questions">
              🎯 配套真题 (${qs.length})
            </button>
          </div>
        </section>

        ${crossHitsHtml}

        <div id="sgContentRoot" class="sgFont-${esc(prefs.fontSize)} sgDensity-${esc(prefs.density)} sgClozeStyle-${esc(prefs.clozeStyle)}">
          ${
            chState.subView === 'guide'
              ? `${renderSectionCards()}${renderChecklistSection()}${renderChapterNotes()}`
              : chState.subView === 'cards'
              ? `${
                  chCards.length || chExamples.length
                    ? renderInlineCardsAndExamples()
                    : '<section><p class="muted">本章暂无独立归属闪卡，可前往顶部「速记闪卡」查看全书卡片，或在「深度精读」中开启「🙈 重点全隐」挖空背诵。</p></section>'
                }${renderChapterNotes()}`
              : `${renderChapterQuestions()}`
          }
        </div>

        ${
          diagStatus.recommended && qs.length
            ? `<section class="diagReadyBanner noPrint">
                <div class="between" style="flex-wrap:wrap;gap:8px">
                  <div>
                    <span class="pill gold">🔒 本章已学完 · 推荐闭卷诊断</span>
                    <b style="margin-left:6px">检验是否真正掌握解题方法（隐藏章节提示 + 混排题型${
                      ['analog-electronics', 'probability', 'probability-statistics'].includes(meta.id) ? ' + 随机换数变式' : ''
                    }）</b>
                  </div>
                  <button type="button" class="primary miniBtn" id="btnBannerDiagnostic">立即开始闭卷诊断 →</button>
                </div>
              </section>`
            : ''
        }

        <section class="sgFooterBar noPrint">
          <div class="between" style="flex-wrap:wrap;gap:8px">
            <div class="row">
              <button type="button" class="primary" id="btnFooterPractice" ${!qs.length ? 'disabled' : ''}>
                ${qWeakOrNew.length ? `🎯 即学即测：刷本章未掌握 (${qWeakOrNew.length}题) →` : `顺序刷本章全部 ${qs.length} 题 →`}
              </button>
              <button type="button" id="btnFooterDiagnostic" ${!qs.length ? 'disabled' : ''} title="隐藏知识点与章节提示，混排方法与变式题，生成补弱清单">
                🔒 闭卷诊断测试${diagStatus.latestRecord?.independentRate != null ? ` (上次 ${diagStatus.latestRecord.independentRate}%)` : ''}
              </button>
              <button type="button" id="btnChObj" ${!qs.some((x) => !isSubjective(x)) ? 'disabled' : ''}>只刷客观题</button>
              <button type="button" id="btnChSub" ${!qs.some(isSubjective) ? 'disabled' : ''}>只背主观题</button>
            </div>
            <div class="row">
              <button type="button" id="btnPrevCh" ${chState.ch === 0 ? 'disabled' : ''}>← 上一章</button>
              <button type="button" id="btnNextCh" ${chState.ch >= CHAPTERS.length - 1 ? 'disabled' : ''}>下一章 →</button>
            </div>
          </div>
        </section>

        <div class="sgStickyDockWrap noPrint">
          ${
            chState.showSettings
              ? `<div class="sgSettingsPopover">
                  <div class="between" style="margin-bottom:8px">
                    <b>⚙️ 背诵阅读设置</b>
                    <button type="button" class="miniBtn" id="btnCloseSgSettings">收起</button>
                  </div>
                  <div class="sgSetRow">
                    <span>字号大小</span>
                    <div class="row">
                      <button type="button" class="miniBtn ${prefs.fontSize === 'sm' ? 'on' : ''}" data-sg-font="sm">小</button>
                      <button type="button" class="miniBtn ${prefs.fontSize === 'md' ? 'on' : ''}" data-sg-font="md">中</button>
                      <button type="button" class="miniBtn ${prefs.fontSize === 'lg' ? 'on' : ''}" data-sg-font="lg">大</button>
                    </div>
                  </div>
                  <div class="sgSetRow">
                    <span>行距舒适度</span>
                    <div class="row">
                      <button type="button" class="miniBtn ${prefs.density === 'compact' ? 'on' : ''}" data-sg-density="compact">紧凑</button>
                      <button type="button" class="miniBtn ${prefs.density === 'normal' ? 'on' : ''}" data-sg-density="normal">标准</button>
                      <button type="button" class="miniBtn ${prefs.density === 'relaxed' ? 'on' : ''}" data-sg-density="relaxed">宽松</button>
                    </div>
                  </div>
                  <div class="sgSetRow">
                    <span>挖空样式</span>
                    <div class="row">
                      <button type="button" class="miniBtn ${prefs.clozeStyle === 'mask' ? 'on' : ''}" data-sg-cstyle="mask">灰块遮罩</button>
                      <button type="button" class="miniBtn ${prefs.clozeStyle === 'underline' ? 'on' : ''}" data-sg-cstyle="underline">下划线填空</button>
                    </div>
                  </div>
                  ${
                    hasRichGuide
                      ? `<div class="sgSetRow">
                          <span>仅看「重点 / 必考」考点</span>
                          <button type="button" class="miniBtn ${prefs.onlyKey ? 'on' : ''}" id="btnToggleOnlyKey">${
                            prefs.onlyKey ? '✓ 已开启' : '未开启'
                          }</button>
                        </div>`
                      : ''
                  }
                </div>`
              : ''
          }
          <div class="sgDockBar">
            <button type="button" class="sgDockBtn ${!chState.cloze ? 'active' : ''}" id="dockShowAll">👁 重点全显</button>
            <button type="button" class="sgDockBtn ${chState.cloze ? 'active' : ''}" id="dockHideAll">🙈 重点全隐</button>
            <button type="button" class="sgDockBtn ${chState.onlyOmitted ? 'active' : ''}" id="dockOmitted">🎯 筛选遗漏${
              omittedCount ? ` (${omittedCount})` : ''
            }</button>
            <button type="button" class="sgDockBtn ${chState.showSettings ? 'active' : ''}" id="dockSettings">⚙️ 设置</button>
          </div>
        </div>
      </div>
    </div>
  `);

  const contentRoot = root.querySelector('#sgContentRoot');
  applyGuideCloze(contentRoot, chState.cloze);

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

  // Chapter navigation
  root.querySelectorAll('[data-pick-ch]').forEach((b) => {
    b.addEventListener('click', () => {
      chState.ch = Number(b.dataset.pickCh);
      renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
    });
  });
  root.querySelector('#selChMobile')?.addEventListener('change', (e) => {
    chState.ch = Number(e.target.value);
    renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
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

  // Chapter marks
  root.querySelectorAll('[data-ch-mark]').forEach((b) => {
    b.addEventListener('click', () => {
      const tag = b.dataset.chMark;
      db.chMarks[c.ch] = db.chMarks[c.ch] === tag ? '' : tag;
      save();
      renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
    });
  });

  // Granular studySection mastery marks
  root.querySelectorAll('[data-kp-mark]').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const id = b.dataset.kpMark;
      const val = b.dataset.kpVal;
      db.kpMarks[id] = db.kpMarks[id] === val ? '' : val;
      save();
      renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
    });
  });

  // Focus/difficult point tick toggles
  root.querySelectorAll('[data-kp-toggle]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.dataset.kpToggle;
      db.kpMarks[id] = db.kpMarks[id] === 'done' ? '' : 'done';
      save();
      renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
    });
  });

  // Search & scope
  let searchDebounce = null;
  root.querySelector('#sgSearchInput')?.addEventListener('input', (e) => {
    chState.query = e.target.value;
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(() => {
      renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
      const inp = root.querySelector('#sgSearchInput');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    }, 180);
  });
  root.querySelector('#sgSearchScope')?.addEventListener('change', (e) => {
    chState.searchScope = e.target.value;
    renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
  });
  root.querySelector('#btnClearSgQuery')?.addEventListener('click', () => {
    chState.query = '';
    chState.onlyOmitted = false;
    if (prefs.onlyKey) {
      prefs.onlyKey = false;
      saveSgPrefs(prefs);
    }
    renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
  });
  root.querySelector('#btnShowAllFromOmitted')?.addEventListener('click', () => {
    chState.onlyOmitted = false;
    renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
  });

  // Active-recall cloze / omitted / settings controls (top bar + sticky bottom dock)
  const triggerShowAll = () => {
    chState.cloze = false;
    renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
  };
  const triggerHideAll = () => {
    const wasCloze = chState.cloze;
    chState.cloze = true;
    if (wasCloze) {
      contentRoot?.querySelectorAll('.sgClozeTerm').forEach((el) => el.classList.remove('revealed'));
      onNotify('🙈 已重新遮住全部重点关键词');
      return;
    }
    onNotify('🙈 已隐藏全部重点词，点击任意挖空处逐个揭晓自测！');
    renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
  };
  const triggerOmitted = () => {
    chState.onlyOmitted = !chState.onlyOmitted;
    if (chState.onlyOmitted) onNotify(`🎯 已筛选本章 ${omittedCount} 处未掌握/遗漏考点`);
    renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
  };

  root.querySelector('#btnSgShowAll')?.addEventListener('click', triggerShowAll);
  root.querySelector('#dockShowAll')?.addEventListener('click', triggerShowAll);
  root.querySelector('#btnSgCloze')?.addEventListener('click', triggerHideAll);
  root.querySelector('#dockHideAll')?.addEventListener('click', triggerHideAll);
  root.querySelector('#btnSgOmitted')?.addEventListener('click', triggerOmitted);
  root.querySelector('#dockOmitted')?.addEventListener('click', triggerOmitted);
  root.querySelector('#dockSettings')?.addEventListener('click', () => {
    chState.showSettings = !chState.showSettings;
    renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
  });
  root.querySelector('#btnCloseSgSettings')?.addEventListener('click', () => {
    chState.showSettings = false;
    renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
  });
  root.querySelectorAll('[data-sg-font]').forEach((b) => {
    b.addEventListener('click', () => {
      prefs.fontSize = b.dataset.sgFont;
      saveSgPrefs(prefs);
      renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
    });
  });
  root.querySelectorAll('[data-sg-density]').forEach((b) => {
    b.addEventListener('click', () => {
      prefs.density = b.dataset.sgDensity;
      saveSgPrefs(prefs);
      renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
    });
  });
  root.querySelectorAll('[data-sg-cstyle]').forEach((b) => {
    b.addEventListener('click', () => {
      prefs.clozeStyle = b.dataset.sgCstyle;
      saveSgPrefs(prefs);
      renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
    });
  });
  root.querySelector('#btnToggleOnlyKey')?.addEventListener('click', () => {
    prefs.onlyKey = !prefs.onlyKey;
    saveSgPrefs(prefs);
    renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
  });

  // Expand / collapse all sections
  root.querySelector('#btnSgExpandToggle')?.addEventListener('click', () => {
    chState.expandAll = !chState.expandAll;
    renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
  });

  // Sub-tabs (guide / cards / questions)
  root.querySelectorAll('[data-sg-sub]').forEach((b) => {
    b.addEventListener('click', () => {
      chState.subView = b.dataset.sgSub;
      renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
    });
  });

  // Inline flashcard flips
  root.querySelectorAll('[data-flip-card]').forEach((cardEl) => {
    const flip = () => {
      const cid = cardEl.dataset.flipCard;
      if (chState.flippedCards.has(cid)) chState.flippedCards.delete(cid);
      else chState.flippedCards.add(cid);
      renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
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
      if (hint) hint.textContent = '✓ 已自动保存';
    }, 300);
  });

  // Practice actions
  root.querySelector('#btnSgCheat')?.addEventListener('click', () => ctx.openCheatsheet());
  root.querySelector('#btnSgPrint')?.addEventListener('click', () => window.print());
  root.querySelector('#btnChWeak')?.addEventListener('click', () => start(ids(qWeakOrNew)));
  root.querySelector('#btnChAll')?.addEventListener('click', () => start(ids(qs)));
  root.querySelector('#btnFooterPractice')?.addEventListener('click', () =>
    start(ids(qWeakOrNew.length ? qWeakOrNew : qs), 0, { taskTitle: `${c.code} 精读后即测` })
  );
  root.querySelector('#btnFooterDiagnostic')?.addEventListener('click', () => ctx.openChapterDiagnostic?.(c));
  root.querySelector('#btnBannerDiagnostic')?.addEventListener('click', () => ctx.openChapterDiagnostic?.(c));
  root.querySelector('#btnChObj')?.addEventListener('click', () => start(ids(qs.filter((x) => !isSubjective(x)))));
  root.querySelector('#btnChSub')?.addEventListener('click', () => start(ids(qs.filter(isSubjective))));
  root.querySelector('#btnPrevCh')?.addEventListener('click', () => {
    chState.ch = Math.max(0, chState.ch - 1);
    renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
  });
  root.querySelector('#btnNextCh')?.addEventListener('click', () => {
    chState.ch = Math.min(CHAPTERS.length - 1, chState.ch + 1);
    renderStudyGuideView(ctx, { renderSummaryCard, bindSummaryInteractions });
  });
  root.querySelectorAll('[data-ch-type]').forEach((b) => {
    b.addEventListener('click', () => start(ids(qs.filter((x) => x.t === b.dataset.chType))));
  });
}
