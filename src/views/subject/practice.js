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
import { getActiveRenderedSkin, updateLivingSkinAtmosphere } from '../../core/skinsAndTitles.js';
import { playSkinSfx } from '../../core/skinSoundscape.js';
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
  isAnalogSubject,
  saveScratchpadPrefs,
  shouldAutoOpenScratchpad,
  hasSavedScratchpadSync,
  getSavedScratchpadStrokeCountSync
} from '../../core/scratchpadStore.js';
import { createScratchpadPanel, bindSplitResizer } from '../scratchpadPanel.js';
import {
  isEnglishSubject,
  enableClickableEnglishWords,
  wrapRevealedEnglishElement,
  closeWordPopover
} from '../wordPopover.js';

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

  function flushScratchpad() {
    return scratchpadPanel?.flushSave?.();
  }

  function ensureScratchpadPanel() {
    if (scratchpadPanel) return scratchpadPanel;
    scratchpadPanel = createScratchpadPanel({
      subjectId: meta.id,
      subjectName: meta.shortName || meta.name,
      onNotify,
      onClose: () => setScratchpadOpen(false),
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

  function setScratchpadOpen(nextOpen) {
    scratchpadOpen = Boolean(nextOpen);
    if (!scratchpadOpen) {
      scratchpadPanel?.flushSave();
      scratchpadPanel?.setFullscreen(false);
    }
    renderPracticeView(false);
  }

  function canUseReciteMode() {
    return !pState.isRetention && !pState.isRemediation;
  }

  function isReciteActive() {
    return Boolean(pState.reciteMode && canUseReciteMode());
  }

  function peekReciteAnswer() {
    if (!isReciteActive() || !pState.reciteMask || pState.recitePeeked) return;
    pState.recitePeeked = true;
    renderPracticeView(false);
  }

  function toggleReciteMask() {
    if (!isReciteActive()) return;
    pState.reciteMask = !pState.reciteMask;
    pState.recitePeeked = false;
    renderPracticeView(false);
  }

  function normalizeTextForDupCheck(str) {
    return String(str || '').replace(/[\s，。、；：！？,.;:!?【】（）()「」""'']/g, '');
  }

  function shouldShowKeyTag(item, explainDisplayed) {
    if (!item?.key || !String(item.key).trim()) return false;
    if (!explainDisplayed || !item.ans) return true;
    const normKey = normalizeTextForDupCheck(item.key);
    if (!normKey) return false;
    const normAns = normalizeTextForDupCheck(item.ans);
    return !normAns.includes(normKey);
  }

  function isLongChoiceList(options = []) {
    return options.some((o) => {
      const s = String(o || '');
      return s.length > 22 || /[\n`]|\\frac|\\sum|\\int|\$\$/.test(s);
    });
  }

  function renderReciteJudgeBadgeHtml(item) {
    const isTrue = item?.a?.[0] === '对';
    return `<span class="reciteJudgeBadge ${isTrue ? 'isTrue' : 'isFalse'}">${
      isTrue ? `${svgIcon('check', false, 'ic-xs')}<span>正确（对）</span>` : `${svgIcon('close', false, 'ic-xs')}<span>错误（错）</span>`
    }</span>`;
  }

  function renderReciteFillStemHtml(stemText, item) {
    const answers = Array.isArray(item?.a) ? item.a : [];
    const raw = String(stemText || '');
    if (!answers.length || !raw || raw.includes('@@RECITEBLANK')) {
      return { html: renderRich(raw, item?.img), inlineFilled: false };
    }

    // Protect fenced code, math blocks, inline math & inline code before scanning blanks
    const stashed = [];
    const hold = (m) => {
      const idx = stashed.length;
      stashed.push(m);
      return `@@RECITEHOLD${idx}@@`;
    };
    const shielded = raw
      .replace(/```[\s\S]*?```/g, hold)
      .replace(/\$\$[\s\S]+?\$\$/g, hold)
      .replace(/(?<!\\)\$(?!\s)([^$\n]+?)(?<!\s)\$/g, hold)
      .replace(/`[^`\n]+`/g, hold);

    const blanks = shielded.match(/(?:_{2,}|＿{2,})/g) || [];
    if (blanks.length !== answers.length) {
      return { html: renderRich(raw, item?.img), inlineFilled: false };
    }

    let blankCursor = 0;
    const withSentinels = shielded
      .replace(/(?:_{2,}|＿{2,})/g, () => `@@RECITEBLANK${blankCursor++}@@`)
      .replace(/@@RECITEHOLD(\d+)@@/g, (_, idx) => stashed[Number(idx)]);

    let rendered = renderRich(withSentinels, item?.img);
    for (let i = 0; i < answers.length; i++) {
      const pillHtml = `<mark class="reciteInlineBlank" data-blank-idx="${i + 1}"><span class="reciteBlankText">${renderRich(
        answers[i],
        item?.img
      )}</span></mark>`;
      rendered = rendered.replace(`@@RECITEBLANK${i}@@`, () => pillHtml);
    }
    return { html: rendered, inlineFilled: true };
  }

  function setReciteMode(nextRecite, { silent = false } = {}) {
    const next = Boolean(nextRecite);
    if (next && !canUseReciteMode()) {
      onNotify('闭卷复测与短订正模式不支持切换背诵模式');
      return;
    }
    if (Boolean(pState.reciteMode) === next) return;

    pState.reciteMode = next;
    pState.recitePeeked = false;
    const pageSize = ctx.RECITE_PAGE_SIZE || 30;
    pState.recitePage = Math.floor(pState.idx / pageSize) + 1;

    if (pState.session) {
      pState.session.reciteMode = next;
      pState.session.reciteLayout = pState.reciteLayout;
      if (next) {
        ctx.stopTimer?.();
        const curId = pState.queue[pState.idx];
        if (curId) ctx.markRecitedIds?.([curId]);
        if (pState.reciteLayout === 'all') scratchpadOpen = false;
      } else {
        ctx.startPaceCountdown?.();
      }
      saveActiveSession(pState.session);
    }

    if (!silent) {
      onNotify(next ? '已开启背诵模式：统一直接显示答案与解析（不计入正确率）' : '已切回做题模式');
    }
    renderPracticeView(next && pState.reciteLayout === 'all');
  }

  function setReciteLayout(nextLayout) {
    const safe = nextLayout === 'all' ? 'all' : 'single';
    if (pState.reciteLayout === safe) return;
    pState.reciteLayout = safe;
    pState.recitePeeked = false;
    ctx.savePreferredReciteLayout?.(safe);
    const pageSize = ctx.RECITE_PAGE_SIZE || 30;
    pState.recitePage = Math.floor(pState.idx / pageSize) + 1;
    pState.reciteShowAll = false;
    if (safe === 'all') {
      scratchpadOpen = false;
    }
    if (pState.session) {
      pState.session.reciteLayout = safe;
      saveActiveSession(pState.session);
    }
    renderPracticeView(true);
    if (safe === 'all') {
      root.querySelector('.reciteListCard.isCurrent')?.scrollIntoView?.({ block: 'nearest' });
    }
  }

  function toggleScratchpad() {
    if (pState.cardMode || (isReciteActive() && pState.reciteLayout === 'all')) return;
    setScratchpadOpen(!scratchpadOpen);
  }

  function persistDraft() {
    if (pState.session) {
      pState.session.draft = [...pState.draft];
      saveActiveSession(pState.session);
    }
  }

  function toggleOpt(k) {
    if (pState.shown || isReciteActive()) return;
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
    if (pState.shown || isReciteActive()) return;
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
        if (right) {
          pState.correctCombo = (pState.correctCombo || 0) + 1;
          playSkinSfx('correct', getActiveRenderedSkin());
          updateLivingSkinAtmosphere({ comboCount: pState.correctCombo });
        } else {
          pState.correctCombo = 0;
          updateLivingSkinAtmosphere({ comboCount: 0 });
        }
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
    scrollToSolution();
  }

  function scrollToSolution() {
    const pair = root.querySelector('.qaCompare');
    const target = pair && getComputedStyle(pair).display === 'grid' ? pair : root.querySelector('#answerBox');
    target?.scrollIntoView({ block: 'start', behavior: 'smooth' });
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
    if (slot && slot.shown) {
      if (slot.outcome === OUTCOMES.REVEALED_ONLY) return 'revealed';
      if (slot.result === true) return 'right';
      if (slot.result === false) return 'wrong';
    }
    if (itemId && Array.isArray(pState.session?.recitedIds) && pState.session.recitedIds.includes(itemId)) {
      return 'recited';
    }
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

  function countRecitedItems() {
    const set = new Set(Array.isArray(pState.session?.recitedIds) ? pState.session.recitedIds : []);
    let n = 0;
    for (let j = 0; j < pState.queue.length; j++) {
      if (set.has(pState.queue[j])) n++;
    }
    return n;
  }

  function renderAnswerSheetGridHtml() {
    return pState.queue
      .map((_, j) => {
        const st = getSlotOutcome(j);
        const cls =
          st === 'right'
            ? 'right'
            : st === 'wrong'
              ? 'wrong'
              : st === 'revealed'
                ? 'seen'
                : st === 'recited'
                  ? 'recited'
                  : '';
        const statusLabel =
          st === 'right'
            ? '正确'
            : st === 'wrong'
              ? '错误'
              : st === 'revealed'
                ? '已看答案'
                : st === 'recited'
                  ? '已背览'
                  : '未答';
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
    const recitedN = countRecitedItems();
    const isRecite = isReciteActive();

    dlg.innerHTML = `
      <div class="between" style="margin-bottom:12px">
        <div>
          <h2 style="margin:0;font-size:19px">${isRecite ? '题目导航' : '答题卡'}</h2>
          <small class="muted">${
            isRecite
              ? `已背览 ${recitedN} / ${pState.queue.length} 题${answeredN > 0 ? ` · 已答 ${answeredN} 题` : ''}`
              : `已答 ${answeredN} / ${pState.queue.length} 题`
          }</small>
        </div>
        <button type="button" class="iconBtn" id="masCloseBtn" aria-label="关闭">${svgIcon('close')}</button>
      </div>
      <div class="jumpGrid">${renderAnswerSheetGridHtml()}</div>
      <div class="jumpLegend" style="margin-top:12px">
        ${isRecite ? '<span><i class="jdot recited"></i>已背览</span>' : ''}
        <span><i class="jdot right"></i>正确</span>
        <span><i class="jdot wrong"></i>错误</span>
        <span><i class="jdot"></i>${isRecite ? '未读' : '未答'}</span>
      </div>
      <div class="row" style="margin-top:18px;justify-content:space-between">
        <button type="button" class="secondaryBtn" id="masSummaryBtn">${isRecite && answeredN === 0 ? '完成背诵' : '本轮小结'}</button>
        <button type="button" class="primary" id="masDoneBtn">${isRecite ? '继续背诵' : '继续作答'}</button>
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

  function renderReciteAllCardHtml(item, seqNum, origIdx, { sameMatAsPrev = false } = {}) {
    const isCard = !get(item.id);
    const isCurrent = origIdx === pState.idx;
    const isMasked = Boolean(pState.reciteMask);
    if (isCard) {
      return `
        <article class="reciteListCard ${isCurrent ? 'isCurrent' : ''} ${isMasked ? 'isMasked' : ''}" data-recite-idx="${origIdx}">
          <div class="reciteListHead">
            <div class="row" style="gap:8px;flex-wrap:wrap">
              <span class="tag">速记闪卡</span>
              <b class="qIdxNum">第 ${seqNum} 张</b>
              <span class="subtle">${esc(item.cat || '高频考点')}</span>
            </div>
            <div class="row noPrint" style="gap:6px">
              <button type="button" class="miniBtn" data-recite-jump="${origIdx}">逐题看</button>
              <button type="button" class="miniBtn" data-recite-quiz="${origIdx}">翻卡自测</button>
            </div>
          </div>
          <div class="reciteListStem">${renderRich(item.ask)}</div>
          <div class="reciteListAnsPanel">
            <div class="reciteStdAnsLine"><b>记忆答案：</b><span>${renderRich(item.back)}</span></div>
            ${!pState.reciteCompact && item.tip ? `<div class="hint" style="margin:8px 0 0">${renderRich(item.tip)}</div>` : ''}
          </div>
          ${isMasked ? '<button type="button" class="miniBtn reciteMaskRevealBtn noPrint" data-recite-peek="1">点击揭晓本题答案</button>' : ''}
        </article>
      `;
    }

    const mode = getMode(item);
    const starred = isStarred(item.id);
    const note = getNote(item.id);
    const ansLabel = formatCorrectAnswer(item);
    const alsoFromList = Array.isArray(item.alsoFrom) ? item.alsoFrom.filter(Boolean) : [];
    const sourceText = [qLabel(item), item.paperLabel, ...alsoFromList.map((s) => `另见 ${s}`)]
      .filter(Boolean)
      .join(' · ');
    const curMat = String(item.mat || '');
    const stem = questionStem(item);
    const isChoice = (mode === 'single' || mode === 'multi') && Array.isArray(item.o) && item.o.length > 0;
    const longOpt = isChoice && isLongChoiceList(item.o);

    const fillStemRes = mode === 'fill' ? renderReciteFillStemHtml(stem, item) : { html: renderRich(stem, item.img), inlineFilled: false };

    let bodyCtrlHtml = '';
    if (isChoice) {
      bodyCtrlHtml = `<div class="optList ${longOpt ? 'singleCol' : ''}">${item.o
        .map((o, j) => {
          const L = 'ABCDEFGH'[j];
          const hit = (item.a || []).includes(L);
          return `<div class="optItem ${hit ? 'ansHit' : ''}"><b>${L}.</b><span>${renderRich(o, item.img)}</span>${
            hit ? `<span class="reciteOptCheck" aria-label="正确答案">${svgIcon('check', false, 'ic-xs')}</span>` : ''
          }</div>`;
        })
        .join('')}</div>`;
    } else if (mode === 'fill' && !fillStemRes.inlineFilled) {
      bodyCtrlHtml = `
        <div class="reciteFillGrid isInline">
          ${(item.a || [])
            .map(
              (val, i) => `
              <div class="reciteFillItem">
                <span class="reciteFillIdx">第 ${i + 1} 空</span>
                <strong class="reciteFillVal"><span class="reciteBlankText">${renderRich(val, item.img)}</span></strong>
              </div>`
            )
            .join('')}
        </div>`;
    }

    const showExplainBody = !pState.reciteCompact || mode === 'subjective';
    const explainBodyHtml =
      showExplainBody && item.ans
        ? formatStructuredExplanation(item.ans, renderRich, item.img, { expandDetails: true })
        : '';
    const showKeyTag = shouldShowKeyTag(item, Boolean(explainBodyHtml));

    let stdAnsLineHtml = '';
    if (mode === 'judge') {
      stdAnsLineHtml = `<div class="reciteStdAnsLine"><b>标准答案：</b>${renderReciteJudgeBadgeHtml(item)}${
        item.jNote ? ` <span class="pill warn">${esc(item.jNote)}</span>` : ''
      }</div>`;
    } else if (mode === 'fill') {
      // Fill answers are already displayed inline in stem or in reciteFillGrid — never duplicate them!
      if (item.any || item.jNote) {
        stdAnsLineHtml = `<div class="reciteStdAnsLine">${
          item.any ? '<span class="subtleTag">各空可乱序</span>' : ''
        }${item.jNote ? ` <span class="pill warn">${esc(item.jNote)}</span>` : ''}</div>`;
      }
    } else if (ansLabel) {
      stdAnsLineHtml = `<div class="reciteStdAnsLine"><b>标准答案：</b><span>${renderRich(ansLabel)}</span>${
        item.jNote ? ` <span class="pill warn">${esc(item.jNote)}</span>` : ''
      }</div>`;
    } else if (mode === 'subjective') {
      stdAnsLineHtml = `<div class="reciteStdAnsLine"><b>参考答案与解析</b></div>`;
    }

    const videoHtml = !pState.reciteCompact ? renderVideoBannerHtml(item.video) : '';
    const walkHtml = !pState.reciteCompact ? renderWalkthrough(item.walk, fold, true) : '';
    const keyHtml = showKeyTag ? `<div class="keyTag">记忆关键词：${renderRich(item.key)}</div>` : '';
    const hasAnsPanelContent = Boolean(stdAnsLineHtml || explainBodyHtml || videoHtml || walkHtml || keyHtml);

    let matBlockHtml = '';
    if (curMat) {
      if (sameMatAsPrev) {
        matBlockHtml = `<details class="reciteMatSame"><summary>${svgIcon('file', false, 'ic-xs')}<span>同上阅读材料 / 原文（点击展开查看）</span></summary><div class="matBox" style="margin-top:8px">${renderRich(
          curMat,
          item.img
        )}</div></details>`;
      } else if (curMat.length > 280) {
        matBlockHtml = `<details class="reciteMatFold" ${pState.reciteCompact ? '' : 'open'}><summary>阅读材料 / 原文</summary><div class="matBox" style="margin-top:8px">${renderRich(
          curMat,
          item.img
        )}</div></details>`;
      } else {
        matBlockHtml = `<div class="matBox"><b>【材料 / 原文】</b>\n${renderRich(curMat, item.img)}</div>`;
      }
    }

    return `
      <article class="reciteListCard ${item.ex ? 'isEx' : ''} ${starred ? 'isStarred' : ''} ${
        isCurrent ? 'isCurrent' : ''
      } ${isMasked ? 'isMasked' : ''}" data-recite-idx="${origIdx}">
        <div class="reciteListHead">
          <div class="row" style="gap:7px;flex-wrap:wrap">
            <span class="tag">${esc(item.t)}</span>
            <b class="qIdxNum">第 ${seqNum} 题</b>
            <span class="subtle qSourceMeta">${esc(sourceText)}</span>
            ${item.ex ? `<span class="pill gold">${esc(item.ex)}</span>` : ''}
            ${item.warn ? '<span class="pill warn">勘误提示</span>' : ''}
          </div>
          <div class="row noPrint" style="gap:6px">
            <button type="button" class="miniBtn starBtn ${starred ? 'starred' : ''}" data-recite-star="${esc(
              item.id
            )}" title="${starred ? '取消收藏' : '收藏本题'}">${starred ? '★ 已收藏' : '☆ 收藏'}</button>
            <button type="button" class="miniBtn" data-recite-jump="${origIdx}">逐题看</button>
            <button type="button" class="miniBtn" data-recite-quiz="${origIdx}">做这题</button>
          </div>
        </div>
        ${matBlockHtml}
        <div class="reciteListStem">${fillStemRes.html}</div>
        ${renderImageGallery(item.img, `${curMat} ${item.q || ''}`)}
        ${bodyCtrlHtml}
        ${item.warn ? `<div class="warn" style="margin:8px 0"><b>勘误提醒：</b>${renderRich(item.warn)}</div>` : ''}
        ${note ? `<div class="personalNotePill">📝 我的避坑笔记：${esc(note)}</div>` : ''}
        ${
          hasAnsPanelContent
            ? `<div class="reciteListAnsPanel">
                ${stdAnsLineHtml}
                ${explainBodyHtml}
                ${videoHtml}
                ${walkHtml}
                ${keyHtml}
              </div>`
            : ''
        }
        ${isMasked ? '<button type="button" class="miniBtn reciteMaskRevealBtn noPrint" data-recite-peek="1">点击揭晓本题答案</button>' : ''}
      </article>
    `;
  }

  function renderPracticeView(top = true) {
    closeWordPopover();
    const x = byId(pState.queue[pState.idx]);
    if (!x) return;

    const canRecite = canUseReciteMode();
    const isRecite = isReciteActive();
    const isReciteAll = isRecite && pState.reciteLayout === 'all';
    const answerVisible = Boolean(pState.shown || isRecite);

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

    if (pState.cardMode || isReciteAll) {
      scratchpadOpen = false;
    } else if (pState.openScratchpadRequested) {
      pState.openScratchpadRequested = false;
      scratchpadOpen = true;
      lastScratchpadDecidedKey = qScratchKey;
    } else if (qScratchKey !== lastScratchpadDecidedKey) {
      lastScratchpadDecidedKey = qScratchKey;
      scratchpadOpen = isRecite
        ? false
        : shouldAutoOpenScratchpad({
            subjectId: meta.id,
            question: x,
            prefs: spPrefs,
            hasExistingNote: hasSavedDraft
          });
    }

    const splitActive = Boolean(scratchpadOpen && !pState.cardMode && !isReciteAll);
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

    if (isRecite && !isReciteAll && pState.queue[pState.idx]) {
      ctx.markRecitedIds?.([pState.queue[pState.idx]]);
    }

    // Build unified all-questions recite list when in full-list recite layout
    let reciteAllHtml = '';
    let reciteAllTotalPages = 1;
    let reciteAllFilteredEntries = [];
    let recitePageSize = ctx.RECITE_PAGE_SIZE || 30;
    if (isReciteAll) {
      const allEntries = pState.queue
        .map((id, origIdx) => ({ id, origIdx, item: byId(id) }))
        .filter((e) => Boolean(e.item));
      const starredInQueueCount = allEntries.filter((e) => !get(e.id) ? false : isStarred(e.id)).length;
      reciteAllFilteredEntries = pState.reciteOnlyStarred
        ? allEntries.filter((e) => get(e.id) && isStarred(e.id))
        : allEntries;
      const filteredEntries = reciteAllFilteredEntries;
      const pageSize = recitePageSize;
      const canShowAll = filteredEntries.length > pageSize && filteredEntries.length <= 100;
      const showAll = Boolean(pState.reciteShowAll && filteredEntries.length <= 100);
      reciteAllTotalPages = showAll ? 1 : Math.max(1, Math.ceil(filteredEntries.length / pageSize));
      if (pState.recitePage > reciteAllTotalPages) pState.recitePage = reciteAllTotalPages;
      if (pState.recitePage < 1) pState.recitePage = 1;
      const visibleEntries = showAll
        ? filteredEntries
        : filteredEntries.slice((pState.recitePage - 1) * pageSize, pState.recitePage * pageSize);

      if (visibleEntries.length) {
        ctx.markRecitedIds?.(visibleEntries.map((e) => e.id));
      }

      let prevMatText = '';
      const cardsMarkup = visibleEntries.length
        ? visibleEntries
            .map((e) => {
              const curEntryMat = String(e.item?.mat || '');
              const sameMatAsPrev = Boolean(curEntryMat && curEntryMat === prevMatText);
              prevMatText = curEntryMat;
              return renderReciteAllCardHtml(e.item, e.origIdx + 1, e.origIdx, { sameMatAsPrev });
            })
            .join('')
        : `<div class="emptySheetState" style="padding:28px 12px">
            <h3>当前筛选下暂无题目</h3>
            <p class="muted">可以关闭「仅看收藏」查看本组全部题目。</p>
            <button type="button" class="miniBtn primary" id="btnReciteResetFilter">显示全部题目</button>
          </div>`;

      const pageOptionsHtml =
        reciteAllTotalPages > 1
          ? Array.from({ length: reciteAllTotalPages }, (_, idx) => {
              const p = idx + 1;
              const startNum = idx * pageSize + 1;
              const endNum = Math.min(filteredEntries.length, (idx + 1) * pageSize);
              return `<option value="${p}" ${p === pState.recitePage ? 'selected' : ''}>第 ${p} / ${reciteAllTotalPages} 页（${startNum}–${endNum} 题）</option>`;
            }).join('')
          : '';

      const pagerMarkup =
        reciteAllTotalPages > 1
          ? `<div class="pager noPrint">
              <button type="button" class="secondaryBtn" id="btnRecitePrevPage" ${
                pState.recitePage <= 1 ? 'disabled' : ''
              }>${svgIcon('back')}上一页</button>
              <select id="selRecitePage" class="recitePageSelect" aria-label="快速跳转页码">${pageOptionsHtml}</select>
              <button type="button" class="secondaryBtn" id="btnReciteNextPage" ${
                pState.recitePage >= reciteAllTotalPages ? 'disabled' : ''
              }>下一页${svgIcon('next')}</button>
            </div>`
          : '';

      reciteAllHtml = `
        <div class="reciteAllControls noPrint">
          <div class="reciteAllSummary">
            <b>共 ${filteredEntries.length} 题</b>
            <span class="subtle">${
              pState.reciteMask
                ? '已开启遮答案默背（点击单题揭晓）'
                : pState.reciteOnlyStarred
                  ? '仅显示本组已收藏题目'
                  : '已统一给出全部参考答案与解析'
            }</span>
          </div>
          <div class="row" style="gap:7px;flex-wrap:wrap">
            <button type="button" class="miniBtn ${pState.reciteMask ? 'on' : ''}" id="btnReciteMask" aria-pressed="${Boolean(
              pState.reciteMask
            )}" title="临时遮住答案默背检验，点击单题揭晓（不影响统计）">
              ${svgIcon(pState.reciteMask ? 'eyeOff' : 'eye', false, 'ic-xs')}${pState.reciteMask ? '✓ 遮答案默背中' : '遮答案默背'}
            </button>
            <button type="button" class="miniBtn ${pState.reciteCompact ? 'on' : ''}" id="btnReciteCompact" title="隐藏客观题详细解析，仅保留题目、高亮答案与记忆关键词">
              ${pState.reciteCompact ? '✓ 极速仅看答案' : '极速仅看答案'}
            </button>
            ${
              starredInQueueCount > 0 || pState.reciteOnlyStarred
                ? `<button type="button" class="miniBtn ${pState.reciteOnlyStarred ? 'on' : ''}" id="btnReciteOnlyStarred">★ 仅看收藏 (${starredInQueueCount})</button>`
                : ''
            }
            ${
              canShowAll
                ? `<button type="button" class="miniBtn ${showAll ? 'on' : ''}" id="btnReciteShowAll">${
                    showAll ? '恢复分页浏览' : `展开全部 ${filteredEntries.length} 题`
                  }</button>`
                : ''
            }
            <button type="button" class="miniBtn" id="btnRecitePrint">${svgIcon('printer', false, 'ic-xs')}打印背诵卷</button>
          </div>
        </div>
        <div class="reciteAllList ${pState.reciteCompact ? 'isCompact' : ''}" id="reciteAllList">
          ${cardsMarkup}
        </div>
        ${pagerMarkup}
        <div class="practiceFoot reciteFoot noPrint" style="margin-top:20px">
          <button type="button" class="secondaryBtn" id="btnReciteAllToQuiz">${svgIcon('pencil', false, 'ic-xs')}切回做题自测本组题</button>
          <button type="button" class="primary" id="btnReciteAllFinish">${
            answeredCount > 0 ? '查看本轮小结' : '完成本轮背诵'
          } ${svgIcon('next')}</button>
        </div>
      `;
    }

    const recitedCount = countRecitedItems();
    const isSingleReciteMasked = Boolean(isRecite && !isReciteAll && pState.reciteMask && !pState.recitePeeked);
    const singleShowAnswer = Boolean(pState.shown || (isRecite && !isSingleReciteMasked));
    let singleInlineFilled = false;

    let body = '';

    if (isReciteAll) {
      body = '';
    } else if (pState.cardMode) {
      body = `
        <div class="qmeta">
          <span class="tag">速记闪卡</span>
          <b>第 ${pState.idx + 1} 张 <span class="qIdxTotal">/ ${pState.queue.length}</span></b>
          <span class="subtle">${esc(x.cat || '高频考点')}</span>
        </div>
        <div class="flashCard">
          <div class="qtext" style="margin:0">${renderRich(x.ask)}</div>
          ${
            singleShowAnswer
              ? `<div class="flashBack"><b>记忆答案：</b>\n${renderRich(x.back)}</div>${
                  x.tip ? `<div class="hint">${renderRich(x.tip)}</div>` : ''
                }`
              : isSingleReciteMasked
                ? `<div class="recitePeekPrompt">
                    <button type="button" class="secondaryBtn" id="btnRecitePeek">${svgIcon('eye', false, 'ic-xs')}点击或按 Space 揭晓答案</button>
                  </div>`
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
      const singleFillRes =
        isRecite && mode === 'fill'
          ? renderReciteFillStemHtml(stem, x)
          : { html: renderRich(stem, x.img), inlineFilled: false };
      singleInlineFilled = singleFillRes.inlineFilled;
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
          (isMulti && isRecite
            ? `<div class="multiHint">${svgIcon('layers', false, 'ic-xs')}<span>${
                isSingleReciteMasked
                  ? `多选题 · 先在心里选出正确项，点击下方揭晓（共 ${(x.a || []).length} 项）`
                  : `多选题 · 共 ${(x.a || []).length} 个正确选项（已高亮标出）`
              }</span></div>`
            : isMulti && !pState.shown
              ? `<div class="multiHint">${svgIcon('layers', false, 'ic-xs')}<span>多选题 · 可选择多个选项，全部选对得分</span></div>`
              : '') +
          `<div class="optionsStack">${x.o
            .map((o, j) => {
              const k = 'ABCDEFGH'[j];
              const sel = !isRecite && pState.draft.includes(k);
              const isRight = (x.a || []).includes(k);
              let cls = sel ? 'sel' : '';
              let statusBadge = '';
              if (isRecite) {
                if (!isSingleReciteMasked) {
                  if (isRight) {
                    cls = 'pass';
                    statusBadge = `<span class="optStatus pass">${svgIcon('checkCircle', false, 'ic-sm')}<span>正确答案</span></span>`;
                  } else {
                    cls = 'isOther';
                  }
                }
              } else if (pState.shown) {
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
                    sel || (singleShowAnswer && isRight) ? svgIcon('check', false, 'ic-xs') : ''
                  }</span>`
                : '';
              const className = ['pick', cls, isMulti ? 'isMulti' : ''].filter(Boolean).join(' ');
              return `<button type="button" class="${className}" ${answerVisible ? 'aria-disabled="true"' : ''} aria-pressed="${sel}" data-opt="${k}">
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
            const sel = !isRecite && pState.draft[0] === v;
            const isRight = x.a[0] === v;
            let cls = sel ? 'sel' : '';
            let statusBadge = '';
            if (isRecite) {
              if (!isSingleReciteMasked) {
                if (isRight) {
                  cls = 'pass';
                  statusBadge = `<span class="optStatus pass">${svgIcon('checkCircle', false, 'ic-sm')}<span>正确答案</span></span>`;
                } else {
                  cls = 'isOther';
                }
              }
            } else if (pState.shown) {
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
            return `<button type="button" class="pick isJudge ${cls}" ${answerVisible ? 'aria-disabled="true"' : ''} aria-pressed="${sel}" data-opt="${v}">
              <span class="letter">${v === '对' ? svgIcon('check', false, 'ic-sm') : svgIcon('close', false, 'ic-sm')}</span>
              <span class="choice">${v === '对' ? '正确（对）' : '错误（错）'}</span>
              ${statusBadge}
            </button>`;
          })
          .join('')}</div>`;
      } else if (mode === 'fill') {
        if (isRecite) {
          ctrl = singleInlineFilled
            ? x.any
              ? '<div class="multiHint">各空答案已直接回填高亮（本题各空可乱序）</div>'
              : ''
            : `
            <div class="reciteFillList ${isSingleReciteMasked ? 'isMasked' : ''}" aria-label="参考填空答案">
              <div class="reciteFillHead">
                <span class="reciteFillTag">${svgIcon('checkCircle', false, 'ic-xs')}<span>参考填空答案</span></span>
                ${x.any ? '<span class="subtleTag">各空可乱序</span>' : ''}
              </div>
              <div class="reciteFillGrid">
                ${(x.a || [])
                  .map(
                    (ansVal, i) => `
                    <div class="reciteFillItem">
                      <span class="reciteFillIdx">第 ${i + 1} 空</span>
                      <strong class="reciteFillVal"><span class="reciteBlankText">${renderRich(ansVal, x.img)}</span></strong>
                    </div>`
                  )
                  .join('')}
              </div>
            </div>`;
        } else {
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
        }
      } else if (!isRecite) {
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
        <div class="qtext ${isSingleReciteMasked ? 'isReciteMasked' : ''}">${singleFillRes.html}</div>
        ${renderImageGallery(x.img, `${curMat} ${x.q || ''}`)}
        ${ctrl}
        ${
          isSingleReciteMasked
            ? `<div class="recitePeekPrompt">
                <button type="button" class="secondaryBtn" id="btnRecitePeek">${svgIcon('eye', false, 'ic-xs')}点击或按 Space 揭晓本题答案与解析</button>
              </div>`
            : ''
        }
      `;
    }

    // Build honest action feedback & controls
    const hasObjectiveInput = !pState.cardMode && !isSubjective(x) && isAnswered(x, pState.draft);
    const isLast = pState.idx + 1 >= pState.queue.length;
    let footerBarHtml = '';

    if (isReciteAll) {
      footerBarHtml = '';
    } else if (isRecite) {
      footerBarHtml = `
        <div class="practiceFoot reciteFoot">
          <div class="row" style="gap:8px">
            <button type="button" class="secondaryBtn" id="btnPrevQ" ${pState.idx === 0 ? 'disabled' : ''}>${svgIcon('back')}上一题</button>
            ${
              !pState.cardMode
                ? `<button type="button" class="secondaryBtn ${starred ? 'isStarActive' : ''}" id="btnReciteFooterStar">${svgIcon(
                    'mark',
                    starred
                  )}${starred ? '已收藏' : '收藏重点'}</button>`
                : ''
            }
          </div>
          <div class="row" style="gap:8px;margin-left:auto">
            <button type="button" class="flatBtn" id="btnReciteTryQuiz">切回做题自测</button>
            <button type="button" class="primary" data-next-q="1">${
              isLast ? (answeredCount > 0 ? '本轮小结' : '完成本轮背诵') : '下一题'
            } ${svgIcon('next')}</button>
          </div>
        </div>`;
    } else if (!pState.shown) {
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
    const canCompare = !isReciteAll && !pState.cardMode;
    const preferSplit = canCompare && spPrefs.answerSplit && !splitActive;
    let explainHtml = '';
    if (!isReciteAll && singleShowAnswer && !pState.cardMode) {
      const mode = getMode(x);
      let fillNote = '';
      if (!isRecite && mode === 'fill' && isAnswered(x, pState.draft)) {
        const res = evaluateFill(x, pState.draft);
        const eq = res.flatMap((v, i) => (v === 'equivalent' ? [i + 1] : [])).join('、');
        const miss = res.flatMap((v, i) => (v === 'miss' ? [i + 1] : [])).join('、');
        if (eq) fillNote += `<div class="txt">第 ${eq} 空已按等价写法/数值识别正确。</div>`;
        if (miss) fillNote += `<div class="txt">第 ${miss} 空未匹配标准写法，请核对解析。</div>`;
      }

      const ansLabel = formatCorrectAnswer(x);
      const userPicked = pState.draft.length ? pState.draft.join('、') : '';
      const canBilingual =
        isEnglishSubject(meta.id) &&
        Boolean(curMat) &&
        Boolean(x.ans) &&
        (Array.isArray(x.pairs) || ['英译汉', '汉译英', '英译中'].includes(x.t));
      const canCloze = isSubjective(x) && Boolean(x.ans);
      const canMarkGuessed = !isRecite && pState.outcome === OUTCOMES.INDEPENDENT_CORRECT && !pState.cardMode && !isSubjective(x);

      let verdictTitle = isRecite ? '标准答案与解析' : '参考答案与解析';
      let verdictTone = isRecite ? 'tone-recite' : '';
      if (!isRecite && pState.result === true) {
        verdictTitle =
          pState.outcome === OUTCOMES.GUESSED_CORRECT
            ? '已标记为蒙对（已排入隔日复测）'
            : pState.outcome === OUTCOMES.HINT_CORRECT
              ? '提示后答对（需后续独立复测）'
              : pState.outcome === OUTCOMES.PAPER_SELF_CORRECT
                ? '纸笔自评答对'
                : '回答正确';
        verdictTone = 'tone-good';
      } else if (!isRecite && pState.result === false) {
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

      let ansBodyHtml = x.ans
        ? formatStructuredExplanation(x.ans, renderRich, x.img, { expandDetails: isRecite })
        : '';
      if (canBilingual && pState.bilingualMode) {
        ansBodyHtml = renderBilingualFlipHtml(curMat, x.ans, x.id, x.pairs);
      } else if (canCloze && pState.clozeMode) {
        ansBodyHtml = renderClozeAnswerHtml(x.ans, x.key, x.img);
      }

      let singleStdAnsHtml = '';
      if (isRecite && mode === 'judge') {
        singleStdAnsHtml = `<div class="stdAnsLine isReciteStd"><b>标准答案：</b>${renderReciteJudgeBadgeHtml(x)}${
          x.jNote ? ` <span class="pill warn">${esc(x.jNote)}</span>` : ''
        }</div>`;
      } else if (isRecite && mode === 'fill') {
        // Fill answers are already shown inline in stem or in reciteFillList — avoid duplication!
        if (x.jNote) {
          singleStdAnsHtml = `<div class="stdAnsLine isReciteStd"><span class="pill warn">${esc(x.jNote)}</span></div>`;
        }
      } else if (ansLabel) {
        singleStdAnsHtml = `<div class="stdAnsLine ${isRecite ? 'isReciteStd' : ''}"><b>标准答案：</b>${renderRich(ansLabel)}${
          x.jNote ? ` <span class="pill warn">${esc(x.jNote)}</span>` : ''
        }</div>`;
      }

      const showSingleKey = isRecite ? shouldShowKeyTag(x, Boolean(ansBodyHtml)) : Boolean(x.key);

      explainHtml = `
        <div class="answerBox ${isRecite ? 'isReciteBox' : ''}" id="answerBox">
          <div class="spread" style="margin-bottom:12px;flex-wrap:wrap;gap:8px">
            <h3 class="${verdictTone}" style="margin:0">${esc(verdictTitle)}</h3>
            <div class="row" style="gap:6px;flex-wrap:wrap">
              <span class="subtle">${esc(level(x))}${!isRecite && pState.cooledDownHint ? ' · 冷却内未延后复测' : ''}</span>
              ${canCompare ? `<button type="button" class="miniBtn" id="btnAnswerLayout" aria-pressed="${preferSplit}"
                title="${splitActive ? '保存并收起答题纸，左右对照原题与解析' : '切换原题与解析的排版'}">${preferSplit ? '上下排版' : '左右对照'}</button>` : ''}
              ${canMarkGuessed ? '<button type="button" class="miniBtn" id="btnMarkGuessed">其实是蒙对了</button>' : ''}
              ${!isRecite && pState.result !== null && (pState.cardMode || isSubjective(x)) ? '<button type="button" class="miniBtn" id="btnFlipMark">更正自评</button>' : ''}
              ${canCloze ? `<button type="button" class="miniBtn ${pState.clozeMode ? 'on' : ''}" id="btnPracticeCloze">关键词挖空</button>` : ''}
              ${canBilingual ? `<button type="button" class="miniBtn ${pState.bilingualMode ? 'on' : ''}" id="btnPracticeBi">双语翻牌</button>` : ''}
            </div>
          </div>
          ${x.warn ? `<div class="warn" style="margin:0 0 12px"><b>勘误提醒：</b>${renderRich(x.warn)}</div>` : ''}
          ${fillNote}
          ${singleStdAnsHtml}
          ${ansBodyHtml}
          ${renderVideoBannerHtml(x.video)}
          ${renderWalkthrough(x.walk, fold, isRecite)}
          ${showSingleKey ? `<div class="keyTag">记忆关键词：${renderRich(x.key)}</div>` : ''}
          ${isEnglishSubject(meta.id) ? '<div class="wordLookupCue noPrint"><span>💡 点词查义已开启：点击上方任意英文单词可查看释义、读音与本句语境讲解</span></div>' : ''}
        </div>
      `;
    }

    const discussHtml =
      !isReciteAll && singleShowAnswer && !pState.cardMode
        ? '<div id="questionDiscussionMount" class="qDiscussHost noPrint"></div>'
        : '';

    // Optional Quick Mistake Reason Panel (disabled in recite mode)
    const showMistakeBox =
      !isRecite &&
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

    const notePanelHtml = !pState.cardMode && !isReciteAll
      ? `<div class="noteBar">
          <label class="noteInlineLabel">
            <span>避坑笔记</span>
            <input type="text" id="practiceNoteInput" placeholder="记一句考前提醒，自动保存并随进度码同步…" value="${esc(note)}">
          </label>
        </div>`
      : '';

    const modeSwitchHtml = canRecite
      ? `<div class="practiceModeSwitch" role="group" aria-label="刷题模式切换">
          <button type="button" id="btnModeQuiz" aria-pressed="${!isRecite}" title="隐藏答案独立作答 (快捷键 R)">${svgIcon(
            'pencil',
            false,
            'ic-xs'
          )}<span>做题</span></button>
          <button type="button" id="btnModeRecite" aria-pressed="${isRecite}" title="直接统一显示答案与解析 (快捷键 R)">${svgIcon(
            'eye',
            false,
            'ic-xs'
          )}<span>背诵</span></button>
        </div>`
      : '';

    const reciteBarHtml = isRecite
      ? `<div class="reciteModeBar noPrint">
          <div class="reciteModeInfo">
            <span class="reciteBadge">${svgIcon('eye', false, 'ic-xs')}背诵模式</span>
            <span class="reciteHintText">${
              pState.reciteMask ? '已遮答案默背 · 点击或按 Space 揭晓' : '直接统一显示答案与解析 · 不计入独立正确率'
            }</span>
          </div>
          <div class="reciteBarRight">
            ${
              !isReciteAll
                ? `<button type="button" class="miniBtn ${pState.reciteMask ? 'on' : ''}" id="btnReciteMask" aria-pressed="${Boolean(
                    pState.reciteMask
                  )}" title="遮住答案先在心里回想，按 Space 揭晓（不计错题）">${svgIcon(
                    pState.reciteMask ? 'eyeOff' : 'eye',
                    false,
                    'ic-xs'
                  )}<span>${pState.reciteMask ? '取消遮挡' : '遮答案默背'}</span></button>`
                : ''
            }
            <div class="reciteLayoutSwitch" role="group" aria-label="背诵视图切换">
              <button type="button" id="btnReciteSingle" aria-pressed="${!isReciteAll}">逐题背诵</button>
              <button type="button" id="btnReciteAll" aria-pressed="${isReciteAll}">全览通背</button>
            </div>
          </div>
        </div>`
      : '';

    const canFinishEarly =
      pState.session &&
      (pState.session.ledger.answered > 0 || pState.session.ledger.revealed > 0 || (isRecite && recitedCount > 0));

    const comparing = preferSplit && Boolean(explainHtml);
    const questionAndAnswer = comparing
      ? `<div class="qaCompare"><div class="qaStem" tabindex="0" role="region" aria-label="原题">${body}</div>${explainHtml}</div>`
      : body + explainHtml;
    view(
      `
      ${focusSnap.active ? renderFocusBarHtml(focusSnap, pState.session?.taskTitle || '') : ''}
      <div class="practiceTopBar noPrint">
        <div class="breadcrumb">
          <button type="button" class="flatBtn compact" id="btnExitPractice">${svgIcon('back')}暂存退出</button>
          <span class="crumbSep" aria-hidden="true">/</span>
          <span class="crumbTitle">${esc(meta.shortName)}</span>
          ${
            !isRecite && pState.paceSec > 0 && !pState.shown
              ? `<span id="paceClock" class="pill pacePill ${pState.paceLeft <= 10 ? 'urgent' : ''}">建议 ${pState.paceLeft}s</span>`
              : ''
          }
        </div>
        <div class="practiceTopTools">
          ${modeSwitchHtml}
          ${
            !isReciteAll
              ? `<button type="button" class="miniBtn ${comparing ? '' : 'mobileSheetTrigger'}" id="btnOpenMobileSheet">${svgIcon('grid')}${
                  isRecite ? `导航 ${recitedCount}/${pState.queue.length}` : `答题卡 ${answeredCount}/${pState.queue.length}`
                }</button>`
              : ''
          }
          ${
            !pState.cardMode && !isReciteAll
              ? `<button type="button" class="miniBtn spToggleBtn ${splitActive ? 'on' : ''} ${hasSavedDraft ? 'hasDraftDot' : ''}" id="btnToggleScratchpad" title="在题目旁边展开/收起平板自由答题纸 (Shift+D)" aria-pressed="${splitActive}">${svgIcon(
                  'stylus',
                  false,
                  'ic-xs'
                )}<span>${splitActive ? '收起答题纸' : '答题纸'}</span></button>`
              : ''
          }
          ${isAnalogSubject(meta.id) && !pState.cardMode && !isRecite && !splitActive
            ? `<select id="analogPaperMode" class="miniBtn" aria-label="模电答题纸默认设置" title="切换题目时生效">
                <option value="closed">默认不打开</option>
                <option value="open" ${spPrefs.analogMode === 'open' ? 'selected' : ''}>默认打开</option>
              </select>` : ''}
          ${!focusSnap.active ? `<button type="button" class="miniBtn" id="btnStartFocusPractice" title="开启专注计时与番茄钟">${svgIcon('clock')}专注计时</button>` : ''}
          ${!pState.cardMode && !isReciteAll && hasVariantGenerator(meta.id, x.id) ? `<button type="button" class="miniBtn" id="btnPracticeVariant">改数重算</button>` : ''}
          ${!pState.cardMode && !isReciteAll ? '<button type="button" class="miniBtn" id="btnShareQToGroup" title="将这道题作为错题卡片分享到私密学习群">分享到群</button>' : ''}
          <button type="button" class="miniBtn" id="btnPracticeCheat" title="快捷键 Shift+C">速查表</button>
          ${
            canFinishEarly
              ? `<button type="button" class="miniBtn" id="btnFinishEarly">${
                  isRecite && answeredCount === 0 ? '完成背诵' : '本轮小结'
                }</button>`
              : ''
          }
        </div>
      </div>

      <div class="practiceWorkarea ${comparing ? 'hasAnswerSplit' : ''} ${isReciteAll ? 'isReciteAll' : ''} ${splitActive ? `hasScratchpad ${spPrefs.side === 'left' ? 'isLeftSide' : ''}` : ''}" id="practiceWorkarea" ${
        splitActive ? `style="--sp-split:${Math.round((spPrefs.splitRatio || 0.5) * 100)}%"` : ''
      }>
        <section class="sheet mainpaper ${isRecite ? 'isRecitePaper' : ''}">
          <div class="paperProgressTrack" aria-hidden="true">
            <div class="paperProgressFill" style="width:${
              isReciteAll
                ? pState.queue.length
                  ? Math.round((recitedCount / pState.queue.length) * 100)
                  : 0
                : pState.queue.length
                  ? Math.round(((pState.idx + 1) / pState.queue.length) * 100)
                  : 0
            }%"></div>
          </div>
          ${reciteBarHtml}
          ${isReciteAll ? reciteAllHtml : `${questionAndAnswer}${mistakeHtml}${footerBarHtml}${notePanelHtml}${discussHtml}`}
        </section>

        ${
          isReciteAll
            ? ''
            : splitActive
              ? `<div class="spSplitHandle" id="spPracticeHandle" role="separator" aria-orientation="vertical" aria-label="拖动调节题目与答题纸宽度" title="拖动调节宽度，双击复位 50:50"><i></i></div>
                 <div class="spMountSlot" id="practiceScratchpadSlot"></div>`
              : `<aside class="practiceAside">
                  <div class="sheet sideCard">
                    <div class="bookline">
                      ${renderBookCover(meta.id, 'sm')}
                      <div>
                        <h2>${esc(meta.shortName)}</h2>
                        <span class="subtle">${esc(pState.session?.taskTitle || (isRecite ? '背诵模式' : '专项练习'))}</span>
                      </div>
                    </div>
                    <hr class="sideHr">
                    <div class="spread">
                      <h3 style="margin:0">${isRecite ? '题目导航' : '答题卡'}</h3>
                      <span class="subtle">${
                        isRecite
                          ? `已背览 ${recitedCount} / ${pState.queue.length}`
                          : `已答 ${answeredCount} / ${pState.queue.length}`
                      }</span>
                    </div>
                    <div class="jumpGrid">${renderAnswerSheetGridHtml()}</div>
                    <div class="jumpLegend">
                      ${isRecite ? '<span><i class="jdot recited"></i>已背览</span>' : ''}
                      <span><i class="jdot right"></i>正确</span>
                      <span><i class="jdot wrong"></i>错误</span>
                      <span><i class="jdot"></i>${isRecite ? '未读' : '未答'}</span>
                    </div>
                    <hr class="sideHr">
                    <button type="button" class="miniLinkBtn" id="btnSideSummary">${
                      isRecite && answeredCount === 0 ? '完成本轮背诵' : '查看本轮小结'
                    } ${svgIcon('next')}</button>
                  </div>
                  <p class="hotkeyHint">${
                    isRecite
                      ? '<kbd>←</kbd> <kbd>→</kbd> / <kbd>Enter</kbd> 切题 · <kbd>R</kbd> 切回做题<br><kbd>S</kbd> 收藏 · <kbd>Shift+C</kbd> 速查表'
                      : `<kbd>A–D</kbd> 选答案 · <kbd>Enter</kbd> 提交${canRecite ? ' · <kbd>R</kbd> 背诵' : ''}<br><kbd>S</kbd> 收藏 · <kbd>Shift+C</kbd> 速查表 · <kbd>Shift+D</kbd> 答题纸`
                  }</p>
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

    // Strictly post-answer click-any-word lookup for English subjects
    if (isEnglishSubject(meta.id) && !pState.cardMode) {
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
          qId: x.id,
          updatedAt: Date.now()
        };
        ctx.save();
        return true;
      };
      const isWordSavedCb = (lemma) => {
        const db = ctx.getDb();
        const key = String(lemma || '').toLowerCase();
        return Boolean(db?.savedWords?.[key]);
      };
      const appendNoteCb = (snippet) => {
        const cur = getNote(x.id) || '';
        if (cur.includes(snippet)) return;
        const next = cur ? `${cur}；${snippet}` : snippet;
        setNote(x.id, next);
        const noteInput = root.querySelector('#practiceNoteInput');
        if (noteInput) noteInput.value = next;
      };

      if (isReciteAll) {
        enableClickableEnglishWords(root, {
          subjectId: meta.id,
          includeSelector:
            '.reciteListCard:not(.isMasked) .reciteListStem, .reciteListCard:not(.isMasked) .matBox, .reciteListCard:not(.isMasked) .optItem, .reciteListCard:not(.isMasked) .reciteListAnsPanel .ansText, .reciteListCard:not(.isMasked) .reciteListAnsPanel .keyTag, .reciteListCard:not(.isMasked) .reciteListAnsPanel .stepFormula',
          getQuestionForEl: (el) => {
            const card = el.closest?.('.reciteListCard');
            const origIdx = Number(card?.dataset?.reciteIdx);
            return Number.isFinite(origIdx) ? byId(pState.queue[origIdx]) : x;
          },
          onSaveWord: saveWordCb,
          isWordSaved: isWordSavedCb,
          onNotify
        });
      } else if (singleShowAnswer) {
        enableClickableEnglishWords(root, {
          subjectId: meta.id,
          question: x,
          onSaveWord: saveWordCb,
          isWordSaved: isWordSavedCb,
          onAppendNote: appendNoteCb,
          onNotify
        });
      }
    }

    if (!pState.cardMode && !isReciteAll) {
      prefetchSubjectQuestionCounts(meta.id);
      if (singleShowAnswer) {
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

    const goRecitePage = (targetPage) => {
      const nextPage = Math.max(1, Math.min(reciteAllTotalPages, Math.floor(Number(targetPage) || 1)));
      if (nextPage === pState.recitePage) return;
      pState.recitePage = nextPage;
      // Sync pState.idx & session checkpoint to first item of new page so resume & mode switches stay in place!
      if (!pState.reciteOnlyStarred && reciteAllFilteredEntries.length) {
        const firstEntry = reciteAllFilteredEntries[(nextPage - 1) * recitePageSize];
        if (firstEntry && Number.isFinite(firstEntry.origIdx)) {
          pState.idx = firstEntry.origIdx;
          pState.cardMode = !get(pState.queue[pState.idx]);
          if (pState.session) {
            pState.session.idx = pState.idx;
            pState.session.cardMode = pState.cardMode;
            saveActiveSession(pState.session);
          }
        }
      }
      renderPracticeView(true);
    };

    root.querySelector('#btnModeQuiz')?.addEventListener('click', () => setReciteMode(false));
    root.querySelector('#btnModeRecite')?.addEventListener('click', () => setReciteMode(true));
    root.querySelector('#btnReciteSingle')?.addEventListener('click', () => setReciteLayout('single'));
    root.querySelector('#btnReciteAll')?.addEventListener('click', () => setReciteLayout('all'));
    root.querySelector('#btnReciteMask')?.addEventListener('click', toggleReciteMask);
    root.querySelector('#btnRecitePeek')?.addEventListener('click', peekReciteAnswer);
    root.querySelector('#btnReciteTryQuiz')?.addEventListener('click', () => setReciteMode(false));
    root.querySelector('#btnReciteFooterStar')?.addEventListener('click', () => {
      toggleStar(x.id);
      renderPracticeView(false);
    });
    root.querySelector('#btnReciteCompact')?.addEventListener('click', () => {
      pState.reciteCompact = !pState.reciteCompact;
      renderPracticeView(false);
    });
    root.querySelector('#btnReciteOnlyStarred')?.addEventListener('click', () => {
      pState.reciteOnlyStarred = !pState.reciteOnlyStarred;
      pState.recitePage = 1;
      renderPracticeView(true);
    });
    root.querySelector('#btnReciteResetFilter')?.addEventListener('click', () => {
      pState.reciteOnlyStarred = false;
      pState.recitePage = 1;
      renderPracticeView(true);
    });
    root.querySelector('#btnReciteShowAll')?.addEventListener('click', () => {
      pState.reciteShowAll = !pState.reciteShowAll;
      pState.recitePage = 1;
      renderPracticeView(true);
    });
    root.querySelector('#btnRecitePrint')?.addEventListener('click', () => window.print());
    root.querySelector('#btnRecitePrevPage')?.addEventListener('click', () => goRecitePage(pState.recitePage - 1));
    root.querySelector('#btnReciteNextPage')?.addEventListener('click', () => goRecitePage(pState.recitePage + 1));
    root.querySelector('#selRecitePage')?.addEventListener('change', (e) => goRecitePage(Number(e.target.value)));
    root.querySelectorAll('[data-recite-peek]').forEach((b) => {
      b.addEventListener('click', () => {
        const card = b.closest('.reciteListCard');
        card?.classList.add('isPeeked');
        if (isEnglishSubject(meta.id) && card) {
          wrapRevealedEnglishElement(card);
        }
      });
    });
    root.querySelector('#btnReciteAllToQuiz')?.addEventListener('click', () => setReciteMode(false));
    root.querySelector('#btnReciteAllFinish')?.addEventListener('click', () => ctx.showSessionSummary());
    root.querySelectorAll('[data-recite-star]').forEach((b) => {
      b.addEventListener('click', () => {
        const nowStar = toggleStar(b.dataset.reciteStar);
        if (pState.reciteOnlyStarred) {
          renderPracticeView(false);
          return;
        }
        b.classList.toggle('starred', nowStar);
        b.textContent = nowStar ? '★ 已收藏' : '☆ 收藏';
        b.closest('.reciteListCard')?.classList.toggle('isStarred', nowStar);
        const starFilterBtn = root.querySelector('#btnReciteOnlyStarred');
        const nextCount = pState.queue.filter((id) => get(id) && isStarred(id)).length;
        if (starFilterBtn) {
          starFilterBtn.textContent = `★ 仅看收藏 (${nextCount})`;
        } else if (nextCount > 0) {
          renderPracticeView(false);
        }
      });
    });
    root.querySelectorAll('[data-recite-jump]').forEach((b) => {
      b.addEventListener('click', () => {
        const targetIdx = Number(b.dataset.reciteJump);
        pState.reciteLayout = 'single';
        ctx.savePreferredReciteLayout?.('single');
        if (pState.session) {
          pState.session.reciteLayout = 'single';
          saveActiveSession(pState.session);
        }
        move(targetIdx, { skipCurrentOnLeave: false });
      });
    });
    root.querySelectorAll('[data-recite-quiz]').forEach((b) => {
      b.addEventListener('click', () => {
        const targetIdx = Number(b.dataset.reciteQuiz);
        pState.reciteMode = false;
        if (pState.session) {
          pState.session.reciteMode = false;
          saveActiveSession(pState.session);
        }
        move(targetIdx, { skipCurrentOnLeave: false });
      });
    });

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
    root.querySelector('#analogPaperMode')?.addEventListener('change', (event) => {
      saveScratchpadPrefs({ analogMode: event.target.value });
    });
    root.querySelector('#btnAnswerLayout')?.addEventListener('click', () => {
      saveScratchpadPrefs({ answerSplit: !comparing });
      if (splitActive) setScratchpadOpen(false);
      else renderPracticeView(false);
      scrollToSolution();
    });
    root.querySelector('#btnOpenScratchpadInline')?.addEventListener('click', () =>
      setScratchpadOpen(true)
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

  return {
    toggleOpt,
    reveal,
    selfMark,
    flipMark,
    setReciteMode,
    setReciteLayout,
    peekReciteAnswer,
    toggleReciteMask,
    renderPracticeView,
    toggleScratchpad,
    flushScratchpad,
    cleanupScratchpad
  };
}
