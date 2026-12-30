/**
 * Self-Discipline Heatmap Calendar & Authentic Achievement Wall (P2).
 *
 * - GitHub-style contribution heatmap (16 weeks / 112 days).
 * - Click any day cell to inspect full daily study breakdown.
 * - 12 authentic non-cheatable achievements with real progress & unlock dates.
 */
import { esc } from '../core/escape.js';
import { getSubjectMeta } from '../subjects/registry.js';
import { loadUserProfile, getScopedSubjectsForCollege, getPlanScopeId } from '../core/userProfile.js';
import { buildHeatmapCalendar } from '../core/learningAnalytics.js';
import { evaluateAchievements } from '../core/achievements.js';
import { loadPlannerConfig } from '../core/studyPlanner.js';
import { loadDailySummaries, getScopedDailySummaries } from '../core/studyEvents.js';
import {
  loadDisciplineState,
  build7DayProcrastinationTrend,
  buildWeeklyDisciplineReview,
  saveWeeklyReviewReflection,
  getLegacyUnscopedDisciplineSummary
} from '../core/disciplineChallenge.js';
import { openDisciplineConfigModal } from './disciplineModal.js';
import { formatDurationCompact, getLocalDateKey } from '../core/dateUtils.js';
import { renderWardrobeSectionsHtml, bindWardrobeSectionEvents } from './wardrobeSection.js';
import { svgIcon } from '../core/uiAssets.js';

export function renderAchievementsView(root, { college = null, profile = loadUserProfile(), subjectDataMap = {}, onNotify } = {}) {
  const cfg = loadPlannerConfig();
  const scopeId = getPlanScopeId(college?.id || null, profile);
  const scopedSubjects = college ? getScopedSubjectsForCollege(college.id, profile) : null;
  const scopedSummaries = scopedSubjects
    ? getScopedDailySummaries(scopedSubjects.map((s) => s.id))
    : loadDailySummaries();
  const cal = buildHeatmapCalendar({ summaries: scopedSummaries, daysCount: 112, dailyBudgetMin: cfg.dailyMinutes });
  const ach = evaluateAchievements(subjectDataMap);
  let selectedDateKey = cal.todayKey;

  function draw() {
    const discState = loadDisciplineState();
    const wardrobe = renderWardrobeSectionsHtml({ subjectDataMap, scopeId });
    const trend7 = build7DayProcrastinationTrend(discState, scopedSummaries, cal.todayKey, scopeId);
    const weeklyRev = buildWeeklyDisciplineReview(discState, scopedSummaries, new Date(), scopeId);
    const legacyInfo = scopeId ? getLegacyUnscopedDisciplineSummary(discState) : { hasLegacy: false };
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
            <span class="pill gold">馆藏限定皮肤 · 荣誉称号 · 自律契约 · 反刷分真实成就墙</span>
            <h1>自律、装扮与成就中心</h1>
            <p>所有打卡天数、限定皮肤与荣誉称号均严格校验真实有效学习行为（跳过、挂机、直接看答案均无法刷取）。</p>
          </div>
          <div class="row">
            <div class="streakBadge"><strong>${cal.streaks.currentStreak}</strong><span>当前连续(天)</span></div>
            <div class="streakBadge"><strong>${wardrobe.evalRes.unlockedSkinsCount}/${wardrobe.evalRes.totalExclusiveSkins}</strong><span>典藏皮肤</span></div>
            <div class="streakBadge"><strong>${ach.unlockedCount}/${ach.totalCount}</strong><span>已解锁成就</span></div>
          </div>
        </div>
      </section>

      ${wardrobe.html}

      <section>
        <div class="between" style="margin-bottom:10px;flex-wrap:wrap;gap:8px">
          <div>
            <div class="row" style="margin-bottom:4px">
              <span class="pill ${discState.config.enabled ? 'ok' : 'blue'}">${svgIcon('shield', false, 'ic-xs')}<span>${
                discState.config.enabled ? '自律挑战模式已开启' : '自律挑战模式（自愿开启）'
              }</span></span>
              <span class="pill ${esc(trend7.trendTone)}">${esc(trend7.trendLabel)}</span>
            </div>
            <h2 style="margin:0">计划执行率、近 7 天拖延趋势与每周复盘${college ? `（${esc(college.shortName)}）` : ''}</h2>
            ${
              legacyInfo.hasLegacy
                ? `<small class="muted">已按学院/专业隔离统计；早期无范围历史记录（${legacyInfo.legacyPlanDays} 天）单独保留，未复制到各学院。</small>`
                : ''
            }
          </div>
          <button type="button" class="miniBtn primary" id="btnAchDiscConfig">${svgIcon('settings', false, 'ic-sm')}<span>${
            discState.config.enabled ? '调整自律规则' : '开启自律挑战模式'
          }</span></button>
        </div>

        <div class="summaryKpiGrid" style="margin-bottom:12px">
          <div class="summaryKpi">
            <small>近 7 天计划执行率</small>
            <strong>${trend7.executionRate !== null ? `${trend7.executionRate}%` : '暂无数据'}</strong>
            <span>统计 ${trend7.plannedDays} 个计划日</span>
          </div>
          <div class="summaryKpi">
            <small>最低目标达标天数</small>
            <strong>${trend7.minGoalMetDays} / 7 天</strong>
            <span>底线 ${discState.config.minDailyMinutes}分 或 ${discState.config.minDailyAnswered}题</span>
          </div>
          <div class="summaryKpi">
            <small>近 7 天任务改期</small>
            <strong>${trend7.totalDeferrals} 次</strong>
            <span>涉及 ${trend7.deferredDays} 天（上限 ${discState.config.maxDeferralsPerDay}次/天）</span>
          </div>
          <div class="summaryKpi">
            <small>低状态最小任务日</small>
            <strong>${trend7.minimalDayCount} 天</strong>
            <span>防积压弃坑保护机制</span>
          </div>
        </div>

        <div class="discTrendGrid">
          ${trend7.days
            .map(
              (d) => `
            <div class="discDayCard ${d.isToday ? 'isToday' : ''} ${d.deferrals > 0 ? 'hasDefer' : ''} ${d.metMinimum ? 'metMin' : ''}">
              <small>${esc(d.shortDate)}${d.isToday ? '·今' : ''}</small>
              <strong>${d.execRate !== null ? `${d.execRate}%` : d.answered > 0 ? `${d.answered}题` : '—'}</strong>
              <div class="discDayMeta">
                ${d.metMinimum ? '<span class="pill ok">✓达标</span>' : '<span class="muted">未达标</span>'}
                ${d.deferrals > 0 ? `<span class="pill warn">改期${d.deferrals}</span>` : ''}
                ${d.isMinimal ? '<span class="pill blue">最小日</span>' : ''}
              </div>
            </div>`
            )
            .join('')}
        </div>

        <div class="dayDetailPanel" style="margin-top:12px">
          <div class="between" style="margin-bottom:6px;flex-wrap:wrap;gap:6px">
            <b class="row" style="gap:6px">${svgIcon('notes', false, 'ic-sm')}本周未完成原因复盘（${esc(weeklyRev.weekKey)}）</b>
            <span class="pill ${weeklyRev.weekDeferralsCount > 0 ? 'warn' : 'ok'}">本周改期 ${weeklyRev.weekDeferralsCount} 次 · 未达底线 ${weeklyRev.missedMinDaysCount} 天</span>
          </div>
          ${
            weeklyRev.topReasons.length
              ? `<div class="row" style="margin-bottom:8px;flex-wrap:wrap;gap:6px">
                  <small class="muted">主要拖延/未完成原因：</small>
                  ${weeklyRev.topReasons
                    .map((r) => `<span class="pill warn">${esc(r.label)} (${r.count}次)</span>`)
                    .join('')}
                </div>
                <p class="muted" style="margin:0 0 8px;font-size:13.5px">针对最高频原因建议：${esc(weeklyRev.topReasons[0].suggestion)}</p>`
              : '<p class="muted" style="margin:0 0 8px;font-size:13.5px">本周暂无改期记录，保持当前学习预算与节奏即可，也可以写下一条下周微调计划。</p>'
          }
          <div class="planCfgRow">
            <label style="flex:1">本周复盘（是什么打断了计划？）
              <input type="text" id="weeklyDiscReflect" value="${esc(weeklyRev.savedReview?.reflection || '')}" placeholder="如：周三晚实验课后精力不足，硬扛 45 分钟导致改期">
            </label>
            <label style="flex:1">下周具体调整动作
              <input type="text" id="weeklyDiscAction" value="${esc(weeklyRev.savedReview?.nextAction || '')}" placeholder="如：有晚课的日子提前切最小任务日，白天完成核心复测">
            </label>
          </div>
          <div class="row" style="justify-content:flex-end;margin-top:8px">
            <button type="button" class="miniBtn primary" id="btnSaveWeeklyReview">保存本周复盘记录</button>
          </div>
        </div>
      </section>

      <section>
        <div class="between" style="margin-bottom:10px">
          <div>
            <h2 class="row" style="margin:0;gap:8px">${svgIcon('calendar', false, 'ic-sm')}学习贡献热力图（近 16 周 · 点击日期查看当日详情）</h2>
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
                  <b class="row" style="gap:6px">${svgIcon('calendar', false, 'ic-sm')}${esc(selectedCell.dateKey)}${selectedCell.isToday ? '（今天）' : ''} 学习明细</b>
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
          <h2 class="row" style="margin:0;gap:8px">${svgIcon('trophy', false, 'ic-sm')}成就墙（已解锁 ${ach.unlockedCount} / ${ach.totalCount}）</h2>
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

    bindWardrobeSectionEvents(root, {
      evalRes: wardrobe.evalRes,
      cloudSnap: wardrobe.cloudSnap,
      onRefresh: () => draw(),
      onNotify
    });
    root.querySelector('#btnAchDiscConfig')?.addEventListener('click', () => {
      openDisciplineConfigModal({ onSaved: () => draw() });
    });
    root.querySelector('#btnSaveWeeklyReview')?.addEventListener('click', () => {
      const reflection = root.querySelector('#weeklyDiscReflect')?.value || '';
      const nextAction = root.querySelector('#weeklyDiscAction')?.value || '';
      saveWeeklyReviewReflection(weeklyRev.weekKey, { reflection, nextAction }, scopeId);
      draw();
    });
    root.querySelectorAll('[data-hm-date]').forEach((b) => {
      b.addEventListener('click', () => {
        selectedDateKey = b.dataset.hmDate;
        draw();
      });
    });
  }

  draw();
}
