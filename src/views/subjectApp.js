import { esc } from '../core/render.js';
import { getMode, isSubjective } from '../core/judge.js';
import {
  loadSubjectDB,
  saveSubjectDB,
  getExamDate,
  daysUntil,
  computeNextReview
} from '../core/storage.js';
import { openCheatsheetModal } from './cheatsheetModal.js';
import { openCramPrintModal } from './cramPrintModal.js';
import { openVariantModal } from './variantModal.js';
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
import { renderAnalogSpecialView } from './subject/specialAnalog.js';
import { renderEnglishSpecialView } from './subject/specialEnglish.js';
import { renderMaogaiSpecialView } from './subject/specialMaogai.js';
import { renderProbabilitySpecialView } from './subject/specialProbability.js';

const SPECIAL_TABS = {
  'analog-electronics': { label: '🎯 蓝圈母题', cta: '🎯 蓝圈 35 题 + 姬清影', render: renderAnalogSpecialView },
  'english-translation': { label: '🎓 Unit导师', cta: '🎓 逐 Unit 互动导师', render: renderEnglishSpecialView },
  maogai: { label: '📝 大题模板', cta: '📝 大题模板 & 50min 冲刺', render: renderMaogaiSpecialView },
  probability: { label: '🔥 6年母题', cta: '🔥 6 年真题母题聚类', render: renderProbabilitySpecialView }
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
  onNotify,
  onOpenSync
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

  const TABS = [
    { id: 'overview', label: '课程主页' },
    { id: 'home', label: '刷题总览' },
    ...(specialMeta ? [{ id: 'special', label: specialMeta.label }] : []),
    { id: 'types', label: cfg.tabLabels?.types || '分题型汇总' },
    { id: 'examples', label: cfg.tabLabels?.examples || '重点例题' },
    { id: 'subjective', label: cfg.tabLabels?.subjective || '大题默写' },
    { id: 'cards', label: cfg.tabLabels?.cards || '速记闪卡' },
    { id: 'chapters', label: cfg.tabLabels?.chapters || '章节要点' },
    { id: 'errors', label: '错题收藏' },
    { id: 'exams', label: '仿真模考' },
    { id: 'backup', label: '数据同步' }
  ];

  let db = loadSubjectDB(meta.id);
  let tab = TABS.some((t) => t.id === initialTab) ? initialTab : 'overview';
  let examTimer = null;
  let paceTimer = null;

  const pState = {
    inPractice: false,
    queue: [],
    idx: 0,
    draft: [],
    shown: false,
    result: null,
    cardMode: false,
    lastStatSnap: null,
    cooledDownHint: false,
    clozeMode: false,
    bilingualMode: false,
    paceSec: 0,
    paceLeft: 0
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
  const chState = { ch: 0 };
  const errState = { filter: 'all' };
  const specialState = {};

  function save() {
    if (!saveSubjectDB(meta.id, db)) {
      onNotify('本地保存失败，建议点击顶部“同步进度”导出备份');
    }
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
  }

  const stat = (x) => db.stats[x.id] || { tries: 0, errors: 0, streak: 0, due: 0 };
  const done = (x) => stat(x).tries > 0;
  const wrong = (x) => stat(x).errors > 0 && stat(x).streak < 3;
  const due = (x) => stat(x).tries > 0 && stat(x).due <= Date.now();
  const mastered = (x) => stat(x).streak >= 3;
  const level = (x) => ['待巩固', '初识', '熟悉', '已掌握'][Math.min(3, stat(x).streak)];
  const countDone = (a) => a.filter(done).length;
  const countMastered = (a) => a.filter(mastered).length;

  function chapterAccuracy(chIdx) {
    const qs = byCh(chIdx);
    let tries = 0;
    let errs = 0;
    for (const q of qs) {
      const s = stat(q);
      tries += s.tries;
      errs += s.errors;
    }
    return tries ? Math.round(((tries - errs) / tries) * 100) : null;
  }

  function qLabel(x) {
    const parts = [x.chCode || `第${(x.ch ?? 0) + 1}章`];
    if (x.ky) parts.push('考研真题');
    else if (x.origType) parts.push(x.origType);
    if (x.n != null) parts.push(`#${x.n}`);
    if (x.pg) parts.push(`P${x.pg}`);
    return parts.join(' · ');
  }

  function logAttempt(x, ok) {
    const days = daysUntil(getExamDate(meta.id));
    const { stat: nextStat, cooledDown } = computeNextReview(stat(x), ok, days);
    db.stats[x.id] = nextStat;
    save();
    return { stat: nextStat, cooledDown };
  }

  function isStarred(id) {
    return Boolean(db.starred?.[id]);
  }

  function toggleStar(id) {
    db.starred = db.starred || {};
    if (db.starred[id]) {
      delete db.starred[id];
    } else {
      db.starred[id] = true;
    }
    save();
    const nowStar = Boolean(db.starred[id]);
    onNotify(nowStar ? '★ 已加入考前收藏夹' : '已移出收藏夹');
    return nowStar;
  }

  function getNote(id) {
    return String(db.notes?.[id] || '');
  }

  function setNote(id, text) {
    db.notes = db.notes || {};
    const clean = String(text || '').trim();
    if (clean) db.notes[id] = clean;
    else delete db.notes[id];
    save();
  }

  function renderNav() {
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

  function view(html, top = true) {
    renderNav();
    root.innerHTML = html;
    if (top) {
      window.scrollTo(0, 0);
      const on = navEl.querySelector('.on');
      if (on) navEl.scrollLeft = on.offsetLeft - (navEl.clientWidth - on.clientWidth) / 2;
    }
  }

  let practiceApi;
  let examApi;

  function go(id) {
    stopTimer();
    tab = id;
    pState.inPractice = false;
    pState.cardMode = false;
    const renderers = {
      overview: () => renderOverviewView(ctx),
      home: () => renderHomeView(ctx),
      special: () => (specialMeta ? specialMeta.render(ctx) : renderHomeView(ctx)),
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
  }

  function start(qIds, i = 0, opts = {}) {
    if (!qIds || !qIds.length) {
      onNotify('当前没有可练的题目');
      return;
    }
    stopTimer();
    pState.inPractice = true;
    pState.queue = [...qIds];
    pState.cardMode = !get(pState.queue[0]);
    pState.paceSec = Number(opts.paceSec || 0);
    move(Math.max(0, Math.min(i, pState.queue.length - 1)));
  }

  function startPaceCountdown() {
    if (paceTimer) {
      clearInterval(paceTimer);
      paceTimer = null;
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

  function move(i) {
    stopTimer();
    pState.idx = i;
    if (pState.idx >= pState.queue.length) {
      pState.inPractice = false;
      pState.paceSec = 0;
      onNotify(`本轮完成（共 ${pState.queue.length} 题）`);
      go(tab);
      return;
    }
    pState.draft = [];
    pState.shown = false;
    pState.result = null;
    pState.lastStatSnap = null;
    pState.cooledDownHint = false;
    pState.clozeMode = false;
    pState.bilingualMode = false;
    pState.paceLeft = pState.paceSec;
    const cur = byId(pState.queue[pState.idx]);
    if (!pState.cardMode && cur) {
      db.last = cur.id;
      save();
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
    stopTimer,
    setExamTimer: (t) => {
      examTimer = t;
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
    isStarred,
    toggleStar,
    getNote,
    setNote,
    view,
    go,
    start,
    move,
    getTab: () => tab,
    pState,
    typeState,
    subState,
    chState,
    errState,
    specialState,
    specialMeta,
    onNotify,
    onOpenSync,
    openCheatsheet: () => openCheatsheetModal({ meta, data }),
    openCramPrint: () => openCramPrintModal({ meta, data, db, isWrong: wrong, onNotify }),
    openVariant: (q) => openVariantModal({ subjectId: meta.id, variantKey: q.id, img: q.img || [], onNotify }),
    beginExamTemplate: (...args) => examApi.beginExamTemplate(...args)
  };

  practiceApi = createPracticeHandlers(ctx);
  examApi = createExamHandlers(ctx);

  function onKeyDown(e) {
    if (!pState.inPractice || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    const x = byId(pState.queue[pState.idx]);
    if (!x) return;

    if (e.key === 'c' || e.key === 'C') {
      e.preventDefault();
      ctx.openCheatsheet();
      return;
    }
    if ((e.key === 's' || e.key === 'S') && !pState.cardMode) {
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

    // After answer is shown and awaiting self-mark (flashcard or subjective/blank objective)
    if (pState.shown && pState.result === null) {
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

    if (pState.shown && pState.result !== null) {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        move(pState.idx + 1);
      } else if (e.key === 'ArrowLeft' && pState.idx > 0) {
        e.preventDefault();
        move(pState.idx - 1);
      }
      return;
    }

    if (pState.shown || pState.cardMode) return;
    const mode = getMode(x);
    if ((mode === 'single' || mode === 'multi') && '1234abcdABCD'.includes(e.key)) {
      const map = { '1': 'A', '2': 'B', '3': 'C', '4': 'D' };
      const k = map[e.key] || e.key.toUpperCase();
      if (x.o['ABCDEFGH'.indexOf(k)]) practiceApi.toggleOpt(k);
    } else if (mode === 'judge' && (e.key === '1' || e.key === '2')) {
      practiceApi.toggleOpt(e.key === '1' ? '对' : '错');
    }
  }

  return {
    mount() {
      document.addEventListener('keydown', onKeyDown);
      go(tab);
    },
    reloadFromStorage() {
      db = loadSubjectDB(meta.id);
      if (!pState.inPractice) go(tab);
    },
    destroy() {
      stopTimer();
      document.removeEventListener('keydown', onKeyDown);
    }
  };
}
