import { questionStem } from '../studyPanels.js';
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
  getMistakeRecommendation,
  getQuestionMistake
} from '../../core/mistakeAnalysis.js';
import { buildGuidedRemediationStep, recordSkippedChoice, recordVoluntaryStop } from '../../core/learningCoach.js';
import { getLocalDateKey } from '../../core/dateUtils.js';
import { loadUserProfile, getPlanScopeId } from '../../core/userProfile.js';
import { hasVariantGenerator } from '../../core/variantEngine.js';
import {
  svgIcon,
  renderBookCover,
  formatStructuredExplanation
} from '../../core/uiAssets.js';
import {
  getFocusManager,
  renderFocusBarHtml,
  bindFocusBarControls,
  openFocusConfigModal
} from '../focusMode.js';
import { renderWalkthrough } from './browse.js';
import { openReportModal } from '../reportModal.js';
import { openShareToGroupModal } from '../shareToGroupModal.js';
import { renderVideoBannerHtml } from './specialAnalog.js';
import { mountQuestionDiscussion, prefetchSubjectQuestionCounts } from '../../core/comments.js';
import {
  isScratchpadRecommended,
  isPrimaryBigQuestion,
  loadScratchpadPrefs,
  saveScratchpadPrefs,
  shouldAutoOpenScratchpad,
  hasSavedScratchpadSync,
  getSavedScratchpadStrokeCountSync
} from '../../core/scratchpadStore.js';
import { createScratchpadPanel, bindSplitResizer } from '../scratchpadPanel.js';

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

  // Preserve reading-passage toggle & scroll state across sub-questions sharing the same passage
  let lastMatText = '';
  let matCollapsed = false;
  let matScrollTop = 0;

  // Persistent freeform scratchpad panel instance (preserved across same-question re-renders)
  let scratchpadPanel = null;
  let scratchpadOpen = false;
  let unbindSplitResizer = null;
  let lastScratchpadDecidedKey = '';

  function setBodyScratchpadClass(open) {
    if (typeof document === 'undefined' || !document.body?.classList) return;
    document.body.classList.toggle('has-scratchpad-split', Boolean(open));
    if (!open) document.body.classList.remove('scratchpad-fullscreen');
  }

  function cleanupScratchpad() {
    unbindSplitResizer?.();
    unbindSplitResizer = null;
    if (scratchpadPanel) {
      scratchpadPanel.flushSave();
      scratchpadPanel.destroy();
      scratchpadPanel = null;
    }
    scratchpadOpen = false;
    lastScratchpadDecidedKey = '';
    setBodyScratchpadClass(false);
  }

  function ensureScratchpadPanel() {
    if (scratchpadPanel) return scratchpadPanel;
    scratchpadPanel = createScratchpadPanel({
      subjectId: meta.id,
      subjectName: meta.shortName || meta.name,
      onNotify,
      onClose: () => setScratchpadOpen(false, { persistUserChoice: true }),
      onSwapSide: () => renderPracticeView(false),
      onStrokesChanged: ({ questionId, strokeCount }) => {
        const btn = root.querySelector('#btnToggleScratchpad');
        if (btn && pState.queue[pState.idx] === questionId) {
          btn.classList.toggle('hasDraftDot', strokeCount > 0);
        }
      }
    });
    return scratchpadPanel;
  }

  function setScratchpadOpen(nextOpen, { persistUserChoice = false } = {}) {
    scratchpadOpen = Boolean(nextOpen);
    if (persistUserChoice) {
      saveScratchpadPrefs({ mode: scratchpadOpen ? 'open' : 'closed' });
    }
    if (!scratchpadOpen) {
      scratchpadPanel?.flushSave();
      scratchpadPanel?.setFullscreen(false);
    }
    renderPracticeView(false);
  }

  function toggleScratchpad() {
    if (pState.cardMode) return;
    setScratchpadOpen(!scratchpadOpen, { persistUserChoice: true });
  }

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
        if (pState.isRemediation && !right) {
          pState.remediationAttempts = pState.remediationAttempts || {};
          pState.remediationAttempts[x.id] = (pState.remediationAttempts[x.id] || 0) + 1;
          if (pState.session) {
            pState.session.remediationAttempts = { ...pState.remediationAttempts };
          }
        }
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

  function getSlotOutcome(j) {
    const itemId = pState.queue[j];
    const slot = pState.session?.resolvedSlots?.[`${j}:${itemId}`];
    if (!slot || !slot.shown) return 'unanswered';
    if (slot.outcome === OUTCOMES.REVEALED_ONLY) return 'revealed';
    if (slot.result === true) return 'right';
    if (slot.result === false) return 'wrong';
    return 'unanswered';
  }

  function countResolvedAnswered() {
    let n = 0;
    for (let j = 0; j < pState.queue.length; j++) {
      const st = getSlotOutcome(j);
      if (st === 'right' || st === 'wrong') n++;
    }
    return n;
  }

  function renderAnswerSheetGridHtml() {
    return pState.queue
      .map((_, j) => {
        const st = getSlotOutcome(j);
        const cls = st === 'right' ? 'right' : st === 'wrong' ? 'wrong' : st === 'revealed' ? 'seen' : '';
        const statusLabel = st === 'right' ? '正确' : st === 'wrong' ? '错误' : st === 'revealed' ? '已看答案' : '未答';
        return `<button type="button" class="${cls} ${pState.idx === j ? 'now' : ''}" data-jump-q="${j}" aria-label="第 ${
          j + 1
        } 题，${statusLabel}">${j + 1}</button>`;
      })
      .join('');
  }

  function openMobileAnswerSheetModal() {
    const old = document.getElementById('mobileAnswerSheetDialog');
    if (old) old.remove();

    const dlg = document.createElement('dialog');
    dlg.id = 'mobileAnswerSheetDialog';
    dlg.className = 'cleanDialog mobileSheetDialog';
    const answeredN = countResolvedAnswered();

    dlg.innerHTML = `
      <div class="between" style="margin-bottom:12px">
        <div>
          <h2 style="margin:0;font-size:19px">答题卡</h2>
          <small class="muted">已答 ${answeredN} / ${pState.queue.length} 题</small>
        </div>
        <button type="button" class="iconBtn" id="masCloseBtn" aria-label="关闭">${svgIcon('close')}</button>
      </div>
      <div class="jumpGrid">${renderAnswerSheetGridHtml()}</div>
      <div class="jumpLegend" style="margin-top:12px">
        <span><i class="jdot right"></i>正确</span>
        <span><i class="jdot wrong"></i>错误</span>
        <span><i class="jdot"></i>未答</span>
      </div>
      <div class="row" style="margin-top:18px;justify-content:space-between">
        <button type="button" class="secondaryBtn" id="masSummaryBtn">本轮小结</button>
        <button type="button" class="primary" id="masDoneBtn">继续作答</button>
      </div>
    `;

    dlg.querySelector('#masCloseBtn')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#masDoneBtn')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#masSummaryBtn')?.addEventListener('click', () => {
      dlg.close();
      ctx.showSessionSummary();
    });
    dlg.querySelectorAll('[data-jump-q]').forEach((b) => {
      b.addEventListener('click', () => {
        const target = Number(b.dataset.jumpQ);
        dlg.close();
        move(target, { skipCurrentOnLeave: false });
      });
    });
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
    dlg.addEventListener('close', () => dlg.remove());

    document.body.append(dlg);
    dlg.showModal();
  }

  function renderPracticeView(top = true) {
    const x = byId(pState.queue[pState.idx]);
    if (!x) return;

    // Detach persistent scratchpad before replacing root.innerHTML so live canvas & undo stack survive!
    unbindSplitResizer?.();
    unbindSplitResizer = null;
    if (scratchpadPanel?.el?.parentNode) {
      scratchpadPanel.el.remove();
    }

    const spPrefs = loadScratchpadPrefs();
    const savedStrokeCount = !pState.cardMode ? getSavedScratchpadStrokeCountSync(meta.id, x.id) : 0;
    const hasSavedDraft = savedStrokeCount > 0;
    const qScratchKey = `${meta.id}::${x.id}`;

    if (pState.cardMode) {
      scratchpadOpen = false;
    } else if (pState.openScratchpadRequested) {
      pState.openScratchpadRequested = false;
      scratchpadOpen = true;
      lastScratchpadDecidedKey = qScratchKey;
    } else if (qScratchKey !== lastScratchpadDecidedKey) {
      lastScratchpadDecidedKey = qScratchKey;
      scratchpadOpen = shouldAutoOpenScratchpad({
        subjectId: meta.id,
        question: x,
        prefs: spPrefs,
        hasExistingNote: hasSavedDraft
      });
    }

    const splitActive = Boolean(scratchpadOpen && !pState.cardMode);
    setBodyScratchpadClass(splitActive);

    // Reset material scroll only when switching to a genuinely different passage
    const curMat = String(x.mat || '');
    if (curMat !== lastMatText) {
      lastMatText = curMat;
      matScrollTop = 0;
      matCollapsed = false;
    }
    const isLongMat = curMat.length > 220;

    const starred = isStarred(x.id);
    const note = getNote(x.id);
    const fm = getFocusManager(onNotify);
    const focusSnap = fm.getSnapshot();
    const answeredCount = countResolvedAnswered();

    let body = '';

    if (pState.cardMode) {
      body = `
        <div class="qmeta">
          <span class="tag">速记闪卡</span>
          <b>第 ${pState.idx + 1} 张</b>
          <span class="subtle">${esc(x.cat || '高频考点')}</span>
        </div>
        <div class="flashCard">
          <div class="qtext" style="margin:0">${renderRich(x.ask)}</div>
          ${
            pState.shown
              ? `<div class="flashBack"><b>记忆答案：</b>\n${renderRich(x.back)}</div>${
                  x.tip ? `<div class="hint">${renderRich(x.tip)}</div>` : ''
                }`
              : '<p class="muted" style="margin-top:16px">先在心里回想一遍，按 <code>Space</code> 或点击下方「翻转看答案」</p>'
          }
        </div>
      `;
    } else {
      const mode = getMode(x);
      const hideClues = pState.isRetention && !pState.shown;

      // Multi-source metadata (e.g., Probability shared questions across past papers)
      const alsoFromList = Array.isArray(x.alsoFrom) ? x.alsoFrom.filter(Boolean) : [];
      const sourceText = hideClues
        ? '闭卷复测 · 隐藏章节与来源'
        : [qLabel(x), x.paperLabel, ...alsoFromList.map((s) => `另见 ${s}`)].filter(Boolean).join(' · ');

      const stem = questionStem(x);
      const qmetaHtml = `
        <div class="qmeta">
          <span class="tag">${esc(x.t)}</span>
          <b class="qIdxNum">第 ${pState.idx + 1} 题 <span class="qIdxTotal">/ ${pState.queue.length}</span></b>
          <span class="subtle qSourceMeta" title="${esc(sourceText)}">${esc(sourceText)}</span>
          ${!hideClues && x.warn ? '<span class="pill warn">勘误提示</span>' : ''}
          ${!hideClues && x.ex ? `<span class="pill gold">${esc(x.ex)}</span>` : ''}
          <div class="qmetaRight">
            <button type="button" class="iconBtn ${starred ? 'chosen' : ''}" id="btnPracticeStar" aria-label="${
              starred ? '取消收藏' : '收藏本题'
            }" title="${starred ? '取消收藏 (S)' : '收藏本题 (S)'}">${svgIcon('mark', starred)}</button>
            <button type="button" class="iconBtn" id="btnPracticeReport" aria-label="反馈勘误" title="反馈答案或公式勘误">${svgIcon(
              'flag'
            )}</button>
          </div>
        </div>
      `;

      let ctrl = '';
      if (mode === 'single' || mode === 'multi') {
        const isMulti = mode === 'multi';
        ctrl =
          (isMulti && !pState.shown
            ? `<div class="multiHint">${svgIcon('layers', false, 'ic-xs')}<span>多选题 · 可选择多个选项，全部选对得分</span></div>`
            : '') +
          `<div class="optionsStack">${x.o
            .map((o, j) => {
              const k = 'ABCDEFGH'[j];
              const sel = pState.draft.includes(k);
              const isRight = (x.a || []).includes(k);
              let cls = sel ? 'sel' : '';
              let statusBadge = '';
              if (pState.shown) {
                if (isRight && sel) {
                  cls = 'pass';
                  statusBadge = `<span class="optStatus pass">${svgIcon('checkCircle', false, 'ic-sm')}<span>正确答案</span></span>`;
                } else if (isRight && !sel) {
                  cls = isMulti ? 'missed' : 'pass';
                  statusBadge = `<span class="optStatus ${isMulti ? 'missed' : 'pass'}">${svgIcon('checkCircle', false, 'ic-sm')}<span>${
                    isMulti ? '漏选' : '正确答案'
                  }</span></span>`;
                } else if (!isRight && sel) {
                  cls = 'miss';
                  statusBadge = `<span class="optStatus miss">${svgIcon('xCircle', false, 'ic-sm')}<span>你的选择</span></span>`;
                } else {
                  cls = 'isOther';
                }
              } else if (sel) {
                statusBadge = `<span class="optStatus selCue">${svgIcon('check', false, 'ic-sm')}<span>已选</span></span>`;
              } else {
                statusBadge = `<span class="optHoverCue" aria-hidden="true">${isMulti ? '多选' : '选择'}</span>`;
              }
              const checkboxHtml = isMulti
                ? `<span class="pickCheckbox" aria-hidden="true">${
                    sel || (pState.shown && isRight) ? svgIcon('check', false, 'ic-xs') : ''
                  }</span>`
                : '';
              const className = ['pick', cls, isMulti ? 'isMulti' : ''].filter(Boolean).join(' ');
              return `<button type="button" class="${className}" ${pState.shown ? 'aria-disabled="true"' : ''} aria-pressed="${sel}" data-opt="${k}">
                <span class="letter">${k}</span>
                ${checkboxHtml}
                <span class="choice">${renderRich(o, x.img)}</span>
                ${statusBadge}
              </button>`;
            })
            .join('')}</div>`;
      } else if (mode === 'judge') {
        ctrl = `<div class="judgeRow">${['对', '错']
          .map((v) => {
            const sel = pState.draft[0] === v;
            const isRight = x.a[0] === v;
            let cls = sel ? 'sel' : '';
            let statusBadge = '';
            if (pState.shown) {
              if (isRight) {
                cls = 'pass';
                statusBadge = `<span class="optStatus pass">${svgIcon('checkCircle', false, 'ic-sm')}<span>正确答案</span></span>`;
              } else if (sel) {
                cls = 'miss';
                statusBadge = `<span class="optStatus miss">${svgIcon('xCircle', false, 'ic-sm')}<span>你的选择</span></span>`;
              } else {
                cls = 'isOther';
              }
            } else if (sel) {
              statusBadge = `<span class="optStatus selCue">${svgIcon('check', false, 'ic-sm')}<span>已选</span></span>`;
            }
            return `<button type="button" class="pick isJudge ${cls}" ${pState.shown ? 'aria-disabled="true"' : ''} aria-pressed="${sel}" data-opt="${v}">
              <span class="letter">${v === '对' ? svgIcon('check', false, 'ic-sm') : svgIcon('close', false, 'ic-sm')}</span>
              <span class="choice">${v === '对' ? '正确（对）' : '错误（错）'}</span>
              ${statusBadge}
            </button>`;
          })
          .join('')}</div>`;
      } else if (mode === 'fill') {
        ctrl =
          `<div class="multiHint">${x.any ? '可乱序作答' : '按题干顺序填写'} · 自动识别等价小数/分数与全角符号，按 Enter 提交</div>` +
          `<div class="fillInputsStack">${x.a
            .map(
              (_, i) =>
                `<label class="fillField"><span>第 ${i + 1} 空</span><input type="text" data-fill-idx="${i}" ${
                  pState.shown ? 'readonly' : ''
                } placeholder="输入答案…" value="${esc(pState.draft[i] || '')}"></label>`
            )
            .join('')}</div>`;
      } else {
        const spRecommended = isScratchpadRecommended(meta.id, x);
        const spBigCalc = isPrimaryBigQuestion(meta.id, x);
        const scratchBannerHtml = !splitActive
          ? `<div class="spInlinePrompt ${spBigCalc ? 'isFeatured' : ''}">
              <div class="spInlinePromptMain">
                <span class="spInlinePromptIcon">${svgIcon('stylus', false, 'ic-sm')}</span>
                <div>
                  <strong>${
                    hasSavedDraft
                      ? `本题已有 ${savedStrokeCount} 笔手写草稿`
                      : spBigCalc
                        ? `${esc(meta.shortName)}大题 · 平板自由答题纸`
                        : '自由手写草稿答题纸'
                  }</strong>
                  <small>${
                    hasSavedDraft
                      ? '在题目旁继续演算，或展开参考答案左右逐行核对'
                      : spRecommended
                        ? '在题目旁直接用触控笔打草稿、画电路/坐标图，支持防误触与自动保存'
                        : '支持平板触控笔与鼠标在题目旁边随手写过程'
                  }</small>
                </div>
              </div>
              <button type="button" class="miniBtn ${spBigCalc || hasSavedDraft ? 'primary' : ''}" id="btnOpenScratchpadInline">
                ${svgIcon('stylus', false, 'ic-xs')}${hasSavedDraft ? '展开草稿纸' : '在旁边写过程'}
              </button>
            </div>`
          : '';

        const hasTypedDraft = Boolean(pState.draft[0] && String(pState.draft[0]).trim());
        const textAreaHtml = splitActive
          ? `<details class="spTextDraftFold" ${hasTypedDraft ? 'open' : ''}>
              <summary>补充文字要点或最终结论（可选，右侧答题纸内容会自动保存）</summary>
              <textarea id="subDraftArea" class="subDraftArea isCompact" placeholder="可选：在这里记下最终结论、公式结果或关键要点…" ${
                pState.shown ? 'readonly' : ''
              }>${esc(pState.draft[0] || '')}</textarea>
            </details>`
          : `<textarea id="subDraftArea" class="subDraftArea" placeholder="先独立写出答题要点、译文或推导思路（或打开右侧答题纸用触控笔演算），完成后展开参考答案自评…" ${
              pState.shown ? 'readonly' : ''
            }>${esc(pState.draft[0] || '')}</textarea>`;

        ctrl =
          scratchBannerHtml +
          textAreaHtml +
          (!pState.shown && !hideClues && x.key
            ? `<div style="margin-top:10px">
                ${
                  pState.usedHint
                    ? `<div class="keyTag">已查看得分关键词提示（将记为提示后答对）：${renderRich(x.key)}</div>`
                    : `<button type="button" class="miniBtn" id="btnUseHint">查看得分关键词提示（不计入独立掌握）</button>`
                }
              </div>`
            : '');
      }

      const matHtml = curMat
        ? `<div class="readingMatCard ${isLongMat ? 'isLong' : ''} ${matCollapsed ? 'isCollapsed' : ''}">
            <div class="readingMatHead spread">
              <span class="row" style="gap:6px">${svgIcon('file')}<b>阅读材料 / 原文</b>${
                isLongMat ? `<small class="muted">（切换子题保留滚动与作答）</small>` : ''
              }</span>
              ${
                isLongMat
                  ? `<button type="button" class="miniBtn" id="btnToggleMat">${matCollapsed ? '展开原文材料' : '收起材料'}</button>`
                  : ''
              }
            </div>
            <div class="readingMatBody" id="readingMatBody" ${matCollapsed ? 'hidden' : ''}>${renderRich(curMat, x.img)}</div>
          </div>`
        : '';

      // Guided Remediation Coach Card (active recall -> optional non-leaking thinking hint -> full explanation)
      let remediationCardHtml = '';
      let activeGuide = null;
      if (pState.isRemediation && !pState.cardMode) {
        const savedMk = getQuestionMistake(meta.id, x.id);
        const effReason = savedMk?.reason || pState.remediationMeta?.recordedReasonId || null;
        const failedCount = pState.remediationAttempts?.[x.id] || 0;
        const attemptRound = failedCount + 1;
        const guide = buildGuidedRemediationStep({
          subjectId: meta.id,
          question: x,
          subjectData: ctx.data,
          reasonId: effReason,
          attemptRound
        });
        activeGuide = guide;
        const reallocMsg = pState.remediationMeta?.reallocation?.adjusted ? pState.remediationMeta.reallocation.message : '';

        const renderDrillBtn = (drill, btnId = '') => {
          if (!drill) return '';
          if (drill.kind === 'variant') {
            return `<button type="button" class="miniBtn" id="${btnId || 'btnRemVariant'}">${esc(drill.label)}</button>`;
          }
          if (drill.kind === 'sibling' && drill.itemId) {
            return `<button type="button" class="miniBtn" id="${btnId || 'btnRemSibling'}" data-sibling-id="${esc(drill.itemId)}">${esc(drill.label)}</button>`;
          }
          if (drill.kind === 'chapter_guide') {
            return `<button type="button" class="miniBtn" id="${btnId || 'btnRemChapterGuide'}">${esc(drill.label)}</button>`;
          }
          return '';
        };

        remediationCardHtml = `
          <div class="coachGuideCard">
            <div class="spread" style="margin-bottom:6px;flex-wrap:wrap;gap:6px">
              <div class="row" style="gap:6px">
                <span class="tag">${esc(guide.badge)}</span>
                <b>短订正引导（第 ${pState.idx + 1}/${pState.queue.length} 题 · 同题复习）</b>
                ${guide.reasonLabel ? `<span class="subtleTag">错因：${esc(guide.reasonLabel)}</span>` : ''}
                ${pState.usedHint && !pState.shown ? '<span class="pill warn">已用提示（本题记为受助）</span>' : ''}
              </div>
              <small class="muted">同场订正单独记录，明天仍闭卷验证</small>
            </div>
            <p class="coachGuidePrompt">${esc(guide.recallPrompt)}</p>
            ${reallocMsg ? `<small class="muted" style="display:block;margin-bottom:8px">${esc(reallocMsg)}</small>` : ''}
            ${
              !pState.shown && (guide.hasMinimalHint || guide.secondaryDrill)
                ? `<div class="row" style="gap:8px;flex-wrap:wrap">
                    ${
                      guide.hasMinimalHint
                        ? `<button type="button" class="miniBtn" id="btnToggleRemHint">${
                            pState.remediationHintOpen ? '收起思考路径' : '看思考路径提示（记为受助）'
                          }</button>`
                        : ''
                    }
                    ${renderDrillBtn(guide.secondaryDrill)}
                  </div>
                  ${
                    pState.remediationHintOpen && guide.minimalHint
                      ? `<div class="coachMinimalHint"><b>思考路径提示（不含答案）：</b>${renderRich(guide.minimalHint)}</div>`
                      : ''
                  }`
                : ''
            }
            ${
              pState.shown && pState.result === false
                ? `<div class="coachRemEscalate">
                    <span>这题还是卡住了：${
                      failedCount >= 2
                        ? '已尝试两次仍卡住，不强迫同题死循环。可退回基础练法、标记待求助、先换一科或结束今天。'
                        : '可以先看下方解析后重试一次，或先做一步基础练习，也可以标记待求助或先换一科。'
                    }</span>
                    <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap">
                      ${failedCount < 2 ? '<button type="button" class="miniBtn primary" id="btnRemTryAgain">看懂了，再试一次</button>' : ''}
                      ${renderDrillBtn(guide.secondaryDrill || { kind: 'chapter_guide', ch: x.ch ?? 0, label: '查看本章基础精读' }, '')}
                      <button type="button" class="miniBtn" id="btnRemMarkHelp">★ 标记待求助并继续</button>
                      <button type="button" class="miniBtn" id="btnRemSwitchSub">先换一科</button>
                      <button type="button" class="miniBtn" id="btnRemStopToday">今天到这里</button>
                    </div>
                  </div>`
                : ''
            }
            ${
              pState.shown && pState.result === true && guide.transferDrill
                ? `<div class="coachRemEscalate" style="margin-top:8px">
                    <span>已当场改对本题（同题复习）。想验证是否真正理解，可做一道同知识点新题迁移测试：</span>
                    <div class="row" style="gap:8px;margin-top:6px;flex-wrap:wrap">
                      ${renderDrillBtn(guide.transferDrill, 'btnRemTransfer')}
                    </div>
                  </div>`
                : ''
            }
          </div>
        `;
      }

      body = `
        ${qmetaHtml}
        ${remediationCardHtml}
        ${matHtml}
        <div class="qtext">${renderRich(stem, x.img)}</div>
        ${renderImageGallery(x.img, `${curMat} ${x.q || ''}`)}
        ${ctrl}
      `;
    }

    // Build honest action feedback & controls
    const hasObjectiveInput = !pState.cardMode && !isSubjective(x) && isAnswered(x, pState.draft);
    const isLast = pState.idx + 1 >= pState.queue.length;
    let footerBarHtml = '';

    if (!pState.shown) {
      if (pState.cardMode) {
        footerBarHtml = `
          <div class="practiceFoot">
            <button type="button" class="flatBtn" data-next-q="1">跳过</button>
            <button type="button" class="primary" id="btnReveal">翻转看答案</button>
          </div>`;
      } else if (isSubjective(x)) {
        footerBarHtml = `
          <div class="practiceFoot">
            <button type="button" class="flatBtn" id="btnJumpChapterGuide">${svgIcon('book')}复习知识点</button>
            <div class="row" style="margin-left:auto">
              <button type="button" class="flatBtn" data-next-q="1">跳过</button>
              <button type="button" class="primary" id="btnReveal">展开参考答案</button>
            </div>
          </div>`;
      } else {
        footerBarHtml = `
          <div class="practiceFoot">
            <button type="button" class="flatBtn" id="btnJumpChapterGuide">${svgIcon('book')}复习知识点</button>
            <div class="row" style="margin-left:auto;gap:10px">
              <button type="button" class="flatBtn" id="btnDirectReveal" title="未作答直接查看解析（记为仅看答案，不计完成）">直接看答案</button>
              <button type="button" class="flatBtn" data-next-q="1">跳过</button>
              <button type="button" class="primary" id="btnReveal" ${hasObjectiveInput ? '' : 'disabled'}>提交答案</button>
            </div>
          </div>`;
      }
    } else if (pState.outcome === OUTCOMES.REVEALED_ONLY) {
      footerBarHtml = `
        <div class="outcomeBanner warn">
          <div><b>已记为「仅看答案」</b>（不计入独立正确率与任务完成，已排入复测）。若你已在草稿纸独立算出：</div>
          <div class="row" style="margin-top:8px">
            <button type="button" class="miniBtn good" id="btnPaperOk">纸笔已独立算对</button>
            <button type="button" class="miniBtn bad" id="btnPaperBad">纸笔做错了（记错题）</button>
          </div>
        </div>
        <div class="practiceFoot">
          <button type="button" class="secondaryBtn" id="btnPrevQ" ${pState.idx === 0 ? 'disabled' : ''}>上一题</button>
          <button type="button" class="primary" data-next-q="1">${isLast ? '本轮小结' : '下一题'} ${svgIcon('next')}</button>
        </div>`;
    } else if (pState.result === null && (pState.cardMode || isSubjective(x))) {
      footerBarHtml = `
        <div class="selfMarkBar">
          <span class="subtle">对照参考答案，诚实自评：</span>
          <div class="row">
            <button type="button" class="bad" id="btnMarkBad">没记住 / 记错题</button>
            <button type="button" class="good" id="btnMarkGood">已掌握 / 答对</button>
          </div>
        </div>`;
    } else {
      const cardVerdictHtml = pState.cardMode
        ? `<div class="selfMarkBar" style="margin-bottom:14px">
            <strong class="${pState.result ? 'tone-good' : 'tone-bad'}">${pState.result ? '已标记为掌握' : '已记入待巩固'} · ${esc(
              level(x)
            )}</strong>
            <button type="button" class="miniBtn" id="btnFlipMark">更正自评</button>
          </div>`
        : '';
      footerBarHtml = `
        ${cardVerdictHtml}
        <div class="practiceFoot">
          <button type="button" class="secondaryBtn" id="btnPrevQ" ${pState.idx === 0 ? 'disabled' : ''}>上一题</button>
          <button type="button" class="primary" data-next-q="1">${isLast ? '本轮小结' : '下一题'} ${svgIcon('next')}</button>
        </div>`;
    }

    // Verdict & Structured Explanation panel
    let explainHtml = '';
    if (pState.shown && !pState.cardMode) {
      const mode = getMode(x);
      let fillNote = '';
      if (mode === 'fill' && isAnswered(x, pState.draft)) {
        const res = evaluateFill(x, pState.draft);
        const eq = res.flatMap((v, i) => (v === 'equivalent' ? [i + 1] : [])).join('、');
        const miss = res.flatMap((v, i) => (v === 'miss' ? [i + 1] : [])).join('、');
        if (eq) fillNote += `<div class="txt">第 ${eq} 空已按等价写法/数值识别正确。</div>`;
        if (miss) fillNote += `<div class="txt">第 ${miss} 空未匹配标准写法，请核对解析。</div>`;
      }

      const ansLabel = formatCorrectAnswer(x);
      const userPicked = pState.draft.length ? pState.draft.join('、') : '';
      const canBilingual = meta.id === 'english-translation' && Boolean(curMat) && Boolean(x.ans);
      const canCloze = isSubjective(x) && Boolean(x.ans);
      const canMarkGuessed = pState.outcome === OUTCOMES.INDEPENDENT_CORRECT && !pState.cardMode && !isSubjective(x);

      let verdictTitle = '参考答案与解析';
      let verdictTone = '';
      if (pState.result === true) {
        verdictTitle =
          pState.outcome === OUTCOMES.GUESSED_CORRECT
            ? '已标记为蒙对（已排入隔日复测）'
            : pState.outcome === OUTCOMES.HINT_CORRECT
              ? '提示后答对（需后续独立复测）'
              : pState.outcome === OUTCOMES.PAPER_SELF_CORRECT
                ? '纸笔自评答对'
                : '回答正确';
        verdictTone = 'tone-good';
      } else if (pState.result === false) {
        verdictTitle =
          mode === 'fill'
            ? '回答有误（已加入错题）'
            : ansLabel && userPicked && !isSubjective(x)
              ? `正确答案是 ${ansLabel}，你选择了 ${userPicked}`
              : ansLabel && !isSubjective(x)
                ? `正确答案是 ${ansLabel}（已加入错题）`
                : '已加入错题本';
        verdictTone = 'tone-bad';
      }

      let ansBodyHtml = x.ans ? formatStructuredExplanation(x.ans, renderRich, x.img) : '';
      if (canBilingual && pState.bilingualMode) {
        ansBodyHtml = renderBilingualFlipHtml(curMat, x.ans, x.id);
      } else if (canCloze && pState.clozeMode) {
        ansBodyHtml = renderClozeAnswerHtml(x.ans, x.key);
      }

      explainHtml = `
        <div class="answerBox" id="answerBox">
          <div class="spread" style="margin-bottom:12px;flex-wrap:wrap;gap:8px">
            <h3 class="${verdictTone}" style="margin:0">${esc(verdictTitle)}</h3>
            <div class="row" style="gap:6px">
              <span class="subtle">${esc(level(x))}${pState.cooledDownHint ? ' · 冷却内未延后复测' : ''}</span>
              ${canMarkGuessed ? '<button type="button" class="miniBtn" id="btnMarkGuessed">其实是蒙对了</button>' : ''}
              ${pState.result !== null && (pState.cardMode || isSubjective(x)) ? '<button type="button" class="miniBtn" id="btnFlipMark">更正自评</button>' : ''}
              ${canCloze ? `<button type="button" class="miniBtn ${pState.clozeMode ? 'on' : ''}" id="btnPracticeCloze">关键词挖空</button>` : ''}
              ${canBilingual ? `<button type="button" class="miniBtn ${pState.bilingualMode ? 'on' : ''}" id="btnPracticeBi">双语翻牌</button>` : ''}
            </div>
          </div>
          ${x.warn ? `<div class="warn" style="margin:0 0 12px"><b>勘误提醒：</b>${renderRich(x.warn)}</div>` : ''}
          ${fillNote}
          ${ansLabel ? `<div class="stdAnsLine"><b>标准答案：</b>${renderRich(ansLabel)}${x.jNote ? ` <span class="pill warn">${esc(x.jNote)}</span>` : ''}</div>` : ''}
          ${ansBodyHtml}
          ${renderVideoBannerHtml(x.video)}
          ${renderWalkthrough(x.walk, fold)}
          ${x.key ? `<div class="keyTag">记忆关键词：${renderRich(x.key)}</div>` : ''}
        </div>
        <div id="questionDiscussionMount" class="qDiscussHost noPrint"></div>
      `;
    }

    // Optional Quick Mistake Reason Panel
    const showMistakeBox =
      pState.shown &&
      !pState.cardMode &&
      (isWrongOutcome(pState.outcome) || pState.outcome === OUTCOMES.REVEALED_ONLY || pState.outcome === OUTCOMES.GUESSED_CORRECT);

    let mistakeHtml = '';
    if (showMistakeBox) {
      const rec = pState.mistakeReason ? getMistakeRecommendation(meta.id, x, pState.mistakeReason) : null;
      mistakeHtml = `
        <div class="mistakeQuickBox noPrint">
          <div class="between" style="margin-bottom:8px">
            <small><b>记录错因（可选）</b></small>
            ${pState.mistakeReason ? `<span class="tag">${esc(MISTAKE_REASONS.find((r) => r.id === pState.mistakeReason)?.label || '')}</span>` : '<small class="muted">不选可直接继续下一题</small>'}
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
                  <input type="text" id="mistakeReflectInput" placeholder="补充一句反思（可选）…" value="${esc(pState.mistakeReflection)}">
                  <button type="button" class="miniBtn" id="btnSaveReflect">保存</button>
                </div>`
              : ''
          }
          ${
            rec
              ? `<div class="mistakeRecBar">
                  <span><b>建议：</b>${esc(rec.detail)}</span>
                  <button type="button" class="miniBtn primary" data-rec-action="${esc(rec.targetAction)}">${esc(rec.cta)}</button>
                </div>`
              : ''
          }
        </div>
      `;
    }

    const notePanelHtml = !pState.cardMode
      ? `<div class="noteBar">
          <label class="noteInlineLabel">
            <span>避坑笔记</span>
            <input type="text" id="practiceNoteInput" placeholder="记一句考前提醒，自动保存并随进度码同步…" value="${esc(note)}">
          </label>
        </div>`
      : '';

    view(
      `
      ${focusSnap.active ? renderFocusBarHtml(focusSnap, pState.session?.taskTitle || '') : ''}
      <div class="practiceTopBar">
        <div class="breadcrumb">
          <button type="button" class="flatBtn compact" id="btnExitPractice">${svgIcon('back')}暂存退出</button>
          <span class="crumbSep" aria-hidden="true">/</span>
          <span class="crumbTitle">${esc(meta.shortName)}</span>
          ${
            pState.paceSec > 0 && !pState.shown
              ? `<span id="paceClock" class="pill pacePill ${pState.paceLeft <= 10 ? 'urgent' : ''}">建议 ${pState.paceLeft}s</span>`
              : ''
          }
        </div>
        <div class="practiceTopTools">
          <button type="button" class="miniBtn mobileSheetTrigger" id="btnOpenMobileSheet">${svgIcon('grid')}答题卡 ${answeredCount}/${pState.queue.length}</button>
          ${
            !pState.cardMode
              ? `<button type="button" class="miniBtn spToggleBtn ${splitActive ? 'on' : ''} ${hasSavedDraft ? 'hasDraftDot' : ''}" id="btnToggleScratchpad" title="在题目旁边展开/收起平板自由答题纸 (Shift+D)" aria-pressed="${splitActive}">${svgIcon(
                  'stylus',
                  false,
                  'ic-xs'
                )}<span>${splitActive ? '收起答题纸' : '答题纸'}</span></button>`
              : ''
          }
          ${!focusSnap.active ? `<button type="button" class="miniBtn" id="btnStartFocusPractice" title="开启专注计时与番茄钟">${svgIcon('clock')}专注计时</button>` : ''}
          ${!pState.cardMode && hasVariantGenerator(meta.id, x.id) ? `<button type="button" class="miniBtn" id="btnPracticeVariant">改数重算</button>` : ''}
          ${!pState.cardMode ? '<button type="button" class="miniBtn" id="btnShareQToGroup" title="将这道题作为错题卡片分享到私密学习群">分享到群</button>' : ''}
          <button type="button" class="miniBtn" id="btnPracticeCheat" title="快捷键 Shift+C">速查表</button>
          ${
            pState.session && (pState.session.ledger.answered > 0 || pState.session.ledger.revealed > 0)
              ? '<button type="button" class="miniBtn" id="btnFinishEarly">本轮小结</button>'
              : ''
          }
        </div>
      </div>

      <div class="practiceWorkarea ${splitActive ? `hasScratchpad ${spPrefs.side === 'left' ? 'isLeftSide' : ''}` : ''}" id="practiceWorkarea" ${
        splitActive ? `style="--sp-split:${Math.round((spPrefs.splitRatio || 0.5) * 100)}%"` : ''
      }>
        <section class="sheet mainpaper">
          <div class="paperProgressTrack" aria-hidden="true">
            <div class="paperProgressFill" style="width:${pState.queue.length ? Math.round(((pState.idx + 1) / pState.queue.length) * 100) : 0}%"></div>
          </div>
          ${body}
          ${explainHtml}
          ${mistakeHtml}
          ${footerBarHtml}
          ${notePanelHtml}
        </section>

        ${
          splitActive
            ? `<div class="spSplitHandle" id="spPracticeHandle" role="separator" aria-orientation="vertical" aria-label="拖动调节题目与答题纸宽度" title="拖动调节宽度，双击复位 50:50"><i></i></div>
               <div class="spMountSlot" id="practiceScratchpadSlot"></div>`
            : `<aside class="practiceAside">
                <div class="sheet sideCard">
                  <div class="bookline">
                    ${renderBookCover(meta.id, 'sm')}
                    <div>
                      <h2>${esc(meta.shortName)}</h2>
                      <span class="subtle">${esc(pState.session?.taskTitle || '专项练习')}</span>
                    </div>
                  </div>
                  <hr class="sideHr">
                  <div class="spread">
                    <h3 style="margin:0">答题卡</h3>
                    <span class="subtle">已答 ${answeredCount} / ${pState.queue.length}</span>
                  </div>
                  <div class="jumpGrid">${renderAnswerSheetGridHtml()}</div>
                  <div class="jumpLegend">
                    <span><i class="jdot right"></i>正确</span>
                    <span><i class="jdot wrong"></i>错误</span>
                    <span><i class="jdot"></i>未答</span>
                  </div>
                  <hr class="sideHr">
                  <button type="button" class="miniLinkBtn" id="btnSideSummary">查看本轮小结 ${svgIcon('next')}</button>
                </div>
                <p class="hotkeyHint"><kbd>A–D</kbd> 选答案 · <kbd>Enter</kbd> 提交<br><kbd>S</kbd> 收藏 · <kbd>Shift+C</kbd> 速查表 · <kbd>Shift+D</kbd> 答题纸</p>
              </aside>`
        }
      </div>
    `,
      top
    );

    if (splitActive) {
      const slot = root.querySelector('#practiceScratchpadSlot');
      const workareaEl = root.querySelector('#practiceWorkarea');
      const handleEl = root.querySelector('#spPracticeHandle');
      const panel = ensureScratchpadPanel();
      if (slot) {
        slot.append(panel.el);
        panel.setQuestion({
          subjectId: meta.id,
          question: x,
          questionLabel: [qLabel(x), x.paperLabel].filter(Boolean).join(' · ')
        });
      }
      if (workareaEl && handleEl) {
        unbindSplitResizer = bindSplitResizer({
          containerEl: workareaEl,
          handleEl,
          side: spPrefs.side,
          onRatioChange: (ratio, committed) => {
            panel.syncSize();
            if (committed) saveScratchpadPrefs({ splitRatio: ratio });
          }
        });
      }
    }

    // Restore reading material scroll position if user toggled or switched sub-question within same passage
    const matBodyEl = root.querySelector('#readingMatBody');
    if (matBodyEl && matScrollTop > 0) matBodyEl.scrollTop = matScrollTop;
    matBodyEl?.addEventListener('scroll', () => {
      matScrollTop = matBodyEl.scrollTop;
    });

    bindBilingualFlip(root);
    bindClozeInteractions(root);

    if (!pState.cardMode) {
      prefetchSubjectQuestionCounts(meta.id);
      if (pState.shown) {
        const qDiscussEl = root.querySelector('#questionDiscussionMount');
        if (qDiscussEl) {
          mountQuestionDiscussion(qDiscussEl, {
            subjectId: meta.id,
            questionId: x.id,
            questionLabel: [qLabel(x), x.t].filter(Boolean).join(' · '),
            onNotify
          });
        }
      }
    }

    if (focusSnap.active) {
      const unsub = bindFocusBarControls(root, {
        subjectId: meta.id,
        taskId: pState.session?.taskId || null,
        onUpdated: () => renderPracticeView(false),
        onExitToSummary: (snap) => ctx.showSessionSummary(snap),
        onNotify
      });
      ctx.setFocusBarUnsub(unsub);
    }

    const markCurrentSlotHintUsed = () => {
      pState.usedHint = true;
      if (pState.session) {
        pState.session.hintUsedSlots = pState.session.hintUsedSlots || {};
        pState.session.hintUsedSlots[`${pState.idx}:${x.id}`] = true;
        saveActiveSession(pState.session);
      }
    };

    root.querySelector('#btnToggleRemHint')?.addEventListener('click', () => {
      pState.remediationHintOpen = !pState.remediationHintOpen;
      if (pState.remediationHintOpen) {
        markCurrentSlotHintUsed();
      }
      renderPracticeView(false);
    });
    root.querySelector('#btnRemVariant')?.addEventListener('click', () => ctx.openVariant(x));
    root.querySelector('#btnRemSibling')?.addEventListener('click', (e) => {
      const sibId = e.currentTarget.dataset.siblingId;
      if (sibId) {
        start([sibId], 0, { taskTitle: `${x.chCode || meta.shortName} · 同知识点迁移测试`, mode: 'transfer' });
      }
    });
    root.querySelector('#btnRemTransfer')?.addEventListener('click', (e) => {
      const sibId = e.currentTarget.dataset.siblingId;
      if (sibId) {
        start([sibId], 0, { taskTitle: `${x.chCode || meta.shortName} · 同知识点迁移测试`, mode: 'transfer' });
      } else {
        ctx.openVariant(x);
      }
    });
    root.querySelector('#btnRemChapterGuide')?.addEventListener('click', () => {
      const idx = ctx.CHAPTERS.findIndex((c) => c.ch === (x.ch ?? 0));
      if (idx >= 0) ctx.chState.ch = idx;
      ctx.chState.lastScrollY = 0;
      go('chapters');
    });
    root.querySelector('#btnRemTryAgain')?.addEventListener('click', () => {
      pState.shown = false;
      pState.draft = [];
      pState.outcome = null;
      pState.result = null;
      pState.lastEventId = null;
      // Preserve hint usage history (do not clear usedHint) and do not auto-open hint without user clicking
      pState.remediationHintOpen = false;
      renderPracticeView(false);
    });
    root.querySelector('#btnRemMarkHelp')?.addEventListener('click', () => {
      if (!isStarred(x.id)) toggleStar(x.id);
      const curNote = getNote(x.id);
      if (!curNote.includes('待求助')) setNote(x.id, curNote ? `${curNote}｜待求助` : '待求助：短订正仍卡住');
      onNotify('已标记 ★ 待求助，不强行死磕');
      move(pState.idx + 1, { skipCurrentOnLeave: false });
    });
    root.querySelector('#btnRemSwitchSub')?.addEventListener('click', () => {
      const scopeId = getPlanScopeId(meta.collegeId, loadUserProfile());
      recordSkippedChoice(scopeId || meta.collegeId || 'global', { dateKey: getLocalDateKey(), subjectId: meta.id });
      location.hash = meta.collegeId ? `#/college/${meta.collegeId}` : '#/';
    });
    root.querySelector('#btnRemStopToday')?.addEventListener('click', () => {
      const scopeId = getPlanScopeId(meta.collegeId, loadUserProfile());
      recordVoluntaryStop(scopeId || meta.collegeId || 'global', { dateKey: getLocalDateKey(), reason: '短订正卡住后主动停在这里' });
      onNotify('今天先停在这里，已保留全部真实记录');
      location.hash = meta.collegeId ? `#/college/${meta.collegeId}` : '#/';
    });
    root.querySelector('#btnToggleMat')?.addEventListener('click', () => {
      matCollapsed = !matCollapsed;
      renderPracticeView(false);
    });
    root.querySelector('#btnExitPractice')?.addEventListener('click', () => {
      if (typeof ctx.exitPractice === 'function') {
        ctx.exitPractice({ notifyUser: true });
      } else {
        onNotify('学习进度与草稿已自动保存，下次可一键继续');
        go(ctx.getTab(), { restoreScroll: true });
      }
    });
    root.querySelector('#btnFinishEarly')?.addEventListener('click', () => ctx.showSessionSummary());
    root.querySelector('#btnSideSummary')?.addEventListener('click', () => ctx.showSessionSummary());
    root.querySelector('#btnOpenMobileSheet')?.addEventListener('click', openMobileAnswerSheetModal);
    root.querySelector('#btnToggleScratchpad')?.addEventListener('click', toggleScratchpad);
    root.querySelector('#btnOpenScratchpadInline')?.addEventListener('click', () =>
      setScratchpadOpen(true, { persistUserChoice: true })
    );
    root.querySelector('#btnStartFocusPractice')?.addEventListener('click', () => {
      openFocusConfigModal({
        subjectId: meta.id,
        taskId: pState.session?.taskId || null,
        onStarted: () => renderPracticeView(false),
        onNotify
      });
    });
    root.querySelector('#btnPracticeVariant')?.addEventListener('click', () => ctx.openVariant(x));
    root.querySelector('#btnShareQToGroup')?.addEventListener('click', () => {
      const reasonLabel = pState.mistakeReason
        ? MISTAKE_REASONS.find((r) => r.id === pState.mistakeReason)?.label || ''
        : getQuestionMistake(meta.id, x.id)?.reasonLabel || '';
      openShareToGroupModal({
        mode: 'question',
        subjectId: meta.id,
        subjectName: meta.shortName || meta.name,
        question: {
          questionId: x.id,
          questionLabel: qLabel(x),
          questionType: x.t || '',
          questionPreview: String(x.q || '').replace(/\s+/g, ' ').trim(),
          reason: reasonLabel,
          note: getNote(x.id) || ''
        },
        onNotify,
        onOpenGroups: () => {
          location.hash = '#/groups';
        }
      });
    });
    root.querySelector('#btnPracticeCheat')?.addEventListener('click', () => ctx.openCheatsheet());
    root.querySelector('#btnJumpChapterGuide')?.addEventListener('click', () => {
      const chIdx = ctx.CHAPTERS.findIndex((c) => c.ch === (x.ch ?? 0));
      if (chIdx >= 0) ctx.chState.ch = chIdx;
      ctx.chState.lastScrollY = 0;
      go('chapters');
    });
    root.querySelector('#btnPracticeStar')?.addEventListener('click', () => {
      toggleStar(x.id);
      renderPracticeView(false);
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
      markCurrentSlotHintUsed();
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
    root.querySelector('#btnDirectReveal')?.addEventListener('click', reveal);
    root.querySelector('#btnMarkBad')?.addEventListener('click', () => selfMark(false));
    root.querySelector('#btnMarkGood')?.addEventListener('click', () => selfMark(true));
    root.querySelector('#btnMarkGuessed')?.addEventListener('click', () => reclassifyOutcome(OUTCOMES.GUESSED_CORRECT));
    root.querySelector('#btnPaperOk')?.addEventListener('click', () => reclassifyOutcome(OUTCOMES.PAPER_SELF_CORRECT));
    root.querySelector('#btnPaperBad')?.addEventListener('click', () => reclassifyOutcome(OUTCOMES.PAPER_SELF_WRONG));
    root.querySelector('#btnFlipMark')?.addEventListener('click', flipMark);
    root.querySelector('#btnPrevQ')?.addEventListener('click', () => move(pState.idx - 1, { skipCurrentOnLeave: false }));
    root.querySelectorAll('[data-next-q]').forEach((b) => b.addEventListener('click', () => move(pState.idx + 1)));
    root.querySelectorAll('[data-jump-q]').forEach((b) => {
      b.addEventListener('click', () => move(Number(b.dataset.jumpQ), { skipCurrentOnLeave: false }));
    });
    root.querySelectorAll('[data-opt]').forEach((b) => {
      b.addEventListener('click', () => {
        if (b.getAttribute('aria-disabled') === 'true') return;
        toggleOpt(b.dataset.opt);
      });
    });
    root.querySelectorAll('[data-fill-idx]').forEach((inp) => {
      inp.addEventListener('input', () => {
        pState.draft[Number(inp.dataset.fillIdx)] = inp.value;
        persistDraft();
        const submitBtn = root.querySelector('#btnReveal');
        if (submitBtn && !pState.shown) {
          submitBtn.disabled = !isAnswered(x, pState.draft);
        }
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
        const idx = ctx.CHAPTERS.findIndex((c) => c.ch === (x.ch ?? 0));
        if (idx >= 0) ctx.chState.ch = idx;
        ctx.chState.lastScrollY = 0;
        go('chapters');
      } else if (act === 'special') go('special');
      else if (act === 'chapter_drill') {
        const sameCh = byCh(x.ch ?? 0).filter((q) => q.id !== x.id);
        if (sameCh.length) start(ids(sameCh).slice(0, 8), 0, { taskTitle: `${x.chCode} 同类巩固` });
        else go('errors');
      }
    });
  }

  return { toggleOpt, reveal, selfMark, flipMark, renderPracticeView, toggleScratchpad, cleanupScratchpad };
}
