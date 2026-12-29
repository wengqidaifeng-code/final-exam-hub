/**
 * Weekly Study Report Component (v5.0 Coach Edition).
 *
 * Structured around:
 * 1. 一个真实进步 (with exact date range & sample size)
 * 2. 一个反复卡住的问题 (weakest chapter / top mistake reason with sample size)
 * 3. 一个可执行调整 (with live preview, apply, and undo!)
 * Strictly local analytics — zero external APIs or fabricated numbers.
 */
import { esc } from '../core/escape.js';
import { buildWeeklyReport } from '../core/learningAnalytics.js';
import { formatDurationCompact, getLocalDateKey } from '../core/dateUtils.js';
import { loadPlannerConfig } from '../core/studyPlanner.js';
import { loadDisciplineState, build7DayProcrastinationTrend } from '../core/disciplineChallenge.js';
import { loadStudyEvents } from '../core/studyEvents.js';
import { computeRetentionCohortMetrics, computeRetentionStats } from '../core/reviewScheduler.js';
import {
  loadCoachState,
  getRetentionCohortSnapshot,
  applySuggestedBudgetAdjustment,
  undoLastBudgetAdjustment,
  COACH_THRESHOLDS
} from '../core/learningCoach.js';

export function renderWeeklyReportHtml(subjectDataMap = {}, { summaries, scopedSubjects, scopeId = null } = {}) {
  const rep = buildWeeklyReport({ subjectDataMap, summaries, scopedSubjects });
  const cur = rep.thisWeek;
  const maxSubMin = Math.max(1, ...rep.subjectDistribution.map((s) => s.minutes));
  const cfg = loadPlannerConfig();
  const discState = loadDisciplineState();
  const todayKey = getLocalDateKey();
  const trend7 = build7DayProcrastinationTrend(discState, summaries || {}, todayKey, scopeId);
  const coachState = loadCoachState();
  const undoInfo = coachState.budgetAdjustmentUndo;

  // Compute authentic retention, transfer, coverage, and time-cost metrics for this scope
  const scopedIds = new Set((scopedSubjects || []).map((s) => s.id));
  const allEvents = loadStudyEvents();
  const scopedEvents = scopedIds.size ? allEvents.filter((e) => scopedIds.has(e.subjectId)) : allEvents;
  const retStats = computeRetentionStats(scopedEvents, todayKey);
  const scopeKey = scopeId || 'global';
  const todaySnap = getRetentionCohortSnapshot(scopeKey, todayKey, coachState);
  const todayCohort = computeRetentionCohortMetrics({
    expectedItems: todaySnap?.fullExpectedItems || todaySnap?.expectedItems || null,
    events: scopedEvents,
    targetDateKey: todayKey,
    scopeId
  });
  // Transfer / same-knowledge-point new-item practice (variants + transfer mode attempts)
  const transferEvents = scopedEvents.filter(
    (e) => e && e.type === 'attempt' && (e.isVariant || e.mode === 'transfer') && e.outcome !== 'skipped' && e.outcome !== 'revealed_only'
  );
  const transferOk = transferEvents.filter((e) => e.ok === true).length;
  const transferRate = transferEvents.length ? Math.round((transferOk / transferEvents.length) * 100) : null;
  const avgMinPerItem = cur.answered > 0 ? (cur.effectiveSec / 60 / cur.answered).toFixed(1) : null;

  // 1. One concrete progress item (citing date range & sample size; never predicts scores)
  let progressText = `时间段 ${rep.rangeLabel} 尚无有效作答样本（n=0），完成首轮练习后自动生成复盘对比（不预测分数）。`;
  if (cur.answered > 0) {
    if (rep.accuracyDelta !== null && rep.accuracyDelta > 0) {
      progressText = `${rep.rangeLabel} 完成 ${cur.answered} 题（独立样本 n=${cur.indTries}），独立首答正确率较上周变化 +${rep.accuracyDelta}%（达 ${cur.accuracy}%）。`;
    } else if (cur.conqueredWrong > 0) {
      progressText = `${rep.rangeLabel} 有效学习 ${cur.studyDays} 天（${cur.effectiveMin} 分钟，样本 n=${cur.answered}），攻克历史错题 ${cur.conqueredWrong} 道。`;
    } else {
      progressText = `${rep.rangeLabel} 有效学习 ${cur.studyDays} 天，完成 ${cur.answered} 题有效作答（样本 n=${cur.answered}，耗时 ${cur.effectiveMin} 分钟）。`;
    }
  }

  // 2. One recurring bottleneck (with explicit sample size)
  let bottleneckText = '当前样本量不足（n=0），尚未识别到重复卡住的章节或错因。';
  if (rep.weakestNodes.length > 0) {
    const w = rep.weakestNodes[0];
    bottleneckText = `最反复卡住：「${w.subjectName} · ${w.code} ${w.title}」（样本 n=${w.practiced}/${w.questionCount} 题，累计错 ${w.errorCount} 次，独立正确率 ${
      w.accuracy !== null ? `${w.accuracy}%` : '样本不足'
    }）。`;
  } else if (rep.topMistakes.length > 0) {
    const m = rep.topMistakes[0];
    bottleneckText = `高频错因：「${m.meta?.label || m.id}」（本周标注 n=${m.count} 次）：${m.meta?.tip || ''}`;
  }

  // 3. Strictly ONE actionable weekly improvement suggestion with explicit sample size
  const suggestLowerBudget =
    (trend7.unfinishedPlannedDays >= COACH_THRESHOLDS.consecutiveUnfinishedDaysForBudgetHint || trend7.totalDeferrals >= 2) &&
    cfg.dailyMinutes > 20;
  const suggestedNextMin = suggestLowerBudget ? Math.max(15, cfg.dailyMinutes - 10) : Math.min(90, cfg.dailyMinutes + 10);
  const adjustmentTitle = suggestLowerBudget
    ? `仅此一条改进建议：下调每日预算 ${cfg.dailyMinutes} → ${suggestedNextMin} 分钟（样本：近 7 天 ${trend7.unfinishedPlannedDays} 天未完成、改期 ${trend7.totalDeferrals} 次）`
    : rep.mostNeededSubject
      ? `仅此一条改进建议：优先巩固「${rep.mostNeededSubject.name}」（样本：本周 ${cur.answered} 题，该科待巩固 ${rep.mostNeededSubject.prog.wrong} 题）`
      : `仅此一条改进建议：先完成首轮闭卷复测积累样本（当前样本 n=${cur.answered} 题）`;
  const adjustmentBasis = suggestLowerBudget
    ? '依据近期计划完成率与改期记录调低每日预算，降低启动门槛（需你确认才生效，可随时撤销；不预设提分幅度）。'
    : cur.answered === 0
      ? '当前尚无足够样本，先按每日预算完成 1 轮练习与次日闭卷复测，再生成针对性调整（无数据时不预测分数）。'
      : '建议每天先完成闭卷隔日复测，再针对最薄弱章节集中练 1 组同知识点新题。';

  return `
    <section class="weeklyReportCard">
      <div class="between" style="flex-wrap:wrap;gap:8px">
        <div>
          <span class="pill gold">每周复盘 · ${esc(rep.rangeLabel)}（样本 ${cur.answered} 题）</span>
          <h2 style="margin:6px 0 4px">本周学习复盘与下周微调</h2>
        </div>
        <span class="pill blue">有效学习 ${cur.studyDays} / 7 天</span>
      </div>

      <div class="coachWeeklyTriad">
        <div class="coachTriadItem">
          <small>① 一个真实进步</small>
          <p>${esc(progressText)}</p>
        </div>
        <div class="coachTriadItem">
          <small>② 一个反复卡住的问题</small>
          <p>${esc(bottleneckText)}</p>
        </div>
        <div class="coachTriadItem">
          <small>③ 一个可执行调整</small>
          <p><b>${esc(adjustmentTitle)}</b> — ${esc(adjustmentBasis)}</p>
          <div class="row" style="margin-top:8px;gap:8px;flex-wrap:wrap">
            ${
              suggestLowerBudget
                ? `<button type="button" class="miniBtn primary" id="btnApplyWeeklyBudget" data-next-min="${suggestedNextMin}">预览并应用：改为 ${suggestedNextMin} 分钟/天</button>`
                : ''
            }
            ${
              undoInfo
                ? `<button type="button" class="miniBtn" id="btnUndoWeeklyBudget">撤销上次预算调整（恢复 ${undoInfo.prevDailyMinutes} 分钟）</button>`
                : ''
            }
          </div>
        </div>
      </div>

      <div class="summaryKpiGrid">
        <div class="summaryKpi">
          <small>同题隔日独立首答</small>
          <strong>${
            todayCohort.hasSnapshot && todayCohort.independentAccuracyRate !== null
              ? `${todayCohort.independentAccuracyRate}%`
              : retStats.day1Rate !== null
                ? `${retStats.day1Rate}%`
                : '暂无样本'
          }</strong>
          <span>${
            todayCohort.hasSnapshot
              ? `今日样本 ${todayCohort.independentFirstCorrect}/${todayCohort.independentFirstCount}`
              : retStats.day1Sample > 0
                ? `跨日样本 n=${retStats.day1Sample}`
                : '需隔日闭卷首答积累样本'
          }</span>
        </div>
        <div class="summaryKpi">
          <small>同知识点新题 / 迁移</small>
          <strong>${transferRate !== null ? `${transferRate}%` : '暂无样本'}</strong>
          <span>${transferEvents.length ? `迁移样本 ${transferOk}/${transferEvents.length} 题` : '变式与同类迁移单独统计'}</span>
        </div>
        <div class="summaryKpi">
          <small>隔日复测覆盖率</small>
          <strong>${todayCohort.hasSnapshot ? esc(todayCohort.coverageDisplay) : '暂无样本'}</strong>
          <span>${todayCohort.hasSnapshot ? `待验证 ${todayCohort.pendingVerifyCount} 题` : '缺今日分母快照（不替代）'}</span>
        </div>
        <div class="summaryKpi">
          <small>本周时间成本</small>
          <strong>${esc(formatDurationCompact(cur.effectiveSec))}</strong>
          <span>${avgMinPerItem ? `均耗 ${avgMinPerItem} 分/题 · 共 ${cur.answered} 题` : `停留 ${esc(formatDurationCompact(cur.staySec))} · 0 题`}</span>
        </div>
      </div>

      <div style="margin-top:14px">
        <h3>各科目本周时间分配</h3>
        ${rep.subjectDistribution
          .map((s) => {
            const w = Math.round((s.minutes / maxSubMin) * 100);
            return `<div style="margin:8px 0">
              <div class="between"><small><b>${esc(s.name)}</b></small><small>${s.minutes} 分钟 · ${s.answered} 题</small></div>
              <div class="bar" style="margin:4px 0 0"><div style="width:${s.minutes ? Math.max(6, w) : 0}%"></div></div>
            </div>`;
          })
          .join('')}
      </div>
    </section>
  `;
}

export function bindWeeklyReportControls(root, onUpdated) {
  root.querySelector('#btnApplyWeeklyBudget')?.addEventListener('click', (e) => {
    const nextMin = Number(e.currentTarget.dataset.nextMin);
    if (!nextMin) return;
    if (!confirm(`确认将日常默认学习预算调整为 ${nextMin} 分钟/天吗？（可随时在此撤销恢复原值）`)) return;
    applySuggestedBudgetAdjustment(nextMin, '每周复盘建议下调每日预算');
    onUpdated?.();
  });
  root.querySelector('#btnUndoWeeklyBudget')?.addEventListener('click', () => {
    undoLastBudgetAdjustment();
    onUpdated?.();
  });
}
