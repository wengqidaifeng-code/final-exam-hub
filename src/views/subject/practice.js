import { esc, renderRich, renderImageGallery } from '../../core/render.js';
import {
  getMode,
  isSubjective,
  evaluateFill,
  judgeObjective,
  formatCorrectAnswer,
  isAnswered
} from '../../core/judge.js';
import {
  renderBilingualFlipHtml,
  bindBilingualFlip,
  renderClozeAnswerHtml,
  bindClozeInteractions
} from '../../core/studyTools.js';
import { hasVariantGenerator } from '../../core/variantEngine.js';
import { renderWalkthrough } from './browse.js';
import { renderVideoBannerHtml } from './specialAnalog.js';

export function createPracticeHandlers(ctx) {
  const { root, meta, pState, get, byId, stat, done, level, qLabel, logAttempt, isStarred, toggleStar, getNote, setNote, fold, view, go, move } = ctx;

  function toggleOpt(k) {
    if (pState.shown) return;
    const x = get(pState.queue[pState.idx]);
    const mode = getMode(x);
    if (mode === 'multi') {
      const p = pState.draft.indexOf(k);
      if (p >= 0) pState.draft.splice(p, 1);
      else pState.draft.push(k);
      pState.draft.sort();
    } else {
      pState.draft = [k];
    }
    renderPracticeView(false);
  }

  function reveal() {
    if (pState.shown) return;
    pState.shown = true;
    const x = byId(pState.queue[pState.idx]);
    if (!pState.cardMode && !isSubjective(x) && isAnswered(x, pState.draft)) {
      pState.lastStatSnap = JSON.stringify(stat(x));
      pState.result = judgeObjective(x, pState.draft);
      const res = logAttempt(x, pState.result);
      pState.cooledDownHint = Boolean(res?.cooledDown);
    }
    renderPracticeView(false);
    root.querySelector('#answerBox')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function selfMark(ok) {
    if (pState.result !== null) return;
    const x = byId(pState.queue[pState.idx]);
    pState.lastStatSnap = JSON.stringify(stat(x));
    pState.result = ok;
    const res = logAttempt(x, ok);
    pState.cooledDownHint = Boolean(res?.cooledDown);
    renderPracticeView(false);
  }

  function flipMark() {
    if (pState.result === null || !pState.lastStatSnap) return;
    const x = byId(pState.queue[pState.idx]);
    ctx.getDb().stats[x.id] = JSON.parse(pState.lastStatSnap);
    pState.result = !pState.result;
    const res = logAttempt(x, pState.result);
    pState.cooledDownHint = Boolean(res?.cooledDown);
    renderPracticeView(false);
  }

  function renderPracticeView(top = true) {
    const x = byId(pState.queue[pState.idx]);
    if (!x) return;
    const starred = isStarred(x.id);
    const note = getNote(x.id);
    let body = '';

    if (pState.cardMode) {
      body = `
        <span class="pill gold">闪卡 · ${esc(x.cat)}</span>
        <div class="flashCard">
          <div class="large" style="margin:0">${renderRich(x.ask)}</div>
          ${
            pState.shown
              ? `<div class="flashBack"><b>记忆答案：</b>\n${renderRich(x.back)}</div>${
                  x.tip ? `<div class="hint">${renderRich(x.tip)}</div>` : ''
                }`
              : '<p class="muted" style="margin-top:14px">先在心里回想一遍，按 <code>Space</code> 或点击“翻转看答案”</p>'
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
          (isMulti && !pState.shown ? '<small>多选题：可点击多个选项（全部选对才得分）</small>' : '') +
          x.o
            .map((o, j) => {
              const k = 'ABCDEFGH'[j];
              const sel = pState.draft.includes(k);
              const isRight = (x.a || []).includes(k);
              let cls = sel ? 'on ' : '';
              let mk = '';
              if (pState.shown) {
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
              return `<button type="button" class="opt ${cls}" ${pState.shown ? 'disabled' : ''} data-opt="${k}">
                <span class="k">${k}</span>
                <div class="oTxt">${renderRich(o, x.img)}</div>
                ${mk ? `<span class="optMark">${mk}</span>` : ''}
              </button>`;
            })
            .join('');
      } else if (mode === 'judge') {
        ctrl = `<div class="judgeRow">${['对', '错']
          .map((v) => {
            const sel = pState.draft[0] === v;
            const isRight = x.a[0] === v;
            let cls = sel ? 'on ' : '';
            let mk = '';
            if (pState.shown) {
              if (isRight) {
                cls = 'right';
                mk = ' ✓ 正确';
              } else if (sel) {
                cls = 'wrong';
                mk = ' ✕ 错误';
              }
            }
            return `<button type="button" class="opt ${cls}" ${pState.shown ? 'disabled' : ''} data-opt="${v}">${
              v === '对' ? '✓ 正确（对）' : '✕ 错误（错）'
            }${mk ? `<span class="optMark">${mk}</span>` : ''}</button>`;
          })
          .join('')}</div>`;
      } else if (mode === 'fill') {
        ctrl =
          `<small>${x.any ? '可乱序作答' : '按题干顺序填写'} · 自动识别等价小数/分数与全角符号，填完直接按 Enter 核对</small>` +
          x.a
            .map(
              (_, i) =>
                `<label><input type="text" data-fill-idx="${i}" ${pState.shown ? 'readonly' : ''} placeholder="第 ${
                  i + 1
                } 空" value="${esc(pState.draft[i] || '')}"></label>`
            )
            .join('');
      } else {
        ctrl =
          `<textarea id="subDraftArea" placeholder="在此默写答题要点、译文或推导思路（或用纸笔作答），完成后点下方展开参考答案..." ${
            pState.shown ? 'readonly' : ''
          }>${esc(pState.draft[0] || '')}</textarea>` +
          (!pState.shown && x.key ? fold('偷看得分关键词提示', `<div class="keyTag">${renderRich(x.key)}</div>`) : '');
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
    if (!pState.shown) {
      actions = `<button type="button" class="primary" id="btnReveal">${
        pState.cardMode ? '翻转看答案 (Space)' : isSubjective(x) ? '展开参考答案 (Enter)' : '核对答案 (Enter)'
      }</button>`;
    } else if (pState.result === null) {
      actions = `<div class="row">
        <button type="button" class="bad" id="btnMarkBad">没记住 / 记错题 (1 / ←)</button>
        <button type="button" class="good" id="btnMarkGood">✓ 已掌握 / 答对 (2 / →)</button>
      </div>`;
    } else {
      actions = `<b>${pState.result ? '✓ 回答正确' : '✕ 已记入错题本'} · ${level(x)}${
        pState.cooledDownHint ? ' <small style="font-weight:400">（4小时冷却内已记练习，跨时段答对可升级掌握度）</small>' : ''
      }</b><button type="button" id="btnFlipMark">更正自评</button>`;
    }

    const nextLabel = !pState.shown ? '跳过' : pState.idx + 1 >= pState.queue.length ? '结束本轮' : '下一题 →';
    const nextBtnHtml = `<button type="button" class="${pState.shown && pState.result !== null ? 'primary' : ''}" data-next-q="1">${nextLabel}</button>`;

    let explainHtml = '';
    if (pState.shown && !pState.cardMode) {
      const mode = getMode(x);
      let fillNote = '';
      if (mode === 'fill' && isAnswered(x, pState.draft)) {
        const res = evaluateFill(x, pState.draft);
        const eq = res.flatMap((v, i) => (v === 'equivalent' ? [i + 1] : [])).join('、');
        const miss = res.flatMap((v, i) => (v === 'miss' ? [i + 1] : [])).join('、');
        if (eq) fillNote += `<div class="txt">第 ${eq} 空已按等价写法/数值识别正确。</div>`;
        if (miss) fillNote += `<div class="txt">第 ${miss} 空未匹配标准写法，请核对后决定是否更正自评。</div>`;
      }
      const ansLabel = formatCorrectAnswer(x);
      const canBilingual = meta.id === 'english-translation' && Boolean(x.mat) && Boolean(x.ans);
      const canCloze = isSubjective(x) && Boolean(x.ans);

      let ansBodyHtml = x.ans ? `<div class="ansText">${renderRich(x.ans, x.img)}</div>` : '';
      if (canBilingual && pState.bilingualMode) {
        ansBodyHtml = renderBilingualFlipHtml(x.mat, x.ans, x.id);
      } else if (canCloze && pState.clozeMode) {
        ansBodyHtml = renderClozeAnswerHtml(x.ans, x.key);
      }

      explainHtml = `
        <div class="ansPanel" id="answerBox">
          ${x.warn ? `<div class="warn" style="margin-top:0"><b>勘误提醒：</b>${renderRich(x.warn)}</div>` : ''}
          ${fillNote}
          <div class="between">
            <div><b>${ansLabel ? `标准答案：${renderRich(ansLabel)}` : '完整参考答案'}</b>${
              x.jNote ? ` <span class="pill warn">${esc(x.jNote)}</span>` : ''
            }</div>
            <div class="row">
              ${
                canCloze
                  ? `<button type="button" class="miniBtn ${pState.clozeMode ? 'on' : ''}" id="btnPracticeCloze">🧩 关键词挖空</button>`
                  : ''
              }
              ${
                canBilingual
                  ? `<button type="button" class="miniBtn ${pState.bilingualMode ? 'on' : ''}" id="btnPracticeBi">🔁 逐句双语翻牌</button>`
                  : ''
              }
            </div>
          </div>
          ${ansBodyHtml}
          ${renderVideoBannerHtml(x.video)}
          ${renderWalkthrough(x.walk, fold)}
          ${x.key ? `<div class="keyTag">速记关键词：${renderRich(x.key)}</div>` : ''}
        </div>
      `;
    }

    const notePanelHtml = !pState.cardMode
      ? `<div class="noteBar">
          <label class="noteInlineLabel">
            <span>📝 避坑笔记</span>
            <input type="text" id="practiceNoteInput" placeholder="记一句考前提醒（如：忘乘负号 / 注意积分限 / 易混词），自动保存并随进度码同步..." value="${esc(
              note
            )}">
          </label>
        </div>`
      : '';

    view(
      `
      <section>
        <div class="between">
          <button type="button" id="btnExitPractice">‹ 退出练习</button>
          <div class="row">
            ${
              pState.paceSec > 0 && !pState.shown
                ? `<span id="paceClock" class="pill pacePill ${pState.paceLeft <= 10 ? 'urgent' : ''}">⏱ 本题建议 ${pState.paceLeft}s</span>`
                : ''
            }
            ${
              !pState.cardMode && hasVariantGenerator(meta.id, x.id)
                ? `<button type="button" class="miniBtn" id="btnPracticeVariant">🎲 改数重算</button>`
                : ''
            }
            <button type="button" class="miniBtn" id="btnPracticeCheat" title="快捷键 C">📐 速查表</button>
            ${
              !pState.cardMode
                ? `<button type="button" class="miniBtn starBtn ${starred ? 'starred' : ''}" id="btnPracticeStar" title="快捷键 S">${
                    starred ? '★ 已收藏' : '☆ 收藏'
                  }</button>`
                : ''
            }
            <small>第 ${pState.idx + 1} / ${pState.queue.length} 题 · ${done(x) ? level(x) : '首次'}</small>
          </div>
        </div>
        ${ctx.bar(pState.idx + 1, pState.queue.length)}
        ${body}
        <div class="practiceActions">${pState.shown ? actions + nextBtnHtml : nextBtnHtml + actions}</div>
        ${explainHtml}
        ${notePanelHtml}
        ${
          pState.shown
            ? `<hr><div class="practiceActions"><button type="button" id="btnPrevQ" ${
                pState.idx === 0 ? 'disabled' : ''
              }>← 上一题</button>${nextBtnHtml}</div>`
            : ''
        }
        <div class="shortcutHint noPrint">快捷键：<code>1-4/A-D</code> 选答案 · <code>Space/Enter</code> 翻转/核对/下一题 · 自评 <code>1/←</code> 没记住 <code>2/→</code> 已掌握 · <code>S</code> 收藏 · <code>C</code> 速查表</div>
      </section>
    `,
      top
    );

    bindBilingualFlip(root);
    bindClozeInteractions(root);

    root.querySelector('#btnExitPractice')?.addEventListener('click', () => go(ctx.getTab()));
    root.querySelector('#btnPracticeVariant')?.addEventListener('click', () => ctx.openVariant(x));
    root.querySelector('#btnPracticeCheat')?.addEventListener('click', () => ctx.openCheatsheet());
    root.querySelector('#btnPracticeStar')?.addEventListener('click', () => {
      const nowStar = toggleStar(x.id);
      const btn = root.querySelector('#btnPracticeStar');
      if (btn) {
        btn.classList.toggle('starred', nowStar);
        btn.textContent = nowStar ? '★ 已收藏' : '☆ 收藏';
      }
    });
    root.querySelector('#btnPracticeCloze')?.addEventListener('click', () => {
      pState.clozeMode = !pState.clozeMode;
      if (pState.clozeMode) pState.bilingualMode = false;
      renderPracticeView(false);
    });
    root.querySelector('#btnPracticeBi')?.addEventListener('click', () => {
      pState.bilingualMode = !pState.bilingualMode;
      if (pState.bilingualMode) pState.clozeMode = false;
      renderPracticeView(false);
    });
    root.querySelector('#practiceNoteInput')?.addEventListener('change', (e) => {
      setNote(x.id, e.target.value);
      ctx.onNotify(e.target.value.trim() ? '避坑笔记已保存' : '已清除本题笔记');
    });
    root.querySelector('#btnReveal')?.addEventListener('click', reveal);
    root.querySelector('#btnMarkBad')?.addEventListener('click', () => selfMark(false));
    root.querySelector('#btnMarkGood')?.addEventListener('click', () => selfMark(true));
    root.querySelector('#btnFlipMark')?.addEventListener('click', flipMark);
    root.querySelector('#btnPrevQ')?.addEventListener('click', () => move(pState.idx - 1));
    root.querySelectorAll('[data-next-q]').forEach((b) => b.addEventListener('click', () => move(pState.idx + 1)));
    root.querySelectorAll('[data-opt]').forEach((b) => {
      b.addEventListener('click', () => toggleOpt(b.dataset.opt));
    });
    root.querySelectorAll('[data-fill-idx]').forEach((inp) => {
      inp.addEventListener('input', () => {
        pState.draft[Number(inp.dataset.fillIdx)] = inp.value;
      });
      inp.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          if (!pState.shown) reveal();
          else if (pState.result !== null) move(pState.idx + 1);
        }
      });
    });
    root.querySelector('#subDraftArea')?.addEventListener('input', (e) => {
      pState.draft[0] = e.target.value;
    });
  }

  return { toggleOpt, reveal, selfMark, flipMark, renderPracticeView };
}
