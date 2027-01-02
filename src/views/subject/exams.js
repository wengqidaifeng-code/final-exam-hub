import { svgIcon, formatStructuredExplanation } from '../../core/uiAssets.js';
import { pageHeading, progressTrack, measure, questionStem } from '../studyPanels.js';
import { esc, renderRich, renderImageGallery } from '../../core/render.js';
import {
  getMode,
  isSubjective,
  evaluateFill,
  judgeObjective,
  formatCorrectAnswer,
  isAnswered
} from '../../core/judge.js';
import { OUTCOMES } from '../../core/mastery.js';
import {
  isPrimaryBigQuestion,
  loadScratchpadPrefs,
  saveScratchpadPrefs,
  shouldAutoOpenScratchpad,
  hasSavedScratchpadSync,
  getSavedScratchpadStrokeCountSync,
  loadScratchpadNote
} from '../../core/scratchpadStore.js';
import {
  createScratchpadPanel,
  bindSplitResizer,
  renderScratchpadPreviewDataUrl
} from '../scratchpadPanel.js';
import { isEnglishSubject, enableClickableEnglishWords } from '../wordPopover.js';

export function createExamHandlers(ctx) {
  const { root, meta, cfg, Q, CHAPTERS, TYPES, get, byCh, ids, shuffle, bar, fold, getDb, save, stopTimer, setExamTimer, qLabel, logAttempt, view, go, start, onNotify } = ctx;

  let warned10Min = false;
  let examScratchpadPanel = null;
  let examScratchpadOpen = false;
  let unbindExamResizer = null;
  let lastExamDecidedKey = '';

  function setExamBodyScratchpadClass(open) {
    if (typeof document === 'undefined' || !document.body?.classList) return;
    document.body.classList.toggle('has-scratchpad-split', Boolean(open));
    if (!open) document.body.classList.remove('scratchpad-fullscreen');
  }

  function setExamActiveBodyClass(active) {
    if (typeof document === 'undefined' || !document.body?.classList) return;
    document.body.classList.toggle('in-exam-view', Boolean(active));
  }

  function examScratchScope(e) {
    if (!e) return 'exam:cur';
    return `exam:${e.examId || e.time || 'cur'}`;
  }

  function cleanupScratchpad() {
    unbindExamResizer?.();
    unbindExamResizer = null;
    if (examScratchpadPanel) {
      examScratchpadPanel.flushSave();
      examScratchpadPanel.destroy();
      examScratchpadPanel = null;
    }
    examScratchpadOpen = false;
    lastExamDecidedKey = '';
    setExamBodyScratchpadClass(false);
    setExamActiveBodyClass(false);
  }

  function flushScratchpad() {
    return examScratchpadPanel?.flushSave?.();
  }

  function isExamItemAnswered(e, t) {
    const scope = examScratchScope(e);
    return (
      isAnswered(t, e.a?.[t.id]) ||
      (isSubjective(t) && (Boolean(e.paperAttempted?.[t.id]) || hasSavedScratchpadSync(meta.id, t.id, { scope })))
    );
  }

  async function hydrateScratchpadPreviews(container, { autoCheckPaper = false, scope = '' } = {}) {
    if (!container) return;
    const hosts = [...container.querySelectorAll('[data-exam-sp-preview]')];
    if (!hosts.length) return;
    const db = getDb();

    await Promise.all(
      hosts.map(async (host) => {
        const qid = host.dataset.examSpPreview;
        if (!qid) return;
        const note = await loadScratchpadNote(meta.id, qid, { scope });
        if (!note.strokes.length && !note.overlayImg) return;
        const dataUrl = await renderScratchpadPreviewDataUrl(note, {
          subjectId: meta.id,
          trimEmpty: true,
          scale: 1.4
        });
        if (!dataUrl || !host.isConnected) return;
        host.innerHTML = `
          <div class="examScratchPreviewCard">
            <div class="between" style="margin-bottom:6px">
              <small><b>${svgIcon('stylus', false, 'ic-xs')} 答题纸手写过程（${note.strokes.length} 笔 · 点击放大核对）</b></small>
            </div>
            <img class="qImg examScratchImg" src="${dataUrl}" alt="本题答题纸手写草稿" data-zoom="1">
          </div>
        `;
        if (autoCheckPaper && db.exam && !db.exam.paperAttempted?.[qid]) {
          db.exam.paperAttempted = db.exam.paperAttempted || {};
          db.exam.paperAttempted[qid] = true;
          save();
          const escId = typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(qid) : qid.replace(/"/g, '\\"');
          const chk = container.querySelector(`[data-sub-paper="${escId}"]`);
          if (chk) chk.checked = true;
        }
      })
    );
  }

  function defaultExamWeight(x) {
    if (x.w != null) return x.w;
    return isSubjective(x) ? 20 : 1;
  }

  function examWeight(e, x) {
    if (e?.weights && e.weights[x.id] != null) return e.weights[x.id];
    return defaultExamWeight(x);
  }

  function examScorePct(e) {
    const m = e.q.reduce((s, id) => {
      const x = get(id);
      return s + (x ? examWeight(e, x) : 0);
    }, 0);
    const got = e.q.reduce((s, id) => s + (e.marks[id] || 0), 0);
    return { got, max: m, pct: m ? Number(((100 * got) / m).toFixed(1)) : 0 };
  }

  function examSummary(e) {
    const { got, max, pct } = examScorePct(e);
    return `${got} / ${max} 分 · ${pct}%`;
  }

  function beginExamTemplate(tplId, chIdx = -1) {
    const db = getDb();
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
        if (Array.isArray(rule.papers) && rule.papers.length) pool = pool.filter((x) => rule.papers.includes(x.paper));
        else if (rule.paper) pool = pool.filter((x) => x.paper === rule.paper);
        if (Array.isArray(rule.chapters) && rule.chapters.length) pool = pool.filter((x) => rule.chapters.includes(x.ch));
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

    warned10Min = false;
    const now = Date.now();
    db.exam = {
      examId: `ex-${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      q: ids(qs),
      weights,
      a: {},
      paperAttempted: {},
      pos: 0,
      submitted: false,
      marks: {},
      time: now,
      cardMin
    };
    save();
    go('exams');
  }

  function updateExamClock() {
    const db = getDb();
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
      if ((db.exam.cardMin || 50) >= 30 && rem <= 600 && rem > 590 && !warned10Min) {
        warned10Min = true;
        onNotify('⏰ 提醒：距离时限仅剩 10 分钟，请注意核对答题卡与未作答题！');
      }
      el.className = `timerBox${rem <= 600 ? ' urgent' : ''}`;
      el.textContent = `剩余 ${fmt(rem)}（已用 ${fmt(elapsed)}）`;
    } else {
      el.className = 'timerBox urgent';
      el.textContent = `已超时 ${fmt(rem)} · 总用时 ${fmt(elapsed)}`;
    }
  }

  function renderExamReport(i) {
    const db = getDb();
    const e = db.history[i];
    if (!e) return renderExamsView();
    const all = e.q.map(get).filter(Boolean);
    const lost = all.filter((x) => (e.marks[x.id] || 0) < examWeight(e, x));
    const answeredList = all.filter(
      (x) =>
        isAnswered(x, e.a?.[x.id]) ||
        (isSubjective(x) && (Boolean(e.paperAttempted?.[x.id]) || (e.marks[x.id] || 0) > 0))
    );
    const omittedCount = Math.max(0, all.length - answeredList.length);
    const fullScoreCount = all.filter((x) => (e.marks[x.id] || 0) >= examWeight(e, x)).length;
    const partialScoreCount = all.filter(
      (x) => (e.marks[x.id] || 0) > 0 && (e.marks[x.id] || 0) < examWeight(e, x)
    ).length;
    const zeroAnsweredCount = answeredList.filter((x) => (e.marks[x.id] || 0) === 0).length;
    const byT = TYPES.map((t) => {
      const g = all.filter((x) => x.t === t);
      if (!g.length) return '';
      const max = g.reduce((s, x) => s + examWeight(e, x), 0);
      const got = g.reduce((s, x) => s + (e.marks[x.id] || 0), 0);
      const rate = max ? Math.round((got / max) * 100) : 0;
      return `<div class="scoreByType">
        <b>${esc(t)}（${g.length} 题）</b>${progressTrack(rate)}
        <span>${got} / ${max} 分 · ${rate}%</span>
      </div>`;
    }).join('');

    view(`
      <div class="studyPage examReport">
      <section class="studyPanel">
        <div class="topicline">${svgIcon('chart')}模考成绩</div>
        <h1>${examSummary(e)}</h1>
        <p class="muted">${esc(e.title)}　${new Date(e.end).toLocaleString()}</p>
        <dl class="measureStrip">
          ${measure('已作答', answeredList.length + ' / ' + all.length)}
          ${measure('满分题', fullScoreCount + ' 题')}
          ${measure('部分得分', partialScoreCount + ' 题')}
          ${measure('漏答', omittedCount + ' 题', '已答零分 ' + zeroAnsweredCount + ' 题')}
        </dl>
        <div class="row">
          <button type="button" id="btnBackExams">返回模考首页</button>
          <button type="button" class="primary" id="btnRetryLost" ${!lost.length ? 'disabled' : ''}>重练失分题 (${
            lost.length
          })</button>
          <button type="button" id="btnStarLost" ${!lost.length ? 'disabled' : ''}>收藏失分题</button>
        </div>
      </section>
      <section class="studyPanel"><h2>各题型得分</h2>${byT}</section>
      <section class="studyPanel"><h2>逐题解析</h2><p class="muted">失分题排在前面</p>
        ${[...lost, ...all.filter((x) => !lost.includes(x))]
          .map((x) => {
            const w = examWeight(e, x);
            const g = e.marks[x.id] || 0;
            const ua = e.a[x.id] || [];
            return fold(
              `${g < w ? '✕ ' : '✓ '}${x.t} · ${qLabel(x)} · ${g}/${w} 分`,
              `
                ${x.mat ? `<div class="matBox">${renderRich(x.mat, x.img)}</div>` : ''}
                <div class="qStem">${renderRich(questionStem(x), x.img)}</div>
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
                <div class="txt"><b>你的作答：</b>${esc(ua.length ? ua.join(' / ') : (e.paperAttempted?.[x.id] ? '（已用答题纸 / 纸笔作答）' : '未作答'))}</div>
                ${isSubjective(x) ? `<div class="examScratchPreviewHost" data-exam-sp-preview="${esc(x.id)}"></div>` : ''}
                <div class="ansPanel">
                  <b>标准答案：${renderRich(formatCorrectAnswer(x) || '见下方解析')}</b>
                  ${x.ans ? formatStructuredExplanation(x.ans, renderRich, x.img, { expandDetails: true }) : ''}
                </div>
              `
            );
          })
          .join('')}
      </section>
      </div>
    `);

    root.querySelector('#btnBackExams')?.addEventListener('click', () => go('exams'));
    hydrateScratchpadPreviews(root, { scope: examScratchScope(e) });
    if (isEnglishSubject(meta.id)) {
      enableClickableEnglishWords(root, {
        subjectId: meta.id,
        includeSelector: '.matBox, .qStem, .optItem, .ansPanel .ansText',
        onNotify
      });
    }
    root.querySelector('#btnRetryLost')?.addEventListener('click', () => start(ids(lost)));
    root.querySelector('#btnStarLost')?.addEventListener('click', () => {
      const now = Date.now();
      db.starred = db.starred || {};
      db.starredMeta = db.starredMeta || {};
      lost.forEach((x) => {
        db.starred[x.id] = true;
        db.starredMeta[x.id] = { val: true, updatedAt: now };
      });
      save();
      onNotify(`已将本场 ${lost.length} 道失分题加入 ★ 收藏夹`);
    });
  }

  function renderExamsView(top = true) {
    stopTimer();
    const db = getDb();
    const e = db.exam;
    if (!e) {
      cleanupScratchpad();
      const templates = cfg.examTemplates?.length ? cfg.examTemplates : [{
        id: '__random__', title: '全库随机综合模拟', badge: '随机模拟', cardMin: 40,
        desc: `从当前题库随机抽取 ${Math.min(20, Q.length)} 题。`
      }];
      const trendItems = db.history.slice(0, 8).reverse();
      const trendHtml =
        trendItems.length >= 2
          ? `<div class="examTrendBox">
              <small>最近 ${trendItems.length} 场模考得分率趋势</small>
              <div class="examTrendBars">
                ${trendItems
                  .map((r, idx) => {
                    const { pct } = examScorePct(r);
                    return `<div class="trendCol" title="${esc(`${r.title} · ${pct}%`)}">
                      <span class="trendVal">${pct}%</span>
                      <div class="trendBarTrack"><div class="trendBarFill" style="height:${Math.max(8, pct)}%"></div></div>
                      <small>#${idx + 1}</small>
                    </div>`;
                  })
                  .join('')}
              </div>
            </div>`
          : '';

      view(`
        <div class="studyPage examPage">
          ${pageHeading('模拟考试', ctx.meta.shortName)}
          <section class="studyPanel examMenu">
            <div class="examModes" role="group" aria-label="模拟考试内容">
              <button type="button" data-exam-mode="papers" aria-pressed="true">整卷模拟</button>
              <button type="button" data-exam-mode="chapters" aria-pressed="false">章节测验</button>
              <button type="button" data-exam-mode="history" aria-pressed="false">历史成绩 ${db.history.length}</button>
            </div>
            <div data-exam-panel="papers">
              ${templates.map((tpl, i) => `<article class="paperChoice">
                <div class="paperDuration">${svgIcon('clock')}<b>${esc(String(tpl.cardMin || 50))}</b>分钟</div>
                <div>
                  ${tpl.badge ? `<small>${esc(tpl.badge)}</small>` : ''}
                  <h2>${esc(tpl.title)}</h2>
                  <p>${esc(tpl.desc || '')}</p>
                </div>
                <button type="button" class="${i === 0 ? 'primary' : 'secondaryBtn'}" data-tpl="${esc(tpl.id)}">${svgIcon('play', true)}开始模考</button>
              </article>`).join('')}
              ${cfg.examSummaryLine ? `<p class="studyCue">${esc(cfg.examSummaryLine)}</p>` : ''}
            </div>
            <div data-exam-panel="chapters" hidden>
              <p class="examHint">每章限时 30 分钟，选择章节即可开始。</p>
              <div class="examChapters">
                ${CHAPTERS.map((c, index) => {
                  const count = byCh(c.ch).length;
                  return `<button type="button" data-ch-exam="${index}" ${count ? '' : 'disabled'}>
                    <span><small>${esc(c.code)}</small><b>${esc(c.title)}</b></span><span>${count} 题 ${svgIcon('next')}</span>
                  </button>`;
                }).join('') || '<p>暂无可测章节。</p>'}
              </div>
            </div>
            <div data-exam-panel="history" hidden>
              ${trendHtml}
              ${db.history.map((r, i) => `<button type="button" class="examRecord" data-report="${i}">
                <span><b>${esc(r.title)}</b><small>${new Date(r.end).toLocaleString()}</small></span>
                <span>${examSummary(r)} ${svgIcon('next')}</span>
              </button>`).join('') || '<p class="examHint">还没有成绩。交卷并完成自评后，可在这里查看得分和失分题。</p>'}
            </div>
          </section>
          <div class="examNote">${svgIcon('shield')}<span>草稿自动保存在本机。交卷后，客观题自动判分，主观题对照答案自评。</span></div>
        </div>
      `);

      const modes = root.querySelectorAll('[data-exam-mode]');
      for (const mode of modes) {
        mode.addEventListener('click', () => {
          for (const button of modes) button.setAttribute('aria-pressed', String(button === mode));
          for (const panel of root.querySelectorAll('[data-exam-panel]')) {
            panel.hidden = panel.dataset.examPanel !== mode.dataset.examMode;
          }
        });
      }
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
      renderExamsView();
      return;
    }
    const x = a[Math.min(e.pos, a.length - 1)];

    if (e.submitted) {
      cleanupScratchpad();
      const objQs = a.filter((t) => !isSubjective(t));
      const subQs = a.filter(isSubjective);
      const objGot = objQs.reduce((s, t) => s + (e.marks[t.id] || 0), 0);
      const objMax = objQs.reduce((s, t) => s + examWeight(e, t), 0);
      const left = a.filter((t) => e.marks[t.id] == null).length;

      view(`
        <section class="studyPanel examReview">
          <div class="topicline">${svgIcon('check')}交卷复核</div>
          <h2>${esc(e.title)}</h2>
          <div class="hint">
            客观题已自动判分：<b>${objGot} / ${objMax} 分</b>（共 ${objQs.length} 题）。${
              subQs.length
                ? `请对照下方参考答案为主观题自评打分，待评分 <b id="pendingCnt">${left}</b> 题。`
                : '全部题目已判分。保存后可查看失分题。'
            }
          </div>
        </section>
        ${subQs
          .map((t) => {
            const w = examWeight(e, t);
            const cur = e.marks[t.id];
            const hasTyped = isAnswered(t, e.a[t.id]);
            const paperDone = Boolean(e.paperAttempted?.[t.id] || hasTyped);
            return `
              <section class="studyPanel examReview">
                <div class="between"><span class="pill">${esc(t.t)} · ${w} 分</span><small>${esc(qLabel(t))}</small></div>
                ${t.mat ? `<div class="matBox">${renderRich(t.mat, t.img)}</div>` : ''}
                <div class="qStem">${renderRich(questionStem(t), t.img)}</div>
                <div class="txt"><b>你的作答：</b>\n${esc((e.a[t.id] || [''])[0] || (paperDone ? '（已确认答题纸 / 纸笔作答）' : '（未作答 / 空白）'))}</div>
                <div class="examScratchPreviewHost" data-exam-sp-preview="${esc(t.id)}"></div>
                <div class="ansPanel">${String(t.ans || '').includes('【参考答案】') ? '' : '<b>参考答案</b>'}${formatStructuredExplanation(t.ans, renderRich, t.img, { expandDetails: true })}</div>
                <hr>
                <div class="row" style="gap:16px;flex-wrap:wrap;align-items:center">
                  <label class="inlineCheck">
                    <input type="checkbox" data-sub-paper="${esc(t.id)}" ${paperDone ? 'checked' : ''} ${hasTyped ? 'disabled' : ''}>
                    <span>已用纸笔作答（勾选后即使自评 0 分也区分于漏答）</span>
                  </label>
                  <label><b>本题自评得分（0 ~ ${w} 分）：</b>
                    <select data-sub-score="${esc(t.id)}">
                      <option disabled ${cur == null ? 'selected' : ''}>请选择得分</option>
                      ${Array.from(
                        { length: w + 1 },
                        (_, j) => `<option value="${j}" ${cur === j ? 'selected' : ''}>${j} 分</option>`
                      ).join('')}
                    </select>
                  </label>
                </div>
              </section>`;
          })
          .join('')}
        <section class="studyPanel examReview">
          <div class="row">
            <button type="button" class="primary" id="finishBtn" ${left ? 'disabled' : ''}>保存并查看成绩</button>
            <button type="button" id="discardBtn">放弃本场</button>
          </div>
        </section>
      `);

      root.querySelectorAll('[data-sub-paper]').forEach((chk) => {
        chk.addEventListener('change', () => {
          db.exam.paperAttempted = db.exam.paperAttempted || {};
          db.exam.paperAttempted[chk.dataset.subPaper] = Boolean(chk.checked);
          save();
        });
      });
      hydrateScratchpadPreviews(root, { autoCheckPaper: true, scope: examScratchScope(e) });
      if (isEnglishSubject(meta.id)) {
        enableClickableEnglishWords(root, {
          subjectId: meta.id,
          includeSelector: '.matBox, .qStem, .ansPanel .ansText',
          onNotify
        });
      }
      root.querySelectorAll('[data-sub-score]').forEach((sel) => {
        sel.addEventListener('change', () => {
          const score = Number(sel.value);
          db.exam.marks[sel.dataset.subScore] = score;
          if (score > 0) {
            db.exam.paperAttempted = db.exam.paperAttempted || {};
            db.exam.paperAttempted[sel.dataset.subScore] = true;
          }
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
        // Defect #9 + T07 Fix: Separate unanswered blanks from paper-attempted 0-score subjective answers!
        const didAnswerExamItem = (t) =>
          isAnswered(t, db.exam.a[t.id]) ||
          (isSubjective(t) && (Boolean(db.exam.paperAttempted?.[t.id]) || (db.exam.marks[t.id] || 0) > 0));
        const answeredQs = a.filter(didAnswerExamItem);
        const realElapsedSec = Math.max(0, Math.min(7200, Math.round((db.exam.end - (db.exam.time || db.exam.end)) / 1000)));
        const perAnsweredSec = answeredQs.length ? Math.max(0, Math.min(300, Math.round(realElapsedSec / answeredQs.length))) : 0;

        for (const t of a) {
          const w = examWeight(db.exam, t);
          const got = db.exam.marks[t.id] || 0;
          const passed = got >= w * (isSubjective(t) ? 0.7 : 1);
          const didAnswer = didAnswerExamItem(t);
          if (!didAnswer) {
            logAttempt(t, OUTCOMES.SKIPPED, { mode: 'exam', taskId: null, detachSession: true, durationSec: 0 });
          } else {
            const outcome = isSubjective(t)
              ? passed ? OUTCOMES.SUBJECTIVE_CORRECT : OUTCOMES.SUBJECTIVE_WRONG
              : passed ? OUTCOMES.INDEPENDENT_CORRECT : OUTCOMES.INDEPENDENT_WRONG;
            logAttempt(t, outcome, { mode: 'exam', taskId: null, detachSession: true, durationSec: perAnsweredSec });
          }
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
          renderExamsView(true);
        }
      });
      return;
    }

    // Detach persistent scratchpad before replacing root.innerHTML
    unbindExamResizer?.();
    unbindExamResizer = null;
    if (examScratchpadPanel?.el?.parentNode) {
      examScratchpadPanel.el.remove();
    }

    const curExamScope = examScratchScope(e);
    const spPrefs = loadScratchpadPrefs();
    const savedStrokeCount = getSavedScratchpadStrokeCountSync(meta.id, x.id, { scope: curExamScope });
    const hasSavedDraft = savedStrokeCount > 0;
    const examQKey = `${meta.id}::${curExamScope}::${x.id}`;
    if (examQKey !== lastExamDecidedKey) {
      lastExamDecidedKey = examQKey;
      examScratchpadOpen = shouldAutoOpenScratchpad({
        subjectId: meta.id,
        question: x,
        prefs: spPrefs,
        hasExistingNote: hasSavedDraft
      });
    }
    setExamActiveBodyClass(true);
    setExamBodyScratchpadClass(examScratchpadOpen);

    function ensureExamScratchpad() {
      if (examScratchpadPanel) return examScratchpadPanel;
      examScratchpadPanel = createScratchpadPanel({
        subjectId: meta.id,
        subjectName: meta.shortName || meta.name,
        onNotify,
        onClose: () => {
          examScratchpadOpen = false;
          examScratchpadPanel?.flushSave();
          examScratchpadPanel?.setFullscreen(false);
          renderExamsView(false);
        },
        onSwapSide: () => renderExamsView(false),
        onStrokesChanged: ({ questionId, strokeCount }) => {
          const curDb = getDb();
          const curExam = curDb?.exam;
          if (!curExam || curExam.submitted) return;
          const curList = curExam.q.map(get).filter(Boolean);
          const curQ = curList[Math.min(curExam.pos, Math.max(0, curList.length - 1))];
          const targetQ = get(questionId);
          curExam.paperAttempted = curExam.paperAttempted || {};
          if (strokeCount > 0) {
            if (!curExam.paperAttempted[questionId]) {
              curExam.paperAttempted[questionId] = true;
              save();
            }
          } else if (curExam.paperAttempted[questionId] && targetQ && !isAnswered(targetQ, curExam.a?.[questionId])) {
            delete curExam.paperAttempted[questionId];
            save();
          }
          const answeredN = curList.filter((t) => isExamItemAnswered(curExam, t)).length;
          const answeredEl = root.querySelector('#examAnswered');
          if (answeredEl) answeredEl.textContent = `已答 ${answeredN} / ${curList.length}`;
          const sheetTrigger = root.querySelector('#btnExamSheetModal');
          if (sheetTrigger) sheetTrigger.innerHTML = `${svgIcon('grid')}答题卡 ${answeredN}/${curList.length}`;
          const jumpBlankBtn = root.querySelector('#exFirstBlank');
          if (jumpBlankBtn) jumpBlankBtn.disabled = answeredN === curList.length;
          const btn = root.querySelector('#btnExamScratchpad');
          if (btn && curQ?.id === questionId) {
            btn.classList.toggle('hasDraftDot', strokeCount > 0);
          }
        }
      });
      return examScratchpadPanel;
    }

    function openExamSheetModal() {
      const old = document.getElementById('examSheetDialog');
      if (old) old.remove();
      const dlg = document.createElement('dialog');
      dlg.id = 'examSheetDialog';
      dlg.className = 'cleanDialog mobileSheetDialog';
      const answeredN = a.filter((t) => isExamItemAnswered(e, t)).length;
      dlg.innerHTML = `
        <div class="between" style="margin-bottom:12px">
          <div>
            <h2 style="margin:0;font-size:19px">模考答题卡</h2>
            <small class="muted">已答 ${answeredN} / ${a.length} 题（* 表示主观题）</small>
          </div>
          <button type="button" class="iconBtn" id="esCloseBtn" aria-label="关闭">${svgIcon('close')}</button>
        </div>
        <div class="examNumbers">
          ${a
            .map(
              (t, i) =>
                `<button type="button" class="num ${
                  e.pos === i ? 'on' : isExamItemAnswered(e, t) ? 'good' : ''
                }" data-es-jump="${i}">${i + 1}${isSubjective(t) ? '*' : ''}</button>`
            )
            .join('')}
        </div>
        <div class="row" style="margin-top:16px;justify-content:space-between">
          <button type="button" class="secondaryBtn" id="esFirstBlank">跳到首道未答题</button>
          <button type="button" class="flatBtn" id="esDiscard" style="color:var(--bad)">放弃模考</button>
        </div>
      `;
      dlg.querySelector('#esCloseBtn')?.addEventListener('click', () => dlg.close());
      dlg.querySelectorAll('[data-es-jump]').forEach((b) => {
        b.addEventListener('click', () => {
          db.exam.pos = Number(b.dataset.esJump);
          save();
          dlg.close();
          renderExamsView(true);
        });
      });
      dlg.querySelector('#esFirstBlank')?.addEventListener('click', () => {
        const index = a.findIndex((t) => !isExamItemAnswered(e, t));
        if (index < 0) return;
        db.exam.pos = index;
        save();
        dlg.close();
        renderExamsView(true);
      });
      dlg.querySelector('#esDiscard')?.addEventListener('click', () => {
        if (confirm('确定放弃本场仿真模考及答题草稿吗？')) {
          dlg.close();
          stopTimer();
          cleanupScratchpad();
          db.exam = null;
          save();
          renderExamsView(true);
        }
      });
      dlg.addEventListener('click', (ev) => {
        if (ev.target === dlg) dlg.close();
      });
      dlg.addEventListener('close', () => dlg.remove());
      document.body.append(dlg);
      dlg.showModal();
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
            return `<button type="button" class="opt ${sel ? 'on' : ''}" aria-pressed="${sel}" data-ex-opt="${k}"><span class="k">${k}</span><div class="oTxt">${renderRich(
              o,
              x.img
            )}</div></button>`;
          })
          .join('');
    } else if (mode === 'judge') {
      ctrl = `<div class="judgeRow">${['对', '错']
        .map(
          (v) =>
            `<button type="button" class="opt ${ua[0] === v ? 'on' : ''}" aria-pressed="${ua[0] === v}" data-ex-opt="${v}">${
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
      const spBigCalc = isPrimaryBigQuestion(meta.id, x);
      const inlinePrompt = !examScratchpadOpen
        ? `<div class="spInlinePrompt ${spBigCalc ? 'isFeatured' : ''}">
            <div class="spInlinePromptMain">
              <span class="spInlinePromptIcon">${svgIcon('stylus', false, 'ic-sm')}</span>
              <div>
                <strong>${hasSavedDraft ? `本题答题纸已有 ${savedStrokeCount} 笔草稿` : '模考专用自由答题纸'}</strong>
                <small>在试卷旁用触控笔写出解题过程，交卷自评时自动附上手写过程对照打分</small>
              </div>
            </div>
            <button type="button" class="miniBtn ${spBigCalc || hasSavedDraft ? 'primary' : ''}" id="btnExamScratchInline">
              ${svgIcon('stylus', false, 'ic-xs')}${hasSavedDraft ? '展开答题纸' : '打开答题纸'}
            </button>
          </div>`
        : '';
      ctrl =
        inlinePrompt +
        (examScratchpadOpen
          ? `<details class="spTextDraftFold" ${ua[0] ? 'open' : ''}>
              <summary>补充文字结论（可选 · 右侧手写过程交卷后可对照自评）</summary>
              <textarea id="exSubInput" class="subDraftArea isCompact" placeholder="可选：记录本题最终数值或结论...">${esc(
                ua[0] || ''
              )}</textarea>
            </details>`
          : `<textarea id="exSubInput" placeholder="在此输入答题要点，或点击上方打开自由答题纸手写推演（交卷后对照参考答案自评）...">${esc(
              ua[0] || ''
            )}</textarea>`);
    }

    const answeredInit = a.filter((t) => isExamItemAnswered(e, t)).length;

    view(
      `
      <div class="examDesk ${examScratchpadOpen ? `hasScratchpad ${spPrefs.side === 'left' ? 'isLeftSide' : ''}` : ''}" id="examDesk" ${
        examScratchpadOpen ? `style="--sp-split:${Math.round((spPrefs.splitRatio || 0.5) * 100)}%"` : ''
      }>
      <section class="studyPanel examPaper">
        <div class="examTime">
          <div class="row" style="gap:8px;min-width:0">
            <button type="button" class="flatBtn compact" id="btnExamPauseExit" title="暂存答卷与草稿并返回刷题总览">${svgIcon('back')}暂存离开</button>
            <h2>${esc(e.title)}</h2>
          </div>
          <div class="row" style="gap:8px">
            <button type="button" class="miniBtn ${examScratchpadOpen ? '' : 'mobileSheetTrigger'}" id="btnExamSheetModal">${svgIcon('grid')}答题卡 ${answeredInit}/${a.length}</button>
            <button type="button" class="miniBtn spToggleBtn ${examScratchpadOpen ? 'on' : ''} ${hasSavedDraft ? 'hasDraftDot' : ''}" id="btnExamScratchpad" aria-pressed="${examScratchpadOpen}">${svgIcon(
              'stylus',
              false,
              'ic-xs'
            )}<span>${examScratchpadOpen ? '收起答题纸' : '答题纸'}</span></button>
            <div id="examClock" role="timer" class="timerBox"></div>
          </div>
        </div>
        <div class="between"><small>第 ${e.pos + 1} / ${a.length} 题 · 本题 ${examWeight(e, x)} 分</small><span class="pill">${esc(
          `${x.t} · ${x.chCode}`
        )}</span></div>
        ${bar(e.pos + 1, a.length)}
        ${x.mat ? `<div class="matBox"><b>【材料 / 原文】</b>\n${renderRich(x.mat, x.img)}</div>` : ''}
        <div class="examStem">${renderRich(questionStem(x), x.img)}</div>
        ${renderImageGallery(x.img, `${x.mat || ''} ${x.q || ''}`)}
        ${ctrl}
        <div class="practiceActions">
          <button type="button" id="exPrev" ${e.pos === 0 ? 'disabled' : ''}>← 上一题</button>
          <button type="button" class="primary" id="exNext" ${e.pos >= a.length - 1 ? 'disabled' : ''}>下一题 →</button>
          <button type="button" id="exSubmit">交卷判分</button>
        </div>
      </section>
      ${
        examScratchpadOpen
          ? `<div class="spSplitHandle" id="spExamHandle" role="separator" aria-orientation="vertical" aria-label="拖动调节试卷与答题纸宽度" title="拖动调节宽度，双击复位 50:50"><i></i></div>
             <div class="spMountSlot" id="examScratchpadSlot"></div>`
          : `<aside class="studyPanel examSheet">
              <div class="between"><h2>答题卡</h2><span id="examAnswered" aria-live="polite"></span></div>
              <small>深色为当前题，浅色为已答题。* 表示主观题。</small>
              <div class="examNumbers">
                ${a
                  .map(
                    (t, i) =>
                      `<button type="button" class="num ${
                        e.pos === i ? 'on' : isExamItemAnswered(e, t) ? 'good' : ''
                      }" data-ex-jump="${i}" ${e.pos === i ? 'aria-current="step"' : ''}>${i + 1}${isSubjective(t) ? '*' : ''}</button>`
                  )
                  .join('')}
              </div>
              <button type="button" id="exFirstBlank">跳到首道未答题</button>
              <small>草稿已自动保存在本机</small>
              <button type="button" id="exDiscard">放弃本场模考</button>
            </aside>`
      }
      </div>
    `,
      top
    );

    if (examScratchpadOpen) {
      const slot = root.querySelector('#examScratchpadSlot');
      const deskEl = root.querySelector('#examDesk');
      const handleEl = root.querySelector('#spExamHandle');
      const panel = ensureExamScratchpad();
      if (slot) {
        slot.append(panel.el);
        panel.setQuestion({
          subjectId: meta.id,
          question: x,
          questionLabel: `${x.t} · 第 ${e.pos + 1}/${a.length} 题`,
          scope: curExamScope
        });
      }
      if (deskEl && handleEl) {
        unbindExamResizer = bindSplitResizer({
          containerEl: deskEl,
          handleEl,
          side: spPrefs.side,
          onRatioChange: (ratio, committed) => {
            panel.syncSize();
            if (committed) saveScratchpadPrefs({ splitRatio: ratio });
          }
        });
      }
    }

    root.querySelector('#btnExamPauseExit')?.addEventListener('click', () => {
      flushScratchpad();
      save();
      onNotify('模考答卷与手写草稿已暂存，随时可在「仿真模考」继续作答');
      go('home');
    });
    root.querySelector('#btnExamSheetModal')?.addEventListener('click', openExamSheetModal);
    root.querySelector('#btnExamScratchpad')?.addEventListener('click', () => {
      examScratchpadOpen = !examScratchpadOpen;
      if (!examScratchpadOpen) {
        examScratchpadPanel?.flushSave();
        examScratchpadPanel?.setFullscreen(false);
      }
      renderExamsView(false);
    });
    root.querySelector('#btnExamScratchInline')?.addEventListener('click', () => {
      examScratchpadOpen = true;
      renderExamsView(false);
    });

    // Scroll only the answer grid. Scrolling the page would hide the question on mobile.
    const grid = root.querySelector('.examNumbers');
    const current = grid?.querySelector('[aria-current="step"]');
    if (grid && current) {
      const offset = current.getBoundingClientRect().top - grid.getBoundingClientRect().top;
      grid.scrollTop = Math.max(0, offset + current.offsetHeight - grid.clientHeight + 4);
    }
    const jumpBlank = root.querySelector('#exFirstBlank');
    function updateCount() {
      const count = a.filter((t) => isExamItemAnswered(e, t)).length;
      const ansEl = root.querySelector('#examAnswered');
      if (ansEl) ansEl.textContent = `已答 ${count} / ${a.length}`;
      if (jumpBlank) jumpBlank.disabled = count === a.length;
    }
    updateCount();
    jumpBlank?.addEventListener('click', () => {
      const index = a.findIndex((t) => !isExamItemAnswered(e, t));
      if (index < 0) return;
      e.pos = index;
      save();
      renderExamsView(true);
    });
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
        renderExamsView(false);
        root.querySelectorAll('[data-ex-opt]').forEach((option) => {
          if (option.dataset.exOpt === k) option.focus({ preventScroll: true });
        });
      });
    });
    root.querySelectorAll('[data-ex-fill]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const arr = [...(db.exam.a[x.id] || [])];
        arr[Number(inp.dataset.exFill)] = inp.value;
        db.exam.a[x.id] = arr;
        updateCount();
        save();
      });
    });
    root.querySelector('#exSubInput')?.addEventListener('input', (ev) => {
      db.exam.a[x.id] = [ev.target.value];
      updateCount();
      save();
    });
    root.querySelector('#exPrev')?.addEventListener('click', () => {
      db.exam.pos--;
      save();
      renderExamsView(true);
    });
    root.querySelector('#exNext')?.addEventListener('click', () => {
      db.exam.pos++;
      save();
      renderExamsView(true);
    });
    root.querySelectorAll('[data-ex-jump]').forEach((b) => {
      b.addEventListener('click', () => {
        db.exam.pos = Number(b.dataset.exJump);
        save();
        renderExamsView(true);
      });
    });
    root.querySelector('#exDiscard')?.addEventListener('click', () => {
      if (confirm('确定放弃本场仿真模考及答题草稿吗？')) {
        stopTimer();
        db.exam = null;
        save();
        renderExamsView(true);
      }
    });
    root.querySelector('#exSubmit')?.addEventListener('click', () => {
      const blank = a.filter((t) => !isExamItemAnswered(db.exam, t)).length;
      if (
        !confirm(
          `${blank ? `还有 ${blank} 题未作答（含纸笔作答的主观题）。` : '全部题目已填写。'}交卷后不可修改客观题，确认交卷吗？`
        )
      ) {
        return;
      }
      stopTimer();
      cleanupScratchpad();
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
      renderExamsView(true);
    });

    updateExamClock();
    setExamTimer(setInterval(updateExamClock, 1000));
  }

  return { beginExamTemplate, renderExamsView, renderExamReport, cleanupScratchpad, flushScratchpad };
}
