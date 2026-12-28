/**
 * Today's Learning Home Dashboard — Editorial Evening-Campus Edition.
 *
 * Keeps 100% of authentic planner logic, discipline challenge, minimal day,
 * deferral, quick-5, interrupted-session resume, focus settlement, reorder,
 * tomorrow preview, and exam-date reconciliation while giving the student an
 * immediate, calm 3-second answer to: What now? How long? Where to start?
 */
import { esc } from '../core/render.js';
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
  getSubjectProgressSummary
} from '../core/storage.js';
import {
  formatDurationCompact,
  getLocalDateKey
} from '../core/dateUtils.js';
import {
  getTodaySummary,
  getTodaySummaryForSubjects,
  getScopedDailySummaries,
  loadDailySummaries
} from '../core/studyEvents.js';
import { computeStreaks } from '../core/learningAnalytics.js';
import {
  getOrCreateTodayPlan,
  loadPlannerConfig,
  reorderPlanTask,
  deferRemainingTasksToTomorrow,
  activateLowEnergyMinimalDay,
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
import { loadActiveSession } from '../core/studySession.js';
import { CAMPUS_SVG } from '../core/campusIllustration.js';
import {
  svgIcon,
  renderBookCover,
  formatMonthDayZh,
  formatWeekdayZh
} from '../core/uiAssets.js';
import { getFocusManager } from './focusMode.js';
import { openDisciplineConfigModal, openDeferReasonModal } from './disciplineModal.js';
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
    <p class="muted" style="margin:0 0 14px;font-size:14.5px">设定各科考试日期后，今日安排与复习频率将自动按考期优先级动态调整。</p>
    <form id="qedForm">
      ${subjects
        .map(
          (s) => `<label class="dialogField">
            <span>${esc(s.shortName)}</span>
            <input type="date" name="d_${esc(s.id)}" data-qed-sid="${esc(s.id)}" value="${esc(getExamDate(s.id))}">
          </label>`
        )
        .join('')}
      <button type="submit" class="primary" style="width:100%;margin-top:20px">保存考试日程</button>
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
    onNotify?.('考试日程已更新，今日计划已同步调整');
    onSaved?.();
  });
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
  dlg.addEventListener('close', () => dlg.remove());

  document.body.append(dlg);
  dlg.showModal();
}

export function renderDashboardView(
  root,
  {
    college = null,
    profile = loadUserProfile(),
    subjectDataMap = {},
    initialSubMode = 'today', // 'today' | 'config' | 'tomorrow'
    onLaunchTask,
    onResumeSession,
    onLaunchQuick5,
    onOpenSubject,
    onOpenCourses,
    onOpenReview,
    onNotify
  }
) {
  let subMode = initialSubMode;
  const scopeId = getPlanScopeId(college?.id || null, profile);
  const scopedSubjects = college ? getScopedSubjectsForCollege(college.id, profile) : SUBJECTS;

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
    const plan = getOrCreateTodayPlan({ subjectDataMap, scopeId });
    recordDailyPlanSnapshot(plan, todayKey);

    const scopedSubjectIds = scopedSubjects.map((s) => s.id);
    const todaySum = college ? getTodaySummaryForSubjects(scopedSubjectIds, todayKey) : getTodaySummary(todayKey);
    const scopedSummaries = college ? getScopedDailySummaries(scopedSubjectIds) : loadDailySummaries();
    const streaks = computeStreaks(scopedSummaries, todayKey);
    const discState = loadDisciplineState();
    const minStatus = evaluateTodayMinimumStatus(discState, todaySum, todayKey);
    const deferAllowance = canDeferToday(discState, todayKey);
    const trend7 = build7DayProcrastinationTrend(discState, scopedSummaries, todayKey);

    const activeSessionRaw = loadActiveSession();
    const activeSession =
      activeSessionRaw && (!college || scopedSubjects.some((s) => s.id === activeSessionRaw.subjectId))
        ? activeSessionRaw
        : null;

    const fm = getFocusManager(onNotify);
    const focusSnap = fm.getSnapshot();

    const subjectsMeta = scopedSubjects.map((s) => {
      const totalHint = subjectDataMap[s.id]?.questions?.length || s.statsHint.questions;
      const prog = getSubjectProgressSummary(s.id, totalHint);
      const examDate = getExamDate(s.id);
      const days = daysUntil(examDate);
      return { meta: s, prog, examDate, days };
    });

    const hasAnyExamDate = subjectsMeta.some((x) => Boolean(x.examDate));
    const totalTarget = plan.totalTargetCount || 0;
    const totalDone = (plan.tasks || []).reduce((s, t) => s + Math.min(t.targetCount || 0, t.doneCount || 0), 0);
    const pendingTasks = (plan.tasks || []).filter((t) => t.status !== 'done' && t.status !== 'deferred');
    const deferredTasks = (plan.tasks || []).filter((t) => t.status === 'deferred');
    const activeRemainingCount = pendingTasks.reduce(
      (s, t) => s + Math.max(0, (t.targetCount || 0) - Math.min(t.targetCount || 0, t.doneCount || 0)),
      0
    );
    const deferredItemCount = deferredTasks.reduce(
      (s, t) => s + Math.max(0, (t.targetCount || 0) - Math.min(t.targetCount || 0, t.doneCount || 0)),
      0
    );
    const isAllDeferredSettled = (plan.tasks || []).length > 0 && pendingTasks.length === 0 && deferredTasks.length > 0;
    const topTask = pendingTasks[0] || null;
    const effMin = Math.round((todaySum.effectiveSec || 0) / 60);

    // Derive calm, concrete hero data for all real scenarios
    const topSubId =
      topTask && topTask.subjectId && topTask.subjectId !== 'multi'
        ? topTask.subjectId
        : topTask?.queueItems?.[0]?.subjectId || scopedSubjects[0]?.id || null;
    const topSubMeta = topSubId ? getSubjectMeta(topSubId) : null;

    let heroTopicLeft = topSubMeta?.shortName || college?.shortName || '今日推荐';
    let heroTopicRight = topTask?.stageLabel || (plan.minimalDay ? '低状态最小日' : '学习日程');
    let heroTitle = '';
    let heroMetaHtml = '';
    let heroPrimaryLabel = '开始练习';
    let heroPrimaryAction = 'start-top';
    let heroSecondaryLabel = '章节精读';
    let heroSecondaryAction = 'read-top';

    if (plan.allCompleted) {
      heroTopicLeft = college?.shortName || '今日学习';
      heroTopicRight = '全部完成';
      heroTitle = '今日目标已完成';
      heroMetaHtml = `<span>已完成 ${totalDone} / ${totalTarget} 题</span><i></i><span>有效学习 ${esc(
        formatDurationCompact(todaySum.effectiveSec)
      )}</span>${plan.extraDoneCount ? `<i></i><span>额外加练 +${plan.extraDoneCount}</span>` : ''}`;
      heroPrimaryLabel = '复盘错题';
      heroPrimaryAction = 'go-review';
      heroSecondaryLabel = '明日计划';
      heroSecondaryAction = 'go-tomorrow';
    } else if (isAllDeferredSettled) {
      heroTopicLeft = college?.shortName || '今日学习';
      heroTopicRight = '已改期至明日';
      heroTitle = totalDone > 0 ? '剩余任务已改期至明日' : '今日任务已改期至明日';
      heroMetaHtml = `<span>今日完成 ${totalDone} / ${totalTarget} 题</span><i></i><span>已改期 ${deferredItemCount} 题</span>`;
      heroPrimaryLabel = '查看明日计划';
      heroPrimaryAction = 'go-tomorrow';
      heroSecondaryLabel = '自由选课';
      heroSecondaryAction = 'go-courses';
    } else if (topTask) {
      const escapedPrefix = String(topSubMeta?.shortName || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const cleanTitle = (
        escapedPrefix
          ? String(topTask.title || '').replace(new RegExp(`^${escapedPrefix}\\s*[·・\\-]?\\s*`), '')
          : String(topTask.title || '')
      ).trim() || topTask.title;
      heroTitle = cleanTitle;
      const taskDone = Math.min(topTask.targetCount || 0, topTask.doneCount || 0);
      heroMetaHtml = `<span>${taskDone > 0 ? `已答 ${taskDone} / ${topTask.targetCount} 题` : `${topTask.targetCount} 题`}</span><i></i><span>${svgIcon(
        'clock'
      )}约 ${topTask.estMinutes} 分钟</span>${
        !hasAnyExamDate ? '<i></i><button type="button" class="inlineLinkBtn" id="btnQuickSetExam">设定考期</button>' : ''
      }`;
      heroPrimaryLabel = taskDone > 0 ? '继续练习' : '开始练习';
      heroPrimaryAction = 'start-top';
      heroSecondaryLabel = '章节精读';
      heroSecondaryAction = 'read-top';
    } else {
      const isFresh = (todaySum.answered || 0) === 0 && streaks.studyDayIndex <= 1;
      heroTopicLeft = college?.shortName || '今日学习';
      heroTopicRight = isFresh ? '初次使用' : '暂无待排';
      heroTitle = isFresh ? '从第一套练习开始' : '今日暂无待排任务';
      heroMetaHtml = `<span>${esc(plan.noWorkReason || '可调整学习预算、启用科目或直接选课开始练习')}</span>`;
      heroPrimaryLabel = hasAnyExamDate ? '浏览本院课程' : '设定考试日期';
      heroPrimaryAction = hasAnyExamDate ? 'go-courses' : 'open-dates';
      heroSecondaryLabel = '调整计划';
      heroSecondaryAction = 'go-config';
    }

    // Sort exam schedule: upcoming dated exams first, then past dated, then undated
    const sortedExams = [...subjectsMeta].sort((a, b) => {
      const aHas = Boolean(a.examDate);
      const bHas = Boolean(b.examDate);
      if (aHas && bHas) return a.examDate.localeCompare(b.examDate);
      if (aHas !== bHas) return aHas ? -1 : 1;
      return 0;
    });

    const totalPlanEst = plan.tasks.reduce((s, t) => s + (t.status === 'deferred' ? 0 : t.estMinutes || 0), 0);

    root.innerHTML = `
      <div class="todayHeadline spread">
        <div class="row" style="gap:16px;align-items:baseline">
          <h1>今日学习</h1>
          <span class="todayDate">${esc(formatMonthDayZh(now))}<span class="weekday">　${esc(formatWeekdayZh(now))}</span></span>
        </div>
        <button type="button" id="btnOpenPlanConfig" class="secondaryBtn">${svgIcon('settings')}调整计划</button>
      </div>

      <section class="todayHeroBanner">
        ${CAMPUS_SVG}
        <div class="heroLead">
          <div class="topicline">${svgIcon('book')}<span>${esc(heroTopicLeft)}</span><i></i><span>${esc(heroTopicRight)}</span></div>
          <h2>${esc(heroTitle)}</h2>
          <div class="heroMetas">${heroMetaHtml}</div>
          <div class="heroActions">
            <button type="button" class="primary heroMainBtn" id="btnStartTopTask" data-hero-action="${esc(heroPrimaryAction)}">${svgIcon(
              'play',
              true
            )}${esc(heroPrimaryLabel)}</button>
            <button type="button" class="flatBtn heroSecBtn" id="btnHeroSecondary" data-hero-action="${esc(heroSecondaryAction)}">${svgIcon(
              'notes'
            )}${esc(heroSecondaryLabel)}</button>
            <button type="button" class="flatBtn heroQuick5Btn" id="btnQuick5Start" title="低门槛 5 分钟微任务，快速进入学习状态">${svgIcon(
              'bolt'
            )}先学 5 分钟</button>
          </div>
        </div>
      </section>

      <div class="todayProgressLine">
        <div class="todayProgressStats">
          <span>第 <b>${streaks.studyDayIndex}</b> 天${streaks.currentStreak > 0 ? ` · 连续 <b>${streaks.currentStreak}</b> 天` : ''}</span>
          <i aria-hidden="true"></i>
          <span>进度 <b>${totalDone} / ${totalTarget}</b> 题</span>
          <i aria-hidden="true"></i>
          <span>有效 <b>${effMin} / ${cfg.dailyMinutes}</b> 分</span>
          <i aria-hidden="true"></i>
          <span>今日作答 <b>${todaySum.answered || 0}</b> 题</span>
          ${plan.minimalDay ? '<span class="tag">低状态最小日</span>' : ''}
        </div>
        <div class="todayProgressTools">
          ${
            pendingTasks.length && !plan.minimalDay
              ? '<button type="button" class="miniBtn" id="btnSwitchMinimalDay" title="状态不佳时缩减为最小任务日，不积压明日">低状态减量</button>'
              : ''
          }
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
                <span class="muted" style="margin-left:8px;font-size:14px">第 ${activeSession.idx + 1} / ${activeSession.queue.length} 题 · 已答 ${activeSession.ledger?.answered || 0} 题</span>
              </div>
              <button type="button" class="miniBtn primary" id="btnResumeCard">继续上次进度</button>
            </div>`
          : ''
      }

      <div class="todayCols">
        <section class="sheet todayPlanSheet">
          <div class="sheetTitleBar spread">
            <div>
              <h2>今日安排</h2>
              <span class="subtle">${plan.tasks.length} 项 · 约 ${totalPlanEst} 分钟（预算 ${plan.budgetMinutes} 分钟）</span>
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
                      const pct = t.targetCount ? Math.min(100, Math.round((doneN / t.targetCount) * 100)) : 0;
                      const isDone = t.status === 'done';
                      const isDeferred = t.status === 'deferred';
                      const coverSid = t.subjectId !== 'multi' ? t.subjectId : t.queueItems?.[0]?.subjectId || '';
                      const subMeta = getSubjectMeta(coverSid);
                      const statusTime = isDone
                        ? '已完成'
                        : isDeferred
                          ? '已改期'
                          : `${t.estMinutes} 分钟`;

                      return `
                        <div class="taskRow ${isDone ? 'isDone' : ''} ${isDeferred ? 'isDeferred' : ''}">
                          <button type="button" class="taskRowMain" data-start-task="${esc(t.id)}" ${isDeferred ? 'disabled' : ''}>
                            ${renderBookCover(coverSid)}
                            <span class="taskRowText">
                              <strong>${esc(subMeta?.shortName || t.stageLabel)}</strong>
                              <small>${esc(t.title)}</small>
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
              ? `<div class="sheetFootNote">超出今日 ${plan.budgetMinutes} 分钟预算的待排改期题：${plan.overflowTasks
                  .map((o) => `${esc(o.subjectName || '')} ${o.targetCount} 题`)
                  .join(' · ')}</div>`
              : ''
          }
          ${
            plan.excluded?.length
              ? `<div class="sheetFootNote">未自动排入：${plan.excluded
                  .map((e) => `${esc(e.name)}（${esc(e.reason)}）`)
                  .join(' · ')}</div>`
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
            <span class="subtle">按当前身份共 ${subjectsMeta.length} 门课程</span>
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

    // Hero primary & secondary actions
    const runHeroAction = (action) => {
      if (action === 'start-top' && topTask) onLaunchTask?.(topTask);
      else if (action === 'read-top' && topSubId) onOpenSubject?.(topSubId, 'chapters');
      else if (action === 'go-review') {
        if (onOpenReview) onOpenReview();
        else location.hash = college ? `#/college/${college.id}/review` : '#/review';
      } else if (action === 'go-tomorrow') {
        subMode = 'tomorrow';
        draw();
      } else if (action === 'go-config') {
        subMode = 'config';
        draw();
      } else if (action === 'go-courses') {
        if (onOpenCourses) onOpenCourses();
        else location.hash = college ? `#/college/${college.id}/courses` : '#/courses';
      } else if (action === 'open-dates') {
        openQuickExamDatesModal({ subjects: scopedSubjects, onSaved: draw, onNotify });
      }
    };

    root.querySelector('#btnStartTopTask')?.addEventListener('click', (e) => {
      runHeroAction(e.currentTarget.dataset.heroAction);
    });
    root.querySelector('#btnHeroSecondary')?.addEventListener('click', (e) => {
      runHeroAction(e.currentTarget.dataset.heroAction);
    });
    root.querySelector('#btnQuick5Start')?.addEventListener('click', () => onLaunchQuick5?.());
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
        maxItems: discState.config.minimalDayItems
      });
      if (res) {
        markMinimalDayActivated(todayKey, { scopeId, shrunkFrom: res.shrunkFrom, keptCount: res.keptCount });
        recordDailyPlanSnapshot(res.plan, todayKey);
        onNotify?.(`已切换为低状态最小任务日（保留 ${res.keptCount} 题）`);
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
              recordDailyPlanSnapshot(res.plan, todayKey);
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
        recordDailyPlanSnapshot(res.plan, todayKey);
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
