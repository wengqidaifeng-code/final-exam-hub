/**
 * Self-Discipline Heatmap Calendar & Authentic Achievement Wall (P2).
 *
 * - GitHub-style contribution heatmap (16 weeks / 112 days).
 * - Click any day cell to inspect full daily study breakdown.
 * - 12 authentic non-cheatable achievements with real progress & unlock dates.
 */
import { esc } from '../core/render.js';
import { getSubjectMeta } from '../subjects/registry.js';
import { buildHeatmapCalendar } from '../core/learningAnalytics.js';
import { evaluateAchievements } from '../core/achievements.js';
import { loadPlannerConfig } from '../core/studyPlanner.js';
import { formatDurationCompact, getLocalDateKey } from '../core/dateUtils.js';

export function renderAchievementsView(root, { subjectDataMap = {} } = {}) {
  const cfg = loadPlannerConfig();
  const cal = buildHeatmapCalendar({ daysCount: 112, dailyBudgetMin: cfg.dailyMinutes });
  const ach = evaluateAchievements(subjectDataMap);
  let selectedDateKey = cal.todayKey;

  function draw() {
    const selectedCell = cal.cells.find((c) => c.dateKey === selectedDateKey) || cal.cells[cal.cells.length - 1];
    const subBreakdown = Object.entries(selectedCell?.subjectSec || {})
      .filter(([, sec]) => sec > 0)
      .map(([sid, sec]) => ({
        name: getSubjectMeta(sid)?.shortName || sid,
        sec,
        ans: selectedCell?.subjectAnswered?.[sid] || 0
      }));

    root.innerHTML = `
      <section class="bookTop">
        <div class="between" style="width:100%">
          <div>
            <span class="pill gold">自律日历 · 连续打卡 · 反刷分真实成就墙</span>
            <h1>自律与成就中心</h1>
            <p>所有打卡天数与成就称号均严格校验真实有效学习行为（跳过、挂机、直接看答案均无法刷取）。</p>
          </div>
          <div class="row">
            <div class="streakBadge"><strong>${cal.streaks.currentStreak}</strong><span>当前连续(天)</span></div>
            <div class="streakBadge"><strong>${cal.streaks.longestStreak}</strong><span>历史最长(天)</span></div>
            <div class="streakBadge"><strong>${ach.unlockedCount}/${ach.totalCount}</strong><span>已解锁成就</span></div>
          </div>
        </div>
      </section>

      <section>
        <div class="between" style="margin-bottom:10px">
          <div>
            <h2 style="margin:0">📅 学习贡献热力图（近 16 周 · 点击日期查看当日详情）</h2>
            <small class="muted">颜色深浅代表当日有效学习时长与目标完成度（每日预算 ${cfg.dailyMinutes} 分钟）</small>
          </div>
          <div class="heatmapLegend">
            <small>少</small>
            <span class="hmCell lv0"></span>
            <span class="hmCell lv1"></span>
            <span class="hmCell lv2"></span>
            <span class="hmCell lv3"></span>
            <span class="hmCell lv4"></span>
            <small>多</small>
          </div>
        </div>

        <div class="heatmapScroll">
          <div class="heatmapGrid" role="grid" aria-label="近 16 周学习热力图">
            ${cal.cells
              .map(
                (c) =>
                  `<button type="button" class="hmCell lv${c.level} ${c.dateKey === selectedDateKey ? 'selected' : ''} ${
                    c.isToday ? 'today' : ''
                  }" data-hm-date="${esc(c.dateKey)}" title="${esc(
                    `${c.dateKey} · 有效 ${c.effectiveMin} 分钟 · 作答 ${c.answered} 题 · 目标 ${c.goalPct}%`
                  )}" aria-label="${esc(`${c.dateKey} 有效学习 ${c.effectiveMin} 分钟`)}"></button>`
              )
              .join('')}
          </div>
        </div>

        ${
          selectedCell
            ? `<div class="dayDetailPanel">
                <div class="between" style="margin-bottom:8px">
                  <b>📆 ${esc(selectedCell.dateKey)}${selectedCell.isToday ? '（今天）' : ''} 学习明细</b>
                  <span class="pill ${selectedCell.goalPct >= 100 ? 'ok' : selectedCell.answered > 0 ? 'blue' : ''}">目标完成率 ${selectedCell.goalPct}%</span>
                </div>
                <div class="kmMetaGrid">
                  <span>有效学习时长：<b>${esc(formatDurationCompact(selectedCell.effectiveSec))}</b></span>
                  <span>有效答题量：<b>${selectedCell.answered} 题</b></span>
                  <span>独立正确率：<b>${selectedCell.accuracy !== null ? `${selectedCell.accuracy}%` : '暂无'}</b></span>
                  <span>隔日复测：<b>${selectedCell.retentionRate !== null ? `${selectedCell.retentionRate}% (${selectedCell.retentionTries}题)` : '暂无'}</b></span>
                  <span>攻克错题：<b>${selectedCell.conqueredWrong} 道</b></span>
                  <span>跳过 / 看答案：<b>${selectedCell.skipped} / ${selectedCell.revealed}</b></span>
                </div>
                ${
                  subBreakdown.length
                    ? `<div class="row" style="margin-top:8px">
                        <small class="muted">科目分布：</small>
                        ${subBreakdown
                          .map((x) => `<span class="pill blue">${esc(x.name)} ${esc(formatDurationCompact(x.sec))} (${x.ans}题)</span>`)
                          .join('')}
                      </div>`
                    : '<small class="muted" style="display:block;margin-top:6px">当日暂无有效学习记录。</small>'
                }
              </div>`
            : ''
        }
      </section>

      <section>
        <div class="between" style="margin-bottom:10px">
          <h2 style="margin:0">🏆 成就墙（已解锁 ${ach.unlockedCount} / ${ach.totalCount}）</h2>
          <small class="muted">每项成就均绑定真实学习里程碑</small>
        </div>
        <div class="grid">
          ${ach.list
            .map(
              (a) => `
              <article class="achCard ${a.unlocked ? 'unlocked' : ''}">
                <div class="between">
                  <div class="row">
                    <span class="pill ${a.unlocked ? 'gold' : ''}">${esc(a.badge)}</span>
                    <b>${esc(a.name)}</b>
                  </div>
                  <span class="pill ${a.unlocked ? 'ok' : 'blue'}">${a.unlocked ? '✓ 已解锁' : `${a.current} / ${a.target} ${esc(a.unit)}`}</span>
                </div>
                <p class="muted" style="margin:6px 0;font-size:14px">${esc(a.desc)}</p>
                <div class="bar" style="margin:6px 0 4px"><div style="width:${a.progressPct}%"></div></div>
                <small class="muted">${
                  a.unlocked && a.unlockedAt ? `解锁于 ${getLocalDateKey(a.unlockedAt)}` : `当前进度 ${a.progressPct}%`
                }</small>
              </article>`
            )
            .join('')}
        </div>
      </section>
    `;

    root.querySelectorAll('[data-hm-date]').forEach((b) => {
      b.addEventListener('click', () => {
        selectedDateKey = b.dataset.hmDate;
        draw();
      });
    });
  }

  draw();
}
