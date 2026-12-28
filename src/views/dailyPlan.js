/**
 * Smart Study Plan Configuration & Tomorrow Plan Preview (P1 #1 & #3).
 */
import { esc } from '../core/render.js';
import { COLLEGES, SUBJECTS, getSubjectsByCollege } from '../subjects/registry.js';
import { loadUserProfile, getScopedSubjectsForCollege, getPlanScopeId } from '../core/userProfile.js';
import { getExamDate, setExamDate, daysUntil } from '../core/storage.js';
import { formatExamCountdown } from '../core/dateUtils.js';
import {
  TIME_BUDGET_PRESETS,
  loadPlannerConfig,
  savePlannerConfig,
  getOrCreateTodayPlan,
  previewTomorrowPlan,
  reconcileExamDateAcrossSavedPlans
} from '../core/studyPlanner.js';

export function renderDailyPlanEditor(root, { college = null, profile = loadUserProfile(), subjectDataMap = {}, initialTab = 'config', onBack, onPlanUpdated, onNotify }) {
  let tab = initialTab === 'tomorrow' ? 'tomorrow' : 'config';
  let cfg = loadPlannerConfig();
  const scopeId = getPlanScopeId(college?.id || null, profile);
  const visibleColleges = college ? [college] : COLLEGES;
  const scopedSubjects = college ? getScopedSubjectsForCollege(college.id, profile) : SUBJECTS;

  function draw() {
    const tmrPlan = tab === 'tomorrow' ? previewTomorrowPlan({ subjectDataMap, scopeId }) : null;

    root.innerHTML = `
      <section>
        <div class="between">
          <div>
            <button type="button" class="miniBtn" id="btnPlanBack">‹ 返回今日学习</button>
            <h1 style="margin:8px 0 4px">智能学习计划配置与明日预览</h1>
            <small class="muted">设置每日可用时间、各科考期、目标分数与薄弱章节，系统会按实际题型耗时动态分配学习任务。</small>
          </div>
          <div class="segTabs">
            <button type="button" class="${tab === 'config' ? 'on' : ''}" data-plan-tab="config">⚙ 计划配置</button>
            <button type="button" class="${tab === 'tomorrow' ? 'on' : ''}" data-plan-tab="tomorrow">📅 明日计划预览</button>
          </div>
        </div>
      </section>

      ${
        tab === 'config'
          ? `
            <section>
              <h2>① 每日学习时间预算</h2>
              <div class="presetGrid">
                ${TIME_BUDGET_PRESETS.map(
                  (p) => `
                  <button type="button" class="presetChip ${cfg.dailyMinutes === p.minutes ? 'on' : ''}" data-budget-min="${p.minutes}">
                    <b>${esc(p.label)}</b>
                    <small>${esc(p.desc)}</small>
                  </button>`
                ).join('')}
              </div>
              <div class="row" style="margin-top:12px">
                <label class="inlineLabel">
                  <span>自定义每日分钟数：</span>
                  <input type="number" id="customBudgetMin" min="5" max="360" value="${cfg.dailyMinutes}" style="width:100px">
                  <span>分钟</span>
                </label>
              </div>
            </section>

            <section>
              <div class="between" style="margin-bottom:10px;flex-wrap:wrap;gap:8px">
                <h2 style="margin:0">② 参与计划的科目、考试日期与薄弱章节（${college ? esc(college.name) : '大二上'}）</h2>
                <div class="row">
                  ${
                    college?.majors?.length
                      ? `<button type="button" class="miniBtn" data-only-preset="college-general">仅选 通用课</button>
                         <button type="button" class="miniBtn" data-only-preset="college-all">全选本院</button>`
                      : `<button type="button" class="miniBtn" data-only-preset="college-all">全选本院</button>`
                  }
                </div>
              </div>
              ${visibleColleges.map((col) => {
                const colSubs = scopedSubjects.filter((s) => s.collegeId === col.id);
                if (!colSubs.length) return '';
                return `
                  <div class="dashCollegeGroup">
                    <div class="dashCollegeTitle">
                      <span class="courseCollegePill" style="--col-bg:${col.theme.brandSoft};--col-fg:${col.theme.brandDark};--col-bd:${col.theme.brandBorder}">${esc(col.badge)}</span>
                      <strong>${esc(col.name)}</strong>
                      <span class="courseGradePill">大二上</span>
                      <small class="muted">（${colSubs.length} 科）</small>
                    </div>
                    <div class="grid">
                      ${colSubs
                        .map((s) => {
                          const sc = cfg.subjects[s.id];
                          const examDate = getExamDate(s.id);
                          const days = daysUntil(examDate);
                          const chapters = subjectDataMap[s.id]?.chapters || [];
                          return `
                            <article class="planSubCfgCard">
                              <div class="between">
                                <div class="row" style="gap:6px">
                                  <span class="courseBadge sm" style="background:${s.theme.brand}">${esc(s.badge)}</span>
                                  <b>${esc(s.name)}</b>
                                  ${
                                    s.majorLabel
                                      ? `<span class="courseMajorPill ${s.majorId === 'general' ? 'isGeneral' : ''}">${esc(
                                          s.majorLabel
                                        )}</span>`
                                      : ''
                                  }
                                </div>
                                <span class="pill ${days !== null && days >= 0 && days <= 3 ? 'warn' : 'blue'}">${esc(formatExamCountdown(days))}</span>
                              </div>

                              <div class="row" style="margin-top:10px">
                                <label class="inlineCheck"><input type="checkbox" data-sub-enable="${esc(s.id)}" ${sc.enabled ? 'checked' : ''}> 参与计划</label>
                                <label class="inlineCheck"><input type="checkbox" data-sub-pause="${esc(s.id)}" ${sc.paused ? 'checked' : ''}> 暂停自动安排</label>
                              </div>

                              <div class="planCfgRow">
                                <label>考试日期
                                  <input type="date" data-sub-date="${esc(s.id)}" value="${esc(examDate)}">
                                </label>
                                <label>目标成绩
                                  <input type="number" min="60" max="100" data-sub-target="${esc(s.id)}" value="${sc.targetScore}">
                                </label>
                                <label>重要程度 (1-5)
                                  <select data-sub-imp="${esc(s.id)}">
                                    ${[1, 2, 3, 4, 5]
                                      .map((v) => `<option value="${v}" ${sc.importance === v ? 'selected' : ''}>${'★'.repeat(v)} (${v})</option>`)
                                      .join('')}
                                  </select>
                                </label>
                              </div>

                              ${
                                chapters.length
                                  ? `<div style="margin-top:8px">
                                      <small class="muted">标记薄弱章节（排程时优先推进）：</small>
                                      <div class="mistakeChipRow" style="margin-top:4px">
                                        ${chapters
                                          .map(
                                            (c) =>
                                              `<button type="button" class="miniBtn ${
                                                (sc.weakChapters || []).includes(c.ch) ? 'on' : ''
                                              }" data-weak-toggle="${esc(s.id)}:${c.ch}">${esc(c.code)}</button>`
                                          )
                                          .join('')}
                                      </div>
                                    </div>`
                                  : ''
                              }
                            </article>`;
                        })
                        .join('')}
                    </div>
                  </div>
                `;
              }).join('')}

              <div class="row" style="justify-content:flex-end;margin-top:16px">
                <button type="button" id="btnSaveOnly">仅保存配置</button>
                <button type="button" class="primary" id="btnSaveAndRegen">保存并重新生成今日计划 →</button>
              </div>
            </section>
          `
          : `
            <section>
              <div class="between">
                <div>
                  <h2>📅 明日计划预览（${esc(tmrPlan.dateKey)}）</h2>
                  <small class="muted">预算 ${tmrPlan.budgetMinutes} 分钟 · 预计总耗时 ${tmrPlan.totalEstMinutes} 分钟 · 含已改期任务与预计到期复习</small>
                </div>
                <button type="button" class="miniBtn" data-plan-tab="config">修改预算配置</button>
              </div>
              ${
                tmrPlan.tasks.length
                  ? `<div class="planTaskList" style="margin-top:12px">
                      ${tmrPlan.tasks
                        .map(
                          (t) => `
                          <article class="planTaskCard">
                            <div class="between">
                              <div class="row">
                                <span class="pill blue">${esc(t.stageLabel)}</span>
                                <b>${esc(t.title)}</b>
                              </div>
                              <span class="pill">约 ${t.estMinutes} 分钟</span>
                            </div>
                            <div class="planTaskReason">💡 ${esc(t.reason)}</div>
                          </article>`
                        )
                        .join('')}
                    </div>`
                  : `<p class="muted">${esc(tmrPlan.noWorkReason || '明日暂无待安排任务。')}</p>`
              }
            </section>
          `
      }
    `;

    root.querySelector('#btnPlanBack')?.addEventListener('click', () => onBack?.());
    root.querySelectorAll('[data-plan-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        tab = b.dataset.planTab;
        draw();
      });
    });
    root.querySelectorAll('[data-budget-min]').forEach((b) => {
      b.addEventListener('click', () => {
        cfg.dailyMinutes = Number(b.dataset.budgetMin);
        draw();
      });
    });
    root.querySelector('#customBudgetMin')?.addEventListener('input', (e) => {
      cfg.dailyMinutes = Math.max(5, Math.min(360, Number(e.target.value) || 45));
    });
    root.querySelectorAll('[data-only-preset]').forEach((b) => {
      b.addEventListener('click', () => {
        const preset = b.dataset.onlyPreset;
        for (const s of scopedSubjects) {
          if (preset === 'college-general') cfg.subjects[s.id].enabled = s.majorId === 'general';
          else cfg.subjects[s.id].enabled = true;
        }
        draw();
      });
    });
    root.querySelectorAll('[data-sub-enable]').forEach((inp) => {
      inp.addEventListener('change', () => {
        cfg.subjects[inp.dataset.subEnable].enabled = inp.checked;
      });
    });
    root.querySelectorAll('[data-sub-pause]').forEach((inp) => {
      inp.addEventListener('change', () => {
        cfg.subjects[inp.dataset.subPause].paused = inp.checked;
      });
    });
    root.querySelectorAll('[data-sub-date]').forEach((inp) => {
      inp.addEventListener('change', () => {
        setExamDate(inp.dataset.subDate, inp.value);
        reconcileExamDateAcrossSavedPlans(inp.dataset.subDate);
        draw();
      });
    });
    root.querySelectorAll('[data-sub-target]').forEach((inp) => {
      inp.addEventListener('input', () => {
        cfg.subjects[inp.dataset.subTarget].targetScore = Math.max(60, Math.min(100, Number(inp.value) || 85));
      });
    });
    root.querySelectorAll('[data-sub-imp]').forEach((sel) => {
      sel.addEventListener('change', () => {
        cfg.subjects[sel.dataset.subImp].importance = Number(sel.value) || 3;
      });
    });
    root.querySelectorAll('[data-weak-toggle]').forEach((b) => {
      b.addEventListener('click', () => {
        const [sid, chStr] = b.dataset.weakToggle.split(':');
        const ch = Number(chStr);
        const list = cfg.subjects[sid].weakChapters || [];
        const idx = list.indexOf(ch);
        if (idx >= 0) list.splice(idx, 1);
        else list.push(ch);
        cfg.subjects[sid].weakChapters = list;
        draw();
      });
    });
    root.querySelector('#btnSaveOnly')?.addEventListener('click', () => {
      savePlannerConfig(cfg);
      onNotify?.('学习计划配置已保存（将在明日或重新生成时生效）');
      onBack?.();
    });
    root.querySelector('#btnSaveAndRegen')?.addEventListener('click', () => {
      savePlannerConfig(cfg);
      getOrCreateTodayPlan({ subjectDataMap, forceRegenerate: true, scopeId });
      onNotify?.('已根据最新配置重新生成今日固定计划');
      onPlanUpdated?.();
    });
  }

  draw();
}
