/**
 * Self-Discipline Heatmap Calendar & Authentic Achievement Wall (P2).
 *
 * - GitHub-style contribution heatmap (16 weeks / 112 days).
 * - Click any day cell to inspect full daily study breakdown.
 * - 12 authentic non-cheatable achievements with real progress & unlock dates.
 */
import { CAMPUS_SVG } from '../core/campusIllustration.js';
import { svgIcon } from '../core/uiAssets.js';
import { pageHeading, measure, studyLink, progressTrack, panelSummaries } from './studyPanels.js';
import { esc } from '../core/escape.js';
import { getSubjectMeta } from '../subjects/registry.js';
import { loadUserProfile, getScopedSubjectsForCollege, getPlanScopeId } from '../core/userProfile.js';
import { buildHeatmapCalendar } from '../core/learningAnalytics.js';
import { evaluateAchievements } from '../core/achievements.js';
import { loadPlannerConfig } from '../core/studyPlanner.js';
import {
  loadDisciplineState,
  build7DayProcrastinationTrend,
  buildWeeklyDisciplineReview,
  saveWeeklyReviewReflection,
  getLegacyUnscopedDisciplineSummary
} from '../core/disciplineChallenge.js';
import { renderWardrobeSectionsHtml, bindWardrobeSectionEvents } from './wardrobeSection.js';
import { openDisciplineConfigModal } from './disciplineModal.js';
import { formatDurationCompact, getLocalDateKey } from '../core/dateUtils.js';

export function renderAchievementsView(root, { college = null, profile = loadUserProfile(), subjectDataMap = {}, onNotify } = {}) {
  const cfg = loadPlannerConfig();
  const scopeId = getPlanScopeId(college?.id || null, profile);
  const scopedSubjects = college ? getScopedSubjectsForCollege(college.id, profile) : null;
  const scopedSummaries = panelSummaries(scopedSubjects?.map((s) => s.id));
  const cal = buildHeatmapCalendar({ summaries: scopedSummaries, daysCount: 112, dailyBudgetMin: cfg.dailyMinutes });
  const ach = evaluateAchievements(subjectDataMap);
  let selectedDateKey = cal.todayKey;

  function draw() {
    const wardrobe = renderWardrobeSectionsHtml({ subjectDataMap, scopeId });
    const discState = loadDisciplineState();
    const trend7 = build7DayProcrastinationTrend(discState, scopedSummaries, cal.todayKey, scopeId);
    const weeklyRev = buildWeeklyDisciplineReview(discState, scopedSummaries, new Date(), scopeId);
    const legacyInfo = scopeId ? getLegacyUnscopedDisciplineSummary(discState) : { hasLegacy: false };
    const enabled = discState.config.enabled;
    const today = trend7.days.find((day) => day.isToday);
    const threshold = `每天 ${discState.config.minDailyMinutes} 分钟或 ${discState.config.minDailyAnswered} 题`;
    let currentGoal = '自愿开启，可随时调整';
    if (enabled) currentGoal = today?.metMinimum ? '今天已达标' : '今天还未达标';
    const streak = cal.streaks.currentStreak;
    const unlocked = ach.unlockedCount;
    const weekStatus = (d) => {
      if (d.metMinimum) return '已达标';
      if (d.isMinimal) return '轻量日';
      if (d.deferrals > 0) return '已改期';
      if (d.answered || d.effectiveMin) return '已学习';
      return d.target ? '有计划' : '无记录';
    };
    root.innerHTML = `
      <div class="studyPage habitsPage">
        ${pageHeading('自律与成就', college?.name, studyLink(college, 'today', '今日学习', 'book'))}
        <section class="studyPanel habitBoard">
          <div class="habitLead campusScene">
            ${CAMPUS_SVG}
            <div class="topicline">${svgIcon('sun')}学习节奏</div>
            <h2>${streak ? `已连续学习 ${streak} 天` : '今天，先迈出一步'}</h2>
            <p>最长连续 ${cal.streaks.longestStreak} 天　·　全站成就 ${unlocked} / ${ach.totalCount}</p>
          </div>
          <div class="habitChallenge">
            <div><b>${enabled ? '自律挑战中' : '自律挑战'}</b><small>${esc(currentGoal)} · ${esc(threshold)}</small></div>
            <button type="button" class="primary" id="btnAchDiscConfig">${svgIcon('shield')}${enabled ? '调整规则' : '开启挑战'}</button>
          </div>
        </section>
        <section class="studyPanel">
          <div class="panelTop"><h2>近 7 天</h2><span>${esc(trend7.trendLabel)}</span></div>
          <dl class="measureStrip">
            ${measure('计划执行率', trend7.executionRate === null ? '—' : trend7.executionRate + '%', `共 ${trend7.plannedDays} 个计划日`)}
            ${measure('达标天数', trend7.minGoalMetDays + ' / 7', '达到每日最低目标')}
            ${measure('改期', trend7.totalDeferrals + ' 次', `涉及 ${trend7.deferredDays} 天 · 每天最多 ${discState.config.maxDeferralsPerDay} 次`)}
            ${measure('轻量学习', trend7.minimalDayCount + ' 天', '主动减少任务的日子')}
          </dl>
          <div class="habitWeek">
            ${trend7.days.map((d) => `<button type="button" data-week-date="${esc(d.dateKey)}"
              aria-label="${esc(d.dateKey)}，${weekStatus(d)}，改期 ${d.deferrals} 次，查看详情">
              <small>${d.isToday ? '今天' : esc(d.shortDate.slice(-2) + '日')}</small>
              <b>${d.execRate === null ? (d.answered ? d.answered + '题' : '—') : d.execRate + '%'}</b>
              <span>${weekStatus(d)}</span>
            </button>`).join('')}
          </div>
          ${legacyInfo.hasLegacy ? `<p class="studyCaption">早期未区分学院的 ${legacyInfo.legacyPlanDays} 天记录单独保留。</p>` : ''}
        </section>
        <section class="studyPanel">
          <div class="panelTop"><h2>学习日历</h2><span>近 16 周 · 每日预算 ${cfg.dailyMinutes} 分钟</span></div>
          <div class="calendarBody">
            <div class="calendarPlot">
              <div class="calendarCells" role="group" aria-label="近十六周学习记录，方向键切换日期">
                ${cal.cells.map((c, index) => `<button type="button" data-level="${c.level}" data-index="${index}"
                  data-hm-date="${esc(c.dateKey)}" title="${esc(c.dateKey)} · ${esc(formatDurationCompact(c.effectiveSec))}"
                  aria-label="${esc(c.dateKey)}，学习 ${esc(formatDurationCompact(c.effectiveSec))}，作答 ${c.answered} 题"></button>`).join('')}
              </div>
              <div class="calendarLegend">
                <span>${esc(cal.cells[0].dateKey.slice(5))} 至 ${esc(cal.todayKey.slice(5))}</span>
                <span>少 ${[0, 1, 2, 3, 4].map((level) => `<i data-level="${level}"></i>`).join('')} 多</span>
              </div>
            </div>
            <div id="habitDate" aria-live="polite"></div>
          </div>
        </section>
        ${wardrobe.html}
        <section class="studyPanel weeklyNotes">
          <div class="panelTop"><h2>本周复盘</h2><span>${esc(weeklyRev.weekKey)} · 改期 ${weeklyRev.weekDeferralsCount} 次 · 未达标 ${weeklyRev.missedMinDaysCount} 天</span></div>
          ${weeklyRev.topReasons.length
            ? `<p class="studyCaption">${weeklyRev.topReasons.map((r) => esc(r.label) + ' ' + r.count + ' 次').join(' · ')}。${esc(weeklyRev.topReasons[0].suggestion)}</p>`
            : ''}
          <div class="reflectionFields">
            <label>这周有什么影响了计划？
              <textarea id="weeklyDiscReflect" maxlength="300" rows="2" placeholder="例如，晚课后没有时间做整套题">${esc(weeklyRev.savedReview?.reflection || '')}</textarea>
            </label>
            <label>下一周，试着调整一件事
              <textarea id="weeklyDiscAction" maxlength="160" rows="2" placeholder="例如，午休前先做 5 道复测题">${esc(weeklyRev.savedReview?.nextAction || '')}</textarea>
            </label>
          </div>
          <div class="studyActions">
            <span id="reflectionStatus" role="status"></span>
            <button type="button" class="primary" id="btnSaveWeeklyReview">保存复盘</button>
          </div>
        </section>
        <section class="studyPanel">
          <div class="panelTop"><h2>成就墙</h2><span>全站已解锁 ${unlocked} / ${ach.totalCount}</span></div>
          <div class="medalList">
            ${ach.list.map((a) => `<article class="medal ${a.unlocked ? 'earned' : ''}">
              <div class="medalMark">${svgIcon('star', a.unlocked)}${esc(a.badge)}</div>
              <div><h3>${esc(a.name)}</h3><p>${esc(a.desc)}</p>${progressTrack(a.progressPct)}
                <small>${a.unlocked ? '已解锁 · ' + getLocalDateKey(a.unlockedAt) : `${a.current} / ${a.target} ${esc(a.unit)} · ${a.progressPct}%`}</small>
              </div>
            </article>`).join('')}
          </div>
        </section>
      </div>
    `;

    const datePanel = root.querySelector('#habitDate');
    const grid = root.querySelector('.calendarCells');
    const cells = [...grid.children];
    function selectDate(key) {
      const day = cal.cells.find((c) => c.dateKey === key);
      if (!day) return;
      selectedDateKey = key;
      for (const cell of cells) {
        const active = cell.dataset.hmDate === key;
        cell.tabIndex = active ? 0 : -1;
        cell.setAttribute('aria-pressed', String(active));
      }
      for (const button of root.querySelectorAll('[data-week-date]')) {
        button.setAttribute('aria-pressed', String(button.dataset.weekDate === key));
      }
      const breakdown = [...new Set([...Object.keys(day.subjectSec), ...Object.keys(day.subjectAnswered)])]
        .filter((id) => day.subjectSec[id] || day.subjectAnswered[id])
        .map((id) => `${esc(getSubjectMeta(id)?.shortName || id)} ${esc(formatDurationCompact(day.subjectSec[id] || 0))} / ${day.subjectAnswered[id] || 0} 题`);
      const planned = trend7.days.find((d) => d.dateKey === key);
      const retention = day.retentionRate === null ? '—' : day.retentionRate + '%（' + day.retentionTries + '题）';
      datePanel.innerHTML = `<b>${esc(key)}${day.isToday ? ' · 今天' : ''}</b>
        <p>学习 ${esc(formatDurationCompact(day.effectiveSec))} · 作答 ${day.answered} 题 · 时间目标 ${day.goalPct}%</p>
        <div class="studyFacts">
          <span>独立正确率 ${day.accuracy === null ? '—' : day.accuracy + '%'}</span>
          <span>隔日复测 ${retention}</span>
          <span>攻克错题 ${day.conqueredWrong} 题</span>
          <span>跳过 ${day.skipped} · 看答案 ${day.revealed}</span>
          ${planned ? `<span>改期 ${planned.deferrals} 次${planned.isMinimal ? ' · 轻量日' : ''}</span>` : ''}
        </div>
        ${breakdown.length ? `<p>${breakdown.join(' · ')}</p>` : ''}`;
    }
    selectDate(selectedDateKey);
    grid.addEventListener('click', (event) => {
      const cell = event.target.closest('[data-hm-date]');
      if (cell) selectDate(cell.dataset.hmDate);
    });
    grid.addEventListener('keydown', (event) => {
      const move = { ArrowDown: 1, ArrowUp: -1, ArrowRight: 7, ArrowLeft: -7 }[event.key];
      if (!move) return;
      event.preventDefault();
      const cell = cells[Number(event.target.dataset.index) + move];
      if (cell) {
        selectDate(cell.dataset.hmDate);
        cell.focus();
      }
    });
    root.querySelectorAll('[data-week-date]').forEach((button) => {
      button.addEventListener('click', () => {
        selectDate(button.dataset.weekDate);
        datePanel.scrollIntoView({ block: 'nearest' });
      });
    });

    const reflection = root.querySelector('#weeklyDiscReflect');
    const action = root.querySelector('#weeklyDiscAction');
    const status = root.querySelector('#reflectionStatus');
    for (const input of [reflection, action]) {
      input.addEventListener('input', () => { status.textContent = '有未保存的修改'; });
    }
    function refreshWithDraft() {
      const draft = [reflection.value, action.value, status.textContent];
      draw();
      root.querySelector('#weeklyDiscReflect').value = draft[0];
      root.querySelector('#weeklyDiscAction').value = draft[1];
      root.querySelector('#reflectionStatus').textContent = draft[2];
    }
    bindWardrobeSectionEvents(root, {
      evalRes: wardrobe.evalRes,
      cloudSnap: wardrobe.cloudSnap,
      onRefresh: refreshWithDraft,
      onNotify
    });
    root.querySelector('#btnAchDiscConfig').addEventListener('click', () => {
      openDisciplineConfigModal({ onSaved: refreshWithDraft });
    });
    root.querySelector('#btnSaveWeeklyReview').addEventListener('click', () => {
      const saved = saveWeeklyReviewReflection(weeklyRev.weekKey, { reflection: reflection.value, nextAction: action.value }, scopeId);
      status.textContent = saved ? '本周复盘已保存' : '保存失败，请重试';
    });
  }

  draw();
}
