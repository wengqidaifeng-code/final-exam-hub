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
import { svgIcon } from '../core/uiAssets.js';
import { measure, progressTrack } from './studyPanels.js';
import { esc } from '../core/escape.js';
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
    onSelfTestQueue,
    onReciteAgain,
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

  const recitedCount = Number(summary?.recitedCount) || 0;
  const isPureRecite = ledger.answered === 0 && recitedCount > 0;
  const queueIds = Array.isArray(summary?.queueIds) ? summary.queueIds : [];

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
  } else if (isPureRecite) {
    headline = `本轮背诵浏览 ${recitedCount} 题`;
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
    headline = `本轮有效作答 ${ledger.answered} 题`;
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

  const correction = summary?.isRemediation && remStats;
  const answers = ledger.subjectiveCorrect + ledger.paperSelfCorrect;
  const retryCount = ledger.wrongIds?.length || 0;
  let coverage = '—';
  let coverageNote = '连续学习 ' + streaks.currentStreak + ' 天';
  if (hasSeparateFullCohort) {
    coverage = `本批 ${batchCohort.independentFirstCount} / ${batchCohort.expectedCount}`;
    coverageNote = `全天 ${cohort.independentFirstCount} / ${cohort.expectedCount} · 独立首答 ${cohort.accuracyDisplay}`;
  } else if (cohort?.hasSnapshot) {
    coverage = `${cohort.independentFirstCount} / ${cohort.expectedCount}`;
    coverageNote = `独立首答 ${cohort.accuracyDisplay}`;
  }
  let sessionKind = '本轮小结';
  if (isPureRecite) sessionKind = '背诵浏览';
  if (summary?.isQuick5) sessionKind = '5 分钟热身';
  if (summary?.isRetention) sessionKind = '隔日闭卷复测';
  if (correction) sessionKind = '短订正 · 仍需隔日验证';

  root.innerHTML = `
    <div class="studyPage resultsPage">
    <section class="studyPanel summaryHero">
      <div class="resultTop">
        <div class="topicline">${svgIcon('chart')}${esc(subMeta?.shortName || '学习记录')} · ${sessionKind}</div>
        ${goalPct !== null ? `<div class="resultPlan">今日计划 ${planDone} / ${planTarget} 题 ${progressTrack(goalPct)} ${goalPct}%</div>` : ''}
      </div>
      <h1>${esc(headline)}</h1>
      <dl class="measureStrip">
        ${measure('有效学习', formatDurationCompact(sessionEffSec), '今日累计 ' + formatDurationCompact(todaySum.effectiveSec))}
        ${
          isPureRecite
            ? measure('背诵浏览', recitedCount + ' 题', '直接统一看答案，不计入掌握度')
            : measure('有效作答', ledger.answered + ' 题', '独立答对 ' + ledger.independentCorrect + (answers ? ' · 自评对 ' + answers : ''))
        }
        ${correction
          ? measure('改对 / 尝试', remStats.fixedCount + ' / ' + remStats.attemptedCount, `仍卡住 ${remStats.stillStuckCount} · 受助改对 ${remStats.assistedFixedCount}`)
          : measure('独立首答正确率', indAcc === null ? '—' : indAcc + '%', `答错 ${ledger.wrong} · 蒙对 ${ledger.guessed}`)}
        ${measure('隔日复测覆盖', coverage, coverageNote)}
      </dl>
      <div class="courseActions resultActions">
        ${correction ? `
          <button class="primary" id="btnSumHome" type="button">回到原计划</button>
          <button id="btnSumSwitchSub" type="button">先换一科</button>
        ` : isPureRecite ? `
          ${queueIds.length && onSelfTestQueue ? `<button type="button" class="primary" id="btnSumSelfTest">${svgIcon('play', true)}切回做题自测（${queueIds.length} 题）</button>` : ''}
          ${queueIds.length && onReciteAgain ? `<button type="button" id="btnSumReciteAgain">${svgIcon('eye', false, 'ic-sm')}再背一遍</button>` : ''}
          <button type="button" id="btnSumHome">回到今日学习</button>
        ` : summary?.isQuick5 ? `
          <button class="primary" id="btnSumEnterFull" type="button">进入今日计划</button>
          <button id="btnSumQuick5More" type="button">再学 5 分钟</button>
        ` : `
          ${retryCount ? `<button type="button" class="primary" id="btnSumRetryWrong">${svgIcon('play',true)}重练错题（${retryCount}）</button>` : ''}
          <button type="button" class="${retryCount ? '' : 'primary'}" id="btnSumHome">回到今日学习</button>
        `}
        <button type="button" class="flatBtn" id="btnSumFinish">今天到这里</button>
      </div>
      <div class="coachThreeSentences">
        ${threeSentences.map((line) => `<p>${esc(line)}</p>`).join('')}
      </div>
      ${!correction && !summary?.isQuick5 ? `<div class="resultLinks">
        <button type="button" class="studyLink" id="btnSumExtra">额外挑战</button>
        <button type="button" class="studyLink" id="btnSumTomorrow">查看明日计划</button>
        ${onBackSubject ? '<button type="button" class="studyLink" id="btnSumBackSub">返回当前科目</button>' : ''}
      </div>` : ''}
    </section>
    <section class="studyPanel">
      <h2>作答明细</h2>
      <div class="summaryBreakdownStrip">
        <span>独立答对 <b>${ledger.independentCorrect}</b></span>
        <span>答错 <b>${ledger.wrong}</b></span>
        <span>蒙对 <b>${ledger.guessed}</b></span>
        <span>用提示 <b>${ledger.hinted}</b></span>
        <span>仅看答案 <b>${ledger.revealed}</b></span>
        ${recitedCount > 0 ? `<span>背诵浏览 <b>${recitedCount}</b></span>` : ''}
        <span>跳过（不计完成） <b>${ledger.skipped}</b></span>
      </div>
    </section>

    ${
      cohort?.hasSnapshot
        ? `<section class="studyPanel retentionCohortBox">
            <div class="between" style="margin-bottom:10px;flex-wrap:wrap;gap:8px">
              <div>
                <h2 style="margin:0">隔日复测明细</h2>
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
        ? `<section class="studyPanel summaryAchBanner">
            <h2>本次解锁的成就</h2>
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

    <div class="studyColumns">
      <section class="studyPanel">
        <h2>本轮收获</h2>
        <ul class="bulletList">
          <li>新掌握：<b>${(ledger.newlyMasteredIds || []).length}</b> 题</li>
          <li>已攻克历史错题：<b>${(ledger.conqueredWrongIds || []).length}</b> 题</li>
          ${
            subjectRows.length
              ? subjectRows
                  .map(
                    (r) =>
                      `<li>${esc(r.name)}：有效作答 <b>${r.answered}</b> 题 · 耗时 ${esc(formatDurationCompact(r.sec))}</li>`
                  )
                  .join('')
              : '<li class="muted">本轮没有有效作答</li>'
          }
        </ul>
      </section>

      <section class="studyPanel">
        <h2>明日复习建议</h2>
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

    </div>
  `;

  const fallbackTodayHash = collegeId ? `#/college/${collegeId}` : '#/';
  const fallbackTomorrowHash = collegeId ? `#/college/${collegeId}?plan=tomorrow` : '#/today?plan=tomorrow';
  root.querySelector('#btnSumHome')?.addEventListener('click', () => (onGoTodayPlan ? onGoTodayPlan() : (location.hash = fallbackTodayHash)));
  root.querySelector('#btnSumEnterFull')?.addEventListener('click', () => (onGoTodayPlan ? onGoTodayPlan() : (location.hash = fallbackTodayHash)));
  root.querySelector('#btnSumSwitchSub')?.addEventListener('click', () => (onSwitchSubject ? onSwitchSubject() : (location.hash = fallbackTodayHash)));
  root.querySelector('#btnSumFinish')?.addEventListener('click', () => (onFinishToday ? onFinishToday() : (location.hash = fallbackTodayHash)));
  root.querySelector('#btnSumQuick5More')?.addEventListener('click', () => onQuick5More?.());
  root.querySelector('#btnSumRetryWrong')?.addEventListener('click', () => onRetryWrong?.(ledger.wrongIds || []));
  root.querySelector('#btnSumSelfTest')?.addEventListener('click', () => onSelfTestQueue?.(queueIds));
  root.querySelector('#btnSumReciteAgain')?.addEventListener('click', () => onReciteAgain?.(queueIds));
  root.querySelector('#btnSumExtra')?.addEventListener('click', () => onContinueExtra?.());
  root.querySelector('#btnSumTomorrow')?.addEventListener('click', () => (onGoTomorrowPlan ? onGoTomorrowPlan() : (location.hash = fallbackTomorrowHash)));
  root.querySelector('#btnSumBackSub')?.addEventListener('click', () => onBackSubject?.());
}
