import { esc } from '../../core/render.js';
import { isAnswered, isSubjective } from '../../core/judge.js';
import { isOfficialPastPaper } from '../../core/probabilityMotifs.js';
import { isNextDayVerifiedStat, isCorrectOutcome, OUTCOMES } from '../../core/mastery.js';
import { COACH_THRESHOLDS } from '../../core/learningCoach.js';
import { loadStudyEvents } from '../../core/studyEvents.js';
import { getLocalDateKey, diffDateKeys } from '../../core/dateUtils.js';

/**
 * Authentic original-paper coverage & remediation tracker (T07).
 *
 * - History is newest first. Matches complete official past papers against the real question set.
 * - Separates: submitted papers, actual answered vs omitted questions, historical missed items,
 *   post-exam remediation count, and subsequent next-day independent verification count.
 * - Full-paper completion requires >= `fullPaperMinCoveragePct` (default 80%) actually answered,
 *   so submitting 1 question per paper NEVER falsely marks 3-paper training complete!
 */
export function originalPaperCoverage(questions, history, db = null, events = null) {
  const byId = new Map((questions || []).map((q) => [q.id, q]));
  const sizes = new Map();
  for (const { paper } of questions || []) {
    if (isOfficialPastPaper(paper)) sizes.set(paper, (sizes.get(paper) || 0) + 1);
  }

  const fullThresholdPct = COACH_THRESHOLDS.fullPaperMinCoveragePct || 80;
  const papers = [];
  const seenPapers = new Set();
  const fullPapers = [];
  const missedSet = new Set();
  const missed = [];
  const perPaper = [];
  let totalQuestions = 0;
  let answeredQuestions = 0;
  let unansweredQuestions = 0;
  let paperAnsweredZeroCount = 0;
  let blankSubmissionsExcluded = 0;
  const latestExamEndByItem = new Map();

  for (const exam of history || []) {
    const ids = exam?.q;
    if (!ids?.length || !exam.marks) continue;
    const paper = byId.get(ids[0])?.paper;
    if (!paper || sizes.get(paper) !== ids.length || new Set(ids).size !== ids.length) continue;
    if (!ids.every((id) => byId.get(id)?.paper === paper && exam.marks[id] != null)) continue;

    const didAnswerItem = (id) => {
      const q = byId.get(id);
      if (!q) return false;
      if (isAnswered(q, exam.a?.[id])) return true;
      if (isSubjective(q) && (Boolean(exam.paperAttempted?.[id]) || (exam.marks[id] || 0) > 0)) return true;
      return false;
    };

    const answeredInPaper = ids.filter(didAnswerItem);
    if (!answeredInPaper.length) {
      blankSubmissionsExcluded++;
      continue;
    }

    // Only latest valid submission per paper defines current coverage & missed pool (dedup same paper resubmission)
    if (seenPapers.has(paper)) continue;
    seenPapers.add(paper);
    papers.push(paper);

    const paperTotal = ids.length;
    const paperAns = answeredInPaper.length;
    const paperOmit = Math.max(0, paperTotal - paperAns);
    const coveragePct = paperTotal > 0 ? Math.round((paperAns / paperTotal) * 100) : 0;
    const isFull = coveragePct >= fullThresholdPct;
    if (isFull) fullPapers.push(paper);

    totalQuestions += paperTotal;
    answeredQuestions += paperAns;
    unansweredQuestions += paperOmit;

    const paperMissed = [];
    for (const id of ids) {
      const q = byId.get(id);
      const w = exam.weights?.[id] ?? q.w;
      const got = exam.marks[id] || 0;
      if (didAnswerItem(id) && got === 0) paperAnsweredZeroCount++;
      if (got < w) {
        paperMissed.push(id);
        if (!missedSet.has(id)) {
          missedSet.add(id);
          missed.push(id);
          latestExamEndByItem.set(id, Number(exam.end || exam.time) || 0);
        }
      }
    }

    perPaper.push({
      paper,
      label: `${paper.slice(0, 4)} ${paper.slice(-1)} 卷`,
      total: paperTotal,
      answered: paperAns,
      unanswered: paperOmit,
      coveragePct,
      isFull,
      missedCount: paperMissed.length,
      end: Number(exam.end || exam.time) || 0
    });
  }

  // Track subsequent remediation & next-day independent verification for missed items separately
  let remediatedMissedCount = 0;
  let verifiedNextDayCount = 0;
  const stats = db?.stats || {};
  const evList = Array.isArray(events) ? events : db ? loadStudyEvents() : [];

  for (const id of missed) {
    const examEnd = latestExamEndByItem.get(id) || 0;
    const examDateKey = examEnd ? getLocalDateKey(examEnd) : null;
    const st = stats[id];

    const postEvents = evList.filter(
      (e) =>
        e &&
        e.type === 'attempt' &&
        e.itemId === id &&
        e.mode !== 'exam' &&
        (e.ts || 0) > examEnd &&
        e.outcome !== OUTCOMES.SKIPPED &&
        e.outcome !== OUTCOMES.REVEALED_ONLY
    );
    const wasRemediated =
      postEvents.some((e) => isCorrectOutcome(e.outcome)) ||
      (st && (st.lastOkAt || 0) > examEnd) ||
      (st && (st.lastRemediatedAt || 0) > examEnd);
    if (wasRemediated) remediatedMissedCount++;

    const wasVerifiedNextDay =
      (st && isNextDayVerifiedStat(st) && (!examDateKey || diffDateKeys(examDateKey, st.verifiedDateKey) >= 1)) ||
      postEvents.some(
        (e) =>
          !e.isRemediation &&
          !e.usedHint &&
          (e.outcome === OUTCOMES.INDEPENDENT_CORRECT ||
            e.outcome === OUTCOMES.SUBJECTIVE_CORRECT ||
            e.outcome === OUTCOMES.PAPER_SELF_CORRECT) &&
          examDateKey &&
          diffDateKeys(examDateKey, e.dateKey) >= 1
      );
    if (wasVerifiedNextDay) verifiedNextDayCount++;
  }

  const answeredCoveragePct = totalQuestions > 0 ? Math.round((answeredQuestions / totalQuestions) * 100) : 0;

  return {
    papers,
    fullPapers,
    fullThresholdPct,
    totalQuestions,
    answeredQuestions,
    unansweredQuestions,
    answeredCoveragePct,
    paperAnsweredZeroCount,
    blankSubmissionsExcluded,
    missed,
    remediatedMissedCount,
    verifiedNextDayCount,
    perPaper
  };
}

export function originalPaperProgress(questions, history) {
  const { papers, missed } = originalPaperCoverage(questions, history);
  return { papers, missed };
}

export function mountCourseReview(ctx) {
  const { root, Q, cfg, getDb, CHAPTERS, done, start, go, bar, specialState } = ctx;
  const host = root.querySelector('#courseReview');
  if (!host) return;
  const db = getDb();
  const prog = originalPaperCoverage(Q, db.history || [], db, loadStudyEvents());
  const {
    papers,
    fullPapers,
    fullThresholdPct,
    totalQuestions,
    answeredQuestions,
    unansweredQuestions,
    missed,
    remediatedMissedCount,
    verifiedNextDayCount,
    perPaper
  } = prog;

  const course = Q.filter((q) => q.paper === 'COURSE26');
  const completed = course.filter(done).length;
  const goalMet = fullPapers.length >= 3;

  const summaryPillText =
    papers.length === 0
      ? '尚未交卷 · 目标 3 套完整原卷'
      : `已交 ${papers.length} 套 · 已作答 ${answeredQuestions}/${totalQuestions} 题`;

  host.innerHTML = `
    <section class="chapterCard">
      <div class="between">
        <h2>2026 课件精练</h2>
        <span class="pill blue">已练 ${completed} / ${course.length}</span>
      </div>
      ${bar(completed, course.length)}
      <label class="row">章节
        <select id="courseChapter" style="max-width:100%">
          ${CHAPTERS.map((c) => `<option value="${c.ch}">${esc(c.code)} · ${esc(c.title)}</option>`).join('')}
        </select>
      </label>
      <div id="courseLesson" aria-live="polite"></div>
    </section>
    <section class="chapterCard">
      <div class="between" style="flex-wrap:wrap;gap:6px">
        <h2>原卷模考与订正</h2>
        <span class="pill ${goalMet ? 'ok' : papers.length > 0 && unansweredQuestions > 0 ? 'warn' : 'gold'}">${esc(
          summaryPillText
        )}</span>
      </div>
      ${bar(fullPapers.length, 3)}
      <p style="margin:8px 0 6px">
        ${
          papers.length > 0
            ? `已交 <b>${papers.length}</b> 套原卷（完整训练 <b>${fullPapers.length}/3</b> 套），实际作答 <b>${answeredQuestions}/${totalQuestions}</b> 题，漏答 <b>${unansweredQuestions}</b> 题；失分题已订正 <b>${remediatedMissedCount}/${missed.length}</b>，隔日独立通过 <b>${verifiedNextDayCount}</b> 题。`
            : '至少完整完成 3 套不同的历年原卷。每套交卷后，先订正失分题，再于隔天闭卷复测验证。'
        }
      </p>
      ${
        perPaper.length
          ? `<div class="paperCoverageList">
              ${perPaper
                .map(
                  (p) =>
                    `<span class="subtleTag">${esc(p.label)}：已答 ${p.answered}/${p.total}（漏答 ${p.unanswered}${
                      p.isFull ? ' · 完整' : ' · 未达完整线'
                    }）</span>`
                )
                .join('')}
            </div>`
          : ''
      }
      <p><small class="muted">完整训练口径：单套原卷实际作答覆盖 ≥ ${fullThresholdPct}%（含确认纸笔作答的主观题，不含空白卷与漏答题）。历史失分与后续订正、隔日验证分别记录。</small></p>
      <div class="row">
        <button type="button" class="primary" id="courseExams">${db.exam ? '继续模考' : '选择原卷'} →</button>
        <button type="button" id="courseRetry" ${missed.length ? '' : 'disabled'}>重练失分题（${missed.length}）</button>
      </div>
    </section>`;
  host.querySelector('#courseExams').onclick = () => go('exams');
  host.querySelector('#courseRetry').onclick = () => start(missed, 0, { taskTitle: '原卷失分题订正' });

  const picker = host.querySelector('#courseChapter');
  picker.value = String(specialState.courseChapter ?? 0);
  function showLesson() {
    const ch = Number(picker.value);
    specialState.courseChapter = ch;
    const { tip, assigned } = cfg.courseReview[ch];
    const drills = course.filter((q) => q.ch === ch);
    const homework = assigned.filter((x) => x.id);
    const missing = assigned.filter((x) => !x.id);
    const panel = host.querySelector('#courseLesson');
    panel.innerHTML = `
      <p>${esc(tip)}</p>
      <p><small>课件指定作业　${homework.map((x) => x.no).join('、')} 题</small></p>
      ${missing.length ? `<p><small>第 ${missing.map((x) => x.no).join('、')} 题缺题干，待补。</small></p>` : ''}
      <div class="row">
        <button type="button" class="primary" id="courseDrill">练例题（${drills.length}）</button>
        <button type="button" id="courseAssigned">做指定作业（${homework.length}）</button>
      </div>`;
    const name = CHAPTERS[ch].code;
    panel.querySelector('#courseDrill').onclick = () => start(drills.map((q) => q.id), 0, { taskTitle: name + '课件精练' });
    panel.querySelector('#courseAssigned').onclick = () => start(homework.map((x) => x.id), 0, { taskTitle: name + '指定作业' });
  }
  picker.onchange = showLesson;
  showLesson();
}
