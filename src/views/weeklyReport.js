/**
 * Weekly Study Report Component (P2).
 * Uses strictly real local analytics — zero external APIs or fabricated numbers.
 */
import { esc } from '../core/render.js';
import { buildWeeklyReport } from '../core/learningAnalytics.js';
import { formatDurationCompact } from '../core/dateUtils.js';

export function renderWeeklyReportHtml(subjectDataMap = {}, { summaries, scopedSubjects } = {}) {
  const rep = buildWeeklyReport({ subjectDataMap, summaries, scopedSubjects });
  const cur = rep.thisWeek;
  const maxSubMin = Math.max(1, ...rep.subjectDistribution.map((s) => s.minutes));

  return `
    <section class="weeklyReportCard">
      <div class="between">
        <div>
          <span class="pill gold">自动生成学习周报 · ${esc(rep.rangeLabel)}</span>
          <h2 style="margin:6px 0 4px">本周学习复盘与下周建议</h2>
        </div>
        <span class="pill blue">有效学习 ${cur.studyDays} / 7 天</span>
      </div>

      <div class="hint" style="margin:10px 0 14px">
        <b>📝 本周复盘小结：</b>${esc(rep.naturalSummary)}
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
          <strong>${cur.accuracy !== null ? `${cur.accuracy}%` : '暂无数据'}</strong>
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
          <h3>薄弱诊断与高频错因</h3>
          <ul class="bulletList">
            <li><b>最薄弱知识点：</b>${
              rep.weakestNodes.length
                ? rep.weakestNodes.map((n) => `${esc(n.subjectName)}·${esc(n.code)}(${n.masteryPct}%)`).join('、')
                : '暂无明显薄弱记录（完成更多作答后自动诊断）'
            }</li>
            <li><b>最常见错误原因：</b>${
              rep.topMistakes.length
                ? rep.topMistakes.map((m) => `${esc(m.meta?.label || m.id)}(${m.count}次)`).join('、')
                : '本周尚未标注错因'
            }</li>
          </ul>
          <h3 style="margin-top:10px">下周建议学习计划</h3>
          <ul class="bulletList">
            ${rep.nextWeekPlan.map((line) => `<li>${esc(line)}</li>`).join('')}
          </ul>
        </div>
      </div>
    </section>
  `;
}
