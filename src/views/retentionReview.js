/**
 * Review Center View (P1 Next-Day Retention Review + P2 Mistake-Driven Drills & Weak Knowledge Map).
 */
import { esc } from '../core/escape.js';
import { SUBJECTS, getSubjectMeta } from '../subjects/registry.js';
import { loadUserProfile, getScopedSubjectsForCollege } from '../core/userProfile.js';
import { loadSubjectDB } from '../core/storage.js';
import { loadStudyEvents, loadDailySummaries } from '../core/studyEvents.js';
import { buildRetentionQueue, computeRetentionStats } from '../core/reviewScheduler.js';
import { buildKnowledgeMap, MISTAKE_REASONS, getMistakeReasonMeta } from '../core/mistakeAnalysis.js';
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
    const retStats = computeRetentionStats(events, todayKey, { subjectDBs, excludeSubjectIds });

    // Group pending retention items by subject for seamless launching
    const pendingBySub = new Map();
    for (const item of retQueue.pending) {
      if (!pendingBySub.has(item.subjectId)) pendingBySub.set(item.subjectId, []);
      pendingBySub.get(item.subjectId).push(item);
    }

    // Aggregate mistake reasons across all daily summaries
    const mistakeCounts = {};
    for (const sum of Object.values(loadDailySummaries())) {
      for (const [rid, cnt] of Object.entries(sum.mistakes || {})) {
        mistakeCounts[rid] = (mistakeCounts[rid] || 0) + cnt;
      }
    }
    const topMistakes = Object.entries(mistakeCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([id, count]) => ({ id, count, meta: getMistakeReasonMeta(id) }));

    // Collect available question types for filter
    const allTypes = new Set();
    for (const data of Object.values(subjectDataMap)) {
      for (const q of data?.questions || []) allTypes.add(q.t);
    }

    const knowledgeNodes = buildKnowledgeMap(subjectDataMap, {
      subjectId: subFilter,
      masteryFilter,
      questionType: typeFilter
    });

    const fmtRate = (r, n) => (r !== null ? `${r}% <small class="muted">(${n}题)</small>` : '<span class="muted">暂无数据</span>');

    root.innerHTML = `
      <section class="bookTop">
        <div>
          <span class="pill gold">长期记忆验证 + 错因驱动补弱 + 交互式知识点图谱</span>
          <h1>复习中心 · 闭卷隔日复测与薄弱诊断</h1>
          <p>隔日复测默认隐藏答案、关键词与所属母题标签，真正检验离开提示后是否学会；并与 SRS 到期队列统一去重调度。</p>
        </div>
      </section>

      <section>
        <div class="between" style="margin-bottom:10px">
          <div>
            <h2 style="margin:0">🔒 隔日闭卷复测（今日 ${retStats.todayCompleted} / ${retStats.todayExpected} 题）</h2>
            <small class="muted">优先抽取：昨日答错 → 昨日蒙对 → 昨日看答案/提示 → 昨日新学 → 历史反复出错</small>
          </div>
          ${
            retQueue.pending.length
              ? `<button type="button" class="primary" id="btnStartTopRetention">开始闭卷复测（5~10 分钟）→</button>`
              : `<span class="pill ok">${retQueue.totalDue > 0 ? '✓ 今日闭卷复测已全部完成' : '暂无昨日学习记录待复测'}</span>`
          }
        </div>

        <div class="summaryKpiGrid">
          <div class="summaryKpi"><small>昨日知识保留率</small><strong>${fmtRate(retStats.day1Rate, retStats.day1Sample)}</strong></div>
          <div class="summaryKpi"><small>三日知识保留率</small><strong>${fmtRate(retStats.day3Rate, retStats.day3Sample)}</strong></div>
          <div class="summaryKpi"><small>七日知识保留率</small><strong>${fmtRate(retStats.day7Rate, retStats.day7Sample)}</strong></div>
          <div class="summaryKpi"><small>独立复测正确率</small><strong>${fmtRate(retStats.independentRetentionRate, retStats.independentRetentionSample)}</strong></div>
          <div class="summaryKpi"><small>变式题独立正确率</small><strong>${fmtRate(retStats.variantAccuracyRate, retStats.variantSample)}</strong></div>
        </div>

        ${
          retQueue.pending.length
            ? `<div class="row" style="margin-top:12px">
                ${[...pendingBySub.entries()]
                  .map(([sid, list]) => {
                    const m = getSubjectMeta(sid);
                    return `<button type="button" class="miniBtn" data-ret-sub="${esc(sid)}">🔒 ${esc(
                      m?.shortName || sid
                    )} 闭卷复测（${list.length} 题：${esc(list[0].reason)}等）→</button>`;
                  })
                  .join('')}
              </div>`
            : `<p class="muted" style="margin-top:10px">${
                retQueue.totalDue === 0
                  ? '完成今天的有效练习后，明天首次进入系统将自动生成 5~10 分钟闭卷复测队列。'
                  : '今日所有待复测题目均已验证完成！'
              }</p>`
        }
      </section>

      ${
        topMistakes.length
          ? `<section>
              <h2>🏷️ 错因驱动专项补救</h2>
              <div class="grid">
                ${topMistakes
                  .map(
                    (m) => `
                    <div class="mistakeDriveCard">
                      <div class="between">
                        <b>${esc(m.meta?.label || m.id)}</b>
                        <span class="pill warn">累计 ${m.count} 次</span>
                      </div>
                      <p class="muted" style="margin:6px 0 8px;font-size:14px">${esc(m.meta?.tip || '')}</p>
                      <button type="button" class="miniBtn primary" data-drive-mistake="${esc(m.id)}">${esc(m.meta?.actionLabel || '去补救')} →</button>
                    </div>`
                  )
                  .join('')}
              </div>
            </section>`
          : ''
      }

      <section>
        <div class="between" style="margin-bottom:10px">
          <div>
            <h2 style="margin:0">🗺️ 薄弱知识点图谱（共 ${knowledgeNodes.length} 个真实知识节点）</h2>
            <small class="muted">严格基于真实章节与实证母题统计；点击任意节点即可直接生成专项刷题任务</small>
          </div>
          <div class="row">
            <select id="kmSubFilter" aria-label="按科目筛选">
              <option value="all" ${subFilter === 'all' ? 'selected' : ''}>本院全部科目</option>
              ${scopedSubjects.map((s) => `<option value="${esc(s.id)}" ${subFilter === s.id ? 'selected' : ''}>${esc(s.shortName)}</option>`).join('')}
            </select>
            <select id="kmMasteryFilter" aria-label="按掌握程度筛选">
              <option value="all" ${masteryFilter === 'all' ? 'selected' : ''}>全部掌握度</option>
              <option value="weak" ${masteryFilter === 'weak' ? 'selected' : ''}>薄弱优先</option>
              <option value="learning" ${masteryFilter === 'learning' ? 'selected' : ''}>学习中</option>
              <option value="mastered" ${masteryFilter === 'mastered' ? 'selected' : ''}>已掌握</option>
              <option value="unseen" ${masteryFilter === 'unseen' ? 'selected' : ''}>未学习</option>
            </select>
            <select id="kmTypeFilter" aria-label="按题型筛选">
              <option value="all" ${typeFilter === 'all' ? 'selected' : ''}>全部题型</option>
              ${[...allTypes].map((t) => `<option value="${esc(t)}" ${typeFilter === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="grid">
          ${
            knowledgeNodes.length
              ? knowledgeNodes
                  .map((n) => {
                    const statusCls = n.status === 'weak' ? 'warn' : n.status === 'mastered' ? 'ok' : n.status === 'learning' ? 'blue' : '';
                    const statusLabel = { weak: '薄弱', mastered: '已掌握', learning: '巩固中', unseen: '未学习' }[n.status];
                    const nextDueText = n.nextDue ? getLocalDateKey(n.nextDue) : '暂未排期';
                    const lastText = n.lastAt ? getLocalDateKey(n.lastAt) : '尚未练习';
                    return `
                      <article class="kmCard ${n.status === 'weak' ? 'weakHighlight' : ''}">
                        <div class="between">
                          <div class="row">
                            <span class="pill">${esc(n.subjectName)}</span>
                            <span class="pill ${statusCls}">${statusLabel} · ${n.masteryPct}%</span>
                            ${n.kind === 'motif' ? '<span class="pill gold">母题</span>' : ''}
                            ${n.kind === 'untagged' ? '<span class="pill warn">未精确归类</span>' : ''}
                          </div>
                          <small>${n.questionCount} 题</small>
                        </div>
                        <h3 style="margin:6px 0 4px">${esc(n.code)} · ${esc(n.title)}</h3>
                        <div class="bar" style="margin:4px 0 8px"><div style="width:${n.masteryPct}%"></div></div>
                        <div class="kmMetaGrid">
                          <span>独立正确率：<b>${n.accuracy !== null ? `${n.accuracy}%` : '—'}</b></span>
                          <span>错误次数：<b>${n.errorCount}</b></span>
                          <span>常见错因：<b>${esc(n.topReason?.label || '暂无')}</b></span>
                          <span>最近练习：<b>${esc(lastText)}</b></span>
                          <span>预计复习：<b>${n.estReviewMinutes ? `${n.estReviewMinutes}分` : '—'}</b></span>
                          <span>推荐复测：<b>${esc(nextDueText)}</b></span>
                        </div>
                        <div class="row" style="margin-top:8px">
                          <button type="button" class="primary miniBtn" data-km-drill="${esc(n.id)}">生成专项训练 (${n.drillQueueIds.length} 题) →</button>
                        </div>
                      </article>`;
                  })
                  .join('')
              : '<p class="muted">当前筛选条件下暂无知识点记录。</p>'
          }
        </div>
      </section>
    `;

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
        let targetSid = SUBJECTS[0].id;
        let matchedIds = [];
        for (const s of SUBJECTS) {
          const db = loadSubjectDB(s.id);
          const idsForReason = Object.entries(db.mistakes || {})
            .filter(([, m]) => m?.reason === rid)
            .map(([id]) => id);
          if (idsForReason.length > matchedIds.length) {
            matchedIds = idsForReason;
            targetSid = s.id;
          }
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
    });
    root.querySelector('#kmMasteryFilter')?.addEventListener('change', (e) => {
      masteryFilter = e.target.value;
      draw();
    });
    root.querySelector('#kmTypeFilter')?.addEventListener('change', (e) => {
      typeFilter = e.target.value;
      draw();
    });
    root.querySelectorAll('[data-km-drill]').forEach((b) => {
      const node = knowledgeNodes.find((x) => x.id === b.dataset.kmDrill);
      b.addEventListener('click', () => {
        if (node) onStartKnowledgeDrill?.(node);
      });
    });
  }

  draw();
}
