/**
 * Review Center View (P1 Next-Day Retention Review + P2 Mistake-Driven Drills & Weak Knowledge Map).
 */
import { pageHeading, measure, studyLink, progressTrack, panelSummaries } from './studyPanels.js';
import { CAMPUS_SVG } from '../core/campusIllustration.js';
import { svgIcon } from '../core/uiAssets.js';
import { isWeakStat } from '../core/mastery.js';
import { esc } from '../core/escape.js';
import { SUBJECTS, getSubjectMeta } from '../subjects/registry.js';
import { loadUserProfile, getScopedSubjectsForCollege } from '../core/userProfile.js';
import { loadSubjectDB } from '../core/storage.js';
import { loadStudyEvents } from '../core/studyEvents.js';
import { buildRetentionQueue, computeRetentionStats } from '../core/reviewScheduler.js';
import { buildKnowledgeMap, getMistakeReasonMeta } from '../core/mistakeAnalysis.js';
import { getLocalDateKey, daysUntil } from '../core/dateUtils.js';
import { getExamDate } from '../core/storage.js';
import { loadPlannerConfig } from '../core/studyPlanner.js';
import { hasVariantGenerator } from '../core/variantEngine.js';
import { openVariantModal } from './variantModal.js';

export function renderReviewCenterView(
  root,
  { college = null, profile = loadUserProfile(), subjectDataMap = {}, onStartRetention, onStartKnowledgeDrill, onStartMistakeDrill, onOpenSubject, onNotify }
) {
  let subFilter = 'all';
  let masteryFilter = 'all';
  let typeFilter = 'all';
  const scopedSubjects = college ? getScopedSubjectsForCollege(college.id, profile) : SUBJECTS;
  const scopedIdSet = new Set(scopedSubjects.map((s) => s.id));

  const displayCount = 8;
  const scopedData = Object.fromEntries(Object.entries(subjectDataMap).filter(([id]) => scopedIdSet.has(id)));

  function draw() {
    const todayKey = getLocalDateKey();
    const events = loadStudyEvents();
    const cfg = loadPlannerConfig();
    const subjectDBs = {};
    const excludeSubjectIds = [];
    for (const s of SUBJECTS) {
      subjectDBs[s.id] = loadSubjectDB(s.id);
      const sc = cfg.subjects?.[s.id];
      const d = daysUntil(getExamDate(s.id));
      if (!scopedIdSet.has(s.id) || (sc && (!sc.enabled || sc.paused)) || (d !== null && d < 0)) excludeSubjectIds.push(s.id);
    }

    const retQueue = buildRetentionQueue({ events, subjectDBs, todayKey, excludeSubjectIds, maxItems: 12 });
    const retStats = computeRetentionStats(events.filter((e) => scopedIdSet.has(e.subjectId)), todayKey, { subjectDBs, excludeSubjectIds });

    // Group pending retention items by subject for seamless launching
    const pendingBySub = new Map();
    for (const item of retQueue.pending) {
      if (!pendingBySub.has(item.subjectId)) pendingBySub.set(item.subjectId, []);
      pendingBySub.get(item.subjectId).push(item);
    }

    // Use the same subject scope for the label, count and drill.
    const mistakeCounts = {};
    const summaries = panelSummaries(college ? [...scopedIdSet] : null, { events });
    for (const sum of Object.values(summaries)) {
      for (const [rid, cnt] of Object.entries(sum.mistakes || {})) {
        mistakeCounts[rid] = (mistakeCounts[rid] || 0) + cnt;
      }
    }
    const topMistakes = Object.entries(mistakeCounts).filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([id, count]) => ({ id, count, meta: getMistakeReasonMeta(id) }));

    // Collect available question types for filter
    const allTypes = new Set();
    for (const data of Object.values(scopedData)) {
      for (const q of data?.questions || []) allTypes.add(q.t);
    }

    const knowledgeNodes = buildKnowledgeMap(scopedData, {
      subjectId: subFilter,
      masteryFilter,
      questionType: typeFilter
    });

    const firstBatch = pendingBySub.entries().next().value;
    const retrySubjects = scopedSubjects.map((s) => ({
      id: s.id,
      name: s.shortName,
      count: (subjectDataMap[s.id]?.questions || []).filter((q) => isWeakStat(subjectDBs[s.id]?.stats?.[q.id])).length
    })).filter((s) => s.count).sort((a, b) => b.count - a.count);
    const rates = [
      ['隔天', retStats.day1Rate, retStats.day1Sample],
      ['三天后', retStats.day3Rate, retStats.day3Sample],
      ['七天后', retStats.day7Rate, retStats.day7Sample],
      ['独立复测', retStats.independentRetentionRate, retStats.independentRetentionSample],
      ['变式题', retStats.variantAccuracyRate, retStats.variantSample]
    ];
    const primary = retrySubjects[0];
    const hasSamples = rates.some(([, , count]) => count > 0);
    let title = '今天暂无待复测题';
    let prompt = '先完成一组练习，再回来检验记忆。';
    let action = studyLink(college, 'today', '去今日学习', 'play');
    if (firstBatch) {
      const [sid, items] = firstBatch;
      title = `先测${getSubjectMeta(sid)?.shortName || sid} ${items.length} 题`;
      prompt = `今日已测 ${retStats.todayCompleted} / ${retStats.todayExpected} 题。先独立作答，再看解析。`;
      action = `<button type="button" class="primary" id="btnStartTopRetention">${svgIcon('play', true)}开始闭卷复测</button>`;
    } else if (primary) {
      title = `回看${primary.name}错题`;
      prompt = `这门课有 ${primary.count} 道题待巩固。可按题型或章节重练。`;
      action = `<button type="button" class="primary" data-review-errors="${esc(primary.id)}">${svgIcon('mark')}打开错题本</button>`;
    } else if (retQueue.totalDue > 0) {
      title = '今天的复测已完成';
      prompt = '可以选一组薄弱知识点练习，也可以回到今日安排。';
    }

    root.innerHTML = `
      <div class="studyPage reviewPage">
        ${pageHeading('复习中心', college?.name, studyLink(college, 'stats', '学习统计', 'chart'))}
        <section class="studyPanel reviewBoard">
          <div class="reviewLead campusScene">
            ${CAMPUS_SVG}
            <div class="topicline">${svgIcon(firstBatch ? 'eyeOff' : 'book')}${firstBatch ? '隔日复测' : '今日复习'}</div>
            <h2>${esc(title)}</h2>
            <p>${esc(prompt)}</p>
            ${action}
          </div>
          ${pendingBySub.size > 1 ? `<div class="reviewLine"><b>分科复测</b>${[...pendingBySub.entries()].map(([sid, list]) =>
            `<button class="miniBtn" type="button" data-ret-sub="${esc(sid)}" title="${esc(list[0].reason)}">${esc(getSubjectMeta(sid)?.shortName || sid)} · ${list.length} 题</button>`
          ).join('')}</div>` : ''}
          <div class="reviewLine">
            <b>错题复盘</b>
            ${retrySubjects.map((s) => `<button class="miniBtn" type="button" data-review-errors="${esc(s.id)}">${esc(s.name)} · ${s.count} 题</button>`).join('')}
            <select id="reviewSubject" aria-label="按课程打开错题与收藏">
              <option value="">${retrySubjects.length ? '其他课程与收藏' : '打开课程错题本'}</option>
              ${scopedSubjects.map((s) => `<option value="${esc(s.id)}">${esc(s.shortName)}</option>`).join('')}
            </select>
          </div>
          ${hasSamples ? `<dl class="measureStrip retentionStrip">${rates.map(([name, rate, count]) =>
            measure(name + '正确率', count && rate !== null ? rate + '%' : '—', count ? count + ' 题' : '暂无样本')
          ).join('')}</dl>` : '<p class="studyCaption">完成隔日复测后，这里会显示不同间隔的正确率。</p>'}
        </section>
        ${topMistakes.length ? `<section class="studyPanel">
          <div class="panelTop"><h2>按错因练习</h2><span>按累计标注排序</span></div>
          <div class="practiceReasons">
            ${topMistakes.map((m) => `<article>
              <b>${esc(m.meta?.label || m.id)} · ${m.count} 次</b>
              <p>${esc(m.meta?.tip || '')}</p>
              <button type="button" class="miniBtn" data-drive-mistake="${esc(m.id)}">${esc(m.meta?.actionLabel || '开始练习')}</button>
            </article>`).join('')}
          </div>
        </section>` : ''}

        <section class="studyPanel">
          <div class="panelTop"><h2>知识点专项</h2><span>共 ${knowledgeNodes.length} 项</span></div>
          <div class="studyFilters">
            <select id="kmSubFilter" aria-label="按科目筛选">
              <option value="all" ${subFilter === 'all' ? 'selected' : ''}>本院全部科目</option>
              ${scopedSubjects.map((s) => `<option value="${esc(s.id)}" ${subFilter === s.id ? 'selected' : ''}>${esc(s.shortName)}</option>`).join('')}
            </select>
            <select id="kmMasteryFilter" aria-label="按掌握程度筛选">
              <option value="all" ${masteryFilter === 'all' ? 'selected' : ''}>全部掌握度</option>
              <option value="weak" ${masteryFilter === 'weak' ? 'selected' : ''}>薄弱知识点</option>
              <option value="learning" ${masteryFilter === 'learning' ? 'selected' : ''}>学习中</option>
              <option value="mastered" ${masteryFilter === 'mastered' ? 'selected' : ''}>已掌握</option>
              <option value="unseen" ${masteryFilter === 'unseen' ? 'selected' : ''}>未学习</option>
            </select>
            <select id="kmTypeFilter" aria-label="按题型筛选">
              <option value="all" ${typeFilter === 'all' ? 'selected' : ''}>全部题型</option>
              ${[...allTypes].map((t) => `<option value="${esc(t)}" ${typeFilter === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
            </select>
          </div>
          <div class="drillList">
            ${knowledgeNodes.map((n, index) => {
              const stateLabel = { weak: '薄弱', mastered: '已掌握', learning: '巩固中', unseen: '未学习' }[n.status];
              const kind = { motif: '母题', untagged: '未精确归类' }[n.kind];
              return `<article class="drill" ${index >= displayCount ? 'hidden' : ''}>
                <details>
                  <summary>
                    <span class="drillInfo">
                      <span>${esc(n.subjectName)}　${esc(n.code)}${kind ? ' · ' + kind : ''}</span>
                      <strong>${esc(n.title)}</strong>
                    </span>
                    <span class="drillScore" data-state="${esc(n.status)}">${esc(stateLabel)} ${n.masteryPct}%${progressTrack(n.masteryPct)}</span>
                    ${svgIcon('down')}
                  </summary>
                  <div class="studyFacts">
                    <span>共 ${n.questionCount} 题</span>
                    <span>独立正确率 ${n.accuracy === null ? '—' : n.accuracy + '%'}</span>
                    <span>答错 ${n.errorCount} 次</span>
                    <span>常见错因 ${esc(n.topReason?.label || '暂无')}</span>
                    <span>上次练习 ${n.lastAt ? getLocalDateKey(n.lastAt) : '暂无'}</span>
                    <span>预计用时 ${n.estReviewMinutes ? n.estReviewMinutes + ' 分钟' : '—'}</span>
                    <span>下次复习 ${n.nextDue ? getLocalDateKey(n.nextDue) : '暂未排期'}</span>
                  </div>
                </details>
                <button type="button" class="miniBtn" data-km-drill="${esc(n.id)}" ${!n.drillQueueIds.length ? 'disabled' : ''}>练 ${n.drillQueueIds.length} 题</button>
              </article>`;
            }).join('') || '<p class="studyCaption">没有符合条件的知识点，试试切换科目或题型。</p>'}
          </div>
          ${knowledgeNodes.length > displayCount ? '<button type="button" id="moreDrills" class="flatBtn">显示更多知识点</button>' : ''}
        </section>
      </div>
    `;

    root.querySelectorAll('[data-review-errors]').forEach((button) => {
      button.addEventListener('click', () => onOpenSubject?.(button.dataset.reviewErrors, 'errors'));
    });
    root.querySelector('#reviewSubject').addEventListener('change', (event) => {
      if (event.target.value) onOpenSubject?.(event.target.value, 'errors');
    });
    root.querySelector('#moreDrills')?.addEventListener('click', (event) => {
      const hidden = [...root.querySelectorAll('.drill[hidden]')];
      hidden.slice(0, displayCount).forEach((row) => { row.hidden = false; });
      hidden[0]?.querySelector('summary')?.focus();
      if (hidden.length <= displayCount) event.currentTarget.remove();
    });

    root.querySelector('#btnStartTopRetention')?.addEventListener('click', () => {
      const first = [...pendingBySub.entries()][0];
      if (first) onStartRetention?.(first[0], first[1]);
    });
    root.querySelectorAll('[data-ret-sub]').forEach((b) => {
      b.addEventListener('click', () => {
        const list = pendingBySub.get(b.dataset.retSub);
        if (list?.length) onStartRetention?.(b.dataset.retSub, list);
      });
    });
    root.querySelectorAll('[data-drive-mistake]').forEach((b) => {
      b.addEventListener('click', () => {
        const rid = b.dataset.driveMistake;
        const meta = getMistakeReasonMeta(rid);
        // Defect #11 Fix: Launch targeted remediation directly for the exact mistake reason & items!
        let targetSid = '';
        let matchedIds = [];
        for (const s of scopedSubjects) {
          const db = subjectDBs[s.id];
          const idsForReason = Object.entries(db.mistakes || {})
            .filter(([, m]) => m?.reason === rid)
            .map(([id]) => id);
          if (idsForReason.length > matchedIds.length) {
            matchedIds = idsForReason;
            targetSid = s.id;
          }
        }
        if (!targetSid) {
          onNotify?.('这类错因暂时没有可练习的原题，请从知识点专项中选择。');
          return;
        }
        const sData = subjectDataMap[targetSid];
        if (rid === 'calculation') {
          const varId = matchedIds.find((id) => hasVariantGenerator(targetSid, id));
          if (varId) {
            const q = sData?.questions?.find((x) => x.id === varId);
            openVariantModal({ subjectId: targetSid, variantKey: varId, img: q?.img || [], onNotify });
            return;
          }
        }
        if ((rid === 'formula' || rid === 'forgot') && sData?.cards?.length) {
          onStartMistakeDrill?.(
            targetSid,
            sData.cards.slice(0, 10).map((c) => c.id),
            `错因纠偏 · ${meta?.label}（公式/概念闪卡）`,
            { cardMode: true }
          );
          return;
        }
        if (matchedIds.length && onStartMistakeDrill) {
          onStartMistakeDrill(targetSid, matchedIds, `错因纠偏 · ${meta?.label}（${matchedIds.length} 题）`);
          return;
        }
        const tabMap = { cards: 'cards', chapters: 'chapters', motif: 'special', variant: 'special', contrast: 'special', examples: 'examples', similar: 'errors' };
        onOpenSubject?.(targetSid, tabMap[meta?.actionType] || 'errors');
      });
    });

    root.querySelector('#kmSubFilter')?.addEventListener('change', (e) => {
      subFilter = e.target.value;
      draw();
      root.querySelector('#' + e.target.id)?.focus({ preventScroll: true });
    });
    root.querySelector('#kmMasteryFilter')?.addEventListener('change', (e) => {
      masteryFilter = e.target.value;
      draw();
      root.querySelector('#' + e.target.id)?.focus({ preventScroll: true });
    });
    root.querySelector('#kmTypeFilter')?.addEventListener('change', (e) => {
      typeFilter = e.target.value;
      draw();
      root.querySelector('#' + e.target.id)?.focus({ preventScroll: true });
    });
    const byNodeId = new Map(knowledgeNodes.map((n) => [n.id, n]));
    root.querySelectorAll('[data-km-drill]').forEach((b) => {
      const node = byNodeId.get(b.dataset.kmDrill);
      b.addEventListener('click', () => {
        if (node) onStartKnowledgeDrill?.(node);
      });
    });
  }

  draw();
}
