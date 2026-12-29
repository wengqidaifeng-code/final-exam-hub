/**
 * Authentic Daily / Session Study Settlement Screen (v5.0 Personal Learning Coach).
 *
 * - Explains in 3 concise truthful sentences: what you did, what still needs verification,
 *   and what is most worth doing next.
 * - Separates short remediation ("今天已订正 2 题，明天闭卷再试" + 3 clear exits) from
 *   independent first-attempts and next-day closed-book verification.
 * - For Next-Day Retention, displays the 4 real groups (独立首答对 / 仍错 / 借助提示或看答案 / 待验证)
 *   with expandable per-question drilldown & next destination.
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
import { buildThreeSentenceSettlement } from '../core/learningCoach.js';

export function renderStudySummaryView(
  root,
  {
    summary,
    scopeId = null,
    subjectDataMap = {},
    onRetryWrong,
    onContinueExtra,
    onQuick5More,
    onSwitchSubject,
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

  const planTarget = todayPlan?.dateKey === todayKey ? todayPlan.totalTargetCount || 0 : 0;
  const planDone =
    todayPlan?.dateKey === todayKey
      ? (todayPlan.tasks || []).reduce((s, t) => s + Math.min(t.targetCount || 0, t.doneCount || 0), 0)
      : 0;
  const goalPct = planTarget > 0 ? Math.min(100, Math.round((planDone / planTarget) * 100)) : null;

  const tmrPlan = Object.keys(subjectDataMap).length ? previewTomorrowPlan({ subjectDataMap, scopeId: resolvedScope }) : null;
  const tmrTop = tmrPlan?.tasks?.[0] || null;
  const cohort = summary?.retentionCohort || null;
  const batchCohort = summary?.retentionBatchCohort || null;
  const hasSeparateFullCohort = Boolean(
    cohort?.hasSnapshot && batchCohort?.hasSnapshot && cohort.expectedCount > batchCohort.expectedCount
  );

  const remStats = summary?.isRemediation
    ? summary.remediationStats || {
        attemptedCount: (ledger.independentCorrect || 0) + (ledger.subjectiveCorrect || 0) + (ledger.paperSelfCorrect || 0) + (ledger.hinted || 0) + (ledger.guessed || 0) + (ledger.wrong || 0),
        fixedCount: (ledger.independentCorrect || 0) + (ledger.subjectiveCorrect || 0) + (ledger.paperSelfCorrect || 0),
        assistedFixedCount: (ledger.hinted || 0) + (ledger.guessed || 0),
        stillStuckCount: (ledger.wrong || 0) + (ledger.revealed || 0),
        skippedCount: ledger.skipped || 0
      }
    : null;

  const threeSentences = buildThreeSentenceSettlement({
    summary: remStats ? { ...summary, remediationStats: remStats } : summary,
    ledger,
    retentionCohort: cohort,
    tmrTop,
    todayPlan
  });

  // Truthful headline strictly aligned with real session mode & outcomes
  let headline = '本轮学习结算';
  if (summary?.isRemediation && remStats) {
    if (remStats.attemptedCount === 0 && remStats.skippedCount > 0 && remStats.stillStuckCount === 0) {
      headline = `短订正已跳过 ${remStats.skippedCount} 题，未产生有效订正`;
    } else if (remStats.stillStuckCount > 0) {
      headline = `短订正：尝试 ${remStats.attemptedCount}，改对 ${remStats.fixedCount}${
        remStats.assistedFixedCount > 0 ? `（受助 ${remStats.assistedFixedCount}）` : ''
      }，仍卡住 ${remStats.stillStuckCount}`;
    } else if (remStats.assistedFixedCount > 0) {
      const totalFixed = remStats.fixedCount + remStats.assistedFixedCount;
      headline = `今天已订正 ${totalFixed} 题，明天闭卷再试（独立改对 ${remStats.fixedCount}，受助改对 ${remStats.assistedFixedCount}）`;
    } else {
      headline = `今天已订正 ${remStats.fixedCount} 题，明天闭卷再试`;
    }
  } else if (ledger.answered === 0 && ledger.skipped > 0) {
    headline = '本轮未产生有效作答';
  } else if (ledger.answered === 0 && ledger.revealed > 0) {
    headline = `已浏览 ${ledger.revealed} 道题解析`;
  } else if (summary?.isQuick5) {
    headline = `5 分钟热身完成 · 有效用时 ${formatDurationCompact(sessionEffSec)}`;
  } else if (summary?.isRetention) {
    headline = `闭卷隔日复测结算 · 独立答对 ${ledger.independentCorrect} 题`;
  } else if (todayPlan?.allCompleted && todayPlan.dateKey === todayKey) {
    headline = '今日全部学习目标已达成';
  } else {
    headline = `完成本轮学习 · 有效作答 ${ledger.answered} 题`;
  }

  const subjectRows = Object.entries(ledger.subjectBreakdown || {}).map(([sid, info]) => {
    const m = getSubjectMeta(sid);
    return { name: m?.shortName || sid, ...info };
  });

  const lookupQuestionStem = (sid, itemId) => {
    const data = subjectDataMap[sid];
    const q = data?.questions?.find((x) => x.id === itemId);
    if (q) return `${q.chCode || ''} ${String(q.q || '').replace(/\s+/g, ' ').slice(0, 48)}`;
    const c = data?.cards?.find((x) => x.id === itemId);
    if (c) return `闪卡：${String(c.ask || '').slice(0, 48)}`;
    return itemId;
  };

  const renderRetentionGroupDetails = (title, tone, items, destination) => `
    <details class="retentionGroupDetail ${tone}">
      <summary>
        <span>${esc(title)}</span>
        <b>${items.length} 题</b>
      </summary>
      ${
        items.length
          ? `<ul class="bulletList" style="margin-top:8px">
              ${items
                .map(
                  (it) =>
                    `<li><b>${esc(getSubjectMeta(it.subjectId)?.shortName || it.subjectId)}</b> · ${esc(
                      lookupQuestionStem(it.subjectId, it.itemId)
                    )} <span class="muted">→ ${esc(destination)}</span></li>`
                )
                .join('')}
            </ul>`
          : '<p class="muted" style="margin:6px 0 0;font-size:13.5px">本组暂无题目。</p>'
      }
    </details>
  `;

  root.innerHTML = `
    <section class="summaryHero">
      <div class="between">
        <div>
          <span class="pill gold">${
            summary?.isRemediation
              ? '短订正结算（不替代隔日验证）'
              : summary?.isRetention
                ? '隔日闭卷复测结算'
                : summary?.isQuick5
                  ? '5 分钟快速启动（不改全天预算）'
                  : '学习成果结算'
          }</span>
          <h1 style="margin:8px 0 8px">${esc(headline)}</h1>
          <div class="coachThreeSentences">
            ${threeSentences.map((line) => `<p style="margin:4px 0">${esc(line)}</p>`).join('')}
          </div>
        </div>
        ${
          goalPct !== null
            ? `<div class="miniRing summaryRing" style="--p:${goalPct}%">
                <div><strong>${goalPct}%</strong><span>计划已练</span></div>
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
          <small>${summary?.isRemediation ? '短订正改对 / 尝试' : '独立首答正确率'}</small>
          <strong>${
            summary?.isRemediation && remStats
              ? `${remStats.fixedCount}/${remStats.attemptedCount}`
              : indAcc !== null
                ? `${indAcc}%`
                : '尚未验证'
          }</strong>
          <span>${
            summary?.isRemediation && remStats
              ? `仍卡住 ${remStats.stillStuckCount} · 受助改对 ${remStats.assistedFixedCount}`
              : `答错 ${ledger.wrong} · 蒙对 ${ledger.guessed}`
          }</span>
        </div>
        <div class="summaryKpi">
          <small>${cohort?.hasSnapshot ? '今日隔日复测覆盖' : '隔日复测覆盖'}</small>
          <strong>${
            hasSeparateFullCohort
              ? `本批 ${batchCohort.independentFirstCount}/${batchCohort.expectedCount}`
              : cohort?.hasSnapshot
                ? `${cohort.independentFirstCount}/${cohort.expectedCount}`
                : '暂无样本'
          }</strong>
          <span>${
            hasSeparateFullCohort
              ? `全天应验证 ${cohort.independentFirstCount}/${cohort.expectedCount} · 独立首答 ${cohort.accuracyDisplay}`
              : cohort?.hasSnapshot
                ? `独立首答 ${cohort.accuracyDisplay}`
                : `缺分母快照 · 连续学习 ${streaks.currentStreak} 天`
          }</span>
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
      cohort?.hasSnapshot
        ? `<section class="retentionCohortBox">
            <div class="between" style="margin-bottom:10px;flex-wrap:wrap;gap:8px">
              <div>
                <h2 style="margin:0">隔日闭卷验证分组明细（点击任一组查看题目与去向）</h2>
                <small class="muted">${
                  hasSeparateFullCohort
                    ? `本批 ${batchCohort.independentFirstCount}/${batchCohort.expectedCount} · 全天应验证 ${cohort.independentFirstCount}/${cohort.expectedCount}（覆盖率 ${esc(
                        cohort.coverageDisplay
                      )}） · 独立首答正确率 ${esc(cohort.accuracyDisplay)}`
                    : `覆盖率 ${esc(cohort.coverageDisplay)} · 独立首答正确率 ${esc(cohort.accuracyDisplay)}`
                }（同日即时重做不覆盖首答口径）</small>
              </div>
            </div>
            <div class="retentionGroupGrid">
              ${renderRetentionGroupDetails('独立首答正确', 'ok', cohort.groups.independentCorrect, '已通过隔日验证，按间隔进入下一轮复习')}
              ${renderRetentionGroupDetails('独立首答仍错', 'bad', cohort.groups.independentWrong, '留在错题本并排入下次闭卷复测')}
              ${renderRetentionGroupDetails('借助提示 / 蒙对 / 看答案', 'warn', cohort.groups.assisted, '未计入独立首答，保留为待验证')}
              ${renderRetentionGroupDetails('尚未作答（待验证）', 'neutral', cohort.groups.pending, '保留在今日/下次闭卷复测，不缩小分母')}
            </div>
          </section>`
        : ''
    }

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
          summary?.isRemediation
            ? `
              <button type="button" class="primary" id="btnSumHome">回到原计划 →</button>
              <button type="button" id="btnSumSwitchSub">先换一科</button>
              <button type="button" id="btnSumFinish">今天到这里</button>
            `
            : summary?.isQuick5
              ? `
                <button type="button" class="primary" id="btnSumEnterFull">进入今日学习计划 →</button>
                <button type="button" id="btnSumQuick5More">再学 5 分钟（自动避开刚做项）</button>
                <button type="button" id="btnSumFinish">今天到这里</button>
              `
              : `
                <button type="button" class="primary" id="btnSumHome">返回今日学习首页</button>
                ${
                  (ledger.wrongIds || []).length
                    ? `<button type="button" class="bad" id="btnSumRetryWrong">查看/重练本轮错题 (${ledger.wrongIds.length})</button>`
                    : ''
                }
                <button type="button" id="btnSumExtra">额外挑战（独立记账）→</button>
                <button type="button" id="btnSumTomorrow">查看明日计划</button>
                ${onBackSubject ? '<button type="button" id="btnSumBackSub">返回当前科目</button>' : ''}
                <button type="button" id="btnSumFinish">今天到这里</button>
              `
        }
      </div>
    </section>
  `;

  const fallbackTodayHash = collegeId ? `#/college/${collegeId}` : '#/';
  const fallbackTomorrowHash = collegeId ? `#/college/${collegeId}?plan=tomorrow` : '#/today?plan=tomorrow';
  root.querySelector('#btnSumHome')?.addEventListener('click', () => (onGoTodayPlan ? onGoTodayPlan() : (location.hash = fallbackTodayHash)));
  root.querySelector('#btnSumEnterFull')?.addEventListener('click', () => (onGoTodayPlan ? onGoTodayPlan() : (location.hash = fallbackTodayHash)));
  root.querySelector('#btnSumSwitchSub')?.addEventListener('click', () => (onSwitchSubject ? onSwitchSubject() : (location.hash = fallbackTodayHash)));
  root.querySelector('#btnSumFinish')?.addEventListener('click', () => (onFinishToday ? onFinishToday() : (location.hash = fallbackTodayHash)));
  root.querySelector('#btnSumQuick5More')?.addEventListener('click', () => onQuick5More?.());
  root.querySelector('#btnSumRetryWrong')?.addEventListener('click', () => onRetryWrong?.(ledger.wrongIds || []));
  root.querySelector('#btnSumExtra')?.addEventListener('click', () => onContinueExtra?.());
  root.querySelector('#btnSumTomorrow')?.addEventListener('click', () => (onGoTomorrowPlan ? onGoTomorrowPlan() : (location.hash = fallbackTomorrowHash)));
  root.querySelector('#btnSumBackSub')?.addEventListener('click', () => onBackSubject?.());
}
