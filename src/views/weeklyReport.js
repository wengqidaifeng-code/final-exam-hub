/**
 * Weekly Study Report Component (v5.0 Coach Edition).
 *
 * Structured around:
 * 1. 一个真实进步 (with exact date range & sample size)
 * 2. 一个反复卡住的问题 (weakest chapter / top mistake reason with sample size)
 * 3. 一个可执行调整 (with live preview, apply, and undo!)
 * Strictly local analytics — zero external APIs or fabricated numbers.
 */
import { esc } from '../core/render.js';
import { buildWeeklyReport } from '../core/learningAnalytics.js';
import { formatDurationCompact, getLocalDateKey } from '../core/dateUtils.js';
import { loadPlannerConfig } from '../core/studyPlanner.js';
import { loadDisciplineState, build7DayProcrastinationTrend } from '../core/disciplineChallenge.js';
import {
  loadCoachState,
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
  const trend7 = build7DayProcrastinationTrend(discState, summaries || {}, getLocalDateKey(), scopeId);
  const coachState = loadCoachState();
  const undoInfo = coachState.budgetAdjustmentUndo;

  // 1. One concrete progress item (citing date range & sample size)
  let progressText = `时间段 ${rep.rangeLabel} 尚无有效作答样本（0 题），完成首轮练习后自动生成复盘对比。`;
  if (cur.answered > 0) {
    if (rep.accuracyDelta !== null && rep.accuracyDelta > 0) {
      progressText = `${rep.rangeLabel} 完成 ${cur.answered} 题（独立样本 ${cur.indTries} 题），独立首答正确率较上周提升 +${rep.accuracyDelta}%（达 ${cur.accuracy}%）。`;
    } else if (cur.conqueredWrong > 0) {
      progressText = `${rep.rangeLabel} 有效学习 ${cur.studyDays} 天（${cur.effectiveMin} 分钟，样本 ${cur.answered} 题），攻克历史错题 ${cur.conqueredWrong} 道。`;
    } else {
      progressText = `${rep.rangeLabel} 坚持有效学习 ${cur.studyDays} 天，完成 ${cur.answered} 题有效作答（有效时长 ${cur.effectiveMin} 分钟）。`;
    }
  }

  // 2. One recurring bottleneck (with explicit sample size)
  let bottleneckText = '当前样本量不足，尚未识别到重复卡住的章节或错因。';
  if (rep.weakestNodes.length > 0) {
    const w = rep.weakestNodes[0];
    bottleneckText = `最反复卡住：「${w.subjectName} · ${w.code} ${w.title}」（已练 ${w.practiced}/${w.questionCount} 题，累计错 ${w.errorCount} 次，独立正确率 ${
      w.accuracy !== null ? `${w.accuracy}%` : '样本不足'
    }）。`;
  } else if (rep.topMistakes.length > 0) {
    const m = rep.topMistakes[0];
    bottleneckText = `高频错因：「${m.meta?.label || m.id}」（本周标注 ${m.count} 次）：${m.meta?.tip || ''}`;
  }

  // 3. One actionable adjustment with preview & undo
  const suggestLowerBudget =
    (trend7.unfinishedPlannedDays >= COACH_THRESHOLDS.consecutiveUnfinishedDaysForBudgetHint || trend7.totalDeferrals >= 2) &&
    cfg.dailyMinutes > 20;
  const suggestedNextMin = suggestLowerBudget ? Math.max(15, cfg.dailyMinutes - 10) : Math.min(90, cfg.dailyMinutes + 10);
  const adjustmentTitle = suggestLowerBudget
    ? `下调每日预算：${cfg.dailyMinutes} 分钟 → ${suggestedNextMin} 分钟`
    : rep.mostNeededSubject
      ? `将精力向「${rep.mostNeededSubject.name}」倾斜`
      : `维持当前每日 ${cfg.dailyMinutes} 分钟预算`;
  const adjustmentBasis = suggestLowerBudget
    ? `依据：近 7 天有 ${trend7.unfinishedPlannedDays} 个计划日未完成、改期 ${trend7.totalDeferrals} 次。调低预算能提升连续达成感（需你确认才生效，可随时撤销）。`
    : rep.nextWeekPlan[0] || '保持每天 5–10 分钟闭卷隔日复测与适量新题推进。';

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
          <small>本周有效学习时长</small>
          <strong>${esc(formatDurationCompact(cur.effectiveSec))}</strong>
          <span>页面停留 ${esc(formatDurationCompact(cur.staySec))}</span>
        </div>
        <div class="summaryKpi">
          <small>本周有效作答</small>
          <strong>${cur.answered} 题</strong>
          <span>攻克历史错题 ${cur.conqueredWrong} 道</span>
        </div>
        <div class="summaryKpi">
          <small>本周独立首答正确率</small>
          <strong>${cur.accuracy !== null ? `${cur.accuracy}%` : '暂无样本'}</strong>
          <span>${
            rep.accuracyDelta !== null
              ? `较上周 ${rep.accuracyDelta >= 0 ? `+${rep.accuracyDelta}%` : `${rep.accuracyDelta}%`}`
              : '上周无对比样本'
          }</span>
        </div>
        <div class="summaryKpi">
          <small>最需增加投入科目</small>
          <strong>${esc(rep.mostNeededSubject?.name || '暂无')}</strong>
          <span>${
            rep.mostNeededSubject
              ? `掌握度 ${rep.mostNeededSubject.prog.masteryPct}% · 待巩固 ${rep.mostNeededSubject.prog.wrong} 题`
              : '可按原计划推进'
          }</span>
        </div>
      </div>

      <div class="grid" style="margin-top:14px">
        <div>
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

        <div>
          <h3>下周建议清单</h3>
          <ul class="bulletList">
            ${rep.nextWeekPlan.map((line) => `<li>${esc(line)}</li>`).join('')}
          </ul>
        </div>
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
