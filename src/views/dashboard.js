/**
 * Today's Learning Home Dashboard (P1 Core).
 *
 * Designed so the student decides what to do within 3 seconds:
 * - Study day # + streak + nearest exam countdown
 * - Today's time budget vs completed effective minutes + goal ring
 * - Interrupted session resume banner (if any)
 * - Prominent low-friction "今天不想学？先学 5 分钟" quick-start entry
 * - Top recommended task with clear explanation + 1-click Start / Focus Start
 * - Pinned today's task list (orderable, with done/remaining/extra counts)
 * - Subject mastery & countdown overview cards
 */
import { esc } from '../core/render.js';
import { COLLEGES, SUBJECTS, getGradeMeta, getMajorMeta, getSubjectsByCollege } from '../subjects/registry.js';
import {
  loadUserProfile,
  hasUserProfile,
  formatProfileShort,
  getScopedSubjectsForCollege,
  getPlanScopeId
} from '../core/userProfile.js';
import { getExamDate, daysUntil, getSubjectProgressSummary } from '../core/storage.js';
import { formatExamCountdown, formatDurationCompact, getLocalDateKey } from '../core/dateUtils.js';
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
  activateLowEnergyMinimalDay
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
import { getFocusManager, openFocusConfigModal } from './focusMode.js';
import { openDisciplineConfigModal, openDeferReasonModal } from './disciplineModal.js';
import { renderDailyPlanEditor } from './dailyPlan.js';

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
    onSwitchCollege,
    onBackColleges,
    onOpenIdentity,
    onNotify,
    onRefresh
  }
) {
  let subMode = initialSubMode;
  const scopeId = getPlanScopeId(college?.id || null, profile);
  const scopedSubjects = college ? getScopedSubjectsForCollege(college.id, profile) : SUBJECTS;
  const isProfileMatched = Boolean(college && hasUserProfile(profile) && profile.collegeId === college.id);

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

    const todayKey = getLocalDateKey();
    const cfg = loadPlannerConfig();
    const plan = getOrCreateTodayPlan({ subjectDataMap, scopeId });
    recordDailyPlanSnapshot(plan, todayKey);
    const scopedSubjectIds = scopedSubjects.map((s) => s.id);
    const todaySum = college ? getTodaySummaryForSubjects(scopedSubjectIds, todayKey) : getTodaySummary(todayKey);
    const globalTodaySum = getTodaySummary(todayKey);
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

    const nearestExam = subjectsMeta
      .filter((x) => x.days !== null && x.days >= 0)
      .sort((a, b) => a.days - b.days)[0];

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
    const goalPct = totalTarget > 0 ? Math.min(100, Math.round((totalDone / totalTarget) * 100)) : 0;
    const topTask = pendingTasks[0] || null;
    const effMin = Math.round((todaySum.effectiveSec || 0) / 60);
    const showGlobalDiff = Boolean(college && (globalTodaySum.answered || 0) > (todaySum.answered || 0));

    root.innerHTML = `
      ${
        college
          ? `<div class="collegeSwitchBar">
              <button type="button" class="miniBtn" id="btnDashAllColleges">‹ 全部学院入口</button>
              <div class="collegeSwitchPills" role="tablist" aria-label="快捷切换学院">
                ${COLLEGES.map((c) => {
                  const cnt = getSubjectsByCollege(c.id).length;
                  return `<button type="button" class="collegeSwitchPill ${c.id === college.id ? 'on' : ''}" data-dash-switch-college="${esc(
                    c.id
                  )}">${esc(c.name)} <span>(${cnt})</span></button>`;
                }).join('')}
              </div>
              <button type="button" class="miniBtn" id="btnDashIdentity">
                ${isProfileMatched ? `🎓 ${esc(formatProfileShort(profile))} · 切换` : '🎓 设置年级/专业'}
              </button>
            </div>`
          : ''
      }
      <section class="dashHero">
        <div class="dashHeroMain">
          <div class="row" style="margin-bottom:6px">
            <span class="pill gold">第 ${streaks.studyDayIndex} 天学习${streaks.currentStreak > 0 ? ` · 连续 ${streaks.currentStreak} 天` : ''}</span>
            <span class="pill blue">${esc(todayKey)}</span>
            ${
              nearestExam
                ? `<span class="pill ${nearestExam.days <= 3 ? 'warn' : 'ok'}">${esc(nearestExam.meta.shortName)} ${esc(
                    formatExamCountdown(nearestExam.days)
                  )}</span>`
                : '<button type="button" class="miniBtn" id="btnQuickSetExam">📅 设定考试日期</button>'
            }
          </div>
          <h1 style="margin:4px 0 6px">${
            plan.allCompleted
              ? '今日学习目标已全部完成'
              : isAllDeferredSettled
                ? totalDone > 0
                  ? '今日未完成任务已改期至明日'
                  : '今日任务已全部改期至明日'
                : topTask
                  ? `下一步推荐：${esc(topTask.title)}`
                  : '今天准备好高效复习了吗？'
          }</h1>
          <p class="dashHeroDesc">${
            plan.allCompleted
              ? `今日已完成固定目标 ${totalDone}/${totalTarget} 题${plan.extraDoneCount ? `（含额外加练 +${plan.extraDoneCount}）` : ''}，累计有效学习 ${formatDurationCompact(todaySum.effectiveSec)}。`
              : isAllDeferredSettled
                ? `今日实际完成 ${totalDone}/${totalTarget} 题，有效学习 ${formatDurationCompact(todaySum.effectiveSec)}；已将剩余 ${deferredItemCount} 题改期至明日计划（改期不计为已完成）。`
                : topTask
                  ? esc(topTask.reason)
                  : esc(plan.noWorkReason || '在下方选择每日学习预算，系统会自动按考期与薄弱程度为你分配任务。')
          }</p>

          <div class="dashKpiRow">
            <div class="dashKpi">
              <strong>${effMin} / ${cfg.dailyMinutes} 分</strong>
              <span>今日有效学习 / 预算</span>
            </div>
            <div class="dashKpi">
              <strong>${totalDone} / ${totalTarget}</strong>
              <span>今日固定任务进度</span>
            </div>
            <div class="dashKpi">
              <strong>${activeRemainingCount} 题</strong>
              <span>${
                deferredItemCount > 0
                  ? `今日待做 · 已改期 ${deferredItemCount} 题`
                  : `今日剩余任务${plan.extraDoneCount ? ` · 加练 +${plan.extraDoneCount}` : ''}`
              }</span>
            </div>
            <div class="dashKpi">
              <strong>${todaySum.answered || 0} 题</strong>
              <span>今日有效作答${showGlobalDiff ? `（全站 ${globalTodaySum.answered} 题）` : ''}</span>
            </div>
          </div>

          <div class="row" style="margin-top:14px">
            ${
              topTask
                ? `<button type="button" class="cta" id="btnStartTopTask">▶ 一键开始推荐任务（约 ${topTask.estMinutes} 分）</button>
                   <button type="button" class="ghost" id="btnStartTopFocus">🍅 专注模式开刷</button>`
                : `<button type="button" class="cta" id="btnOpenCoursesFromHero">自由进入课程加练 →</button>`
            }
            ${
              activeSession
                ? `<button type="button" class="ghost" id="btnResumeHero">↻ 继续上次中断（第 ${activeSession.idx + 1}/${activeSession.queue.length} 题）</button>`
                : ''
            }
          </div>
        </div>

        <div class="dashHeroSide">
          <div class="miniRing" style="--p:${goalPct}%" aria-label="今日目标完成度 ${goalPct}%">
            <div>
              <strong>${goalPct}%</strong>
              <span>今日目标</span>
            </div>
          </div>
          <button type="button" class="quick5Btn" id="btnQuick5Start" title="低门槛 5 分钟微任务，帮你快速进入学习状态">
            <b>今天不想学？</b>
            <span>先学 5 分钟 →</span>
          </button>
        </div>
      </section>

      <div class="discStrip ${discState.config.enabled ? 'isEnabled' : ''}">
        <div class="row" style="flex-wrap:wrap;gap:8px">
          <span class="pill ${discState.config.enabled ? (minStatus.met ? 'ok' : 'gold') : 'blue'}">
            ${
              discState.config.enabled
                ? minStatus.met
                  ? '🛡️ 自律挑战 · 今日底线已达标'
                  : `🛡️ 自律挑战 · 今日底线 ${minStatus.effMin}/${minStatus.targetMin}分 或 ${minStatus.answered}/${minStatus.targetAns}题`
                : '🛡️ 自律挑战模式（未开启）'
            }
          </span>
          ${
            trend7.executionRate !== null
              ? `<span class="pill blue">近7天计划执行率 ${trend7.executionRate}%</span>`
              : ''
          }
          ${
            discState.config.enabled
              ? `<span class="pill ${deferAllowance.allowed ? '' : 'warn'}">今日可改期 ${deferAllowance.remaining}/${deferAllowance.maxPerDay} 次</span>`
              : '<small class="muted">自愿开启：每日最低有效下限、改期原因记录、7 天拖延趋势与防弃坑最小任务日</small>'
          }
          ${plan.minimalDay ? '<span class="pill ok">🌙 今日已切为低状态最小任务日</span>' : ''}
        </div>
        <div class="row">
          ${
            pendingTasks.length && !plan.minimalDay
              ? '<button type="button" class="miniBtn" id="btnSwitchMinimalDay" title="状态不好时缩减为今日最小任务，保住节奏且不积压明日任务">🌙 低状态最小任务日</button>'
              : ''
          }
          <button type="button" class="miniBtn ${discState.config.enabled ? '' : 'primary'}" id="btnOpenDiscConfig">${
            discState.config.enabled ? '⚙ 自律规则' : '开启自律挑战'
          }</button>
        </div>
      </div>

      ${
        focusSnap.active
          ? `<div class="reviewNoticeStrip">
              <div class="reviewNoticeLeft">
                <span class="reviewDot"></span>
                <span>🍅 专注计时正在进行中（有效累计 <b>${esc(formatDurationCompact(focusSnap.effectiveSec))}</b>${focusSnap.running ? ' · 运行中' : ' · 已暂停'}）</span>
              </div>
              <div class="row">
                ${activeSession ? '<button type="button" class="miniBtn primary" id="btnJumpActiveFocus">回到当前专注学习 →</button>' : ''}
                <button type="button" class="miniBtn" id="btnStopFocusDash">结束计时</button>
              </div>
            </div>`
          : ''
      }

      ${
        activeSession
          ? `<section class="resumeBanner">
              <div class="between">
                <div>
                  <span class="pill gold">中断学习自动保留</span>
                  <b style="margin-left:6px">${esc(activeSession.taskTitle || '未完成的学习队列')}</b>
                  <div class="muted" style="font-size:13.5px">停在第 ${activeSession.idx + 1} / ${activeSession.queue.length} 题 · 已保存未提交草稿与有效作答 ${activeSession.ledger?.answered || 0} 题</div>
                </div>
                <button type="button" class="primary" id="btnResumeCard">恢复上次进度 →</button>
              </div>
            </section>`
          : ''
      }

      <section>
        <div class="between" style="margin-bottom:10px">
          <div>
            <h2 style="margin:0">今日固定学习计划（预算 ${plan.budgetMinutes} 分钟 · 预计 ${plan.totalEstMinutes} 分钟）</h2>
            <small class="muted">今日目标已固定保存，刷新页面或刷完一轮不会无限追加；仅在你主动调整计划或跨天后更新</small>
          </div>
          <div class="row">
            <button type="button" class="miniBtn" id="btnOpenPlanConfig">⚙ 调整预算与科目</button>
            <button type="button" class="miniBtn" id="btnOpenTomorrow">📅 明日计划</button>
            ${
              pendingTasks.length
                ? '<button type="button" class="miniBtn" id="btnDeferRemaining">⏭ 剩余任务改期至明日</button>'
                : ''
            }
          </div>
        </div>

        ${
          plan.tasks.length
            ? `<div class="planTaskList">
                ${plan.tasks
                  .map((t, idx) => {
                    const pct = t.targetCount ? Math.min(100, Math.round(((t.doneCount || 0) / t.targetCount) * 100)) : 0;
                    const isDone = t.status === 'done';
                    const isDeferred = t.status === 'deferred';
                    return `
                      <article class="planTaskCard ${isDone ? 'isDone' : ''} ${isDeferred ? 'isDeferred' : ''}">
                        <div class="between">
                          <div class="row">
                            <span class="pill ${
                              t.stage === 'retention'
                                ? 'gold'
                                : t.stage === 'exam_cram'
                                  ? 'warn'
                                  : t.stage === 'card_review'
                                    ? 'blue'
                                    : ''
                            }">${esc(t.stageLabel)}</span>
                            <strong>${isDone ? '✓ ' : ''}${esc(t.title)}</strong>
                            <small class="muted">约 ${t.estMinutes} 分钟</small>
                            ${t.extraCount ? `<span class="pill blue">加练 +${t.extraCount}</span>` : ''}
                          </div>
                          <div class="row">
                            <span class="pill ${isDone ? 'ok' : isDeferred ? 'warn' : 'blue'}">${
                              isDone ? '已完成' : isDeferred ? '已改期至明日' : `${t.doneCount || 0} / ${t.targetCount}`
                            }</span>
                            ${
                              !isDone && !isDeferred
                                ? `<button type="button" class="miniBtn" data-move-up="${esc(t.id)}" ${idx === 0 ? 'disabled' : ''} title="上移顺序">↑</button>
                                   <button type="button" class="miniBtn" data-move-dn="${esc(t.id)}" ${idx === plan.tasks.length - 1 ? 'disabled' : ''} title="下移顺序">↓</button>
                                   <button type="button" class="primary miniBtn" data-start-task="${esc(t.id)}">${t.doneCount > 0 ? '继续' : '开始'} →</button>`
                                : ''
                            }
                          </div>
                        </div>
                        <div class="planTaskReason">💡 推荐原因：${esc(t.reason)}</div>
                        <div class="bar" style="margin:6px 0 0"><div style="width:${pct}%"></div></div>
                      </article>`;
                  })
                  .join('')}
              </div>`
            : `<p class="muted">${esc(plan.noWorkReason || '今日暂无待安排任务。')}</p>`
        }

        ${
          plan.overflowTasks?.length
            ? `<div class="excludedStrip">
                <small class="muted">超出今日 ${plan.budgetMinutes} 分钟预算的待排改期题（完成今日任务后可继续，不会挤爆当日计划）：${plan.overflowTasks
                  .map((o) => `${esc(o.subjectName || '')} ${o.targetCount} 题（约 ${o.estMinutes} 分钟）`)
                  .join(' · ')}</small>
              </div>`
            : ''
        }

        ${
          plan.excluded?.length
            ? `<div class="excludedStrip">
                <small class="muted">未进入今日自动排程：${plan.excluded
                  .map((e) => `${esc(e.name)}（${esc(e.reason)}）`)
                  .join(' · ')}</small>
              </div>`
            : ''
        }
      </section>

      <section>
        <div class="between" style="margin-bottom:10px">
          <div class="row" style="gap:8px">
            <h2 style="margin:0">${college ? `${esc(college.name)} · 科目掌握进度` : '科目掌握进度一览'}</h2>
            <span class="courseGradePill">大二上</span>
          </div>
          <button type="button" class="miniBtn" id="btnOpenCoursesList">进入本院课程目录 →</button>
        </div>
        ${(() => {
          const majors = college?.majors || [];
          const renderCard = ({ meta, prog, days }) => {
            const grade = getGradeMeta(meta.gradeId);
            return `
              <article class="dashSubCard" style="--c-brand:${meta.theme.brand};--c-soft:${meta.theme.brandSoft}">
                <div class="between">
                  <div class="row" style="gap:6px">
                    <span class="courseBadge sm">${esc(meta.badge)}</span>
                    <b>${esc(meta.shortName)}</b>
                    ${
                      meta.majorLabel
                        ? `<span class="courseMajorPill ${meta.majorId === 'general' ? 'isGeneral' : ''}">${esc(
                            getMajorMeta(meta.collegeId, meta.majorId)?.shortName || meta.majorLabel
                          )}</span>`
                        : grade
                          ? `<span class="courseGradePill">${esc(grade.shortName)}</span>`
                          : ''
                    }
                  </div>
                  <span class="pill ${days !== null && days >= 0 && days <= 3 ? 'warn' : days === 0 ? 'gold' : 'blue'}">${esc(
                    formatExamCountdown(days)
                  )}</span>
                </div>
                <div class="dashSubStats">
                  <span>已练 <b>${prog.done}/${prog.total}</b></span>
                  <span>掌握 <b>${prog.masteryPct}%</b></span>
                  <span>独立正确率 <b>${prog.accuracy !== null ? `${prog.accuracy}%` : '—'}</b></span>
                  <span>到期 <b>${prog.due}</b></span>
                </div>
                <div class="bar" style="margin:6px 0 8px"><div style="width:${prog.pct}%"></div></div>
                <div class="row">
                  <button type="button" class="miniBtn primary" data-dash-open="${esc(meta.id)}" data-dash-tab="home">刷题总览</button>
                  <button type="button" class="miniBtn" data-dash-open="${esc(meta.id)}" data-dash-tab="chapters">📚 知识精读</button>
                  ${
                    meta.hasSpecial
                      ? `<button type="button" class="miniBtn" data-dash-open="${esc(meta.id)}" data-dash-tab="special">专项</button>`
                      : ''
                  }
                </div>
              </article>`;
          };

          if (majors.length) {
            return majors
              .map((m) => {
                const subList = subjectsMeta.filter((x) => x.meta.majorId === m.id);
                if (!subList.length) return '';
                return `
                  <div class="dashCollegeGroup">
                    <div class="dashCollegeTitle">
                      <span class="courseMajorPill ${m.isGeneral ? 'isGeneral' : ''}">${m.isGeneral ? '📌 通用' : '⚡ 专业'}</span>
                      <strong>${esc(m.name)}</strong>
                      <small class="muted">（${subList.length} 科）</small>
                    </div>
                    <div class="dashSubjectGrid">${subList.map(renderCard).join('')}</div>
                  </div>
                `;
              })
              .join('');
          }
          return `<div class="dashSubjectGrid">${subjectsMeta.map(renderCard).join('')}</div>`;
        })()}
      </section>
    `;

    root.querySelector('#btnDashAllColleges')?.addEventListener('click', () => onBackColleges?.());
    root.querySelector('#btnDashIdentity')?.addEventListener('click', () => onOpenIdentity?.());
    root.querySelectorAll('[data-dash-switch-college]').forEach((b) => {
      b.addEventListener('click', () => {
        if (b.dataset.dashSwitchCollege !== college?.id) onSwitchCollege?.(b.dataset.dashSwitchCollege);
      });
    });
    root.querySelector('#btnOpenCoursesList')?.addEventListener('click', () => {
      if (onOpenCourses) onOpenCourses();
      else location.hash = college ? `#/college/${college.id}/courses` : '#/courses';
    });
    root.querySelector('#btnQuickSetExam')?.addEventListener('click', () => {
      subMode = 'config';
      draw();
    });
    root.querySelector('#btnOpenPlanConfig')?.addEventListener('click', () => {
      subMode = 'config';
      draw();
    });
    root.querySelector('#btnOpenTomorrow')?.addEventListener('click', () => {
      subMode = 'tomorrow';
      draw();
    });
    root.querySelector('#btnOpenCoursesFromHero')?.addEventListener('click', () => {
      if (onOpenCourses) onOpenCourses();
      else location.hash = college ? `#/college/${college.id}/courses` : '#/courses';
    });
    root.querySelector('#btnStartTopTask')?.addEventListener('click', () => {
      if (topTask) onLaunchTask?.(topTask);
    });
    root.querySelector('#btnStartTopFocus')?.addEventListener('click', () => {
      if (!topTask) return;
      openFocusConfigModal({
        subjectId: topTask.subjectId === 'multi' ? 'hub' : topTask.subjectId,
        taskId: topTask.id,
        onStarted: () => onLaunchTask?.(topTask),
        onNotify
      });
    });
    root.querySelector('#btnQuick5Start')?.addEventListener('click', () => onLaunchQuick5?.());
    root.querySelector('#btnResumeHero')?.addEventListener('click', () => activeSession && onResumeSession?.(activeSession));
    root.querySelector('#btnResumeCard')?.addEventListener('click', () => activeSession && onResumeSession?.(activeSession));
    root.querySelector('#btnJumpActiveFocus')?.addEventListener('click', () => activeSession && onResumeSession?.(activeSession));
    root.querySelector('#btnStopFocusDash')?.addEventListener('click', () => {
      fm.exitFocus({ finishTimer: true });
      onNotify?.('专注计时已结束并计入今日有效时长');
      draw();
    });
    const triggerMinimalDay = () => {
      if (!confirm(`状态不好没关系！将今日剩余任务温和缩减为「低状态最小任务日」（最多 ${discState.config.minimalDayItems} 题 / ${discState.config.minimalDayMinutes} 分钟，不积压至明日），确定切换吗？`)) {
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
        onNotify?.(`🌙 已切换为低状态最小任务日（保留 ${res.keptCount} 题，无积压压力）`);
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
              onNotify?.(`已记录改期原因，并将 ${res.deferredCount} 项剩余任务改期至明日（${res.tomorrowKey}）`);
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
