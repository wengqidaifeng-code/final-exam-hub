/**
 * Learning Statistics & Weekly Report View (P2).
 * Strictly reports real independent accuracy, effective vs stay time, subject comparison,
 * mistake distribution, and automated weekly report.
 */
import { esc } from '../core/escape.js';
import { SUBJECTS } from '../subjects/registry.js';
import { loadUserProfile, getScopedSubjectsForCollege, getPlanScopeId } from '../core/userProfile.js';
import { getSubjectProgressSummary } from '../core/storage.js';
import { loadDailySummaries, loadStudyEvents, getScopedDailySummaries } from '../core/studyEvents.js';
import { computeRetentionStats, computeRetentionCohortMetrics } from '../core/reviewScheduler.js';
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
  const summaries = college ? getScopedDailySummaries(scopedSubjectIds, { events, summaries: allSummaries }) : allSummaries;
  const scopedEvents = college ? events.filter((e) => scopedSubjectIds.includes(e.subjectId)) : events;
  const todayKey = getLocalDateKey();
  const retStats = computeRetentionStats(scopedEvents, todayKey);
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

  // Last 14 days trend bars
  const last14Keys = getDayRangeKeys(undefined, 14);
  const last14 = last14Keys.map((dk) => {
    const s = summaries[dk];
    return {
      dk,
      short: dk.slice(5),
      min: Math.round(((s?.effectiveSec) || 0) / 60),
      ans: s?.answered || 0
    };
  });
  const maxMin14 = Math.max(10, ...last14.map((d) => d.min));

  const mistakeEntries = Object.entries(mistakeTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  const maxMk = Math.max(1, ...(mistakeEntries.map((x) => x[1])));

  root.innerHTML = `
    <section class="bookTop">
      <div>
        <div class="row" style="margin-bottom:4px">
          <span class="pill gold">100% 源自真实学习事件 · 拒绝虚假掌握度</span>
          ${
            college
              ? `<span class="pill blue">当前统计范围：${esc(college.name)}${
                  globalAnswered > totalAnswered ? `（全站累计 ${globalAnswered} 题）` : ''
                }</span>`
              : ''
          }
        </div>
        <h1>${college ? `${esc(college.name)} · 学习统计与每周复盘报告` : '学习统计与每周复盘报告'}</h1>
        <p>独立首答正确率严格剔除“直接看答案”“蒙对了”与“跳过”记录；区分真实有效学习时长与页面停留时长。</p>
      </div>
    </section>

    <section>
      <div class="summaryKpiGrid">
        <div class="summaryKpi">
          <small>累计有效学习</small>
          <strong>${esc(formatDurationCompact(totalEffSec))}</strong>
          <span>专注效率 ${focusRatio !== null ? `${focusRatio}%` : '—'}（停留 ${esc(formatDurationCompact(totalStaySec))}）</span>
        </div>
        <div class="summaryKpi">
          <small>累计有效作答</small>
          <strong>${totalAnswered} 题</strong>
          <span>跳过 ${totalSkipped} · 仅看答案 ${totalRevealed}</span>
        </div>
        <div class="summaryKpi">
          <small>真实独立首答正确率</small>
          <strong>${indRate !== null ? `${indRate}%` : '暂无数据'}</strong>
          <span>独立 ${totalIndCorrect}/${totalIndTries} · 蒙对 ${totalGuessed}</span>
        </div>
        <div class="summaryKpi">
          <small>隔日复测覆盖 / 独立首答</small>
          <strong>${
            hasSeparateFull
              ? `本批 ${todayBatchCohort.independentFirstCount}/${todayBatchCohort.expectedCount}`
              : todayCohort.hasSnapshot
                ? esc(todayCohort.coverageDisplay)
                : '暂无样本'
          }</strong>
          <span>${
            hasSeparateFull
              ? `全天应验证 ${todayCohort.independentFirstCount}/${todayCohort.expectedCount} · 独立首答 ${esc(todayCohort.accuracyDisplay)}`
              : todayCohort.hasSnapshot
                ? `独立首答 ${esc(todayCohort.accuracyDisplay)} · 待验证 ${todayCohort.pendingVerifyCount} 题`
                : '缺今日分母快照（不用其他正确率替代）'
          }</span>
        </div>
      </div>
    </section>

    ${renderWeeklyReportHtml(subjectDataMap, { summaries, scopedSubjects, scopeId })}

    <div class="grid">
      <section>
        <h2>近 14 天有效学习时长趋势（分钟）</h2>
        <div class="trendChart14">
          ${last14
            .map((d) => {
              const h = d.min > 0 ? Math.max(8, Math.round((d.min / maxMin14) * 100)) : 2;
              return `<div class="trendCol14" title="${esc(`${d.dk} · ${d.min} 分钟 · ${d.ans} 题`)}">
                <span class="trendVal">${d.min || ''}</span>
                <div class="trendBarTrack"><div class="trendBarFill ${d.min === 0 ? 'empty' : ''}" style="height:${h}%"></div></div>
                <small>${esc(d.short.slice(3))}</small>
              </div>`;
            })
            .join('')}
        </div>
      </section>

      <section>
        <h2>错因分布统计</h2>
        ${
          mistakeEntries.length
            ? mistakeEntries
                .map(([rid, cnt]) => {
                  const m = getMistakeReasonMeta(rid);
                  const w = Math.round((cnt / maxMk) * 100);
                  return `<div style="margin:8px 0">
                    <div class="between"><b>${esc(m?.label || rid)}</b><small>${cnt} 次</small></div>
                    <div class="bar" style="margin:4px 0 0"><div style="width:${w}%"></div></div>
                  </div>`;
                })
                .join('')
            : '<p class="muted">暂无错因标注记录。刷题答错后点击下方错因标签，即可自动生成错因画像与纠偏建议。</p>'
        }
      </section>
    </div>

    <section>
      <h2>${college ? `${esc(college.name)} · 各科目掌握度与独立正确率对比` : '各科目掌握度与独立正确率对比'}</h2>
      <div class="grid">
        ${scopedSubjects.map((s) => {
          const totalHint = subjectDataMap[s.id]?.questions?.length || s.statsHint.questions;
          const p = getSubjectProgressSummary(s.id, totalHint);
          return `<article class="kmCard">
            <div class="between">
              <b>${esc(s.name)}</b>
              <button type="button" class="miniBtn" data-stat-sub="${esc(s.id)}">进入课程 →</button>
            </div>
            <div class="kmMetaGrid" style="margin-top:8px">
              <span>已练进度：<b>${p.done} / ${p.total} (${p.pct}%)</b></span>
              <span>严格掌握：<b>${p.mastered} 题 (${p.masteryPct}%)</b></span>
              <span>独立正确率：<b>${p.accuracy !== null ? `${p.accuracy}%` : '—'}</b></span>
              <span>待巩固错题：<b>${p.wrong} 题</b></span>
              <span>当前到期：<b>${p.due} 题</b></span>
              <span>仿真模考：<b>${p.exams} 场</b></span>
            </div>
            <div class="bar" style="margin:8px 0 0"><div style="width:${p.masteryPct}%"></div></div>
          </article>`;
        }).join('')}
      </div>
    </section>
  `;

  bindWeeklyReportControls(root, () =>
    renderLearningStatsView(root, { college, profile, subjectDataMap, onOpenSubject })
  );
  root.querySelectorAll('[data-stat-sub]').forEach((b) => {
    b.addEventListener('click', () => onOpenSubject?.(b.dataset.statSub, 'home'));
  });
}
