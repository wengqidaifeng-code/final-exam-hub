import { esc } from '../core/render.js';
import { getMode, isSubjective, isAnswered } from '../core/judge.js';
import { safeGetItem, safeSetItem } from '../core/dataMigration.js';
import {
  loadSubjectDB,
  saveSubjectDB,
  getExamDate,
  daysUntil
} from '../core/storage.js';
import {
  OUTCOMES,
  applyOutcomeToStat,
  isMasteredStat,
  isWeakStat,
  getMasteryTier,
  computeIndependentAccuracy
} from '../core/mastery.js';
import { isDueStat, isCardId, computeRetentionCohortMetrics } from '../core/reviewScheduler.js';
import { recordStudyEvent, recordQuickStartCompletion, replaceStudyEventOutcome, loadStudyEvents } from '../core/studyEvents.js';
import { markPlanTaskProgress } from '../core/studyPlanner.js';
import { loadUserProfile, getPlanScopeId } from '../core/userProfile.js';
import {
  createSessionRecord,
  recordOutcomeInLedger,
  replaceOutcomeInLedger,
  loadActiveSession,
  findSavedQueueSession,
  saveActiveSession,
  clearActiveSession,
  saveLastSummary
} from '../core/studySession.js';
import {
  markRemediationCompleted,
  getRetentionCohortSnapshot,
  recordVoluntaryStop,
  recordSkippedChoice
} from '../core/learningCoach.js';
import { getLocalDateKey } from '../core/dateUtils.js';
import { evaluateAchievements } from '../core/achievements.js';
import { getFocusManager } from './focusMode.js';
import { renderStudySummaryView } from './studySummary.js';
import { openCheatsheetModal } from './cheatsheetModal.js';
import { openCramPrintModal } from './cramPrintModal.js';
import { openVariantModal } from './variantModal.js';
import { openChapterDiagnosticModal } from './diagnosticModal.js';
import { closeWordPopover, isWordPopoverOpen } from './wordPopover.js';
import { renderOverviewView } from './subject/overview.js';
import { renderHomeView } from './subject/home.js';
import {
  renderTypesView,
  renderExamplesView,
  renderSubjectiveView,
  renderChaptersView
} from './subject/browse.js';
import { createPracticeHandlers } from './subject/practice.js';
import { renderCardsView, renderErrorsView } from './subject/cardsAndErrors.js';
import { createExamHandlers } from './subject/exams.js';
import { renderBackupView } from './subject/backup.js';
import { renderSprintPlanView } from './subject/sprintPlan.js';
import { renderAnalogSpecialView } from './subject/specialAnalog.js';
import { renderEnglishSpecialView } from './subject/specialEnglish.js';
import { renderMaogaiSpecialView } from './subject/specialMaogai.js';
import { renderProbabilitySpecialView } from './subject/specialProbability.js';
import { renderProbStatSpecialView } from './subject/specialProbStat.js';
import { renderHomeworkView, isHomeworkQuestion, isHomeworkAllowedForSubject } from './subject/homework.js';

const SPECIAL_TABS = {
  'analog-electronics': { label: '蓝圈母题', cta: '蓝圈作业与视频讲解', render: renderAnalogSpecialView },
  'english-translation': { label: 'Unit 导师', cta: '逐 Unit 互动导师', render: renderEnglishSpecialView },
  maogai: { label: '大题模板', cta: '大题模板与冲刺', render: renderMaogaiSpecialView },
  probability: { label: '真题母题', cta: '历年真题母题与盲测', render: renderProbabilitySpecialView },
  'probability-statistics': { label: '概统专项', cta: '48学时统计盲测与变式', render: renderProbStatSpecialView }
};

const RECITE_LAYOUT_PREF_KEY = 'feh-recite-layout-v1';
const RECITE_PAGE_SIZE = 30;

function loadPreferredReciteLayout() {
  return safeGetItem(RECITE_LAYOUT_PREF_KEY) === 'all' ? 'all' : 'single';
}

function savePreferredReciteLayout(layout) {
  const safe = layout === 'all' ? 'all' : 'single';
  safeSetItem(RECITE_LAYOUT_PREF_KEY, safe);
  return safe;
}

function unique(a) {
  return [...new Set(a)];
}

function shuffle(a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

function bar(i, n) {
  const pct = n ? Math.min(100, (100 * i) / n) : 0;
  return `<div class="bar"><div style="width:${pct}%"></div></div>`;
}

function fold(title, body, open = false) {
  return `<details ${open ? 'open' : ''}><summary>${esc(title)}</summary>${body}</details>`;
}

export function createSubjectController({
  root,
  navEl,
  meta,
  data,
  initialTab = 'overview',
  initialMode = '',
  launchOptions = null,
  subjectDataMap = {},
  onNotify,
  onOpenSync,
  onOpenWardrobe = null,
  onLaunchQuick5,
  onHashSynced = null,
  onPracticeStateChange = null
}) {
  const CHAPTERS = data.chapters || [];
  const Q = data.questions || [];
  const EXAMPLES = data.examples || [];
  const CARDS = data.cards || [];
  const cfg = data.meta || {};

  const QMAP = new Map(Q.map((x) => [x.id, x]));
  const CMAP = new Map(CARDS.map((x) => [x.id, x]));
  const get = (id) => QMAP.get(id);
  const byId = (id) => QMAP.get(id) || CMAP.get(id);
  const ids = (a) => a.map((x) => x.id);
  const TYPES = cfg.types?.length ? cfg.types : unique(Q.map((x) => x.t));
  const TYPE_META = cfg.typeMeta || {};
  const byType = (t) => Q.filter((x) => x.t === t);
  const byCh = (c) => Q.filter((x) => x.ch === c);
  const SUB_TYPES = TYPES.filter((t) => byType(t).some(isSubjective));

  const specialMeta = SPECIAL_TABS[meta.id] || null;
  const homeworkAllowed = isHomeworkAllowedForSubject(meta, cfg);
  const homeworkCount = homeworkAllowed ? Q.filter(isHomeworkQuestion).length : 0;
  const hasHomework = homeworkCount > 0;

  const TABS = [
    { id: 'overview', label: '课程主页' },
    { id: 'home', label: '刷题总览' },
    { id: 'chapters', label: (cfg.tabLabels?.chapters || '章节精读').replace(/^[^\u4e00-\u9fa5A-Za-z0-9]+\s*/, '') },
    { id: 'sprint', label: '冲刺规划' },
    ...(specialMeta ? [{ id: 'special', label: specialMeta.label }] : []),
    ...(hasHomework ? [{ id: 'homework', label: (cfg.tabLabels?.homework || '课后作业').replace(/^[^\u4e00-\u9fa5A-Za-z0-9]+\s*/, '') }] : []),
    { id: 'types', label: cfg.tabLabels?.types || '题型汇总' },
    { id: 'examples', label: cfg.tabLabels?.examples || '重点例题' },
    { id: 'subjective', label: cfg.tabLabels?.subjective || '大题默写' },
    { id: 'cards', label: cfg.tabLabels?.cards || '速记闪卡' },
    { id: 'errors', label: '错题收藏' },
    { id: 'exams', label: '仿真模考' },
    { id: 'backup', label: '数据同步' }
  ];

  let db = loadSubjectDB(meta.id);
  let tab = TABS.some((t) => t.id === initialTab) ? initialTab : 'overview';
  let examTimer = null;
  let paceTimer = null;
  let sprintTimer = null;
  let unsubFocusBar = null;
  let practiceHistoryPushed = false;
  let suppressNextExitToast = false;

  const pState = {
    inPractice: false,
    inSummary: false,
    queue: [],
    idx: 0,
    draft: [],
    shown: false,
    outcome: null, // OUTCOMES.* | null
    result: null, // boolean | null (backward-compat mirror)
    usedHint: false,
    cardMode: false,
    lastStatSnap: null,
    lastEventId: null,
    mistakeReason: null,
    mistakeReflection: '',
    cooledDownHint: false,
    clozeMode: false,
    bilingualMode: false,
    paceSec: 0,
    paceLeft: 0,
    isRetention: false,
    isQuick5: false,
    isRemediation: false,
    remediationMeta: null,
    remediationHintOpen: false,
    remediationAttempts: {},
    openScratchpadRequested: false,
    reciteMode: false,
    reciteLayout: loadPreferredReciteLayout(),
    recitePage: 1,
    reciteOnlyStarred: false,
    reciteCompact: false,
    reciteShowAll: false,
    reciteMask: false,
    recitePeeked: false,
    session: null
  };

  const BROWSE_UI_KEY = `feh-browse-ui-v1:${meta.id}`;
  function loadSavedBrowseUi() {
    if (typeof sessionStorage === 'undefined') return null;
    try {
      const raw = sessionStorage.getItem(BROWSE_UI_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
  const savedUi = loadSavedBrowseUi();

  const typeState = {
    t: savedUi?.typeState?.t && TYPES.includes(savedUi.typeState.t) ? savedUi.typeState.t : TYPES[0] || '',
    ch: Number.isFinite(Number(savedUi?.typeState?.ch)) ? Number(savedUi.typeState.ch) : -1,
    src: typeof savedUi?.typeState?.src === 'string' ? savedUi.typeState.src : 'all',
    q: typeof savedUi?.typeState?.q === 'string' ? savedUi.typeState.q : '',
    conceal: Boolean(savedUi?.typeState?.conceal),
    page: Math.max(1, Number(savedUi?.typeState?.page) || 1),
    allTypes: Boolean(savedUi?.typeState?.allTypes),
    lastScrollY: 0
  };
  const subState = {
    t:
      savedUi?.subState?.t && (savedUi.subState.t === 'all' || SUB_TYPES.includes(savedUi.subState.t))
        ? savedUi.subState.t
        : 'all',
    ch: Number.isFinite(Number(savedUi?.subState?.ch)) ? Number(savedUi.subState.ch) : -1,
    q: typeof savedUi?.subState?.q === 'string' ? savedUi.subState.q : '',
    conceal: Boolean(savedUi?.subState?.conceal),
    onlyMark: typeof savedUi?.subState?.onlyMark === 'string' ? savedUi.subState.onlyMark : '',
    studyMode: ['normal', 'cloze', 'bilingual'].includes(savedUi?.subState?.studyMode)
      ? savedUi.subState.studyMode
      : 'normal',
    lastScrollY: 0
  };
  const chState = { ch: 0, lastScrollY: 0 };
  const errState = { filter: 'all', lastScrollY: 0 };
  const specialState = {};
  const sprintState = {};
  const hwState = {
    ch: Number.isFinite(Number(savedUi?.hwState?.ch)) ? Number(savedUi.hwState.ch) : -2,
    filter: typeof savedUi?.hwState?.filter === 'string' ? savedUi.hwState.filter : 'all',
    q: typeof savedUi?.hwState?.q === 'string' ? savedUi.hwState.q : '',
    conceal: Boolean(savedUi?.hwState?.conceal),
    lastScrollY: 0
  };

  function persistBrowseState() {
    if (typeof sessionStorage === 'undefined') return;
    try {
      sessionStorage.setItem(
        BROWSE_UI_KEY,
        JSON.stringify({
          typeState: {
            t: typeState.t,
            ch: typeState.ch,
            src: typeState.src,
            q: typeState.q,
            conceal: typeState.conceal,
            page: typeState.page,
            allTypes: typeState.allTypes
          },
          subState: {
            t: subState.t,
            ch: subState.ch,
            q: subState.q,
            conceal: subState.conceal,
            onlyMark: subState.onlyMark,
            studyMode: subState.studyMode
          },
          hwState: {
            ch: hwState.ch,
            filter: hwState.filter,
            q: hwState.q,
            conceal: hwState.conceal
          }
        })
      );
    } catch {
      // ignore sessionStorage errors
    }
  }

  function getTabLabel(tabId = tab) {
    return TABS.find((t) => t.id === tabId)?.label || '返回';
  }

  function emitPracticeState() {
    onPracticeStateChange?.({
      inPractice: Boolean(pState.inPractice),
      inSummary: Boolean(pState.inSummary),
      tab,
      tabLabel: getTabLabel(tab)
    });
  }

  function captureTabScroll() {
    if (typeof window === 'undefined') return;
    const y = window.scrollY || 0;
    if (tab === 'chapters') chState.lastScrollY = y;
    else if (tab === 'errors') errState.lastScrollY = y;
    else if (tab === 'types') typeState.lastScrollY = y;
    else if (tab === 'subjective') subState.lastScrollY = y;
    else if (tab === 'homework') hwState.lastScrollY = y;
  }

  function flushPracticeSession() {
    practiceApi?.flushScratchpad?.();
    if (!pState.inPractice || !pState.session) return;
    if (root && !pState.cardMode) {
      const noteEl = root.querySelector('#practiceNoteInput');
      const curItemId = pState.queue[pState.idx];
      if (noteEl && curItemId) {
        const nextNote = String(noteEl.value || '').trim();
        if (nextNote !== getNote(curItemId)) {
          setNote(curItemId, nextNote);
        }
      }
    }
    if (pState.shown && !pState.reciteMode) {
      pState.session.reciteMode = false;
      pState.session.reciteLayout = pState.reciteLayout;
      syncSlotState();
    } else {
      pState.session.idx = pState.idx;
      pState.session.draft = [...pState.draft];
      pState.session.reciteMode = Boolean(pState.reciteMode);
      pState.session.reciteLayout = pState.reciteLayout;
      pState.session.hintUsedSlots = pState.session.hintUsedSlots || {};
      const curItemId = pState.queue[pState.idx];
      if (pState.usedHint && curItemId) {
        pState.session.hintUsedSlots[slotKeyFor(pState.idx, curItemId)] = true;
      }
      if (pState.remediationAttempts && Object.keys(pState.remediationAttempts).length) {
        pState.session.remediationAttempts = { ...pState.remediationAttempts };
      }
      saveActiveSession(pState.session);
    }
  }

  function save() {
    if (!saveSubjectDB(meta.id, db)) {
      onNotify('⚠ 本地存储写入失败（空间可能已满），请立即导出 JSON 备份');
      return false;
    }
    return true;
  }

  function syncVariantStats() {
    const latest = loadSubjectDB(meta.id);
    if (latest?.variantStats && typeof latest.variantStats === 'object') {
      db.variantStats = { ...(db.variantStats || {}), ...latest.variantStats };
    }
  }

  function onVariantStatsUpdated(ev) {
    const detail = ev?.detail;
    if (!detail || detail.subjectId !== meta.id || !detail.variantKey || !detail.stat) return;
    db.variantStats = db.variantStats || {};
    db.variantStats[detail.variantKey] = { ...detail.stat };
  }

  function slotKeyFor(idx, itemId) {
    return `${idx}:${itemId || ''}`;
  }

  function syncSlotState() {
    if (!pState.inPractice || !pState.session) return;
    const itemId = pState.queue[pState.idx];
    if (!itemId) return;
    pState.session.resolvedSlots = pState.session.resolvedSlots || {};
    pState.session.resolvedSlots[slotKeyFor(pState.idx, itemId)] = {
      draft: [...pState.draft],
      shown: Boolean(pState.shown),
      outcome: pState.outcome,
      result: pState.result,
      usedHint: Boolean(pState.usedHint),
      lastStatSnap: pState.lastStatSnap,
      lastEventId: pState.lastEventId,
      cooledDownHint: Boolean(pState.cooledDownHint),
      mistakeReason: pState.mistakeReason,
      mistakeReflection: pState.mistakeReflection || ''
    };
    pState.session.idx = pState.idx;
    pState.session.draft = [...pState.draft];
    saveActiveSession(pState.session);
  }

  function stopTimer() {
    if (examTimer) {
      clearInterval(examTimer);
      examTimer = null;
    }
    if (paceTimer) {
      clearInterval(paceTimer);
      paceTimer = null;
    }
    if (sprintTimer) {
      clearInterval(sprintTimer);
      sprintTimer = null;
    }
    if (unsubFocusBar) {
      unsubFocusBar();
      unsubFocusBar = null;
    }
  }

  const stat = (x) => db.stats[x.id] || { tries: 0, errors: 0, streak: 0, due: 0 };
  const done = (x) => (stat(x).tries || 0) > 0;
  const wrong = (x) => isWeakStat(stat(x));
  const due = (x) => isDueStat(stat(x));
  const mastered = (x) => isMasteredStat(stat(x));
  const level = (x) => getMasteryTier(stat(x)).label;
  const countDone = (a) => a.filter(done).length;
  const countMastered = (a) => a.filter(mastered).length;

  function chapterAccuracy(chIdx) {
    const qs = byCh(chIdx);
    const res = computeIndependentAccuracy(qs.map((q) => stat(q)));
    return res.rate;
  }

  function qLabel(x) {
    const parts = [x.chCode || `第${(x.ch ?? 0) + 1}章`];
    if (x.ky) parts.push('考研真题');
    else if (x.origType) parts.push(x.origType);
    if (x.n != null) parts.push(`#${x.n}`);
    if (x.pg) parts.push(`P${x.pg}`);
    return parts.join(' · ');
  }

  /**
   * Core v3.0 attempt logger:
   * Updates authentic mastery stat, logs deduplicated study event, advances daily plan task,
   * and updates current session ledger.
   */
  function logAttempt(x, okOrOutcome, opts = {}) {
    const prev = stat(x);
    const wasWeak = isWeakStat(prev);
    const wasMastered = isMasteredStat(prev);

    let outcome = okOrOutcome;
    if (typeof okOrOutcome === 'boolean') {
      outcome = isSubjective(x) || isCardId(x.id)
        ? okOrOutcome ? OUTCOMES.SUBJECTIVE_CORRECT : OUTCOMES.SUBJECTIVE_WRONG
        : okOrOutcome ? OUTCOMES.INDEPENDENT_CORRECT : OUTCOMES.INDEPENDENT_WRONG;
    }

    const days = daysUntil(getExamDate(meta.id));
    const attachSession = !opts.detachSession && pState.inPractice && Boolean(pState.session);
    const isRemediation = Boolean(opts.isRemediation || (attachSession && pState.isRemediation));
    const usedHintFlag = Boolean(opts.usedHint || (attachSession && pState.usedHint) || outcome === OUTCOMES.HINT_CORRECT);
    const { stat: nextStat, cooledDown, changed } = applyOutcomeToStat(prev, outcome, days, {
      isRemediation,
      usedHint: usedHintFlag,
      revealedBeforeAnswer: outcome === OUTCOMES.REVEALED_ONLY
    });

    if (changed) {
      db.stats[x.id] = nextStat;
      save();
    }

    const nowMastered = isMasteredStat(nextStat);
    const newlyMastered = !wasMastered && nowMastered;
    const conqueredWrong = wasWeak && nowMastered;

    const fm = getFocusManager(onNotify);
    const focusRunning = fm.getSnapshot().active && fm.getSnapshot().running;
    const activeMode = opts.mode || (attachSession ? pState.session.mode : null) || 'practice';
    const activeTaskId = opts.taskId !== undefined ? opts.taskId : attachSession ? pState.session.taskId || null : null;
    const activeScopeId = attachSession && pState.session?.scopeId ? pState.session.scopeId : getPlanScopeId(meta.collegeId, loadUserProfile());

    const rawDur =
      opts.durationSec != null
        ? opts.durationSec
        : attachSession && pState.session?.itemStartedAt
          ? Math.max(2, Math.min(600, Math.round((Date.now() - pState.session.itemStartedAt) / 1000)))
          : 20;

    const evRes = recordStudyEvent({
      subjectId: meta.id,
      itemId: x.id,
      itemType: isCardId(x.id) || (attachSession && pState.cardMode) ? 'card' : 'question',
      chapter: x.ch ?? null,
      topic: x.chCode || x.cat || '',
      mode: activeMode,
      outcome,
      usedHint: Boolean(opts.usedHint || (attachSession && pState.usedHint)),
      revealedBeforeAnswer: outcome === OUTCOMES.REVEALED_ONLY,
      isVariant: false,
      isRetention: Boolean(attachSession && pState.isRetention),
      isRemediation,
      scopeId: activeScopeId,
      durationSec: outcome === OUTCOMES.SKIPPED ? 0 : rawDur,
      countedInFocusTimer: focusRunning,
      taskId: activeTaskId,
      conqueredWrong,
      newlyMastered
    });

    if (attachSession && pState.session) {
      recordOutcomeInLedger(pState.session.ledger, {
        outcome,
        subjectId: meta.id,
        itemId: x.id,
        durationSec: outcome === OUTCOMES.SKIPPED ? 0 : rawDur,
        newlyMastered,
        conqueredWrong
      });
      saveActiveSession(pState.session);
    }

    // Only real answered items (not skipped, revealed_only, or instant remediation) advance daily plan targets
    if (!isRemediation && outcome !== OUTCOMES.SKIPPED && outcome !== OUTCOMES.REVEALED_ONLY) {
      markPlanTaskProgress({
        taskId: activeTaskId,
        subjectId: meta.id,
        itemId: x.id,
        isCard: isCardId(x.id) || (attachSession && pState.cardMode)
      });
    }

    return {
      stat: nextStat,
      cooledDown,
      outcome,
      eventId: evRes?.event?.id || null,
      newlyMastered,
      conqueredWrong
    };
  }

  /**
   * Defect #1 Fix: Reclassify the current item's already-logged outcome in-place
   * (e.g. independent_correct -> guessed_correct, revealed_only -> paper_self_correct/wrong,
   * or subjective flipMark) without double-counting events, daily summaries, or session ledger!
   */
  function reclassifyAttempt(x, prevStatSnapStr, prevEventId, prevOutcome, nextOutcome) {
    const prev = prevStatSnapStr ? JSON.parse(prevStatSnapStr) : {};
    const wasWeak = isWeakStat(prev);
    const wasMastered = isMasteredStat(prev);

    const days = daysUntil(getExamDate(meta.id));
    const { stat: nextStat, cooledDown, changed } = applyOutcomeToStat(prev, nextOutcome, days);
    if (changed) {
      db.stats[x.id] = nextStat;
      save();
    }

    const nowMastered = isMasteredStat(nextStat);
    const newlyMastered = !wasMastered && nowMastered;
    const conqueredWrong = wasWeak && nowMastered;

    if (prevEventId) {
      replaceStudyEventOutcome(prevEventId, nextOutcome, { newlyMastered, conqueredWrong });
    }

    if (pState.session) {
      replaceOutcomeInLedger(pState.session.ledger, {
        prevOutcome,
        nextOutcome,
        subjectId: meta.id,
        itemId: x.id,
        durationSec: prevOutcome === OUTCOMES.REVEALED_ONLY ? 20 : 0,
        newlyMastered,
        conqueredWrong
      });
      saveActiveSession(pState.session);
    }

    // Only advance plan progress if transitioning from REVEALED_ONLY to a real answered outcome
    if (prevOutcome === OUTCOMES.REVEALED_ONLY && nextOutcome !== OUTCOMES.REVEALED_ONLY && nextOutcome !== OUTCOMES.SKIPPED) {
      markPlanTaskProgress({
        taskId: pState.session?.taskId || null,
        subjectId: meta.id,
        itemId: x.id,
        isCard: isCardId(x.id) || pState.cardMode
      });
    }

    return { stat: nextStat, cooledDown, outcome: nextOutcome, eventId: prevEventId, newlyMastered, conqueredWrong };
  }

  function isStarred(id) {
    return Boolean(db.starred?.[id]);
  }

  function toggleStar(id) {
    db.starred = db.starred || {};
    db.starredMeta = db.starredMeta || {};
    const nextVal = !Boolean(db.starred[id]);
    if (nextVal) db.starred[id] = true;
    else delete db.starred[id];
    db.starredMeta[id] = { val: nextVal, updatedAt: Date.now() };
    save();
    onNotify(nextVal ? '★ 已加入考前收藏夹' : '已移出收藏夹');
    return nextVal;
  }

  function getNote(id) {
    return String(db.notes?.[id] || '');
  }

  function setNote(id, text) {
    db.notes = db.notes || {};
    db.noteMeta = db.noteMeta || {};
    const clean = String(text || '').trim();
    if (clean) db.notes[id] = clean;
    else delete db.notes[id];
    db.noteMeta[id] = { text: clean, updatedAt: Date.now() };
    save();
  }

  function renderNav() {
    navEl.hidden = Boolean(pState.inPractice);
    navEl.innerHTML = TABS.map(
      (t) =>
        `<button type="button" class="${!pState.inPractice && tab === t.id ? 'on' : ''}" data-tab="${t.id}">${esc(
          t.label
        )}</button>`
    ).join('');
    navEl.querySelectorAll('[data-tab]').forEach((b) => {
      b.addEventListener('click', () => go(b.dataset.tab));
    });
  }

  function centerActiveSubNav() {
    if (!navEl || navEl.hidden) return;
    const on = navEl.querySelector('.on');
    if (on) {
      navEl.scrollLeft = Math.max(0, on.offsetLeft - (navEl.clientWidth - on.clientWidth) / 2);
    }
  }

  function view(html, top = true) {
    renderNav();
    root.innerHTML = html;
    if (top) {
      window.scrollTo(0, 0);
      requestAnimationFrame(centerActiveSubNav);
    }
  }

  let practiceApi;
  let examApi;

  function syncSubjectHash(nextTab, mode = '', historyMode = 'replace') {
    if (historyMode === 'none') return;
    if (typeof history === 'undefined' || typeof location === 'undefined') return;
    const base = `#/subject/${meta.id}/${nextTab || tab}`;
    const target = mode ? `${base}?mode=${encodeURIComponent(mode)}` : base;
    const state = {
      fehSubject: meta.id,
      fehTab: nextTab || tab,
      fehMode: mode || '',
      fehPushedPractice: Boolean(practiceHistoryPushed && (mode === 'practice' || mode === 'summary')),
      fehQueueKey: mode === 'practice' ? pState.session?.queueKey || '' : ''
    };
    if (location.hash !== target) {
      try {
        if (historyMode === 'push') {
          history.pushState(state, '', target);
        } else {
          history.replaceState(state, '', target);
        }
        onHashSynced?.(target);
      } catch {
        // ignore history errors in restricted environments
      }
    } else {
      try {
        history.replaceState(state, '', target);
      } catch {
        // ignore history errors in restricted environments
      }
    }
  }

  function go(id, { restoreScroll = false, historyMode } = {}) {
    if (pState.inPractice) {
      flushPracticeSession();
    } else if (!pState.inSummary && id !== tab) {
      captureTabScroll();
    }
    stopTimer();
    const prevTab = tab;
    const wasInPracticeOrSummary = pState.inPractice || pState.inSummary;
    const nextTab = TABS.some((t) => t.id === id) ? id : 'overview';
    tab = nextTab;
    pState.inPractice = false;
    pState.inSummary = false;
    pState.cardMode = false;
    pState.openScratchpadRequested = false;
    practiceApi?.cleanupScratchpad?.();
    if (nextTab !== 'exams') examApi?.cleanupScratchpad?.();
    // Detach runtime session pointer so mock exams or other tabs never mutate the paused practice session
    pState.session = null;
    pState.isRetention = false;
    pState.isQuick5 = false;
    pState.isRemediation = false;
    pState.remediationMeta = null;
    pState.remediationHintOpen = false;
    pState.paceSec = 0;
    pState.reciteMode = false;
    pState.recitePage = 1;
    pState.reciteOnlyStarred = false;
    pState.reciteShowAll = false;
    pState.reciteMask = false;
    pState.recitePeeked = false;
    practiceHistoryPushed = false;

    const resolvedHistoryMode =
      historyMode !== undefined
        ? historyMode
        : nextTab !== prevTab || wasInPracticeOrSummary
          ? 'push'
          : 'replace';
    syncSubjectHash(tab, '', resolvedHistoryMode);
    emitPracticeState();

    const renderers = {
      overview: () => renderOverviewView(ctx),
      home: () => renderHomeView(ctx),
      sprint: () => renderSprintPlanView(ctx),
      special: () => (specialMeta ? specialMeta.render(ctx) : renderHomeView(ctx)),
      homework: () => (hasHomework ? renderHomeworkView(ctx) : renderHomeView(ctx)),
      types: () => renderTypesView(ctx),
      examples: () => renderExamplesView(ctx),
      subjective: () => renderSubjectiveView(ctx),
      cards: () => renderCardsView(ctx),
      chapters: () => renderChaptersView(ctx),
      errors: () => renderErrorsView(ctx),
      exams: () => examApi.renderExamsView(),
      backup: () => renderBackupView(ctx)
    };
    (renderers[nextTab] || renderers.overview)();
    closeWordPopover();
    if (restoreScroll && typeof window !== 'undefined') {
      const targetY =
        nextTab === 'chapters'
          ? chState.lastScrollY
          : nextTab === 'errors'
            ? errState.lastScrollY
            : nextTab === 'types'
              ? typeState.lastScrollY
              : nextTab === 'subjective'
                ? subState.lastScrollY
                : nextTab === 'homework'
                  ? hwState.lastScrollY
                  : 0;
      if (targetY > 0) {
        requestAnimationFrame(() => window.scrollTo(0, targetY));
      }
    }
  }

  function exitPractice({ notifyUser = true } = {}) {
    closeWordPopover();
    const wasInPractice = pState.inPractice;
    if (wasInPractice) {
      flushPracticeSession();
      if (notifyUser) onNotify('学习进度与草稿已自动保存，下次可一键继续');
    }
    const canPopHistory =
      practiceHistoryPushed &&
      typeof window !== 'undefined' &&
      typeof history !== 'undefined' &&
      typeof history.back === 'function' &&
      Boolean(history.state?.fehPushedPractice);
    if (canPopHistory) {
      suppressNextExitToast = true;
      history.back();
      return;
    }
    go(tab, { restoreScroll: true, historyMode: 'replace' });
  }

  function showSessionSummary(focusSnap = null) {
    stopTimer();
    practiceApi?.cleanupScratchpad?.();
    const sess = pState.session;
    pState.inPractice = false;
    pState.inSummary = true;
    pState.paceSec = 0;

    // Stop active focus timer & exit strict mode on settlement so timer doesn't keep running without exit controls
    const fm = getFocusManager(onNotify);
    if (!focusSnap && fm.getSnapshot().active) {
      focusSnap = fm.exitFocus({ finishTimer: true });
      if (typeof document !== 'undefined' && document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    }

    if (sess?.isQuick5 && (sess.ledger?.answered || 0) >= 1) {
      recordQuickStartCompletion(meta.id);
    }

    const activeScopeId = getPlanScopeId(meta.collegeId, loadUserProfile());
    const todayKey = getLocalDateKey();

    let remediationStats = null;
    if (sess?.isRemediation) {
      const queue = Array.isArray(sess.queue) ? sess.queue : [];
      const slots = sess.resolvedSlots || {};
      const fixedIds = [];
      const assistedFixedIds = [];
      const stillStuckIds = [];
      const skippedIds = [];
      const attemptedIds = [];
      const revealedOnlyIds = [];

      for (let i = 0; i < queue.length; i++) {
        const qid = queue[i];
        const slot = slots[slotKeyFor(i, qid)] || null;
        const out = slot?.outcome ?? sess.ledger?.itemOutcomes?.[qid] ?? null;
        if (
          out === OUTCOMES.INDEPENDENT_CORRECT ||
          out === OUTCOMES.SUBJECTIVE_CORRECT ||
          out === OUTCOMES.PAPER_SELF_CORRECT
        ) {
          if (slot?.usedHint) {
            assistedFixedIds.push(qid);
          } else {
            fixedIds.push(qid);
          }
          attemptedIds.push(qid);
        } else if (out === OUTCOMES.HINT_CORRECT || out === OUTCOMES.GUESSED_CORRECT) {
          assistedFixedIds.push(qid);
          attemptedIds.push(qid);
        } else if (
          out === OUTCOMES.INDEPENDENT_WRONG ||
          out === OUTCOMES.SUBJECTIVE_WRONG ||
          out === OUTCOMES.PAPER_SELF_WRONG
        ) {
          stillStuckIds.push(qid);
          attemptedIds.push(qid);
        } else if (out === OUTCOMES.REVEALED_ONLY) {
          revealedOnlyIds.push(qid);
          stillStuckIds.push(qid);
        } else {
          skippedIds.push(qid);
        }
      }

      remediationStats = {
        shownCount: queue.length,
        attemptedCount: attemptedIds.length,
        fixedCount: fixedIds.length,
        assistedFixedCount: assistedFixedIds.length,
        stillStuckCount: stillStuckIds.length,
        revealedOnlyCount: revealedOnlyIds.length,
        skippedCount: skippedIds.length,
        shownIds: [...queue],
        attemptedIds,
        fixedIds,
        assistedFixedIds,
        stillStuckIds,
        revealedOnlyIds,
        skippedIds
      };

      if (sess.remediationMeta?.fingerprint) {
        markRemediationCompleted(sess.remediationMeta.fingerprint, {
          dateKey: todayKey,
          scopeId: activeScopeId,
          count: fixedIds.length,
          itemIds: fixedIds,
          shownIds: queue,
          attemptedIds,
          fixedIds,
          assistedFixedIds,
          stillStuckIds,
          skippedIds
        });
      }
    }

    let retentionCohort = null;
    let retentionBatchCohort = null;
    if (sess?.isRetention) {
      const snap = getRetentionCohortSnapshot(activeScopeId || meta.collegeId || 'global', todayKey);
      const allEvs = loadStudyEvents();
      const batchItems = snap?.batchExpectedItems?.length
        ? snap.batchExpectedItems
        : (sess.queue || []).map((id) => ({ subjectId: meta.id, itemId: id, itemType: isCardId(id) ? 'card' : 'question' }));
      const fullItems = snap?.fullExpectedItems?.length
        ? snap.fullExpectedItems
        : snap?.expectedItems?.length
          ? snap.expectedItems
          : batchItems;

      retentionCohort = computeRetentionCohortMetrics({
        expectedItems: fullItems,
        events: allEvs,
        targetDateKey: todayKey,
        scopeId: activeScopeId
      });
      retentionBatchCohort = computeRetentionCohortMetrics({
        expectedItems: batchItems,
        events: allEvs,
        targetDateKey: todayKey,
        scopeId: activeScopeId
      });
    }

    const achRes = evaluateAchievements({ ...subjectDataMap, [meta.id]: data });
    const summaryObj = {
      subjectId: meta.id,
      taskId: sess?.taskId || null,
      taskTitle: sess?.taskTitle || `${meta.shortName} 练习`,
      isRetention: Boolean(sess?.isRetention),
      isQuick5: Boolean(sess?.isQuick5),
      isRemediation: Boolean(sess?.isRemediation),
      reciteMode: Boolean(sess?.reciteMode),
      recitedCount: Array.isArray(sess?.recitedIds) ? sess.recitedIds.length : 0,
      queueIds: Array.isArray(sess?.queue) ? [...sess.queue] : [],
      remediationMeta: sess?.remediationMeta || null,
      remediationStats,
      lastQuick5Ids: sess?.isQuick5 ? [...(sess.queue || [])] : [],
      retentionCohort,
      retentionBatchCohort,
      ledger: sess?.ledger || null,
      focusEffectiveSec: focusSnap?.effectiveSec || 0,
      newlyUnlocked: achRes.newlyUnlocked,
      finishedAt: Date.now()
    };

    clearActiveSession(
      sess
        ? {
            subjectId: meta.id,
            queueKey: sess.queueKey || '',
            queueFingerprint: sess.queueFingerprint || ''
          }
        : null
    );
    saveLastSummary(summaryObj);
    pState.session = null;
    pState.isRemediation = false;
    pState.remediationMeta = null;
    syncSubjectHash(tab, 'summary', 'replace');
    emitPracticeState();

    const collegeTodayHash = meta.collegeId ? `#/college/${meta.collegeId}` : '#/';
    const collegeTomorrowHash = meta.collegeId ? `#/college/${meta.collegeId}?plan=tomorrow` : '#/today?plan=tomorrow';

    renderNav();
    renderStudySummaryView(root, {
      summary: summaryObj,
      scopeId: activeScopeId,
      subjectDataMap: { ...subjectDataMap, [meta.id]: data },
      onRetryWrong: (wrongIds) => {
        if (wrongIds.length) start(wrongIds, 0, { taskTitle: `${meta.shortName} · 本轮错题复练`, historyMode: 'replace' });
      },
      onSelfTestQueue: (qIds) => {
        if (qIds?.length) {
          start(qIds, 0, {
            reciteMode: false,
            taskTitle: `${meta.shortName} · 背诵后自测`,
            historyMode: 'replace'
          });
        }
      },
      onReciteAgain: (qIds) => {
        if (qIds?.length) {
          start(qIds, 0, {
            reciteMode: true,
            taskTitle: `${meta.shortName} · 背诵模式`,
            historyMode: 'replace'
          });
        }
      },
      onContinueExtra: () => {
        const unseen = Q.filter((q) => !done(q));
        const pool = unseen.length ? unseen : Q;
        start(shuffle(ids(pool)).slice(0, Math.min(10, pool.length)), 0, {
          taskTitle: `${meta.shortName} · 额外加练`,
          historyMode: 'replace'
        });
      },
      onQuick5More: () => {
        if (typeof onLaunchQuick5 === 'function') onLaunchQuick5({ excludeIds: summaryObj.lastQuick5Ids });
        else location.hash = collegeTodayHash;
      },
      onSwitchSubject: () => {
        recordSkippedChoice(activeScopeId || meta.collegeId || 'global', {
          dateKey: todayKey,
          subjectId: meta.id
        });
        location.hash = collegeTodayHash;
      },
      onGoTodayPlan: () => {
        location.hash = collegeTodayHash;
      },
      onGoTomorrowPlan: () => {
        location.hash = collegeTomorrowHash;
      },
      onFinishToday: () => {
        recordVoluntaryStop(activeScopeId || meta.collegeId || 'global', {
          dateKey: todayKey,
          reason: '结算页选择今天到这里'
        });
        location.hash = collegeTodayHash;
      },
      onBackSubject: () => exitPractice({ notifyUser: false })
    });
    window.scrollTo(0, 0);
  }

  function start(qIds, i = 0, opts = {}) {
    if (!qIds || !qIds.length) {
      onNotify('当前没有可练的题目');
      return;
    }
    if (i && typeof i === 'object') {
      opts = i;
      i = 0;
    }
    const safeOpts = opts && typeof opts === 'object' ? opts : {};
    if (!pState.inPractice && !pState.inSummary) {
      captureTabScroll();
    }
    stopTimer();
    const validIds = qIds.filter((id) => Boolean(byId(id)));
    if (!validIds.length) {
      onNotify('当前队列暂无有效题目');
      return;
    }
    const rawIdx = Number(i);
    const startIdx = Number.isFinite(rawIdx) ? Math.max(0, Math.min(Math.floor(rawIdx), validIds.length - 1)) : 0;

    const resolvedHistoryMode =
      safeOpts.historyMode !== undefined
        ? safeOpts.historyMode
        : pState.inPractice || pState.inSummary
          ? 'replace'
          : 'push';
    if (resolvedHistoryMode === 'push') {
      practiceHistoryPushed = true;
    } else if (resolvedHistoryMode === 'replace' && !pState.inPractice && !pState.inSummary) {
      practiceHistoryPushed = false;
    }

    const profile = loadUserProfile();
    const activeScopeId = getPlanScopeId(meta.collegeId, profile);

    pState.inPractice = true;
    pState.inSummary = false;
    pState.queue = [...validIds];
    pState.cardMode = safeOpts.cardMode != null ? Boolean(safeOpts.cardMode) : !get(pState.queue[startIdx]);
    pState.paceSec = Number(safeOpts.paceSec || 0);
    pState.isRetention = Boolean(safeOpts.isRetention);
    pState.isQuick5 = Boolean(safeOpts.isQuick5);
    pState.isRemediation = Boolean(safeOpts.isRemediation);
    pState.remediationMeta = safeOpts.remediationMeta || null;
    pState.remediationHintOpen = false;
    pState.remediationAttempts = {};
    pState.openScratchpadRequested = Boolean(safeOpts.openScratchpad);
    const allowRecite = !pState.isRetention && !pState.isRemediation;
    pState.reciteMode = allowRecite && Boolean(safeOpts.reciteMode);
    pState.reciteLayout =
      safeOpts.reciteLayout === 'all' || safeOpts.reciteLayout === 'single'
        ? safeOpts.reciteLayout
        : loadPreferredReciteLayout();
    pState.recitePage = Math.floor(startIdx / RECITE_PAGE_SIZE) + 1;
    pState.reciteOnlyStarred = false;
    pState.reciteCompact = false;
    pState.reciteShowAll = false;
    pState.reciteMask = false;
    pState.recitePeeked = false;

    pState.session = createSessionRecord({
      subjectId: meta.id,
      queue: pState.queue,
      idx: startIdx,
      mode:
        safeOpts.mode ||
        (safeOpts.isRemediation ? 'remediation' : safeOpts.isRetention ? 'retention' : safeOpts.isQuick5 ? 'quick5' : 'practice'),
      taskId: safeOpts.taskId || null,
      taskTitle: safeOpts.taskTitle || '',
      isRetention: pState.isRetention,
      isQuick5: pState.isQuick5,
      isRemediation: pState.isRemediation,
      remediationMeta: pState.remediationMeta,
      paceSec: pState.paceSec,
      cardMode: pState.cardMode,
      reciteMode: pState.reciteMode,
      reciteLayout: pState.reciteLayout,
      queueKey: safeOpts.queueKey || '',
      originTab: tab,
      scopeId: activeScopeId,
      collegeId: meta.collegeId || null,
      majorId: profile?.majorId || '',
      dateKey: getLocalDateKey()
    });
    pState.session.resolvedSlots = {};
    pState.session.hintUsedSlots = {};
    pState.session.remediationAttempts = {};
    pState.session.recitedIds = [];
    saveActiveSession(pState.session);
    syncSubjectHash(tab, 'practice', resolvedHistoryMode);
    emitPracticeState();

    const fm = getFocusManager(onNotify);
    if (fm.getSnapshot().active) {
      fm.timer.setSubject(meta.id, safeOpts.taskId || null);
    }

    move(startIdx, { skipCurrentOnLeave: false });
  }

  function applySlotState(slotState, fallbackDraft = [], slotKey = '') {
    const persistedHintUsed = Boolean(
      slotState?.usedHint || (slotKey && pState.session?.hintUsedSlots?.[slotKey])
    );
    if (slotState && slotState.shown) {
      pState.draft = Array.isArray(slotState.draft) ? [...slotState.draft] : [...fallbackDraft];
      pState.shown = true;
      pState.outcome = slotState.outcome ?? null;
      pState.result = slotState.result ?? null;
      pState.usedHint = persistedHintUsed;
      pState.lastStatSnap = slotState.lastStatSnap ?? null;
      pState.lastEventId = slotState.lastEventId ?? null;
      pState.cooledDownHint = Boolean(slotState.cooledDownHint);
      pState.mistakeReason = slotState.mistakeReason ?? null;
      pState.mistakeReflection = slotState.mistakeReflection || '';
      return true;
    }
    pState.draft = Array.isArray(fallbackDraft) ? [...fallbackDraft] : [];
    pState.shown = false;
    pState.outcome = null;
    pState.result = null;
    pState.usedHint = persistedHintUsed;
    pState.lastStatSnap = null;
    pState.lastEventId = null;
    pState.mistakeReason = null;
    pState.mistakeReflection = '';
    pState.cooledDownHint = false;
    return false;
  }

  function resumeSession(savedSession, opts = {}) {
    if (!savedSession || !Array.isArray(savedSession.queue) || !savedSession.queue.length) return;
    if (!pState.inPractice && !pState.inSummary) {
      captureTabScroll();
    }
    stopTimer();
    const validIds = savedSession.queue.filter((id) => Boolean(byId(id)));
    if (!validIds.length) {
      clearActiveSession();
      onNotify('上次会话题目已不可用，已重置');
      return;
    }
    const rawIdx = Number(savedSession.idx);
    const safeIdx = Number.isFinite(rawIdx) ? Math.max(0, Math.min(Math.floor(rawIdx), validIds.length - 1)) : 0;

    const resolvedHistoryMode =
      opts.historyMode !== undefined
        ? opts.historyMode
        : pState.inPractice || pState.inSummary
          ? 'replace'
          : 'push';
    if (resolvedHistoryMode === 'push') {
      practiceHistoryPushed = true;
    } else if (resolvedHistoryMode === 'replace' && !pState.inPractice && !pState.inSummary) {
      practiceHistoryPushed = false;
    }

    pState.inPractice = true;
    pState.inSummary = false;
    pState.queue = validIds;
    pState.idx = safeIdx;
    pState.cardMode = !get(pState.queue[pState.idx]);
    pState.paceSec = Number(savedSession.paceSec || 0);
    pState.isRetention = Boolean(savedSession.isRetention);
    pState.isQuick5 = Boolean(savedSession.isQuick5);
    pState.isRemediation = Boolean(savedSession.isRemediation);
    pState.remediationMeta = savedSession.remediationMeta || null;
    pState.remediationHintOpen = false;
    pState.remediationAttempts =
      savedSession.remediationAttempts && typeof savedSession.remediationAttempts === 'object'
        ? { ...savedSession.remediationAttempts }
        : {};
    pState.clozeMode = false;
    pState.bilingualMode = false;
    pState.paceLeft = pState.paceSec;
    const allowRecite = !pState.isRetention && !pState.isRemediation;
    pState.reciteMode = allowRecite && Boolean(savedSession.reciteMode);
    pState.reciteLayout =
      savedSession.reciteLayout === 'all' || savedSession.reciteLayout === 'single'
        ? savedSession.reciteLayout
        : loadPreferredReciteLayout();
    pState.recitePage = Math.floor(safeIdx / RECITE_PAGE_SIZE) + 1;
    pState.reciteOnlyStarred = false;
    pState.reciteCompact = false;
    pState.reciteShowAll = false;
    pState.reciteMask = false;
    pState.recitePeeked = false;

    const resolvedSlots =
      savedSession.resolvedSlots && typeof savedSession.resolvedSlots === 'object'
        ? { ...savedSession.resolvedSlots }
        : {};
    const hintUsedSlots =
      savedSession.hintUsedSlots && typeof savedSession.hintUsedSlots === 'object'
        ? { ...savedSession.hintUsedSlots }
        : {};
    const recitedIds = Array.isArray(savedSession.recitedIds) ? [...savedSession.recitedIds] : [];
    const curSlotKey = slotKeyFor(pState.idx, pState.queue[pState.idx]);
    const curSlot = resolvedSlots[curSlotKey] || null;

    pState.session = {
      ...savedSession,
      queue: validIds,
      idx: pState.idx,
      originTab: savedSession.originTab || tab,
      reciteMode: pState.reciteMode,
      reciteLayout: pState.reciteLayout,
      recitedIds,
      resolvedSlots,
      hintUsedSlots,
      remediationAttempts: { ...pState.remediationAttempts },
      itemStartedAt: Date.now()
    };
    if (pState.reciteMode && pState.queue[pState.idx] && !pState.session.recitedIds.includes(pState.queue[pState.idx])) {
      pState.session.recitedIds.push(pState.queue[pState.idx]);
    }
    applySlotState(curSlot, Array.isArray(savedSession.draft) ? savedSession.draft : [], curSlotKey);
    saveActiveSession(pState.session);
    syncSubjectHash(tab, 'practice', resolvedHistoryMode);
    emitPracticeState();
    practiceApi.renderPracticeView(true);
    startPaceCountdown();
  }

  function startPaceCountdown() {
    if (paceTimer) {
      clearInterval(paceTimer);
      paceTimer = null;
    }
    if (sprintTimer) {
      clearInterval(sprintTimer);
      sprintTimer = null;
    }
    if (!pState.paceSec || pState.shown || pState.reciteMode) return;
    pState.paceLeft = pState.paceSec;
    paceTimer = setInterval(() => {
      if (!pState.inPractice || pState.shown) {
        clearInterval(paceTimer);
        paceTimer = null;
        return;
      }
      pState.paceLeft = Math.max(0, pState.paceLeft - 1);
      const el = root.querySelector('#paceClock');
      if (el) {
        el.textContent = pState.paceLeft > 0 ? `⏱ 本题建议 ${pState.paceLeft}s` : '⚠ 已超建议用时';
        el.classList.toggle('urgent', pState.paceLeft <= 10);
      }
    }, 1000);
  }

  function markRecitedIds(itemIds = []) {
    if (!pState.session || !Array.isArray(itemIds) || !itemIds.length) return;
    pState.session.recitedIds = Array.isArray(pState.session.recitedIds) ? pState.session.recitedIds : [];
    let added = false;
    for (const id of itemIds) {
      if (id && !pState.session.recitedIds.includes(id)) {
        pState.session.recitedIds.push(id);
        added = true;
      }
    }
    if (added) saveActiveSession(pState.session);
  }

  function move(i, { skipCurrentOnLeave = true } = {}) {
    closeWordPopover();
    const safeNextIdx = Number.isFinite(Number(i)) ? Math.floor(Number(i)) : 0;
    // P0 #4 Fix: moving forward without answering records an explicit SKIPPED event (never completed!)
    // In recite mode, browsing questions with answers shown is intentional study and never logs SKIPPED.
    if (
      !pState.reciteMode &&
      skipCurrentOnLeave &&
      pState.inPractice &&
      safeNextIdx > pState.idx &&
      !pState.shown &&
      pState.outcome === null
    ) {
      const curItem = byId(pState.queue[pState.idx]);
      if (curItem) {
        logAttempt(curItem, OUTCOMES.SKIPPED, { durationSec: 0 });
      }
    }

    stopTimer();
    pState.idx = Math.max(0, safeNextIdx);
    if (pState.idx >= pState.queue.length) {
      showSessionSummary();
      return;
    }

    const curItemId = pState.queue[pState.idx];
    const curSlotKey = slotKeyFor(pState.idx, curItemId);
    const savedSlot = pState.session?.resolvedSlots?.[curSlotKey] || null;
    applySlotState(savedSlot, [], curSlotKey);
    pState.remediationHintOpen = false;
    pState.clozeMode = false;
    pState.bilingualMode = false;
    pState.paceLeft = pState.paceSec;
    pState.recitePage = Math.floor(pState.idx / RECITE_PAGE_SIZE) + 1;
    pState.recitePeeked = false;

    const cur = byId(curItemId);
    // Support mixed question + flashcard queues (e.g. 5-min quick start!)
    pState.cardMode = !get(curItemId);
    if (!pState.cardMode && cur) {
      db.last = cur.id;
      save();
    }
    if (pState.session) {
      pState.session.idx = pState.idx;
      pState.session.draft = [...pState.draft];
      pState.session.cardMode = pState.cardMode;
      pState.session.reciteMode = pState.reciteMode;
      pState.session.reciteLayout = pState.reciteLayout;
      pState.session.itemStartedAt = Date.now();
      if (pState.reciteMode && curItemId) {
        pState.session.recitedIds = Array.isArray(pState.session.recitedIds) ? pState.session.recitedIds : [];
        if (!pState.session.recitedIds.includes(curItemId)) {
          pState.session.recitedIds.push(curItemId);
        }
      }
      saveActiveSession(pState.session);
    }

    practiceApi.renderPracticeView(true);
    startPaceCountdown();
  }

  const ctx = {
    root,
    navEl,
    meta,
    data,
    cfg,
    CHAPTERS,
    Q,
    EXAMPLES,
    CARDS,
    TYPES,
    TYPE_META,
    SUB_TYPES,
    get,
    byId,
    byType,
    byCh,
    ids,
    unique,
    shuffle,
    bar,
    fold,
    getDb: () => db,
    setDb: (next) => {
      db = next;
    },
    save,
    syncVariantStats,
    syncSlotState,
    stopTimer,
    startPaceCountdown,
    markRecitedIds,
    savePreferredReciteLayout,
    RECITE_PAGE_SIZE,
    setExamTimer: (t) => {
      examTimer = t;
    },
    setSprintTimer: (t) => {
      if (sprintTimer) clearInterval(sprintTimer);
      sprintTimer = t;
    },
    setFocusBarUnsub: (fn) => {
      if (unsubFocusBar) unsubFocusBar();
      unsubFocusBar = fn;
    },
    stat,
    done,
    wrong,
    due,
    mastered,
    level,
    countDone,
    countMastered,
    chapterAccuracy,
    qLabel,
    logAttempt,
    reclassifyAttempt,
    isStarred,
    toggleStar,
    getNote,
    setNote,
    view,
    go,
    exitPractice,
    start,
    resumeSession,
    showSessionSummary,
    move,
    getTab: () => tab,
    persistBrowseState,
    pState,
    typeState,
    subState,
    chState,
    errState,
    specialState,
    sprintState,
    hwState,
    hasHomework,
    homeworkCount,
    specialMeta,
    onNotify,
    onOpenSync,
    onOpenWardrobe,
    openCheatsheet: () => openCheatsheetModal({ meta, data }),
    openCramPrint: () => openCramPrintModal({ meta, data, db, isWrong: wrong, onNotify }),
    openVariant: (q) =>
      openVariantModal({
        subjectId: meta.id,
        variantKey: q.id,
        img: q.img || [],
        db,
        onNotify,
        onRecorded: syncVariantStats
      }),
    openChapterDiagnostic: (chapter) =>
      openChapterDiagnosticModal({
        subjectMeta: meta,
        chapter,
        allQuestions: Q,
        db,
        onCompleted: () => {
          db = loadSubjectDB(meta.id);
          if (!pState.inPractice) go(tab);
        },
        onStartDrill: (qIds, title) => start(qIds, 0, { taskTitle: title }),
        onOpenGuide: () => {
          const cIdx = CHAPTERS.findIndex((c) => c.ch === chapter?.ch);
          if (cIdx >= 0) chState.ch = cIdx;
          go('chapters');
        },
        onNotify
      }),
    beginExamTemplate: (...args) => examApi.beginExamTemplate(...args)
  };

  practiceApi = createPracticeHandlers(ctx);
  examApi = createExamHandlers(ctx);

  /**
   * P0 #8 Fix: Conflict-free keyboard shortcuts.
   * - Disabled whenever any <dialog open> is open or user is typing in INPUT/TEXTAREA/SELECT/contentEditable.
   * - A/B/C/D and 1/2/3/4 cleanly select options (C NEVER opens cheatsheet!).
   * - Shift+C opens cheatsheet.
   */
  function onKeyDown(e) {
    if (!pState.inPractice) return;
    if (document.body?.classList?.contains?.('scratchpad-fullscreen')) return;
    if (document.querySelector('dialog[open]')) return;
    const active = document.activeElement;
    if (active && active.closest?.('#scicalcDrawer')) return;
    if (active && (['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName) || active.isContentEditable)) {
      return;
    }
    const x = byId(pState.queue[pState.idx]);
    if (!x) return;

    // Shift+C opens cheatsheet (never conflicts with option C!)
    if (e.shiftKey && (e.key === 'C' || e.key === 'c')) {
      e.preventDefault();
      ctx.openCheatsheet();
      return;
    }

    // Shift+D toggles side-by-side freeform scratchpad
    if (e.shiftKey && (e.key === 'D' || e.key === 'd') && !pState.cardMode) {
      e.preventDefault();
      practiceApi.toggleScratchpad?.();
      return;
    }

    // R toggles recite mode (when allowed, not in closed-book retention/remediation)
    if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.key === 'r' || e.key === 'R')) {
      if (!pState.isRetention && !pState.isRemediation) {
        e.preventDefault();
        practiceApi.setReciteMode?.(!pState.reciteMode);
      }
      return;
    }

    if (e.key === 'Escape' && isWordPopoverOpen()) {
      e.preventDefault();
      closeWordPopover();
      return;
    }

    // In recite mode, handle clean keyboard navigation without modifying quiz state
    if (pState.reciteMode) {
      if (pState.reciteLayout === 'all') {
        return;
      }
      if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 's' || e.key === 'S') && !pState.cardMode) {
        e.preventDefault();
        toggleStar(x.id);
        practiceApi.renderPracticeView(false);
        return;
      }
      const isInteractiveFocus =
        active &&
        (active.tagName === 'SUMMARY' ||
          active.classList?.contains('clozeBlank') ||
          active.classList?.contains('biRow') ||
          active.classList?.contains('engWord'));
      if (isInteractiveFocus && (e.key === 'Enter' || e.key === ' ')) {
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (pState.reciteMask && !pState.recitePeeked) {
          practiceApi.peekReciteAnswer?.();
        } else {
          move(pState.idx + 1, { skipCurrentOnLeave: false });
        }
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        move(pState.idx + 1, { skipCurrentOnLeave: false });
        return;
      }
      if (e.key === 'ArrowLeft' && pState.idx > 0) {
        e.preventDefault();
        move(pState.idx - 1, { skipCurrentOnLeave: false });
        return;
      }
      return;
    }

    if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 's' || e.key === 'S') && !pState.cardMode) {
      e.preventDefault();
      toggleStar(x.id);
      practiceApi.renderPracticeView(false);
      return;
    }

    // Space flips flashcard only (never hijack Space scrolling on regular questions!)
    if (e.key === ' ' && !pState.shown && pState.cardMode) {
      e.preventDefault();
      practiceApi.reveal();
      return;
    }

    // After answer is shown and awaiting self-mark (flashcard or subjective)
    if (pState.shown && pState.result === null && (pState.cardMode || isSubjective(x))) {
      if (e.key === '1' || e.key === 'ArrowLeft') {
        e.preventDefault();
        practiceApi.selfMark(false);
        return;
      }
      if (e.key === '2' || e.key === 'ArrowRight') {
        e.preventDefault();
        practiceApi.selfMark(true);
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        onNotify('请先按 1/←（没记住）或 2/→（已掌握）完成自评');
        return;
      }
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (!pState.shown) {
        if (!pState.cardMode && !isSubjective(x) && !isAnswered(x, pState.draft)) {
          onNotify('请先选择或填写答案后再提交（若确实不会，请点击「直接看答案」）');
          return;
        }
        practiceApi.reveal();
      } else {
        move(pState.idx + 1);
      }
      return;
    }

    if (pState.shown) {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        move(pState.idx + 1);
      } else if (e.key === 'ArrowLeft' && pState.idx > 0) {
        e.preventDefault();
        move(pState.idx - 1, { skipCurrentOnLeave: false });
      }
      return;
    }

    if (pState.shown || pState.cardMode || e.ctrlKey || e.metaKey || e.altKey) return;
    const mode = getMode(x);
    if ((mode === 'single' || mode === 'multi') && '1234abcdABCD'.includes(e.key)) {
      const map = { '1': 'A', '2': 'B', '3': 'C', '4': 'D' };
      const k = map[e.key] || e.key.toUpperCase();
      if (x.o['ABCDEFGH'.indexOf(k)]) {
        e.preventDefault();
        practiceApi.toggleOpt(k);
      }
    } else if (mode === 'judge' && (e.key === '1' || e.key === '2')) {
      e.preventDefault();
      practiceApi.toggleOpt(e.key === '1' ? '对' : '错');
    }
  }

  function onPageHide() {
    flushPracticeSession();
    examApi?.flushScratchpad?.();
  }

  function onVisibilityChange() {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      flushPracticeSession();
      examApi?.flushScratchpad?.();
    }
  }

  function syncRoute(nextTab, params, opts = {}) {
    const safeTab = TABS.some((t) => t.id === nextTab) ? nextTab : 'overview';
    const nextMode = params?.get?.('mode') || '';

    if (opts?.launchOptions?.resumeSession) {
      tab = safeTab;
      resumeSession(opts.launchOptions.resumeSession, { historyMode: 'replace' });
      return;
    }
    if (opts?.launchOptions?.queueIds?.length) {
      tab = safeTab;
      start(opts.launchOptions.queueIds, opts.launchOptions.startIdx || 0, {
        ...opts.launchOptions,
        historyMode: 'replace'
      });
      return;
    }

    if (nextMode === 'practice') {
      if (pState.inPractice && tab === safeTab) return;
      const stateQueueKey = typeof history !== 'undefined' ? history.state?.fehQueueKey || '' : '';
      const saved =
        (stateQueueKey ? findSavedQueueSession(meta.id, { queueKey: stateQueueKey }) : null) || loadActiveSession();
      if (saved && saved.subjectId === meta.id) {
        tab = safeTab;
        practiceHistoryPushed = Boolean(typeof history !== 'undefined' && history.state?.fehPushedPractice);
        resumeSession(saved, { historyMode: 'none' });
      } else {
        go(safeTab, { historyMode: 'replace' });
      }
      return;
    }

    if (nextMode === 'summary') {
      if (pState.inSummary && tab === safeTab) return;
      go(safeTab, { historyMode: 'replace' });
      return;
    }

    if (!pState.inPractice && !pState.inSummary && tab === safeTab) return;

    const leavingPractice = pState.inPractice;
    if (leavingPractice) {
      flushPracticeSession();
      if (!suppressNextExitToast) {
        onNotify('已返回上一页，做题进度已自动保存');
      }
    }
    suppressNextExitToast = false;
    go(safeTab, { restoreScroll: true, historyMode: 'none' });
  }

  return {
    mount() {
      document.addEventListener('keydown', onKeyDown);
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', onVisibilityChange);
      }
      if (typeof window !== 'undefined') {
        window.addEventListener('feh:variant-stats-updated', onVariantStatsUpdated);
        window.addEventListener('resize', centerActiveSubNav);
        window.addEventListener('pagehide', onPageHide);
      }
      if (launchOptions?.resumeSession) {
        resumeSession(launchOptions.resumeSession, { historyMode: 'replace' });
      } else if (launchOptions?.queueIds?.length) {
        start(launchOptions.queueIds, launchOptions.startIdx || 0, { ...launchOptions, historyMode: 'replace' });
      } else if (initialMode === 'practice') {
        const stateQueueKey = typeof history !== 'undefined' ? history.state?.fehQueueKey || '' : '';
        const saved =
          (stateQueueKey ? findSavedQueueSession(meta.id, { queueKey: stateQueueKey }) : null) || loadActiveSession();
        if (saved && saved.subjectId === meta.id) {
          resumeSession(saved, { historyMode: 'replace' });
        } else {
          go(tab, { historyMode: 'replace' });
        }
      } else {
        go(tab, { historyMode: 'replace' });
      }
    },
    syncRoute,
    isInPractice() {
      return Boolean(pState.inPractice || pState.inSummary);
    },
    exitPractice,
    reloadFromStorage() {
      db = loadSubjectDB(meta.id);
      if (!pState.inPractice) go(tab, { historyMode: 'replace' });
    },
    destroy() {
      closeWordPopover();
      flushPracticeSession();
      stopTimer();
      practiceApi?.cleanupScratchpad?.();
      examApi?.cleanupScratchpad?.();
      document.removeEventListener('keydown', onKeyDown);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('feh:variant-stats-updated', onVariantStatsUpdated);
        window.removeEventListener('resize', centerActiveSubNav);
        window.removeEventListener('pagehide', onPageHide);
      }
    }
  };
}
