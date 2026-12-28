import { esc } from '../core/render.js';
import { getMode, isSubjective } from '../core/judge.js';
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
import { isDueStat, isCardId } from '../core/reviewScheduler.js';
import { recordStudyEvent, recordQuickStartCompletion, replaceStudyEventOutcome } from '../core/studyEvents.js';
import { markPlanTaskProgress } from '../core/studyPlanner.js';
import { loadUserProfile, getPlanScopeId } from '../core/userProfile.js';
import {
  createSessionRecord,
  recordOutcomeInLedger,
  replaceOutcomeInLedger,
  saveActiveSession,
  clearActiveSession,
  saveLastSummary
} from '../core/studySession.js';
import { evaluateAchievements } from '../core/achievements.js';
import { getFocusManager } from './focusMode.js';
import { renderStudySummaryView } from './studySummary.js';
import { openCheatsheetModal } from './cheatsheetModal.js';
import { openCramPrintModal } from './cramPrintModal.js';
import { openVariantModal } from './variantModal.js';
import { openChapterDiagnosticModal } from './diagnosticModal.js';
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
  launchOptions = null,
  subjectDataMap = {},
  onNotify,
  onOpenSync,
  onLaunchQuick5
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

  const pState = {
    inPractice: false,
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
    session: null
  };

  const typeState = {
    t: TYPES[0] || '',
    ch: -1,
    src: 'all',
    q: '',
    conceal: false,
    page: 1,
    allTypes: false
  };
  const subState = { t: 'all', ch: -1, q: '', conceal: false, onlyMark: '', studyMode: 'normal' };
  const chState = { ch: 0, lastScrollY: 0 };
  const errState = { filter: 'all', lastScrollY: 0 };
  const specialState = {};
  const sprintState = {};
  const hwState = { ch: -2, filter: 'all', q: '', conceal: false };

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
    const { stat: nextStat, cooledDown, changed } = applyOutcomeToStat(prev, outcome, days);

    if (changed) {
      db.stats[x.id] = nextStat;
      save();
    }

    const nowMastered = isMasteredStat(nextStat);
    const newlyMastered = !wasMastered && nowMastered;
    const conqueredWrong = wasWeak && nowMastered;

    const fm = getFocusManager(onNotify);
    const focusRunning = fm.getSnapshot().active && fm.getSnapshot().running;
    const attachSession = !opts.detachSession && pState.inPractice && Boolean(pState.session);
    const activeMode = opts.mode || (attachSession ? pState.session.mode : null) || 'practice';
    const activeTaskId = opts.taskId !== undefined ? opts.taskId : attachSession ? pState.session.taskId || null : null;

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

    // Only real answered items (not skipped or revealed_only) advance daily plan targets
    if (outcome !== OUTCOMES.SKIPPED && outcome !== OUTCOMES.REVEALED_ONLY) {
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

  function syncSubjectHash(nextTab, mode = '') {
    if (typeof history === 'undefined' || typeof location === 'undefined') return;
    const base = `#/subject/${meta.id}/${nextTab || tab}`;
    const target = mode ? `${base}?mode=${encodeURIComponent(mode)}` : base;
    if (location.hash !== target) {
      try {
        history.replaceState(null, '', target);
      } catch {
        // ignore history errors in restricted environments
      }
    }
  }

  function go(id, { restoreScroll = false } = {}) {
    stopTimer();
    const wasInPractice = pState.inPractice;
    tab = id;
    pState.inPractice = false;
    pState.cardMode = false;
    // Detach runtime session pointer so mock exams or other tabs never mutate the paused practice session
    pState.session = null;
    pState.isRetention = false;
    pState.isQuick5 = false;
    pState.paceSec = 0;
    syncSubjectHash(tab);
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
    (renderers[id] || renderers.overview)();
    if ((restoreScroll || wasInPractice) && typeof window !== 'undefined') {
      const targetY = id === 'chapters' ? chState.lastScrollY : id === 'errors' ? errState.lastScrollY : 0;
      if (targetY > 0) {
        requestAnimationFrame(() => window.scrollTo(0, targetY));
      }
    }
  }

  function showSessionSummary(focusSnap = null) {
    stopTimer();
    const sess = pState.session;
    pState.inPractice = false;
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

    const achRes = evaluateAchievements({ ...subjectDataMap, [meta.id]: data });
    const summaryObj = {
      subjectId: meta.id,
      taskId: sess?.taskId || null,
      taskTitle: sess?.taskTitle || `${meta.shortName} 练习`,
      isRetention: Boolean(sess?.isRetention),
      isQuick5: Boolean(sess?.isQuick5),
      ledger: sess?.ledger || null,
      focusEffectiveSec: focusSnap?.effectiveSec || 0,
      newlyUnlocked: achRes.newlyUnlocked,
      finishedAt: Date.now()
    };

    clearActiveSession();
    saveLastSummary(summaryObj);
    pState.session = null;
    syncSubjectHash(tab, 'summary');

    const activeScopeId = getPlanScopeId(meta.collegeId, loadUserProfile());
    const collegeTodayHash = meta.collegeId ? `#/college/${meta.collegeId}` : '#/';
    const collegeTomorrowHash = meta.collegeId ? `#/college/${meta.collegeId}?plan=tomorrow` : '#/today?plan=tomorrow';

    renderNav();
    renderStudySummaryView(root, {
      summary: summaryObj,
      scopeId: activeScopeId,
      subjectDataMap: { ...subjectDataMap, [meta.id]: data },
      onRetryWrong: (wrongIds) => {
        if (wrongIds.length) start(wrongIds, 0, { taskTitle: `${meta.shortName} · 本轮错题复练` });
      },
      onContinueExtra: () => {
        const unseen = Q.filter((q) => !done(q));
        const pool = unseen.length ? unseen : Q;
        start(shuffle(ids(pool)).slice(0, Math.min(10, pool.length)), 0, { taskTitle: `${meta.shortName} · 额外加练` });
      },
      onQuick5More: () => {
        if (typeof onLaunchQuick5 === 'function') onLaunchQuick5();
        else location.hash = collegeTodayHash;
      },
      onGoTodayPlan: () => {
        location.hash = collegeTodayHash;
      },
      onGoTomorrowPlan: () => {
        location.hash = collegeTomorrowHash;
      },
      onFinishToday: () => {
        location.hash = collegeTodayHash;
      },
      onBackSubject: () => go(tab)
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
    if (typeof window !== 'undefined') {
      if (tab === 'chapters') chState.lastScrollY = window.scrollY || 0;
      if (tab === 'errors') errState.lastScrollY = window.scrollY || 0;
    }
    stopTimer();
    const validIds = qIds.filter((id) => Boolean(byId(id)));
    if (!validIds.length) {
      onNotify('当前队列暂无有效题目');
      return;
    }
    const rawIdx = Number(i);
    const startIdx = Number.isFinite(rawIdx) ? Math.max(0, Math.min(Math.floor(rawIdx), validIds.length - 1)) : 0;

    pState.inPractice = true;
    pState.queue = [...validIds];
    pState.cardMode = safeOpts.cardMode != null ? Boolean(safeOpts.cardMode) : !get(pState.queue[startIdx]);
    pState.paceSec = Number(safeOpts.paceSec || 0);
    pState.isRetention = Boolean(safeOpts.isRetention);
    pState.isQuick5 = Boolean(safeOpts.isQuick5);

    pState.session = createSessionRecord({
      subjectId: meta.id,
      queue: pState.queue,
      idx: startIdx,
      mode: safeOpts.mode || (safeOpts.isRetention ? 'retention' : safeOpts.isQuick5 ? 'quick5' : 'practice'),
      taskId: safeOpts.taskId || null,
      taskTitle: safeOpts.taskTitle || '',
      isRetention: pState.isRetention,
      isQuick5: pState.isQuick5,
      paceSec: pState.paceSec,
      cardMode: pState.cardMode
    });
    pState.session.resolvedSlots = {};
    saveActiveSession(pState.session);
    syncSubjectHash(tab, 'practice');

    const fm = getFocusManager(onNotify);
    if (fm.getSnapshot().active) {
      fm.timer.setSubject(meta.id, safeOpts.taskId || null);
    }

    move(startIdx, { skipCurrentOnLeave: false });
  }

  function applySlotState(slotState, fallbackDraft = []) {
    if (slotState && slotState.shown) {
      pState.draft = Array.isArray(slotState.draft) ? [...slotState.draft] : [...fallbackDraft];
      pState.shown = true;
      pState.outcome = slotState.outcome ?? null;
      pState.result = slotState.result ?? null;
      pState.usedHint = Boolean(slotState.usedHint);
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
    pState.usedHint = false;
    pState.lastStatSnap = null;
    pState.lastEventId = null;
    pState.mistakeReason = null;
    pState.mistakeReflection = '';
    pState.cooledDownHint = false;
    return false;
  }

  function resumeSession(savedSession) {
    if (!savedSession || !Array.isArray(savedSession.queue) || !savedSession.queue.length) return;
    stopTimer();
    const validIds = savedSession.queue.filter((id) => Boolean(byId(id)));
    if (!validIds.length) {
      clearActiveSession();
      onNotify('上次会话题目已不可用，已重置');
      return;
    }
    const rawIdx = Number(savedSession.idx);
    const safeIdx = Number.isFinite(rawIdx) ? Math.max(0, Math.min(Math.floor(rawIdx), validIds.length - 1)) : 0;

    pState.inPractice = true;
    pState.queue = validIds;
    pState.idx = safeIdx;
    pState.cardMode = !get(pState.queue[pState.idx]);
    pState.paceSec = Number(savedSession.paceSec || 0);
    pState.isRetention = Boolean(savedSession.isRetention);
    pState.isQuick5 = Boolean(savedSession.isQuick5);
    pState.clozeMode = false;
    pState.bilingualMode = false;
    pState.paceLeft = pState.paceSec;

    const resolvedSlots =
      savedSession.resolvedSlots && typeof savedSession.resolvedSlots === 'object'
        ? { ...savedSession.resolvedSlots }
        : {};
    const curSlot = resolvedSlots[slotKeyFor(pState.idx, pState.queue[pState.idx])] || null;
    applySlotState(curSlot, Array.isArray(savedSession.draft) ? savedSession.draft : []);

    pState.session = {
      ...savedSession,
      queue: validIds,
      idx: pState.idx,
      resolvedSlots,
      itemStartedAt: Date.now()
    };
    saveActiveSession(pState.session);
    syncSubjectHash(tab, 'practice');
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
    if (!pState.paceSec || pState.shown) return;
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

  function move(i, { skipCurrentOnLeave = true } = {}) {
    const safeNextIdx = Number.isFinite(Number(i)) ? Math.floor(Number(i)) : 0;
    // P0 #4 Fix: moving forward without answering records an explicit SKIPPED event (never completed!)
    if (skipCurrentOnLeave && pState.inPractice && safeNextIdx > pState.idx && !pState.shown && pState.outcome === null) {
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
    const savedSlot = pState.session?.resolvedSlots?.[slotKeyFor(pState.idx, curItemId)] || null;
    applySlotState(savedSlot, []);
    pState.clozeMode = false;
    pState.bilingualMode = false;
    pState.paceLeft = pState.paceSec;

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
      pState.session.itemStartedAt = Date.now();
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
    start,
    resumeSession,
    showSessionSummary,
    move,
    getTab: () => tab,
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
    if (document.querySelector('dialog[open]')) return;
    const active = document.activeElement;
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

    if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 's' || e.key === 'S') && !pState.cardMode) {
      e.preventDefault();
      toggleStar(x.id);
      practiceApi.renderPracticeView(false);
      return;
    }

    // Space flips flashcard or reveals answer
    if (e.key === ' ' && !pState.shown) {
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
      if (!pState.shown) practiceApi.reveal();
      else move(pState.idx + 1);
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

  return {
    mount() {
      document.addEventListener('keydown', onKeyDown);
      if (typeof window !== 'undefined') {
        window.addEventListener('feh:variant-stats-updated', onVariantStatsUpdated);
        window.addEventListener('resize', centerActiveSubNav);
      }
      if (launchOptions?.resumeSession) {
        resumeSession(launchOptions.resumeSession);
      } else if (launchOptions?.queueIds?.length) {
        start(launchOptions.queueIds, launchOptions.startIdx || 0, launchOptions);
      } else {
        go(tab);
      }
    },
    reloadFromStorage() {
      db = loadSubjectDB(meta.id);
      if (!pState.inPractice) go(tab);
    },
    destroy() {
      stopTimer();
      document.removeEventListener('keydown', onKeyDown);
      if (typeof window !== 'undefined') {
        window.removeEventListener('feh:variant-stats-updated', onVariantStatsUpdated);
        window.removeEventListener('resize', centerActiveSubNav);
      }
    }
  };
}
