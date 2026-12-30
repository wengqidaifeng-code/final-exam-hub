/**
 * Today's Learning Home Dashboard — v5.0 Personal Final-Exam Learning Coach.
 *
 * Preserves the calm v4 evening-campus blue-violet visual language while turning
 * the home screen into a grounded, explainable coach:
 * - One primary recommendation powered by pure `decideNextCoachAction()`
 * - Expandable "为什么这样安排？" and "今天还剩多少时间？" (zero clutter)
 * - Five real student-state controls ("只剩 5 分钟" / "今天状态差" / "这章我已经会了" / "先换一科" / "今天到这里")
 * - Unified interrupt-resume across top button, task row, resume card, and subject page
 * - Strictly scoped discipline & budget tracking per college/major (`scopeId`)
 */
import { esc } from '../core/escape.js';
import {
  SUBJECTS,
  getMajorMeta,
  getSubjectMeta
} from '../subjects/registry.js';
import {
  loadUserProfile,
  getScopedSubjectsForCollege,
  getPlanScopeId
} from '../core/userProfile.js';
import {
  getExamDate,
  setExamDate,
  daysUntil,
  getSubjectProgressSummary,
  loadSubjectDB
} from '../core/storage.js';
import {
  formatDurationCompact,
  getLocalDateKey
} from '../core/dateUtils.js';
import {
  getTodaySummary,
  getTodaySummaryForSubjects,
  getScopedDailySummaries,
  loadDailySummaries,
  loadStudyEvents
} from '../core/studyEvents.js';
import { computeStreaks } from '../core/learningAnalytics.js';
import {
  getOrCreateTodayPlan,
  loadPlannerConfig,
  reorderPlanTask,
  deferRemainingTasksToTomorrow,
  activateLowEnergyMinimalDay,
  applyTodayBudgetOverride,
  reconcileExamDateAcrossSavedPlans
} from '../core/studyPlanner.js';
import {
  loadDisciplineState,
  canDeferToday,
  recordDeferralLog,
  recordDailyPlanSnapshot,
  markMinimalDayActivated,
  evaluateTodayMinimumStatus,
  build7DayProcrastinationTrend
} from '../core/disciplineChallenge.js';
import {
  resolveScopedResumeState,
  clearActiveSession
} from '../core/studySession.js';
import { buildRetentionQueue } from '../core/reviewScheduler.js';
import {
  loadCoachState,
  dismissCoachOffer,
  recordVoluntaryStop,
  clearVoluntaryStop,
  recordSkippedChoice,
  resetSkippedChoices,
  ensureRetentionCohortSnapshot,
  decideNextCoachAction
} from '../core/learningCoach.js';
import { CAMPUS_SVG } from '../core/campusIllustration.js';
import {
  svgIcon,
  renderBookCover,
  formatMonthDayZh,
  formatWeekdayZh
} from '../core/uiAssets.js';
import { getFocusManager } from './focusMode.js';
import { openDisciplineConfigModal, openDeferReasonModal } from './disciplineModal.js';
import { loadLazyModule, isChunkLoadError } from '../core/chunkRecovery.js';
import { renderDailyPlanEditor } from './dailyPlan.js';

function formatShortCountdown(days) {
  if (days === null) return { text: '设定日期', soon: false, unset: true };
  if (days < 0) return { text: '已结束', soon: false, unset: false };
  if (days === 0) return { text: '今天考', soon: true, unset: false };
  if (days === 1) return { text: '明天考', soon: true, unset: false };
  return { text: `还有 ${days} 天`, soon: days <= 3, unset: false };
}

function splitExamCalendar(dateStr) {
  if (!dateStr) return null;
  const m = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return { month: `${Number(m[2])}月`, day: m[3] };
}

function openQuickExamDatesModal({ subjects, onSaved, onNotify }) {
  const existing = document.getElementById('quickExamDatesDialog');
  if (existing) existing.remove();

  const dlg = document.createElement('dialog');
  dlg.id = 'quickExamDatesDialog';
  dlg.className = 'cleanDialog';

  dlg.innerHTML = `
    <div class="between" style="margin-bottom:12px">
      <h2 style="margin:0;font-size:20px">考试日程</h2>
      <button type="button" class="iconBtn" id="qedCloseBtn" aria-label="关闭">${svgIcon('close')}</button>
    </div>
    <p class="muted" style="margin:0 0 14px;font-size:14.5px">设定各科考试日期后，今日安排会在原时间预算内按考期优先级自动重排，不会静默超预算。</p>
    <form id="qedForm">
      ${subjects
        .map(
          (s) => `<label class="dialogField">
            <span>${esc(s.shortName)}</span>
            <input type="date" name="d_${esc(s.id)}" data-qed-sid="${esc(s.id)}" value="${esc(getExamDate(s.id))}">
          </label>`
        )
        .join('')}
      <button type="submit" class="primary" style="width:100%;margin-top:20px">保存并重排今日计划</button>
    </form>
  `;

  dlg.querySelector('#qedCloseBtn')?.addEventListener('click', () => dlg.close());
  dlg.querySelector('#qedForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    dlg.querySelectorAll('[data-qed-sid]').forEach((inp) => {
      const sid = inp.dataset.qedSid;
      const nextVal = inp.value || '';
      if (nextVal !== getExamDate(sid)) {
        setExamDate(sid, nextVal);
        reconcileExamDateAcrossSavedPlans(sid);
      }
    });
    dlg.close();
    onNotify?.('考试日程已更新，今日计划已在预算内同步重排');
    onSaved?.();
  });
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
  dlg.addEventListener('close', () => dlg.remove());

  document.body.append(dlg);
  dlg.showModal();
}

function openChapterVerifyPickerModal({ subjectMeta, chapters = [], preferredChapterIds = [], allQuestions = [], onPick }) {
  const existing = document.getElementById('chapterVerifyPickerDialog');
  if (existing) existing.remove();

  const dlg = document.createElement('dialog');
  dlg.id = 'chapterVerifyPickerDialog';
  dlg.className = 'cleanDialog';
  const prefSet = new Set(preferredChapterIds || []);
  const sortedChapters = [...chapters].sort((a, b) => {
    const ap = prefSet.has(a.ch) ? 0 : 1;
    const bp = prefSet.has(b.ch) ? 0 : 1;
    if (ap !== bp) return ap - bp;
    return (a.ch ?? 0) - (b.ch ?? 0);
  });

  dlg.innerHTML = `
    <div class="between" style="margin-bottom:10px">
      <h2 style="margin:0;font-size:19px">选择要闭卷验证的章节</h2>
      <button type="button" class="iconBtn" id="cvpCloseBtn" aria-label="关闭">${svgIcon('close')}</button>
    </div>
    <p class="muted" style="margin:0 0 12px;font-size:14px">${esc(subjectMeta.shortName)} 当前任务涉及多个章节或未绑定单章，请明确选择要闭卷验证的章节：</p>
    <div class="wmList">
      ${sortedChapters
        .map((c) => {
          const cnt = allQuestions.filter((q) => q.ch === c.ch).length;
          return `<button type="button" class="wmRowBtn" data-pick-ch="${c.ch}" ${cnt === 0 ? 'disabled' : ''}>
            <span>
              <strong>${esc(c.code)} ${esc(c.title || '')}</strong>
              <small class="muted">${prefSet.has(c.ch) ? '当前任务涉及 · ' : ''}${cnt > 0 ? `可用诊断题 ${cnt} 题` : '暂无诊断题'}</small>
            </span>
            ${svgIcon('next')}
          </button>`;
        })
        .join('')}
    </div>
  `;

  dlg.querySelector('#cvpCloseBtn')?.addEventListener('click', () => dlg.close());
  dlg.querySelectorAll('[data-pick-ch]').forEach((b) => {
    b.addEventListener('click', () => {
      const chIdx = Number(b.dataset.pickCh);
      const chosen = chapters.find((c) => c.ch === chIdx);
      dlg.close();
      if (chosen) onPick?.(chosen);
    });
  });
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
  dlg.addEventListener('close', () => dlg.remove());

  document.body.append(dlg);
  dlg.showModal();
}

// Keep the action and its evidence separate, especially with long chapter names.
function coachHeading(coach, chapters = []) {
  const { kind, subjectName, chapterLabel, remediation, task } = coach;
  const subject = subjectName || '今日复习';
  if (kind === 'plan_task' || kind === 'exam_cram') {
    const minimal = coach.budgetSummary.isMinimalDay;
    const chapter = chapters.find((c) => c.code && c.title && `${c.code} ${c.title}` === chapterLabel);
    const stage = task.stage === 'new_study' ? '新题练习' : task.stageLabel || '今日推荐';
    const examNote = coach.hasAnyExamDate ? coach.reason : '';
    return {
      label: [minimal ? '轻量练习' : stage, chapter?.code].filter(Boolean).join(' · '),
      title: (task.doneCount ? '继续学' : '先学') + subject,
      detail: chapter?.title || chapterLabel,
      note: minimal
        ? `今天还剩 ${coach.budgetSummary.remainingTodoCount} 题，约 ${coach.budgetSummary.remainingTodoMin} 分钟`
        : examNote
    };
  }
  if (kind === 'short_remediation' && remediation) {
    return {
      label: '错题订正',
      title: `回看${subject}错题`,
      detail: `刚才练了 ${remediation.totalAttempted} 题，独立答对 ${remediation.independentCorrect} 题。`,
      note: coach.reason
    };
  }
  if (kind === 'retention') {
    return { label: '隔日复测', title: `闭卷练${subject}`, detail: coach.headline };
  }
  const titles = {
    resume: `继续练${subject}`,
    active_exam: `继续${subject}模考`,
    voluntary_stop: '今天先到这里',
    all_done: '今日计划已完成',
    deferred: '剩余任务已改期',
    load_failed: '题库暂未加载',
    empty: '自由复习'
  };
  return { label: chapterLabel, title: titles[kind] || subject, detail: coach.headline };
}

export function renderDashboardView(
  root,
  {
    college = null,
    profile = loadUserProfile(),
    subjectDataMap = {},
    failedSubjectIds = [],
    initialSubMode = 'today', // 'today' | 'config' | 'tomorrow'
    onLaunchTask,
    onLaunchRemediation,
    onLaunchDrill,
    onResumeSession,
    onLaunchQuick5,
    onReloadSubjects,
    onOpenSubject,
    onOpenCourses,
    onOpenReview,
    ensureFullSubjectData = null,
    onNotify
  }
) {
  let subMode = initialSubMode;
  let dismissedInvalidNotice = false;
  const scopeId = getPlanScopeId(college?.id || null, profile);
  const scopeKey = scopeId || college?.id || 'global';
  const scopedSubjects = college ? getScopedSubjectsForCollege(college.id, profile) : SUBJECTS;
  const scopedSubjectIds = scopedSubjects.map((s) => s.id);

  function draw() {
    if (subMode === 'config' || subMode === 'tomorrow') {
      renderDailyPlanEditor(root, {
        college,
        profile,
        subjectDataMap,
        initialTab: subMode,
        onBack: () => {
          subMode = 'today';
          draw();
        },
        onPlanUpdated: () => {
          clearVoluntaryStop(scopeKey);
          resetSkippedChoices(scopeKey);
          subMode = 'today';
          draw();
        },
        onNotify
      });
      return;
    }

    const now = new Date();
    const todayKey = getLocalDateKey(now);
    const cfg = loadPlannerConfig();
    const plan = getOrCreateTodayPlan({
      subjectDataMap,
      scopeId,
      scopedSubjectIds,
      failedSubjectIds,
      now
    });
    recordDailyPlanSnapshot(plan, todayKey, scopeId);

    const events = loadStudyEvents();
    const todaySum = college ? getTodaySummaryForSubjects(scopedSubjectIds, todayKey) : getTodaySummary(todayKey);
    const scopedSummaries = college ? getScopedDailySummaries(scopedSubjectIds) : loadDailySummaries();
    const streaks = computeStreaks(scopedSummaries, todayKey);
    const discState = loadDisciplineState();
    const minStatus = evaluateTodayMinimumStatus(discState, todaySum, todayKey, scopeId);
    const deferAllowance = canDeferToday(discState, todayKey, scopeId);
    const trend7 = build7DayProcrastinationTrend(discState, scopedSummaries, todayKey, scopeId);

    // Freeze today's retention cohort denominator once if retention candidates exist (never shrinks on miss/skip/absence!)
    const subjectDBs = Object.fromEntries(scopedSubjects.map((s) => [s.id, loadSubjectDB(s.id)]));
    const excludeForRet = SUBJECTS.filter((s) => !scopedSubjectIds.includes(s.id)).map((s) => s.id);
    const retQueueToday = buildRetentionQueue({
      events,
      subjectDBs,
      todayKey,
      excludeSubjectIds: excludeForRet,
      maxItems: (plan.budgetMinutes || cfg.dailyMinutes) <= 15 ? 4 : 8
    });
    if (retQueueToday.allCandidates.length > 0) {
      ensureRetentionCohortSnapshot({
        scopeId: scopeKey,
        dateKey: todayKey,
        retentionQueue: retQueueToday,
        now: now.getTime()
      });
    }

    const resumeState = resolveScopedResumeState({
      now,
      todayKey,
      scopeId,
      collegeId: college?.id || null,
      majorId: profile?.majorId || '',
      scopedSubjectIds,
      subjectDataMap,
      getExamDateFn: getExamDate,
      plan
    });
    const activeSession = resumeState.session;
    const coachState = loadCoachState();

    const coach = decideNextCoachAction({
      now,
      scopeId,
      college,
      profile,
      scopedSubjects,
      subjectDataMap,
      failedSubjectIds,
      plan,
      todaySummary: todaySum,
      events,
      resumeState,
      coachState,
      disciplineState: discState
    });

    const fm = getFocusManager(onNotify);
    const focusSnap = fm.getSnapshot();

    const subjectsMeta = scopedSubjects.map((s) => {
      const totalHint = subjectDataMap[s.id]?.questions?.length || s.statsHint.questions;
      const prog = getSubjectProgressSummary(s.id, totalHint);
      const examDate = getExamDate(s.id);
      const days = daysUntil(examDate);
      return { meta: s, prog, examDate, days };
    });

    const totalTarget = plan.totalTargetCount || 0;
    const totalDone = (plan.tasks || []).reduce((s, t) => s + Math.min(t.targetCount || 0, t.doneCount || 0), 0);
    const pendingTasks = (plan.tasks || []).filter((t) => t.status !== 'done' && t.status !== 'deferred');
    const activeRemainingCount = coach.budgetSummary.remainingTodoCount;
    const effMin = coach.budgetSummary.usedEffectiveMin;
    const bs = coach.budgetSummary;

    // Sort exam schedule: upcoming dated exams first, then past dated, then undated
    const sortedExams = [...subjectsMeta].sort((a, b) => {
      const aHas = Boolean(a.examDate);
      const bHas = Boolean(b.examDate);
      if (aHas && bHas) return a.examDate.localeCompare(b.examDate);
      if (aHas !== bHas) return aHas ? -1 : 1;
      return 0;
    });

    const planSubHeader = bs.isMinimalDay
      ? `低状态最小日 · 还剩 ${bs.remainingTodoCount} 题，约 ${bs.remainingTodoMin} 分钟`
      : `待办 ${bs.remainingTodoCount} 题 · 约 ${bs.remainingTodoMin} 分钟`;

    const canVerifyChapter = Boolean(
      coach.subjectId &&
        subjectDataMap[coach.subjectId]?.chapters?.length &&
        ['plan_task', 'short_remediation', 'resume', 'retention'].includes(coach.kind)
    );

    const heading = coachHeading(coach, subjectDataMap[coach.subjectId]?.chapters);
    const coachTools = [
      ['coachWhy', 'list', '安排依据'],
      ['coachTime', 'clock', '时间预算'],
      ['coachAdjust', 'settings', '调整今天']
    ];
    const reasons = [...new Set([coach.reason, ...(coach.whyDetails || [])].filter(Boolean))];

    root.innerHTML = `
      <div class="todayHeadline spread">
        <div class="row" style="gap:16px;align-items:baseline">
          <h1>今日学习</h1>
          <span class="todayDate">${esc(formatMonthDayZh(now))}<span class="weekday">　${esc(formatWeekdayZh(now))}</span></span>
        </div>
        <button type="button" id="btnOpenPlanConfig" class="secondaryBtn">${svgIcon('calendar')}计划设置</button>
      </div>

      <section class="todayHeroBanner coachHero" aria-labelledby="coachTitle" data-coach-kind="${esc(coach.kind)}">
        <div class="heroLead campusScene">
          <div class="coachHeading">
            ${CAMPUS_SVG}
            <div class="topicline">${svgIcon('book')}${esc(heading.label)}</div>
            <h2 id="coachTitle">${esc(heading.title)}</h2>
          </div>
          <div class="coachContext">
            <p>${esc(heading.detail)}</p>
            ${heading.note ? `<p class="coachHeroReason">${esc(heading.note)}</p>` : ''}
          </div>
          <div class="heroActions">
            <button type="button" class="primary heroMainBtn" id="btnStartTopTask">${svgIcon('play', true)}${esc(
              coach.primaryCta
            )}</button>
            ${
              coach.secondaryCta
                ? `<button type="button" class="flatBtn heroSecBtn" id="btnHeroSecondary">${esc(coach.secondaryCta)}</button>`
                : ''
            }
            ${
              coach.kind === 'short_remediation'
                ? `<button type="button" class="flatBtn" id="btnDismissRemediation">暂不订正</button>`
                : `<button type="button" class="flatBtn heroQuick5Btn" id="btnQuick5Start" title="低门槛 5 分钟微任务，不改全天预算">${svgIcon(
                    'bolt'
                  )}先学 5 分钟</button>`
            }
          </div>
        </div>
        <div class="coachTools">
          ${coachTools.map(([id, icon, label]) =>
            `<button type="button" class="flatBtn" aria-expanded="false" aria-controls="${id}">${svgIcon(icon)}${label}${svgIcon('down')}</button>`
          ).join('')}
          ${!coach.hasAnyExamDate && coach.kind !== 'load_failed'
            ? `<button type="button" class="flatBtn" id="btnQuickSetExam">${svgIcon('calendar')}补录考期</button>`
            : ''}
        </div>
        <div class="coachPanel" id="coachWhy" hidden>
          <ul class="coachDetailList">
            ${reasons.map((line) => `<li>${esc(line)}</li>`).join('')}
          </ul>
        </div>
        <div class="coachPanel" id="coachTime" hidden>
          <div class="coachBudgetNums">
            <span>日常默认预算：<b>${bs.defaultDailyMinutes} 分钟</b></span>
            <span>今日可用预算：<b>${bs.todayBudgetMinutes} 分钟</b>${
              bs.isMinimalDay
                ? '（低状态最小日）'
                : bs.todayBudgetMode === 'remaining'
                  ? `（从现在起 ${bs.todayBudgetRemainingInput ?? 0} 分钟，已过 ${bs.elapsedSinceBudgetSetMin || 0} 分钟）`
                  : '（按全天预算）'
            }</span>
            <span>已用有效时长：<b>${bs.usedEffectiveMin} 分钟</b></span>
            <span>剩余可用 / 待办：<b>${bs.remainingAvailableMin} / ${bs.remainingTodoMin} 分钟</b></span>
          </div>
          ${
            bs.stashedCount > 0
              ? `<small class="muted" style="display:block;margin:6px 0">因缩减预算暂移出的 ${bs.stashedCount} 题已保留，调大时间后可自动恢复。</small>`
              : ''
          }
          <div class="coachQuickBudgetRow">
            <div class="inlineLabel">
              <select id="selTodayBudgetMode" aria-label="时间预算含义">
                <option value="remaining" ${bs.todayBudgetMode === 'remaining' ? 'selected' : ''}>从现在起还有</option>
                <option value="total" ${bs.todayBudgetMode === 'total' ? 'selected' : ''}>全天一共</option>
              </select>
              <input type="number" id="inpTodayBudgetMin" aria-label="学习时间（分钟）" min="0" max="240" value="${
                bs.todayBudgetMode === 'remaining' ? bs.remainingAvailableMin : bs.todayBudgetMinutes
              }">
              <span>分钟</span>
            </div>
            <button type="button" class="miniBtn primary" id="btnApplyTodayBudget">仅调整今天</button>
          </div>
        </div>
        <div class="coachPanel coachStateStrip" id="coachAdjust" role="group" aria-label="快捷调整今日学习状态" hidden>
          <button type="button" class="miniBtn" id="btnQuickOnly5Min">只剩 5 分钟</button>
          ${
            pendingTasks.length && !plan.minimalDay
              ? '<button type="button" class="miniBtn" id="btnSwitchMinimalDay">今天状态差</button>'
              : ''
          }
          ${canVerifyChapter ? '<button type="button" class="miniBtn" id="btnClaimMastered">这章我已经会了</button>' : ''}
          ${pendingTasks.length > 1 || coach.kind === 'short_remediation' ? '<button type="button" class="miniBtn" id="btnSwitchSubjectCoach">先换一科</button>' : ''}
          ${
            coach.kind !== 'voluntary_stop' && coach.kind !== 'all_done'
              ? '<button type="button" class="miniBtn" id="btnStopTodayCoach">今天到这里</button>'
              : coach.kind === 'voluntary_stop'
                ? '<button type="button" class="miniBtn primary" id="btnResumeTodayCoach">恢复今日安排</button>'
                : ''
          }
        </div>
      </section>

      <div class="todayProgressLine">
        ${totalTarget ? `<progress aria-label="今日计划完成进度" value="${totalDone}" max="${totalTarget}"></progress>` : ''}
        <div class="todayProgressStats">
          <span>计划已练 <b>${totalDone} / ${totalTarget}</b> 题</span>
          <i aria-hidden="true"></i>
          ${
            bs.isMinimalDay
              ? `<span>低状态剩余 <b>${bs.remainingTodoCount} 题 · 约 ${bs.remainingTodoMin} 分</b></span>`
              : `<span>今日有效 <b>${effMin} / ${bs.todayBudgetMinutes}</b> 分</span>`
          }
          <i aria-hidden="true"></i>
          <span>今日作答 <b>${todaySum.answered || 0}</b> 题</span>
          <i aria-hidden="true"></i>
          <span>第 <b>${streaks.studyDayIndex}</b> 天${streaks.currentStreak > 0 ? ` · 连续 <b>${streaks.currentStreak}</b> 天` : ''}</span>
          ${plan.minimalDay ? '<span class="tag">低状态最小日</span>' : ''}
        </div>
        <div class="todayProgressTools">
          <button type="button" class="miniBtn ${discState.config.enabled ? 'isActive' : ''}" id="btnOpenDiscConfig">${svgIcon(
            'shield'
          )}${
            discState.config.enabled
              ? minStatus.met
                ? '自律已达标'
                : `自律 ${minStatus.effMin}/${minStatus.targetMin}分`
              : '自律挑战'
          }${trend7.executionRate !== null ? ` · ${trend7.executionRate}%` : ''}</button>
        </div>
      </div>

      ${
        coach.invalidNotice && !dismissedInvalidNotice
          ? `<div class="inlineNoticeStrip">
              <div>
                <span class="tag">暂存状态提示</span>
                <span style="margin-left:8px">${esc(coach.invalidNotice.reason)}</span>
              </div>
              <button type="button" class="miniBtn" id="btnDismissInvalidDraft">知道了</button>
            </div>`
          : ''
      }

      ${
        focusSnap.active
          ? `<div class="inlineNoticeStrip">
              <div class="row">
                <span class="tag">专注计时中</span>
                <span>有效累计 <b>${esc(formatDurationCompact(focusSnap.effectiveSec))}</b>${focusSnap.running ? ' · 运行中' : ' · 已暂停'}</span>
              </div>
              <div class="row">
                ${activeSession ? '<button type="button" class="miniBtn primary" id="btnJumpActiveFocus">回到专注练习</button>' : ''}
                <button type="button" class="miniBtn" id="btnStopFocusDash">结束计时</button>
              </div>
            </div>`
          : ''
      }

      ${
        activeSession
          ? `<div class="inlineNoticeStrip isResume">
              <div>
                <span class="tag">上次进度已暂存</span>
                <b style="margin-left:8px">${esc(activeSession.taskTitle || '未完成的练习队列')}</b>
                <span class="muted" style="margin-left:8px;font-size:14px">第 ${activeSession.idx + 1} / ${activeSession.queue.length} 题${
                  activeSession.draft?.length ? ` · 已选 ${esc(activeSession.draft.join(''))}` : ''
                } · 已答 ${activeSession.ledger?.answered || 0} 题</span>
              </div>
              <button type="button" class="miniBtn primary" id="btnResumeCard">继续上次进度</button>
            </div>`
          : ''
      }

      ${
        bs.tradeoffs.length
          ? `<div class="inlineNoticeStrip">
              <div>
                <span class="tag">预算取舍说明</span>
                <span style="margin-left:8px">${esc(bs.tradeoffs[0].reason)}${
                  bs.tradeoffs.length > 1 ? `（另有 ${bs.tradeoffs.length - 1} 项调整）` : ''
                }</span>
              </div>
              <button type="button" class="miniBtn" id="btnOpenBudgetChoice">调整预算</button>
            </div>`
          : ''
      }

      <div class="todayCols">
        <section class="sheet todayPlanSheet">
          <div class="sheetTitleBar spread">
            <div>
              <h2>今日安排</h2>
              <span class="subtle">${esc(planSubHeader)}</span>
            </div>
            <div class="row" style="gap:6px">
              <button type="button" class="miniBtn" id="btnOpenTomorrow">明日计划</button>
              ${
                pendingTasks.length
                  ? `<button type="button" class="miniBtn" id="btnDeferRemaining" title="${
                      discState.config.enabled ? `今日剩余可改期 ${deferAllowance.remaining}/${deferAllowance.maxPerDay} 次` : '将未完成任务移至明日'
                    }">剩余改期</button>`
                  : ''
              }
            </div>
          </div>

          ${
            plan.tasks.length
              ? `<div class="taskList">
                  ${plan.tasks
                    .map((t, idx) => {
                      const doneN = Math.min(t.targetCount || 0, t.doneCount || 0);
                      const remN = Math.max(0, (t.targetCount || 0) - doneN);
                      const pct = t.targetCount ? Math.min(100, Math.round((doneN / t.targetCount) * 100)) : 0;
                      const isDone = t.status === 'done';
                      const isDeferred = t.status === 'deferred';
                      const coverSid = t.subjectId !== 'multi' ? t.subjectId : t.queueItems?.[0]?.subjectId || '';
                      const subMeta = getSubjectMeta(coverSid);
                      const statusTime = isDone
                        ? '已完成'
                        : isDeferred
                          ? '已改期'
                          : doneN > 0 && t.targetCount > 0
                            ? `剩约 ${Math.max(1, Math.round((t.estMinutes || 1) * (remN / t.targetCount)))} 分钟`
                            : `${t.estMinutes} 分钟`;

                      const subjectPrefix = subMeta ? subMeta.shortName + ' · ' : '';
                      const taskLabel = t.title?.startsWith(subjectPrefix) ? t.title.slice(subjectPrefix.length) : t.title;
                      const hasDraft = Boolean(activeSession && activeSession.taskId === t.id);

                      return `
                        <div class="taskRow ${isDone ? 'isDone' : ''} ${isDeferred ? 'isDeferred' : ''}">
                          <button type="button" class="taskRowMain" data-start-task="${esc(t.id)}" ${isDeferred ? 'disabled' : ''}>
                            ${renderBookCover(coverSid)}
                            <span class="taskRowText">
                              <strong>${esc(subMeta?.shortName || t.stageLabel)}${hasDraft ? ' · 有暂存' : ''}</strong>
                              <small>${esc(taskLabel)}</small>
                            </span>
                            <span class="taskRowProgress">
                              <span>${doneN} / ${t.targetCount} 题</span>
                              <span class="thinBar" style="--pct:${pct}%"></span>
                            </span>
                            <span class="taskRowTime">${esc(statusTime)}</span>
                            ${svgIcon('next')}
                          </button>
                          ${
                            !isDone && !isDeferred && plan.tasks.length > 1
                              ? `<div class="taskOrderBtns">
                                  <button type="button" class="orderMiniBtn" data-move-up="${esc(t.id)}" ${idx === 0 ? 'disabled' : ''} aria-label="上移任务" title="上移">${svgIcon('up')}</button>
                                  <button type="button" class="orderMiniBtn" data-move-dn="${esc(t.id)}" ${idx === plan.tasks.length - 1 ? 'disabled' : ''} aria-label="下移任务" title="下移">${svgIcon('down')}</button>
                                </div>`
                              : ''
                          }
                        </div>`;
                    })
                    .join('')}
                </div>`
              : `<div class="emptySheetState">
                  <p class="muted">${esc(plan.noWorkReason || '今日暂无待安排任务，可自由进入课程开始练习。')}</p>
                </div>`
          }

          ${
            plan.overflowTasks?.length
              ? `<div class="sheetFootNote">超出今日 ${plan.budgetMinutes} 分钟预算的待选任务（未强行塞入）：${plan.overflowTasks
                  .map((o) => `${esc(o.subjectName || '')} ${o.targetCount} 题（约 ${o.estMinutes} 分钟）`)
                  .join(' · ')}</div>`
              : ''
          }
          ${
            plan.excluded?.length
              ? `<div class="sheetFootNote">未自动排入：${plan.excluded
                  .map((e) => `${esc(e.name)}（${esc(e.reason)}）`)
                  .join(' · ')}${
                  plan.excluded.some((e) => e.loadFailed)
                    ? ' <button type="button" class="inlineLinkBtn" id="btnRetryFailedLoad">重试加载</button>'
                    : ''
                }</div>`
              : ''
          }
        </section>

        <section class="sheet todayExamSheet">
          <div class="sheetTitleBar spread">
            <h2>考试日程</h2>
            <button type="button" class="iconBtn" id="btnEditExamDates" aria-label="编辑考试日程" title="编辑考试日程">${svgIcon('calendar')}</button>
          </div>
          <div class="examScheduleList">
            ${sortedExams
              .map(({ meta, examDate, days }) => {
                const cal = splitExamCalendar(examDate);
                const cd = formatShortCountdown(days);
                return `<button type="button" class="examRow" data-edit-exam-date="${esc(meta.id)}">
                  <span class="examCalBadge ${cal ? '' : 'isUnset'}">
                    <span>${cal ? esc(cal.month) : '待定'}</span>
                    <b>${cal ? esc(cal.day) : '—'}</b>
                  </span>
                  <strong class="examRowName">${esc(meta.shortName)}</strong>
                  <span class="examLeftDays ${cd.soon ? 'soon' : ''} ${cd.unset ? 'unset' : ''}">${esc(cd.text)}</span>
                </button>`;
              })
              .join('')}
          </div>
        </section>
      </div>

      <section class="sheet subjectMasterySheet">
        <div class="sheetTitleBar spread">
          <div>
            <h2>${college ? `${esc(college.shortName)} · 科目进度` : '科目进度'}</h2>
            <span class="subtle">当前范围共 ${subjectsMeta.length} 门课程${
              !profile?.majorId && college?.majors?.length ? '（未选专业时已标注通用课与各专业课）' : ''
            }</span>
          </div>
          <button type="button" class="miniBtn" id="btnOpenCoursesList">全部课程目录</button>
        </div>
        <div class="masteryList">
          ${subjectsMeta
            .map(({ meta, prog }) => {
              const majorShort = meta.majorLabel
                ? getMajorMeta(meta.collegeId, meta.majorId)?.shortName || meta.majorLabel
                : '';
              return `<div class="masteryRow">
                <div class="masteryRowInfo">
                  ${renderBookCover(meta.id, 'sm')}
                  <div class="masteryRowMeta">
                    <div class="row" style="gap:8px">
                      <strong>${esc(meta.name)}</strong>
                      ${majorShort ? `<span class="subtleTag">${esc(majorShort)}</span>` : ''}
                    </div>
                    <div class="masterySubNums">
                      <span>已练 ${prog.done}/${prog.total}</span>
                      <span>掌握 ${prog.masteryPct}%</span>
                      ${prog.accuracy !== null ? `<span>独立正确率 ${prog.accuracy}%</span>` : ''}
                      ${prog.due > 0 ? `<span class="accentText">到期 ${prog.due}</span>` : ''}
                    </div>
                  </div>
                </div>
                <div class="masteryRowActions">
                  <button type="button" class="miniBtn primary" data-dash-open="${esc(meta.id)}" data-dash-tab="home">刷题</button>
                  <button type="button" class="miniBtn" data-dash-open="${esc(meta.id)}" data-dash-tab="chapters">精读</button>
                  ${
                    meta.hasSpecial
                      ? `<button type="button" class="miniBtn" data-dash-open="${esc(meta.id)}" data-dash-tab="special">专项</button>`
                      : ''
                  }
                </div>
              </div>`;
            })
            .join('')}
        </div>
      </section>
    `;

    const toolButtons = root.querySelectorAll('.coachTools [aria-controls]');
    function selectTool(active) {
      for (const button of toolButtons) {
        const expanded = button === active;
        button.setAttribute('aria-expanded', String(expanded));
        root.querySelector('#' + button.getAttribute('aria-controls')).hidden = !expanded;
      }
    }
    for (const button of toolButtons) {
      button.addEventListener('click', () => {
        selectTool(button.getAttribute('aria-expanded') === 'true' ? null : button);
      });
    }
    root.querySelector('.coachHero').addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      const active = root.querySelector('.coachTools [aria-expanded="true"]');
      if (active) {
        selectTool(null);
        active.focus();
      }
    });

    // Primary Hero Action
    root.querySelector('#btnStartTopTask')?.addEventListener('click', () => {
      if (coach.kind === 'load_failed') {
        onReloadSubjects?.();
      } else if (coach.kind === 'active_exam' && coach.activeExamSubject) {
        onOpenSubject?.(coach.activeExamSubject.meta.id, 'exams');
      } else if (coach.kind === 'resume' && coach.session) {
        onResumeSession?.(coach.session);
      } else if (coach.kind === 'short_remediation' && coach.remediation) {
        onLaunchRemediation?.(coach.remediation);
      } else if ((coach.kind === 'retention' || coach.kind === 'plan_task' || coach.kind === 'exam_cram') && coach.task) {
        onLaunchTask?.(coach.task);
      } else if (coach.kind === 'all_done') {
        if (onOpenReview) onOpenReview();
        else location.hash = college ? `#/college/${college.id}/review` : '#/review';
      } else if (coach.kind === 'voluntary_stop' || coach.kind === 'deferred') {
        subMode = 'tomorrow';
        draw();
      } else if (coach.kind === 'empty') {
        if (coach.hasAnyExamDate) {
          if (onOpenCourses) onOpenCourses();
          else location.hash = college ? `#/college/${college.id}/courses` : '#/courses';
        } else {
          openQuickExamDatesModal({ subjects: scopedSubjects, onSaved: draw, onNotify });
        }
      }
    });

    // Secondary Hero Action
    root.querySelector('#btnHeroSecondary')?.addEventListener('click', () => {
      if (coach.kind === 'short_remediation') {
        // Declining remediation and jumping directly to the next plan subject suppresses repeat nagging this round
        dismissCoachOffer(coach.fingerprint, { dateKey: todayKey, scopeId });
        if (coach.secondaryTask) {
          onLaunchTask?.(coach.secondaryTask);
        } else {
          draw();
        }
      } else if (coach.kind === 'voluntary_stop') {
        clearVoluntaryStop(scopeKey);
        draw();
      } else if (coach.kind === 'all_done') {
        subMode = 'tomorrow';
        draw();
      } else if (coach.kind === 'deferred') {
        if (onOpenCourses) onOpenCourses();
        else location.hash = college ? `#/college/${college.id}/courses` : '#/courses';
      } else if (coach.kind === 'empty') {
        subMode = 'config';
        draw();
      } else if (coach.kind === 'load_failed') {
        location.hash = college ? `#/college/${college.id}/settings` : '#/settings';
      } else if (coach.secondaryTask) {
        onLaunchTask?.(coach.secondaryTask);
      } else if (coach.subjectId) {
        onOpenSubject?.(coach.subjectId, 'chapters');
      }
    });

    // Explicit dismiss short remediation (does not pop up again in this round)
    root.querySelector('#btnDismissRemediation')?.addEventListener('click', () => {
      dismissCoachOffer(coach.fingerprint, { dateKey: todayKey, scopeId });
      onNotify?.('已跳过本轮短订正，本轮不再重复提示');
      draw();
    });

    root.querySelector('#btnQuick5Start')?.addEventListener('click', () => onLaunchQuick5?.());
    root.querySelector('#btnQuickOnly5Min')?.addEventListener('click', () => {
      onLaunchQuick5?.();
    });

    root.querySelector('#btnApplyTodayBudget')?.addEventListener('click', () => {
      const mode = root.querySelector('#selTodayBudgetMode')?.value || 'remaining';
      const rawVal = root.querySelector('#inpTodayBudgetMin')?.value;
      const parsed = rawVal === '' || rawVal == null ? 15 : Number(rawVal);
      const mins = Number.isFinite(parsed) ? Math.max(0, Math.round(parsed)) : 15;
      const res = applyTodayBudgetOverride({
        scopeId,
        minutes: mins,
        mode,
        usedEffectiveMin: effMin,
        usedEffectiveSec: todaySum.effectiveSec || 0,
        activeTaskId: activeSession?.taskId || null,
        subjectDataMap,
        now: new Date()
      });
      if (res) {
        recordDailyPlanSnapshot(res.plan, todayKey, scopeId);
        const recNote = res.recoveredCount > 0 ? `，已恢复此前移出的 ${res.recoveredCount} 题` : '';
        onNotify?.(
          mode === 'remaining'
            ? `已按「从现在起还有 ${mins} 分钟」调整今日待办${recNote}（默认预算未改）`
            : `已按「全天共 ${mins} 分钟」调整今日计划${recNote}（默认预算未改）`
        );
        draw();
      }
    });

    root.querySelector('#btnClaimMastered')?.addEventListener('click', () => {
      const sid = coach.subjectId;
      const sData = sid ? subjectDataMap[sid] : null;
      const subMeta = sid ? getSubjectMeta(sid) : null;
      if (!sData || !subMeta || !sData.chapters?.length) return;

      const launchDiagForChapter = async (chapter) => {
        if (!chapter) return;
        let fullData = sData;
        if (fullData._isMetaOnly && typeof ensureFullSubjectData === 'function') {
          onNotify?.(`正在加载 ${subMeta.shortName} 完整题库用于闭卷诊断…`);
          try {
            const loaded = await ensureFullSubjectData(sid);
            if (loaded && Array.isArray(loaded.questions)) {
              fullData = loaded;
              subjectDataMap[sid] = loaded;
            }
          } catch {
            onNotify?.(`加载 ${subMeta.shortName} 题库失败，请检查网络后重试`);
            return;
          }
        }
        const resolvedChapter = (fullData.chapters || []).find((c) => c.ch === chapter.ch) || chapter;
        const chQs = (fullData.questions || []).filter((q) => q.ch === resolvedChapter.ch);
        if (!chQs.length) {
          onNotify?.(`${resolvedChapter.code || '当前章节'}暂无可用于闭卷诊断的题目`);
          return;
        }
        let openChapterDiagnosticModal;
        try {
          ({ openChapterDiagnosticModal } = await loadLazyModule(() => import('./diagnosticModal.js')));
        } catch (err) {
          onNotify?.(isChunkLoadError(err) ? '站点已更新，请刷新页面后再试' : '闭卷诊断模块加载失败，请重试');
          return;
        }
        const db = loadSubjectDB(sid);
        onNotify?.('声称会了需通过短闭卷验证，不能直接加掌握分');
        openChapterDiagnosticModal({
          subjectMeta: subMeta,
          chapter: resolvedChapter,
          allQuestions: fullData.questions || [],
          db,
          onCompleted: () => draw(),
          onStartDrill: (qIds, title) => {
            const dedupIds = [...new Set((qIds || []).filter(Boolean))];
            if (!dedupIds.length) {
              onNotify?.('当前没有可补弱的题目');
              return;
            }
            const drillTitle = title || `${resolvedChapter.code} 闭卷诊断补弱`;
            if (onLaunchDrill) {
              onLaunchDrill(sid, dedupIds, drillTitle, { chapter: resolvedChapter });
            } else {
              onOpenSubject?.(sid, 'home', {
                queueIds: dedupIds,
                mode: 'diagnostic_remediation',
                taskTitle: drillTitle
              });
            }
          },
          onOpenGuide: () => onOpenSubject?.(sid, 'chapters'),
          onNotify
        });
      };

      const chIds = Array.isArray(coach.chapterIds) ? coach.chapterIds : [];
      if (chIds.length === 1) {
        const exactChapter = sData.chapters.find((c) => c.ch === chIds[0]);
        if (exactChapter) {
          launchDiagForChapter(exactChapter);
          return;
        }
      }
      if (coach.chapterIndex != null && !coach.isMultiChapter) {
        const exactChapter = sData.chapters.find((c) => c.ch === coach.chapterIndex);
        if (exactChapter) {
          launchDiagForChapter(exactChapter);
          return;
        }
      }

      // Cross-chapter or undetermined chapter: let the student explicitly pick the chapter (never silently default to ch 0)
      openChapterVerifyPickerModal({
        subjectMeta: subMeta,
        chapters: sData.chapters,
        preferredChapterIds: chIds,
        allQuestions: sData.questions || [],
        onPick: launchDiagForChapter
      });
    });

    root.querySelector('#btnSwitchSubjectCoach')?.addEventListener('click', () => {
      if (coach.kind === 'short_remediation') {
        dismissCoachOffer(coach.fingerprint, { dateKey: todayKey, scopeId });
      } else {
        recordSkippedChoice(scopeKey, {
          dateKey: todayKey,
          taskId: coach.taskId || null,
          subjectId: coach.subjectId || null
        });
      }
      onNotify?.('已切换到下一项可学任务');
      draw();
    });

    root.querySelector('#btnStopTodayCoach')?.addEventListener('click', () => {
      recordVoluntaryStop(scopeKey, { dateKey: todayKey, reason: '主动选择今天到这里' });
      onNotify?.('今天先停在这里，已保留全部真实记录');
      draw();
    });

    root.querySelector('#btnResumeTodayCoach')?.addEventListener('click', () => {
      clearVoluntaryStop(scopeKey);
      draw();
    });

    root.querySelector('#btnDismissInvalidDraft')?.addEventListener('click', () => {
      dismissedInvalidNotice = true;
      clearActiveSession({ removeFromStash: true });
      draw();
    });

    root.querySelector('#btnRetryFailedLoad')?.addEventListener('click', () => onReloadSubjects?.());
    root.querySelector('#btnOpenBudgetChoice')?.addEventListener('click', () => {
      subMode = 'config';
      draw();
    });

    root.querySelector('#btnQuickSetExam')?.addEventListener('click', () => {
      openQuickExamDatesModal({ subjects: scopedSubjects, onSaved: draw, onNotify });
    });
    root.querySelector('#btnEditExamDates')?.addEventListener('click', () => {
      openQuickExamDatesModal({ subjects: scopedSubjects, onSaved: draw, onNotify });
    });
    root.querySelectorAll('[data-edit-exam-date]').forEach((b) => {
      b.addEventListener('click', () => {
        openQuickExamDatesModal({ subjects: scopedSubjects, onSaved: draw, onNotify });
      });
    });

    root.querySelector('#btnOpenPlanConfig')?.addEventListener('click', () => {
      subMode = 'config';
      draw();
    });
    root.querySelector('#btnOpenTomorrow')?.addEventListener('click', () => {
      subMode = 'tomorrow';
      draw();
    });
    root.querySelector('#btnOpenCoursesList')?.addEventListener('click', () => {
      if (onOpenCourses) onOpenCourses();
      else location.hash = college ? `#/college/${college.id}/courses` : '#/courses';
    });

    root.querySelector('#btnResumeCard')?.addEventListener('click', () => activeSession && onResumeSession?.(activeSession));
    root.querySelector('#btnJumpActiveFocus')?.addEventListener('click', () => activeSession && onResumeSession?.(activeSession));
    root.querySelector('#btnStopFocusDash')?.addEventListener('click', () => {
      fm.exitFocus({ finishTimer: true });
      onNotify?.('专注计时已结束并计入今日有效时长');
      draw();
    });

    const triggerMinimalDay = () => {
      if (
        !confirm(
          `将今日剩余任务缩减为「低状态最小任务日」（最多 ${discState.config.minimalDayItems} 题 / ${discState.config.minimalDayMinutes} 分钟，不积压至明日），确定切换吗？`
        )
      ) {
        return;
      }
      const res = activateLowEnergyMinimalDay({
        now: new Date(),
        scopeId,
        maxMinutes: discState.config.minimalDayMinutes,
        maxItems: discState.config.minimalDayItems,
        subjectDataMap
      });
      if (res) {
        markMinimalDayActivated(todayKey, { scopeId, shrunkFrom: res.shrunkFrom, keptCount: res.keptCount });
        recordDailyPlanSnapshot(res.plan, todayKey, scopeId);
        if (res.suggestStop && res.stopReason) {
          onNotify?.(res.stopReason);
        } else {
          onNotify?.(`已切换为低状态最小任务日（还剩 ${res.keptCount} 题，约 ${res.plan.remainingEstMinutes} 分钟）`);
        }
        draw();
      }
    };

    root.querySelector('#btnOpenDiscConfig')?.addEventListener('click', () => {
      openDisciplineConfigModal({ onSaved: () => draw(), onNotify });
    });
    root.querySelector('#btnSwitchMinimalDay')?.addEventListener('click', triggerMinimalDay);

    root.querySelector('#btnDeferRemaining')?.addEventListener('click', () => {
      if (discState.config.enabled) {
        openDeferReasonModal({
          remainingItemCount: activeRemainingCount,
          deferAllowance,
          onSwitchMinimalDay: triggerMinimalDay,
          onConfirmDefer: ({ reasonId, note }) => {
            const res = deferRemainingTasksToTomorrow(new Date(), scopeId);
            if (res) {
              recordDeferralLog({
                dateKey: todayKey,
                scopeId,
                reasonId,
                note,
                deferredItemCount: activeRemainingCount,
                deferredTaskCount: res.deferredCount
              });
              recordDailyPlanSnapshot(res.plan, todayKey, scopeId);
              onNotify?.(`已将 ${res.deferredCount} 项剩余任务改期至明日（${res.tomorrowKey}）`);
              draw();
            }
          },
          onNotify
        });
        return;
      }
      if (!confirm('将今日尚未完成的剩余任务改期到明日计划吗？')) return;
      const res = deferRemainingTasksToTomorrow(new Date(), scopeId);
      if (res) {
        recordDeferralLog({
          dateKey: todayKey,
          scopeId,
          reasonId: 'other',
          note: '',
          deferredItemCount: activeRemainingCount,
          deferredTaskCount: res.deferredCount
        });
        recordDailyPlanSnapshot(res.plan, todayKey, scopeId);
      }
      onNotify?.(`已将 ${res?.deferredCount || 0} 项剩余任务改期至明日（${res?.tomorrowKey || ''}）`);
      draw();
    });

    root.querySelectorAll('[data-start-task]').forEach((b) => {
      const task = plan.tasks.find((t) => t.id === b.dataset.startTask);
      b.addEventListener('click', () => task && onLaunchTask?.(task));
    });
    root.querySelectorAll('[data-move-up]').forEach((b) => {
      b.addEventListener('click', () => {
        reorderPlanTask(b.dataset.moveUp, -1, scopeId);
        draw();
      });
    });
    root.querySelectorAll('[data-move-dn]').forEach((b) => {
      b.addEventListener('click', () => {
        reorderPlanTask(b.dataset.moveDn, 1, scopeId);
        draw();
      });
    });
    root.querySelectorAll('[data-dash-open]').forEach((b) => {
      b.addEventListener('click', () => onOpenSubject?.(b.dataset.dashOpen, b.dataset.dashTab || 'home'));
    });
  }

  draw();
}
