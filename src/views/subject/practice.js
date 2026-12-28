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
import { OUTCOMES, isWrongOutcome } from '../../core/mastery.js';
import { updateEventMistake } from '../../core/studyEvents.js';
import { saveActiveSession } from '../../core/studySession.js';
import {
  MISTAKE_REASONS,
  saveQuestionMistake,
  getMistakeRecommendation
} from '../../core/mistakeAnalysis.js';
import { hasVariantGenerator } from '../../core/variantEngine.js';
import { getFocusManager, renderFocusBarHtml, bindFocusBarControls } from '../focusMode.js';
import { renderWalkthrough } from './browse.js';
import { openReportModal } from '../reportModal.js';
import { renderVideoBannerHtml } from './specialAnalog.js';

export function createPracticeHandlers(ctx) {
  const {
    root,
    meta,
    pState,
    get,
    byId,
    byCh,
    ids,
    stat,
    done,
    level,
    qLabel,
    logAttempt,
    isStarred,
    toggleStar,
    getNote,
    setNote,
    fold,
    view,
    go,
    start,
    move,
    onNotify
  } = ctx;

  function persistDraft() {
    if (pState.session) {
      pState.session.draft = [...pState.draft];
      saveActiveSession(pState.session);
    }
  }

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
    persistDraft();
    renderPracticeView(false);
  }

  function reveal() {
    if (pState.shown) return;
    pState.shown = true;
    const x = byId(pState.queue[pState.idx]);

    if (!pState.cardMode && !isSubjective(x) && !pState.lastEventId) {
      pState.lastStatSnap = JSON.stringify(stat(x));
      if (isAnswered(x, pState.draft)) {
        const right = judgeObjective(x, pState.draft);
        const outcome = right
          ? pState.usedHint
            ? OUTCOMES.HINT_CORRECT
            : OUTCOMES.INDEPENDENT_CORRECT
          : OUTCOMES.INDEPENDENT_WRONG;
        pState.outcome = outcome;
        pState.result = right;
        const res = logAttempt(x, outcome, { usedHint: pState.usedHint });
        pState.cooledDownHint = Boolean(res?.cooledDown);
        pState.lastEventId = res?.eventId || null;
      } else {
        // P0 #2 Fix: Blank objective reveal records REVEALED_ONLY (NEVER fake mastery!)
        pState.outcome = OUTCOMES.REVEALED_ONLY;
        pState.result = null;
        const res = logAttempt(x, OUTCOMES.REVEALED_ONLY);
        pState.cooledDownHint = false;
        pState.lastEventId = res?.eventId || null;
      }
    }
    ctx.syncSlotState?.();
    renderPracticeView(false);
    root.querySelector('#answerBox')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function selfMark(ok) {
    if (pState.result !== null || pState.lastEventId) return;
    const x = byId(pState.queue[pState.idx]);
    const isCardOrSub = pState.cardMode || isSubjective(x);
    if (!isCardOrSub) return;

    pState.lastStatSnap = JSON.stringify(stat(x));
    const outcome = ok
      ? pState.usedHint && !pState.cardMode
        ? OUTCOMES.HINT_CORRECT
        : OUTCOMES.SUBJECTIVE_CORRECT
      : OUTCOMES.SUBJECTIVE_WRONG;
    pState.outcome = outcome;
    pState.result = ok;
    const res = logAttempt(x, outcome, { usedHint: pState.usedHint });
    pState.cooledDownHint = Boolean(res?.cooledDown);
    pState.lastEventId = res?.eventId || null;
    ctx.syncSlotState?.();
    renderPracticeView(false);
  }

  /**
   * P0 #2: Reclassify an independent_correct answer as "蒙对了" (guessed_correct)
   * OR classify a blank-revealed objective question honestly as paper-and-pen self-assessment.
   */
  function reclassifyOutcome(nextOutcome) {
    const x = byId(pState.queue[pState.idx]);
    if (!x || !pState.lastStatSnap) return;
    const prevOutcome = pState.outcome;
    const res = ctx.reclassifyAttempt(x, pState.lastStatSnap, pState.lastEventId, prevOutcome, nextOutcome);
    pState.outcome = nextOutcome;
    pState.result =
      nextOutcome === OUTCOMES.REVEALED_ONLY
        ? null
        : !isWrongOutcome(nextOutcome);
    pState.cooledDownHint = Boolean(res?.cooledDown);
    pState.lastEventId = res?.eventId || pState.lastEventId;
    ctx.syncSlotState?.();
    if (nextOutcome === OUTCOMES.GUESSED_CORRECT) {
      onNotify('已更正为「蒙对了」：已剔除独立答对计数并排入隔日复测');
    } else if (nextOutcome === OUTCOMES.PAPER_SELF_CORRECT) {
      onNotify('已记为「纸笔自评答对」（与独立首答正确率分开统计）');
    } else if (nextOutcome === OUTCOMES.PAPER_SELF_WRONG) {
      onNotify('已记为「纸笔做错」，已加入错题本并安排 10 分钟后复测');
    }
    renderPracticeView(false);
  }

  function flipMark() {
    if (pState.result === null || !pState.lastStatSnap) return;
    const x = byId(pState.queue[pState.idx]);
    const isCardOrSub = pState.cardMode || isSubjective(x);
    const nextOk = !pState.result;
    const nextOutcome = isCardOrSub
      ? nextOk
        ? OUTCOMES.SUBJECTIVE_CORRECT
        : OUTCOMES.SUBJECTIVE_WRONG
      : nextOk
        ? OUTCOMES.INDEPENDENT_CORRECT
        : OUTCOMES.INDEPENDENT_WRONG;
    reclassifyOutcome(nextOutcome);
  }

  function renderPracticeView(top = true) {
    const x = byId(pState.queue[pState.idx]);
    if (!x) return;
    const starred = isStarred(x.id);
    const note = getNote(x.id);
    const fm = getFocusManager(onNotify);
    const focusSnap = fm.getSnapshot();
    let body = '';

    if (pState.cardMode) {
      body = `
        <span class="pill gold">闪卡 · ${esc(x.cat || '速记')}</span>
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
      // Closed-book retention mode hides chapter/motif/highlight clues until submitted!
      const hideClues = pState.isRetention && !pState.shown;
      const tags = hideClues
        ? `<div class="row">
            <span class="pill gold">🔒 闭卷复测中（隐藏章节、母题与关键词提示）</span>
            <span class="pill">${esc(x.t)}</span>
          </div>`
        : `<div class="row">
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
          `<small>${x.any ? '可乱序作答' : '按题干顺序填写'} · 自动识别等价小数/分数与全角符号，填完按 Enter 提交判分</small>` +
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
          `<textarea id="subDraftArea" placeholder="先独立写出答题要点、译文或推导思路（或用纸笔作答），完成后展开参考答案自评..." ${
            pState.shown ? 'readonly' : ''
          }>${esc(pState.draft[0] || '')}</textarea>` +
          (!pState.shown && !hideClues && x.key
            ? `<div style="margin-top:8px">
                ${
                  pState.usedHint
                    ? `<div class="keyTag">💡 已查看得分关键词提示（本次将记为「提示后答对」）：${renderRich(x.key)}</div>`
                    : `<button type="button" class="miniBtn" id="btnUseHint">💡 查看得分关键词提示（不计入独立掌握）</button>`
                }
              </div>`
            : '');
      }

      body = `
        ${tags}
        ${x.mat ? `<div class="matBox"><b>【材料 / 原文】</b>\n${renderRich(x.mat, x.img)}</div>` : ''}
        <div class="large">${renderRich(x.q, x.img)}</div>
        ${renderImageGallery(x.img, `${x.mat || ''} ${x.q || ''}`)}
        ${ctrl}
      `;
    }

    // Build honest action feedback & controls (P0 #2)
    let actions = '';
    if (!pState.shown) {
      const hasInput = !pState.cardMode && !isSubjective(x) && isAnswered(x, pState.draft);
      actions = `<button type="button" class="primary" id="btnReveal">${
        pState.cardMode
          ? '翻转看答案 (Space)'
          : isSubjective(x)
            ? '展开参考答案 (Enter)'
            : hasInput
              ? '提交核对答案 (Enter)'
              : '未作答 · 直接看答案 (Enter)'
      }</button>`;
    } else if (pState.outcome === OUTCOMES.REVEALED_ONLY) {
      actions = `
        <div class="outcomeBanner warn">
          <b>👀 已记为「仅看答案」</b>（不计入独立正确率与掌握度，已排入后续复测）。若你已在草稿纸上独立算出：
          <div class="row" style="margin-top:8px">
            <button type="button" class="miniBtn good" id="btnPaperOk">📝 纸笔已独立算对（分开统计）</button>
            <button type="button" class="miniBtn bad" id="btnPaperBad">📝 纸笔做错了（记入错题）</button>
          </div>
        </div>
      `;
    } else if (pState.result === null && (pState.cardMode || isSubjective(x))) {
      actions = `<div class="row">
        <button type="button" class="bad" id="btnMarkBad">没记住 / 记错题 (1 / ←)</button>
        <button type="button" class="good" id="btnMarkGood">✓ 已掌握 / 答对 (2 / →)</button>
      </div>`;
    } else {
      const statusTextMap = {
        [OUTCOMES.INDEPENDENT_CORRECT]: '✓ 独立答对',
        [OUTCOMES.INDEPENDENT_WRONG]: '✕ 独立答错（已记入错题）',
        [OUTCOMES.GUESSED_CORRECT]: '🎲 蒙对了（已排入隔日复测）',
        [OUTCOMES.HINT_CORRECT]: '💡 提示后答对（需后续独立复测）',
        [OUTCOMES.PAPER_SELF_CORRECT]: '📝 纸笔自评答对',
        [OUTCOMES.PAPER_SELF_WRONG]: '📝 纸笔做错（已记入错题）',
        [OUTCOMES.SUBJECTIVE_CORRECT]: '✓ 自评掌握',
        [OUTCOMES.SUBJECTIVE_WRONG]: '✕ 自评未掌握（已记入错题）'
      };
      const statusLabel = statusTextMap[pState.outcome] || (pState.result ? '✓ 回答正确' : '✕ 已记入错题本');
      const canMarkGuessed = pState.outcome === OUTCOMES.INDEPENDENT_CORRECT && !pState.cardMode && !isSubjective(x);
      actions = `
        <div class="row">
          <b>${statusLabel} · ${level(x)}${
            pState.cooledDownHint
              ? ' <small style="font-weight:400">（4小时冷却内已记练习，未推迟原定复习时间）</small>'
              : ''
          }</b>
          ${canMarkGuessed ? '<button type="button" class="miniBtn" id="btnMarkGuessed" title="这道题其实不太确定、靠蒙选对？点此诚实标记并排入隔日复测">🎲 其实是蒙对了</button>' : ''}
          ${pState.cardMode || isSubjective(x) ? '<button type="button" class="miniBtn" id="btnFlipMark">更正自评</button>' : ''}
        </div>
      `;
    }

    const nextLabel = !pState.shown ? '跳过（不计完成）' : pState.idx + 1 >= pState.queue.length ? '查看本轮结算 →' : '下一题 →';
    const nextBtnHtml = `<button type="button" class="${pState.shown && (pState.result !== null || pState.outcome === OUTCOMES.REVEALED_ONLY) ? 'primary' : ''}" data-next-q="1">${nextLabel}</button>`;

    // Quick Mistake Reason Panel (shown after wrong / revealed / guessed — always optional!)
    const showMistakeBox =
      pState.shown &&
      !pState.cardMode &&
      (isWrongOutcome(pState.outcome) || pState.outcome === OUTCOMES.REVEALED_ONLY || pState.outcome === OUTCOMES.GUESSED_CORRECT);

    let mistakeHtml = '';
    if (showMistakeBox) {
      const rec = pState.mistakeReason ? getMistakeRecommendation(meta.id, x, pState.mistakeReason) : null;
      mistakeHtml = `
        <div class="mistakeQuickBox noPrint">
          <div class="between" style="margin-bottom:6px">
            <small><b>🏷️ 快速标注错因（可选，点击即存）</b></small>
            ${pState.mistakeReason ? `<span class="pill ok">已标注：${esc(MISTAKE_REASONS.find((r) => r.id === pState.mistakeReason)?.label || '')}</span>` : '<small class="muted">不选可直接跳下一题</small>'}
          </div>
          <div class="mistakeChipRow">
            ${MISTAKE_REASONS.map(
              (r) =>
                `<button type="button" class="miniBtn mistakeChip ${pState.mistakeReason === r.id ? 'on' : ''}" data-mistake-reason="${esc(r.id)}">${esc(r.label)}</button>`
            ).join('')}
          </div>
          ${
            pState.mistakeReason
              ? `<div class="mistakeReflectRow">
                  <input type="text" id="mistakeReflectInput" placeholder="补充一句反思（可选，如：漏看单边积分限）..." value="${esc(pState.mistakeReflection)}">
                  <button type="button" class="miniBtn" id="btnSaveReflect">保存反思</button>
                </div>`
              : ''
          }
          ${
            rec
              ? `<div class="mistakeRecBar">
                  <span>💡 <b>错因驱动建议：</b>${esc(rec.detail)}</span>
                  <button type="button" class="miniBtn primary" data-rec-action="${esc(rec.targetAction)}">${esc(rec.cta)}</button>
                </div>`
              : ''
          }
        </div>
      `;
    }

    let explainHtml = '';
    if (pState.shown && !pState.cardMode) {
      const mode = getMode(x);
      let fillNote = '';
      if (mode === 'fill' && isAnswered(x, pState.draft)) {
        const res = evaluateFill(x, pState.draft);
        const eq = res.flatMap((v, i) => (v === 'equivalent' ? [i + 1] : [])).join('、');
        const miss = res.flatMap((v, i) => (v === 'miss' ? [i + 1] : [])).join('、');
        if (eq) fillNote += `<div class="txt">第 ${eq} 空已按等价写法/数值识别正确。</div>`;
        if (miss) fillNote += `<div class="txt">第 ${miss} 空未匹配标准写法，请仔细核对。</div>`;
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
      ${renderFocusBarHtml(focusSnap, pState.session?.taskTitle || '')}
      <section class="practiceStageCard">
        <div class="between">
          <div class="row">
            <button type="button" id="btnExitPractice">‹ 暂存退出</button>
            ${
              pState.session && (pState.session.ledger.answered > 0 || pState.session.ledger.revealed > 0)
                ? '<button type="button" class="miniBtn" id="btnFinishEarly">提前结算</button>'
                : ''
            }
          </div>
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
            <button type="button" class="miniBtn" id="btnPracticeCheat" title="快捷键 Shift+C">📐 速查表</button>
            ${
              !pState.cardMode
                ? `<button type="button" class="miniBtn starBtn ${starred ? 'starred' : ''}" id="btnPracticeStar" title="快捷键 S">${
                    starred ? '★ 已收藏' : '☆ 收藏'
                  }</button>
                  <button type="button" class="miniBtn" id="btnPracticeReport" title="发现答案、解析或公式有误？一键反馈给管理员">🚩 报勘误</button>`
                : ''
            }
            <small>第 ${pState.idx + 1} / ${pState.queue.length} 题 · ${done(x) ? level(x) : '首次'}</small>
          </div>
        </div>
        ${ctx.bar(pState.idx + 1, pState.queue.length)}
        ${body}
        <div class="practiceActions">${pState.shown ? actions + nextBtnHtml : nextBtnHtml + actions}</div>
        ${mistakeHtml}
        ${explainHtml}
        ${notePanelHtml}
        ${
          pState.shown
            ? `<hr><div class="practiceActions"><button type="button" id="btnPrevQ" ${
                pState.idx === 0 ? 'disabled' : ''
              }>← 上一题</button>${nextBtnHtml}</div>`
            : ''
        }
        <div class="shortcutHint noPrint">快捷键：<code>1-4/A-D</code> 选答案 · <code>Space/Enter</code> 翻转/核对/下一题 · 主观自评 <code>1/←</code> 没记住 <code>2/→</code> 已掌握 · <code>S</code> 收藏 · <code>Shift+C</code> 速查表</div>
      </section>
    `,
      top
    );

    bindBilingualFlip(root);
    bindClozeInteractions(root);

    const unsub = bindFocusBarControls(root, {
      subjectId: meta.id,
      taskId: pState.session?.taskId || null,
      onUpdated: () => renderPracticeView(false),
      onExitToSummary: (snap) => ctx.showSessionSummary(snap),
      onNotify
    });
    ctx.setFocusBarUnsub(unsub);

    root.querySelector('#btnExitPractice')?.addEventListener('click', () => {
      onNotify('学习进度与草稿已自动保存，下次可一键继续');
      go(ctx.getTab());
    });
    root.querySelector('#btnFinishEarly')?.addEventListener('click', () => ctx.showSessionSummary());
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
    root.querySelector('#btnPracticeReport')?.addEventListener('click', () => {
      openReportModal({
        subjectMeta: meta,
        question: x,
        questionLabel: qLabel(x),
        onNotify
      });
    });
    root.querySelector('#btnUseHint')?.addEventListener('click', () => {
      pState.usedHint = true;
      renderPracticeView(false);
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
      onNotify(e.target.value.trim() ? '避坑笔记已保存' : '已清除本题笔记');
    });
    root.querySelector('#btnReveal')?.addEventListener('click', reveal);
    root.querySelector('#btnMarkBad')?.addEventListener('click', () => selfMark(false));
    root.querySelector('#btnMarkGood')?.addEventListener('click', () => selfMark(true));
    root.querySelector('#btnMarkGuessed')?.addEventListener('click', () => reclassifyOutcome(OUTCOMES.GUESSED_CORRECT));
    root.querySelector('#btnPaperOk')?.addEventListener('click', () => reclassifyOutcome(OUTCOMES.PAPER_SELF_CORRECT));
    root.querySelector('#btnPaperBad')?.addEventListener('click', () => reclassifyOutcome(OUTCOMES.PAPER_SELF_WRONG));
    root.querySelector('#btnFlipMark')?.addEventListener('click', flipMark);
    root.querySelector('#btnPrevQ')?.addEventListener('click', () => move(pState.idx - 1, { skipCurrentOnLeave: false }));
    root.querySelectorAll('[data-next-q]').forEach((b) => b.addEventListener('click', () => move(pState.idx + 1)));
    root.querySelectorAll('[data-opt]').forEach((b) => {
      b.addEventListener('click', () => toggleOpt(b.dataset.opt));
    });
    root.querySelectorAll('[data-fill-idx]').forEach((inp) => {
      inp.addEventListener('input', () => {
        pState.draft[Number(inp.dataset.fillIdx)] = inp.value;
        persistDraft();
      });
      inp.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          if (!pState.shown) reveal();
          else move(pState.idx + 1);
        }
      });
    });
    root.querySelector('#subDraftArea')?.addEventListener('input', (e) => {
      pState.draft[0] = e.target.value;
      persistDraft();
    });

    // Mistake reason quick buttons
    root.querySelectorAll('[data-mistake-reason]').forEach((b) => {
      b.addEventListener('click', () => {
        const rid = b.dataset.mistakeReason;
        pState.mistakeReason = rid;
        saveQuestionMistake(meta.id, x.id, rid, pState.mistakeReflection);
        if (pState.lastEventId) updateEventMistake(pState.lastEventId, rid, pState.mistakeReflection);
        ctx.syncSlotState?.();
        renderPracticeView(false);
      });
    });
    root.querySelector('#mistakeReflectInput')?.addEventListener('input', (e) => {
      pState.mistakeReflection = e.target.value;
    });
    root.querySelector('#btnSaveReflect')?.addEventListener('click', () => {
      if (!pState.mistakeReason) return;
      saveQuestionMistake(meta.id, x.id, pState.mistakeReason, pState.mistakeReflection);
      if (pState.lastEventId) updateEventMistake(pState.lastEventId, pState.mistakeReason, pState.mistakeReflection);
      ctx.syncSlotState?.();
      onNotify('错因反思已保存');
    });
    root.querySelector('[data-rec-action]')?.addEventListener('click', (e) => {
      const act = e.currentTarget.dataset.recAction;
      if (act === 'variant') ctx.openVariant(x);
      else if (act === 'cards') go('cards');
      else if (act === 'chapters') {
        ctx.chState.ch = x.ch ?? 0;
        go('chapters');
      } else if (act === 'special') go('special');
      else if (act === 'chapter_drill') {
        const sameCh = byCh(x.ch ?? 0).filter((q) => q.id !== x.id);
        if (sameCh.length) start(ids(sameCh).slice(0, 8), 0, { taskTitle: `${x.chCode} 同类巩固` });
        else go('errors');
      }
    });
  }

  return { toggleOpt, reveal, selfMark, flipMark, renderPracticeView };
}
