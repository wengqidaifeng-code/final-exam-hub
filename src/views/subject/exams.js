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

export function createExamHandlers(ctx) {
  const { root, cfg, Q, CHAPTERS, TYPES, get, byCh, ids, shuffle, bar, fold, getDb, save, stopTimer, setExamTimer, qLabel, logAttempt, view, go, start, onNotify } = ctx;

  let warned10Min = false;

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
    db.exam = {
      title,
      q: ids(qs),
      weights,
      a: {},
      paperAttempted: {},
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
      el.textContent = `⏱ 倒计时剩余 ${fmt(rem)}（已用 ${fmt(elapsed)}）`;
    } else {
      el.className = 'timerBox urgent';
      el.textContent = `⚠ 已达时限（超时 ${fmt(rem)}）· 总用时 ${fmt(elapsed)}`;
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
      return `<div class="between" style="padding:6px 0;border-bottom:1px dashed var(--line)"><b>${esc(t)}（${
        g.length
      }题）</b><span>${got} / ${max} 分（得分率 ${rate}%）</span></div>`;
    }).join('');

    view(`
      <section>
        <small>${esc(e.title)}　·　${new Date(e.end).toLocaleString()}</small>
        <h1>${examSummary(e)}</h1>
        <p>共 ${all.length} 题：已作答 <b>${answeredList.length}/${all.length}</b> 题，漏答 <b>${omittedCount}</b> 题（满分 ${fullScoreCount} · 部分得分 ${partialScoreCount} · 已作答 0 分 ${zeroAnsweredCount}），总失分 ${lost.length} 题。</p>
        <div class="row">
          <button type="button" id="btnBackExams">返回模考首页</button>
          <button type="button" class="primary" id="btnRetryLost" ${!lost.length ? 'disabled' : ''}>立即重练本场失分题 (${
            lost.length
          })</button>
          <button type="button" id="btnStarLost" ${!lost.length ? 'disabled' : ''}>★ 将失分题全部加入收藏</button>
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
      const templates = cfg.examTemplates || [];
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
        <div class="bookTop">
          <div>
            <small>贴合真实考卷结构 · 客观题自动判分 + 主观题自评复盘 + 剩余 10 分钟提醒</small>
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
          ${trendHtml}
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
      renderExamsView();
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
            const hasTyped = isAnswered(t, e.a[t.id]);
            const paperDone = Boolean(e.paperAttempted?.[t.id] || hasTyped);
            return `
              <section>
                <div class="between"><span class="pill">${esc(t.t)} · ${w} 分</span><small>${esc(qLabel(t))}</small></div>
                ${t.mat ? `<div class="matBox">${renderRich(t.mat, t.img)}</div>` : ''}
                <div class="qStem">${renderRich(t.q, t.img)}</div>
                <div class="txt"><b>你的作答：</b>\n${esc((e.a[t.id] || [''])[0] || (paperDone ? '（已确认纸笔作答）' : '（未作答 / 空白）'))}</div>
                <div class="ansPanel"><b>参考答案</b><div class="ansText">${renderRich(t.ans, t.img)}</div></div>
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
        <section>
          <div class="row">
            <button type="button" class="primary" id="finishBtn" ${left ? 'disabled' : ''}>保存并查看成绩报告 →</button>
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
        renderExamsView(false);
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
      renderExamsView(true);
    });

    updateExamClock();
    setExamTimer(setInterval(updateExamClock, 1000));
  }

  return { beginExamTemplate, renderExamsView, renderExamReport };
}
