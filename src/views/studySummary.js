/**
 * Authentic Daily / Session Study Settlement Screen (P0 #4 + P1 Core).
 *
 * - Strictly reports real learning outcomes: actual answered, independent correct,
 *   wrong, guessed, revealed, skipped, effective time, conquered wrong items,
 *   today's goal completion, retention rate, streak, newly unlocked achievements,
 *   and tomorrow's key focus suggestion.
 * - Zero fabricated achievements or inflated completion numbers.
 */
import { esc } from '../core/render.js';
import { SUBJECTS, getSubjectMeta } from '../subjects/registry.js';
import { loadUserProfile, getPlanScopeId } from '../core/userProfile.js';
import { loadSubjectDB } from '../core/storage.js';
import { formatDurationCompact, getLocalDateKey } from '../core/dateUtils.js';
import { getTodaySummary, loadDailySummaries, loadStudyEvents } from '../core/studyEvents.js';
import { computeStreaks } from '../core/learningAnalytics.js';
import { computeRetentionStats } from '../core/reviewScheduler.js';
import { loadSavedDailyPlan, previewTomorrowPlan } from '../core/studyPlanner.js';
import { evaluateAchievements } from '../core/achievements.js';

export function renderStudySummaryView(
  root,
  {
    summary,
    scopeId = null,
    subjectDataMap = {},
    onRetryWrong,
    onContinueExtra,
    onQuick5More,
    onGoTodayPlan,
    onGoTomorrowPlan,
    onFinishToday,
    onBackSubject
  } = {}
) {
  const todayKey = getLocalDateKey();
  const todaySum = getTodaySummary(todayKey);
  const streaks = computeStreaks(loadDailySummaries(), todayKey);
  const subjectDBs = Object.fromEntries(SUBJECTS.map((s) => [s.id, loadSubjectDB(s.id)]));
  const retStats = computeRetentionStats(loadStudyEvents(), todayKey, { subjectDBs });
  const subMeta = summary?.subjectId ? getSubjectMeta(summary.subjectId) : null;
  const collegeId = subMeta?.collegeId || null;
  const resolvedScope = scopeId || (collegeId ? getPlanScopeId(collegeId, loadUserProfile()) : null);
  const loadValidToday = (sc) => {
    const p = loadSavedDailyPlan(sc);
    return p && p.dateKey === todayKey ? p : null;
  };
  const todayPlan = loadValidToday(resolvedScope) || (collegeId ? loadValidToday(collegeId) : null) || loadValidToday(null);
  const ach = evaluateAchievements(subjectDataMap);
  const newlyUnlocked = summary?.newlyUnlocked?.length ? summary.newlyUnlocked : ach.newlyUnlocked;

  const ledger = summary?.ledger || {
    answered: 0,
    independentCorrect: 0,
    wrong: 0,
    guessed: 0,
    hinted: 0,
    revealed: 0,
    paperSelfCorrect: 0,
    subjectiveCorrect: 0,
    skipped: 0,
    effectiveSec: 0,
    newlyMasteredIds: [],
    conqueredWrongIds: [],
    wrongIds: [],
    subjectBreakdown: {}
  };

  const sessionEffSec = Math.max(ledger.effectiveSec || 0, summary?.focusEffectiveSec || 0);
  const indDenom = (ledger.independentCorrect || 0) + (ledger.wrong || 0);
  const indAcc = indDenom > 0 ? Math.round(((ledger.independentCorrect || 0) / indDenom) * 100) : null;

  // Today's overall goal progress
  const planTarget = todayPlan?.dateKey === todayKey ? todayPlan.totalTargetCount || 0 : 0;
  const planDone =
    todayPlan?.dateKey === todayKey
      ? (todayPlan.tasks || []).reduce((s, t) => s + Math.min(t.targetCount || 0, t.doneCount || 0), 0)
      : 0;
  const goalPct = planTarget > 0 ? Math.min(100, Math.round((planDone / planTarget) * 100)) : null;

  // Tomorrow recommendation (computed from real state)
  const tmrPlan = Object.keys(subjectDataMap).length ? previewTomorrowPlan({ subjectDataMap, scopeId: resolvedScope }) : null;
  const tmrTop = tmrPlan?.tasks?.[0] || null;

  // Headline strictly reflects REAL outcomes (P0 #4: never congratulate 15 skips!)
  let headline = '本轮学习结算';
  let subline = '';
  if (ledger.answered === 0 && ledger.skipped > 0) {
    headline = '本轮未产生有效作答';
    subline = `你跳过了 ${ledger.skipped} 道题（不计入有效练习与正确率）。如果现在状态不好，可以试试「5 分钟快速启动」先做 2 道简单题热身。`;
  } else if (ledger.answered === 0 && ledger.revealed > 0) {
    headline = `已浏览 ${ledger.revealed} 道题解析`;
    subline = '仅查看答案不计入独立掌握度，这些题目已加入后续复测队列，明天闭卷验证一次就能真正记住！';
  } else if (summary?.isQuick5) {
    headline = '🎉 5 分钟快速启动完成！';
    subline = `你成功打破了拖延，完成了 ${ledger.answered} 道真实练习（有效用时 ${formatDurationCompact(sessionEffSec)}）。现在可以见好就收，或者顺势进入完整学习计划！`;
  } else if (todayPlan?.allCompleted && todayPlan.dateKey === todayKey) {
    headline = '🎯 今日全部学习目标已达成！';
    subline = `本轮有效作答 ${ledger.answered} 题，今日累计有效学习 ${formatDurationCompact(todaySum.effectiveSec)}。`;
  } else {
    headline = `完成本轮学习 · 有效作答 ${ledger.answered} 题`;
    subline = `${summary?.taskTitle ? `${summary.taskTitle} · ` : ''}有效学习 ${formatDurationCompact(sessionEffSec)}`;
  }

  const subjectRows = Object.entries(ledger.subjectBreakdown || {}).map(([sid, info]) => {
    const m = getSubjectMeta(sid);
    return { name: m?.shortName || sid, ...info };
  });

  root.innerHTML = `
    <section class="summaryHero">
      <div class="between">
        <div>
          <span class="pill gold">${summary?.isRetention ? '隔日闭卷复测结算' : summary?.isQuick5 ? '防拖延快速启动' : '学习成果结算'}</span>
          <h1 style="margin:8px 0 4px">${esc(headline)}</h1>
          <p class="muted" style="margin:0">${esc(subline)}</p>
        </div>
        ${
          goalPct !== null
            ? `<div class="miniRing summaryRing" style="--p:${goalPct}%">
                <div><strong>${goalPct}%</strong><span>今日目标</span></div>
              </div>`
            : ''
        }
      </div>

      <div class="summaryKpiGrid">
        <div class="summaryKpi">
          <small>本次有效学习</small>
          <strong>${esc(formatDurationCompact(sessionEffSec))}</strong>
          <span>今日累计 ${esc(formatDurationCompact(todaySum.effectiveSec))}</span>
        </div>
        <div class="summaryKpi">
          <small>实际有效作答</small>
          <strong>${ledger.answered} 题</strong>
          <span>独立答对 ${ledger.independentCorrect}${ledger.subjectiveCorrect + ledger.paperSelfCorrect > 0 ? ` · 自评对 ${ledger.subjectiveCorrect + ledger.paperSelfCorrect}` : ''}</span>
        </div>
        <div class="summaryKpi">
          <small>独立首答正确率</small>
          <strong>${indAcc !== null ? `${indAcc}%` : '—'}</strong>
          <span>答错 ${ledger.wrong} · 蒙对 ${ledger.guessed}</span>
        </div>
        <div class="summaryKpi">
          <small>昨日知识保留率</small>
          <strong>${retStats.day1Rate !== null ? `${retStats.day1Rate}%` : '暂无数据'}</strong>
          <span>连续学习 ${streaks.currentStreak} 天</span>
        </div>
      </div>

      <div class="summaryBreakdownStrip">
        <span>✅ 独立答对 <b>${ledger.independentCorrect}</b></span>
        <span>❌ 答错 <b>${ledger.wrong}</b></span>
        <span>🎲 蒙对 <b>${ledger.guessed}</b></span>
        <span>💡 用提示 <b>${ledger.hinted}</b></span>
        <span>👀 仅看答案 <b>${ledger.revealed}</b></span>
        <span>⏭️ 跳过（不计完成） <b>${ledger.skipped}</b></span>
      </div>
    </section>

    ${
      newlyUnlocked.length
        ? `<section class="summaryAchBanner">
            <h2>🏆 本次新解锁成就</h2>
            <div class="row">
              ${newlyUnlocked
                .map(
                  (a) => `<div class="achUnlockChip"><span class="pill gold">${esc(a.badge)}</span><b>${esc(a.name)}</b><small>${esc(a.desc)}</small></div>`
                )
                .join('')}
            </div>
          </section>`
        : ''
    }

    <div class="grid">
      <section>
        <h2>本轮真实收获</h2>
        <ul class="bulletList">
          <li>新达到严格掌握题目：<b>${(ledger.newlyMasteredIds || []).length}</b> 题</li>
          <li>已攻克历史错题：<b>${(ledger.conqueredWrongIds || []).length}</b> 题</li>
          ${
            subjectRows.length
              ? subjectRows
                  .map(
                    (r) =>
                      `<li>${esc(r.name)}：有效作答 <b>${r.answered}</b> 题 · 耗时 ${esc(formatDurationCompact(r.sec))}</li>`
                  )
                  .join('')
              : '<li class="muted">本轮暂无学科作答贡献</li>'
          }
        </ul>
      </section>

      <section>
        <h2>明日重点复习建议</h2>
        ${
          tmrTop
            ? `<p style="margin:0 0 6px"><b>${esc(tmrTop.title)}</b>（约 ${tmrTop.estMinutes} 分钟）</p>
               <p class="muted" style="margin:0">${esc(tmrTop.reason)}</p>`
            : `<p class="muted" style="margin:0">${
                ledger.wrong > 0 || ledger.guessed > 0 || ledger.revealed > 0
                  ? `明日将自动把本轮 ${ledger.wrong + ledger.guessed + ledger.revealed} 道薄弱/蒙对/看答案题排入闭卷隔日复测。`
                  : '明日首次打开时建议先做 5 分钟闭卷复测，巩固今日记忆。'
              }</p>`
        }
      </section>
    </div>

    <section>
      <div class="row">
        ${
          summary?.isQuick5
            ? `
              <button type="button" class="primary" id="btnSumEnterFull">进入完整学习计划 →</button>
              <button type="button" id="btnSumQuick5More">再学 5 分钟</button>
              <button type="button" id="btnSumFinish">结束本次学习</button>
            `
            : `
              <button type="button" class="primary" id="btnSumHome">返回今日学习首页</button>
              ${
                (ledger.wrongIds || []).length
                  ? `<button type="button" class="bad" id="btnSumRetryWrong">查看/重练本轮错题 (${ledger.wrongIds.length})</button>`
                  : ''
              }
              <button type="button" id="btnSumExtra">继续额外挑战 →</button>
              <button type="button" id="btnSumTomorrow">制定/查看明日计划</button>
              ${onBackSubject ? '<button type="button" id="btnSumBackSub">返回当前科目</button>' : ''}
              <button type="button" id="btnSumFinish">结束今天学习</button>
            `
        }
      </div>
    </section>
  `;

  const fallbackTodayHash = collegeId ? `#/college/${collegeId}` : '#/';
  const fallbackTomorrowHash = collegeId ? `#/college/${collegeId}?plan=tomorrow` : '#/today?plan=tomorrow';
  root.querySelector('#btnSumHome')?.addEventListener('click', () => (onGoTodayPlan ? onGoTodayPlan() : (location.hash = fallbackTodayHash)));
  root.querySelector('#btnSumEnterFull')?.addEventListener('click', () => (onGoTodayPlan ? onGoTodayPlan() : (location.hash = fallbackTodayHash)));
  root.querySelector('#btnSumFinish')?.addEventListener('click', () => (onFinishToday ? onFinishToday() : (location.hash = fallbackTodayHash)));
  root.querySelector('#btnSumQuick5More')?.addEventListener('click', () => onQuick5More?.());
  root.querySelector('#btnSumRetryWrong')?.addEventListener('click', () => onRetryWrong?.(ledger.wrongIds || []));
  root.querySelector('#btnSumExtra')?.addEventListener('click', () => onContinueExtra?.());
  root.querySelector('#btnSumTomorrow')?.addEventListener('click', () => (onGoTomorrowPlan ? onGoTomorrowPlan() : (location.hash = fallbackTomorrowHash)));
  root.querySelector('#btnSumBackSub')?.addEventListener('click', () => onBackSubject?.());
}
