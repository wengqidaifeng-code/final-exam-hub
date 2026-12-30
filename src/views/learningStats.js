/**
 * Learning Statistics & Weekly Report View (P2).
 * Strictly reports real independent accuracy, effective vs stay time, subject comparison,
 * mistake distribution, and automated weekly report.
 */
import { measure, pageHeading, progressTrack, studyLink, panelSummaries } from './studyPanels.js';
import { renderBookCover, svgIcon } from '../core/uiAssets.js';
import { esc } from '../core/escape.js';
import { SUBJECTS } from '../subjects/registry.js';
import { loadUserProfile, getScopedSubjectsForCollege, getPlanScopeId } from '../core/userProfile.js';
import { getSubjectProgressSummary } from '../core/storage.js';
import { loadDailySummaries, loadStudyEvents } from '../core/studyEvents.js';
import { computeRetentionCohortMetrics } from '../core/reviewScheduler.js';
import { getRetentionCohortSnapshot, loadCoachState } from '../core/learningCoach.js';
import { getMistakeReasonMeta } from '../core/mistakeAnalysis.js';
import { formatDurationCompact, getDayRangeKeys, getLocalDateKey } from '../core/dateUtils.js';
import { renderWeeklyReportHtml, bindWeeklyReportControls } from './weeklyReport.js';

export function renderLearningStatsView(root, { college = null, profile = loadUserProfile(), subjectDataMap = {}, onOpenSubject }) {
  const scopeId = getPlanScopeId(college?.id || null, profile);
  const scopeKey = scopeId || college?.id || 'global';
  const scopedSubjects = college ? getScopedSubjectsForCollege(college.id, profile) : SUBJECTS;
  const scopedSubjectIds = scopedSubjects.map((s) => s.id);
  const allSummaries = loadDailySummaries();
  const events = loadStudyEvents();
  const summaries = panelSummaries(college ? scopedSubjectIds : null, { events, summaries: allSummaries });
  const scopedEvents = college ? events.filter((e) => scopedSubjectIds.includes(e.subjectId)) : events;
  const todayKey = getLocalDateKey();
  const todaySnap = getRetentionCohortSnapshot(scopeKey, todayKey, loadCoachState());
  const todayCohort = computeRetentionCohortMetrics({
    expectedItems: todaySnap?.fullExpectedItems || todaySnap?.expectedItems || null,
    events: scopedEvents,
    targetDateKey: todayKey,
    scopeId
  });
  const todayBatchCohort = todaySnap?.batchExpectedItems?.length
    ? computeRetentionCohortMetrics({
        expectedItems: todaySnap.batchExpectedItems,
        events: scopedEvents,
        targetDateKey: todayKey,
        scopeId
      })
    : null;
  const hasSeparateFull = Boolean(
    todayCohort.hasSnapshot && todayBatchCohort?.hasSnapshot && todayCohort.expectedCount > todayBatchCohort.expectedCount
  );
  const globalAnswered = Object.values(allSummaries).reduce((n, s) => n + (s?.answered || 0), 0);

  let totalEffSec = 0;
  let totalStaySec = 0;
  let totalAnswered = 0;
  let totalIndTries = 0;
  let totalIndCorrect = 0;
  let totalGuessed = 0;
  let totalRevealed = 0;
  let totalSkipped = 0;
  const mistakeTotals = {};

  for (const s of Object.values(summaries)) {
    totalEffSec += s.effectiveSec || 0;
    totalStaySec += s.staySec || 0;
    totalAnswered += s.answered || 0;
    totalIndTries += s.independentTries || 0;
    totalIndCorrect += s.independentCorrect || 0;
    totalGuessed += s.guessed || 0;
    totalRevealed += s.revealed || 0;
    totalSkipped += s.skipped || 0;
    for (const [rid, cnt] of Object.entries(s.mistakes || {})) {
      mistakeTotals[rid] = (mistakeTotals[rid] || 0) + cnt;
    }
  }

  const indRate = totalIndTries > 0 ? Math.round((totalIndCorrect / totalIndTries) * 100) : null;
  const focusRatio = totalStaySec > 0 ? Math.min(100, Math.round((totalEffSec / totalStaySec) * 100)) : null;

  const days = getDayRangeKeys(todayKey, 14).map((date) => ({
    date,
    seconds: summaries[date]?.effectiveSec || 0,
    count: summaries[date]?.answered || 0
  }));
  const mistakes = Object.entries(mistakeTotals).filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]).slice(0, 6);
  const subjects = scopedSubjects.map((s) => ({
    subject: s,
    progress: getSubjectProgressSummary(s.id, subjectDataMap[s.id]?.questions?.length || s.statsHint.questions)
  }));
  const samples = todayCohort.hasSnapshot;
  const coverage = samples ? todayCohort.independentFirstCount + ' / ' + todayCohort.expectedCount : '—';
  let coverageNote = '首次隔日复测后显示';
  if (samples) coverageNote = `待验证 ${todayCohort.pendingVerifyCount} 题`;
  if (hasSeparateFull) coverageNote += ` · 本批 ${todayBatchCohort.independentFirstCount}/${todayBatchCohort.expectedCount}`;
  const total14 = days.reduce((sum, day) => sum + day.seconds, 0);
  const count14 = days.reduce((sum, day) => sum + day.count, 0);
  const timeNote = focusRatio === null ? '完成练习后开始记录' : `停留 ${formatDurationCompact(totalStaySec)} · 有效 ${focusRatio}%`;

  root.innerHTML = `
    <div class="studyPage statsPage">
      ${pageHeading('学习统计', college?.name, studyLink(college, 'review', '去复习', 'mark'))}
      <section class="studyPanel statsOverview" aria-label="学习概览">
        <dl class="measureStrip">
          ${measure('累计有效学习', formatDurationCompact(totalEffSec), timeNote)}
          ${measure('累计作答', totalAnswered + ' 题', `跳过 ${totalSkipped} · 看答案 ${totalRevealed}`)}
          ${measure('独立首答正确率', indRate === null ? '—' : indRate + '%', `答对 ${totalIndCorrect} / ${totalIndTries} · 蒙对 ${totalGuessed}`)}
          ${measure('今日复测覆盖', coverage, coverageNote)}
        </dl>
        <div class="panelTop">
          <h2>近 14 天</h2>
          <div class="studySwitch" role="group" aria-label="趋势指标">
            <button type="button" data-trend="seconds" aria-pressed="true">有效时长</button>
            <button type="button" data-trend="count" aria-pressed="false">答题量</button>
          </div>
        </div>
        <span class="trendScale"></span>
        <div class="trendPlot" role="group" aria-label="选择日期查看学习记录"></div>
        <div class="trendLegend">
          <span id="trendDetail" aria-live="polite"></span>
          <span>合计 ${esc(formatDurationCompact(total14))}，${count14} 题</span>
        </div>
        ${!total14 && !count14 ? `<div class="studyCue">这两周还没有练习记录。${studyLink(college, 'today', '开始今天的练习', 'play')}</div>` : ''}
        <details class="studyDetails"><summary>统计说明</summary>
          <p>独立首答不计入蒙对、跳过和直接查看答案。复测覆盖按全天待验证题目计算，答对率只统计独立首答。</p>
          ${samples ? `<p>今日复测首答正确率 ${esc(todayCohort.accuracyDisplay)}，覆盖率 ${esc(todayCohort.coverageDisplay)}。</p>` : ''}
          ${college && globalAnswered > totalAnswered ? `<p>这里仅显示当前学习范围，全站累计作答 ${globalAnswered} 题。</p>` : ''}
        </details>
      </section>
      <div class="studyColumns">
        <section class="studyPanel">
          <div class="panelTop"><h2>各科进度</h2><span>按已练题量显示</span></div>
          ${subjects.map(({ subject: s, progress: p }) => `
            <details class="courseMeasure">
              <summary>
                ${renderBookCover(s.id, 'sm')}
                <span class="courseMeasureName"><b>${esc(s.shortName)}</b>${progressTrack(p.pct)}</span>
                <span>${p.done} / ${p.total} 题</span>
                ${svgIcon('down')}
              </summary>
              <div class="courseDetail">
                <b>${esc(s.name)}</b>
                <div class="studyFacts">
                  <span>已练 ${p.pct}%</span><span>已掌握 ${p.mastered} 题（${p.masteryPct}%）</span>
                  <span>独立正确率 ${p.accuracy === null ? '—' : p.accuracy + '%'}</span>
                  <span>到期 ${p.due} 题</span><span>模考 ${p.exams} 场</span>
                </div>
                <div class="studyActions">
                  <button class="miniBtn" data-stat-sub="${esc(s.id)}" type="button">进入课程</button>
                  <button class="miniBtn" data-stat-sub="${esc(s.id)}" data-tab="errors" type="button">复盘错题（${p.wrong}）</button>
                </div>
              </div>
            </details>`).join('')}
        </section>
        <section class="studyPanel">
          <div class="panelTop"><h2>常见错因</h2><span>累计标注</span></div>
          ${mistakes.map(([id, count]) => `<div class="reasonScale">
            <div>${esc(getMistakeReasonMeta(id)?.label || id)}<b>${count} 次</b></div>
            ${progressTrack(count / mistakes[0][1] * 100)}
          </div>`).join('') || `<div class="studyEmpty">${svgIcon('pencil')}<h3>还没有标注错因</h3><p>在答题解析下选一个出错原因，这里就能看出哪类问题最常出现。</p></div>`}
          ${studyLink(college, 'review', '查看复习任务', 'list')}
        </section>
      </div>
      ${renderWeeklyReportHtml(subjectDataMap, { summaries, scopedSubjects, scopeId })}
    </div>
  `;

  const plot = root.querySelector('.trendPlot');
  let selected = days.length - 1;
  function chooseDay(index) {
    selected = index;
    const day = days[index];
    for (const bar of plot.children) bar.setAttribute('aria-pressed', String(Number(bar.dataset.index) === index));
    root.querySelector('#trendDetail').textContent = `${day.date.slice(5)}　${formatDurationCompact(day.seconds)} · ${day.count} 题`;
  }
  function renderTrend(metric) {
    const step = metric === 'count' ? 4 : 60;
    const peak = Math.max(...days.map((d) => d[metric]));
    const max = Math.max(1, Math.ceil(peak / step)) * step;
    root.querySelector('.trendScale').textContent = metric === 'count'
      ? `每格 ${max / 4} 题`
      : `每格 ${formatDurationCompact(max / 4)}`;
    plot.innerHTML = days.map((d, index) => {
      const label = `${d.date} 有效学习 ${formatDurationCompact(d.seconds)}，作答 ${d.count} 题`;
      const height = d[metric] / max * 100;
      return `<button type="button" data-index="${index}" aria-label="${esc(label)}" title="${esc(label)}">
        <span>${height ? `<i style="height:${height}%"></i>` : ''}</span>
        <small>${d.date === todayKey ? '今' : d.date.slice(-2)}</small>
      </button>`;
    }).join('');
    chooseDay(selected);
  }
  plot.addEventListener('click', (event) => {
    const bar = event.target.closest('button[data-index]');
    if (bar) chooseDay(Number(bar.dataset.index));
  });
  const switches = root.querySelectorAll('[data-trend]');
  switches.forEach((button) => button.addEventListener('click', () => {
    for (const other of switches) other.setAttribute('aria-pressed', String(other === button));
    renderTrend(button.dataset.trend);
  }));
  renderTrend('seconds');

  bindWeeklyReportControls(root, () =>
    renderLearningStatsView(root, { college, profile, subjectDataMap, onOpenSubject })
  );
  root.querySelectorAll('[data-stat-sub]').forEach((b) => {
    b.addEventListener('click', () => onOpenSubject?.(b.dataset.statSub, b.dataset.tab || 'home'));
  });
}
