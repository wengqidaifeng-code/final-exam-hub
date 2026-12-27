import { esc, renderRich } from '../../core/render.js';
import { isSubjective } from '../../core/judge.js';
import { getExamDate, setExamDate, loadHubMeta } from '../../core/storage.js';
import { reconcileExamDateAcrossSavedPlans } from '../../core/studyPlanner.js';
import {
  TARGET_TIERS,
  BASELINE_LEVELS,
  defaultSprintConfig,
  formatCountdown,
  formatShortDateTime,
  parseLocalDateTime,
  buildSubjectDiagnostics,
  buildRoiTiers,
  generateSprintAdvice,
  generateSprintPlan,
  createBlankSprintPlan,
  normalizeSprintPlan,
  computeSprintProgress,
  toggleSprintItem,
  resetSprintProgress,
  addSprintPhase,
  updateSprintPhase,
  deleteSprintPhase,
  addSprintItem,
  updateSprintItem,
  deleteSprintItem,
  moveSprintItem,
  appendSuggestedTaskToPlan,
  addNoteListItem,
  deleteNoteListItem
} from '../../core/sprintPlanner.js';

function buildLinkFromAction(actionVal, chapters) {
  if (!actionVal || actionVal === 'none') return [];
  if (actionVal === 'wrong') return [{ label: '打开错题本', kind: 'practice-wrong' }];
  if (actionVal === 'objective') return [{ label: '刷客观题', kind: 'practice-objective' }];
  if (actionVal === 'cards') return [{ label: '背速记闪卡', kind: 'tab', tab: 'cards' }];
  if (actionVal === 'exams') return [{ label: '去仿真模考', kind: 'tab', tab: 'exams' }];
  if (actionVal === 'examples') return [{ label: '看高频母题', kind: 'tab', tab: 'examples' }];
  if (actionVal === 'subjective') return [{ label: '练大题拆解', kind: 'tab', tab: 'subjective' }];
  if (actionVal === 'cheatsheet') return [{ label: '打开速查表', kind: 'cheatsheet' }];
  if (actionVal.startsWith('ch-prac:')) {
    const ch = Number(actionVal.slice(8));
    const c = chapters.find((x) => x.ch === ch);
    return [{ label: `刷${c?.code || `第${ch + 1}章`}`, kind: 'chapter-practice', ch }];
  }
  if (actionVal.startsWith('ch-read:')) {
    const ch = Number(actionVal.slice(8));
    const c = chapters.find((x) => x.ch === ch);
    return [{ label: `看${c?.code || `第${ch + 1}章`}`, kind: 'chapter-read', ch }];
  }
  return [];
}

function inferActionValue(links = []) {
  const first = links[0];
  if (!first) return 'none';
  if (first.kind === 'practice-wrong') return 'wrong';
  if (first.kind === 'practice-objective') return 'objective';
  if (first.kind === 'cheatsheet') return 'cheatsheet';
  if (first.kind === 'chapter-practice' && first.ch != null) return `ch-prac:${first.ch}`;
  if (first.kind === 'chapter-read' && first.ch != null) return `ch-read:${first.ch}`;
  if (first.kind === 'tab' && ['cards', 'exams', 'examples', 'subjective'].includes(first.tab)) return first.tab;
  return 'none';
}

function renderActionSelectOptions(chapters, selected = 'none') {
  const opts = [
    ['none', '不绑定快捷跳转'],
    ['objective', '⚡ 刷客观题（单选/判断/填空）'],
    ['wrong', '🎯 刷错题本'],
    ['cards', '⚡ 背速记闪卡'],
    ['examples', '⭐ 看高频母题'],
    ['subjective', '📝 练大题拆解'],
    ['exams', '⏱️ 去仿真模考'],
    ['cheatsheet', '📐 打开考场速查表'],
    ...chapters.map((c) => [`ch-prac:${c.ch}`, `🔥 刷 ${c.code}《${c.title}》`]),
    ...chapters.map((c) => [`ch-read:${c.ch}`, `📖 看 ${c.code}《${c.title}》要点`])
  ];
  return opts
    .map(([v, label]) => `<option value="${esc(v)}" ${v === selected ? 'selected' : ''}>${esc(label)}</option>`)
    .join('');
}

function executeSprintLink(ctx, link) {
  if (!link) return;
  const { Q, byCh, ids, mastered, wrong, start, go, chState, subState, openCheatsheet, openCramPrint, onNotify } = ctx;
  if (link.kind === 'tab' && link.tab) {
    go(link.tab);
    return;
  }
  if (link.kind === 'cheatsheet') {
    openCheatsheet();
    return;
  }
  if (link.kind === 'cram-print') {
    openCramPrint();
    return;
  }
  if (link.kind === 'chapter-read' && link.ch != null) {
    chState.ch = Number(link.ch);
    go('chapters');
    return;
  }
  if (link.kind === 'subjective-chapter' && link.ch != null) {
    subState.ch = Number(link.ch);
    go('subjective');
    return;
  }
  if (link.kind === 'chapter-practice' && link.ch != null) {
    const chQs = byCh(Number(link.ch));
    const unmastered = chQs.filter((q) => !mastered(q));
    const queue = ids(unmastered.length ? unmastered : chQs);
    if (!queue.length) {
      onNotify('该章节暂无可刷题目');
      return;
    }
    start(queue, 0, { taskTitle: `冲刺专项：${link.label}` });
    return;
  }
  if (link.kind === 'practice-objective') {
    const objQs = Q.filter((q) => !isSubjective(q));
    const unmastered = objQs.filter((q) => !mastered(q));
    const queue = ids(unmastered.length ? unmastered : objQs);
    if (!queue.length) {
      onNotify('本课暂无客观题');
      return;
    }
    start(queue, 0, { taskTitle: '冲刺专项：高频客观题保底' });
    return;
  }
  if (link.kind === 'practice-wrong') {
    const wrongQs = Q.filter(wrong);
    if (!wrongQs.length) {
      onNotify('太棒了！当前没有待巩固错题，已为你打开错题收藏页');
      go('errors');
      return;
    }
    start(ids(wrongQs), 0, { taskTitle: '冲刺专项：错题本清零' });
  }
}

function linkIcon(kind) {
  if (kind === 'chapter-read') return '📖';
  if (kind === 'chapter-practice' || kind === 'practice-objective') return '⚡';
  if (kind === 'subjective-chapter') return '📝';
  if (kind === 'practice-wrong') return '🎯';
  if (kind === 'cheatsheet') return '📐';
  if (kind === 'cram-print') return '🖨️';
  return '→';
}

export function renderSprintPlanView(ctx) {
  const {
    root,
    meta,
    data,
    CHAPTERS,
    getDb,
    save,
    view,
    setSprintTimer,
    sprintState,
    onNotify
  } = ctx;

  const db = getDb();
  let plan = normalizeSprintPlan(db.sprintPlan);
  const existingExamDate = getExamDate(meta.id);
  const hubDateMeta = loadHubMeta().examDateMeta?.[meta.id] || null;

  // Auto-create an initial smart-suggested sprint plan on first open (student can customize freely)
  if (!plan) {
    const initCfg = defaultSprintConfig({ examDate: existingExamDate });
    plan = generateSprintPlan({
      subjectMeta: meta,
      subjectData: data,
      subjectDb: db,
      config: initCfg
    });
    db.sprintPlan = plan;
    save();
  } else {
    // Reconcile sprint plan exam date with the single authoritative global exam date store
    const planDatePart = String(plan.config.examDateTime || '').slice(0, 10);
    const planTimePart = String(plan.config.examDateTime || '').slice(11, 16) || '14:00';
    if (existingExamDate && (existingExamDate !== planDatePart || plan.config.examDateIsDefault)) {
      plan = {
        ...plan,
        config: {
          ...plan.config,
          examDateTime: `${existingExamDate}T${planTimePart}`,
          examDateIsDefault: false,
          examDateUpdatedAt: Math.max(Number(hubDateMeta?.updatedAt) || 0, Number(plan.config.examDateUpdatedAt) || 0, Date.now())
        }
      };
      db.sprintPlan = plan;
      save();
    } else if (!existingExamDate && hubDateMeta && hubDateMeta.val === '' && (hubDateMeta.updatedAt || 0) > (plan.config.examDateUpdatedAt || 0)) {
      const defCfg = defaultSprintConfig({ examDate: '' });
      plan = {
        ...plan,
        config: {
          ...plan.config,
          examDateTime: defCfg.examDateTime,
          examDateIsDefault: true,
          examDateUpdatedAt: hubDateMeta.updatedAt
        }
      };
      db.sprintPlan = plan;
      save();
    }
  }

  const persistPlan = (nextPlan) => {
    plan = nextPlan;
    db.sprintPlan = nextPlan;
    save();
    renderSprintPlanView(ctx);
  };

  const diagnostics = buildSubjectDiagnostics({
    subjectMeta: meta,
    subjectData: data,
    subjectDb: db
  });
  const cfg = plan.config;
  const tierMeta = TARGET_TIERS[cfg.targetTier] || TARGET_TIERS.solid75;
  const roiRows = buildRoiTiers({ diagnostics, config: cfg });
  const advice = generateSprintAdvice({ diagnostics, config: cfg });
  const progress = computeSprintProgress(plan);
  const countdown = formatCountdown(cfg.examDateTime);
  const examMs = parseLocalDateTime(cfg.examDateTime);
  const examLabel = examMs ? formatShortDateTime(examMs) : '未设定';

  const ui = sprintState;
  const showConfig = Boolean(ui.showConfig);
  const editMode = Boolean(ui.editMode);
  const addingPhase = Boolean(ui.addingPhase);
  const addingItemPhaseId = ui.addingItemPhaseId || null;
  const editingItemKey = ui.editingItemKey || null; // `${phaseId}::${itemId}`
  const editingPhaseId = ui.editingPhaseId || null;
  const addingNoteField = ui.addingNoteField || null; // 'survivalItems' | 'skipItems'

  const draftFocus = new Set(Array.isArray(ui.draftFocus) ? ui.draftFocus : cfg.focusChapters || []);

  view(`
    <section class="sprintHeroCard">
      <div class="sprintHeroHead">
        <div class="sprintHeroTitleWrap">
          <div class="row" style="margin-bottom:6px">
            <span class="pill blue">${plan.mode === 'custom' ? '✏️ 自定义冲刺计划' : '✨ 智能推荐冲刺计划'}</span>
            <span class="pill gold">${esc(tierMeta.badge)}</span>
            <span class="pill ${advice.urgencyLevel === 'critical' ? 'warn' : advice.urgencyLevel === 'urgent' ? 'gold' : 'ok'}">${esc(advice.urgencyLabel)}</span>
          </div>
          <h1 class="sprintMainTitle">🚀 ${esc(cfg.title || `${meta.name}考前冲刺规划`)}</h1>
          <p class="sprintStrategyLine"><b>目标策略：</b>${esc(cfg.strategyNote || tierMeta.strategy)}</p>
        </div>

        <div class="sprintCountdownBox ${countdown.expired ? 'expired' : ''}">
          <div class="sprintCdLabel">距离开考（${esc(examLabel)}${cfg.examDateIsDefault ? ' · 默认示例' : ''}）</div>
          <div class="sprintCdValue" id="sprintCountdownClock">${esc(countdown.text)}</div>
          <small class="muted">${
            cfg.examDateIsDefault
              ? '尚未确认考期（可在下方或课程目录设定）· '
              : ''
          }全库已掌握 ${diagnostics.totalMastered}/${diagnostics.totalQ} 题（${diagnostics.masteryPct}%）</small>
        </div>
      </div>

      <div class="sprintProgressRow">
        <div class="sprintProgressMeta">
          <span>📋 冲刺打卡进度：<b>${progress.done} / ${progress.total} 项（${progress.pct}%）</b></span>
          <div class="row">
            <button type="button" class="miniBtn ${showConfig ? 'on' : 'primary'}" id="btnToggleSprintConfig">⚙️ ${
              showConfig ? '收起制定面板' : '制定 / 调整计划'
            }</button>
            <button type="button" class="miniBtn ${editMode ? 'on' : ''}" id="btnToggleSprintEdit">✏️ ${
              editMode ? '完成编辑' : '编辑清单'
            }</button>
            <button type="button" class="miniBtn" id="btnResetSprintChecks">↺ 重置打卡</button>
            <button type="button" class="miniBtn noPrint" id="btnPrintSprint">🖨️ 打印 / PDF</button>
          </div>
        </div>
        <div class="sprintBar"><div style="width:${progress.pct}%"></div></div>
      </div>
    </section>

    ${
      showConfig
        ? `
      <section class="sprintBuilderCard noPrint">
        <div class="between" style="margin-bottom:12px">
          <div>
            <h2 style="margin:0 0 2px">⚙️ 学生自主制定冲刺参数</h2>
            <small class="muted">设置你的开考时间、每日可用时长、目标分数和重点章节——可「按参数智能生成建议」，也可「从空白完全自己写」</small>
          </div>
          <button type="button" class="miniBtn" id="btnCloseConfig">收起</button>
        </div>

        <div class="sprintFormGrid">
          <label class="sprintField">
            <span>计划标题</span>
            <input type="text" id="spCfgTitle" value="${esc(cfg.title)}" placeholder="如：44小时考前冲刺规划" />
          </label>
          <label class="sprintField">
            <span>开考日期与时间（${
              cfg.examDateIsDefault
                ? '默认示例日期，修改后同步全局倒计时'
                : '仅修改时间时同步更新课程倒计时'
            }）</span>
            <input type="datetime-local" id="spCfgExam" value="${esc(cfg.examDateTime)}" />
          </label>
          <label class="sprintField">
            <span>开始冲刺时间</span>
            <input type="datetime-local" id="spCfgStart" value="${esc(cfg.startDateTime)}" />
          </label>
          <label class="sprintField">
            <span>每天可用复习时长（小时）</span>
            <div class="row">
              <input type="number" id="spCfgHours" min="1" max="16" step="0.5" value="${esc(cfg.dailyHours)}" style="width:92px" />
              ${[3, 5, 7, 10]
                .map(
                  (h) =>
                    `<button type="button" class="miniBtn ${Number(cfg.dailyHours) === h ? 'on' : ''}" data-quick-hours="${h}">${h}h</button>`
                )
                .join('')}
            </div>
          </label>
          <label class="sprintField">
            <span>目标分数档位</span>
            <select id="spCfgTier">
              ${Object.values(TARGET_TIERS)
                .map(
                  (t) =>
                    `<option value="${t.id}" ${cfg.targetTier === t.id ? 'selected' : ''}>${esc(t.label)}</option>`
                )
                .join('')}
            </select>
          </label>
          <label class="sprintField">
            <span>当前掌握基础自评</span>
            <select id="spCfgBaseline">
              ${Object.values(BASELINE_LEVELS)
                .map(
                  (b) =>
                    `<option value="${b.id}" ${cfg.baseline === b.id ? 'selected' : ''}>${esc(b.label)}</option>`
                )
                .join('')}
            </select>
          </label>
          <label class="sprintField wide">
            <span>一句话目标策略（可自定义）</span>
            <input type="text" id="spCfgStrategy" value="${esc(cfg.strategyNote)}" placeholder="如：先稳 60 分不挂科，再攻大题冲 85+" />
          </label>
        </div>

        ${
          CHAPTERS.length
            ? `
          <div class="sprintFocusWrap">
            <div class="sprintFieldLabel">想优先主攻的章节（可选，不选则系统按薄弱度与顺序自动排布）：</div>
            <div class="row" style="margin-top:6px">
              ${CHAPTERS.map((c) => {
                const st = diagnostics.chapterStats.find((x) => x.ch === c.ch);
                const on = draftFocus.has(c.ch);
                return `<button type="button" class="miniBtn ${on ? 'on' : ''}" data-focus-ch="${c.ch}">${esc(c.code)} ${esc(
                  c.title.slice(0, 10)
                )}${st && st.unmastered ? ` (剩${st.unmastered})` : ''}</button>`;
              }).join('')}
            </div>
          </div>`
            : ''
        }

        <div class="row" style="margin-top:14px">
          <button type="button" class="primary" id="btnRegenerateSprint">✨ 按参数智能生成推荐规划</button>
          <button type="button" id="btnSaveConfigOnly">💾 仅保存参数（保留我现有的清单）</button>
          <button type="button" id="btnStartBlankSprint">📝 从空白自定义开始</button>
        </div>
      </section>
    `
        : ''
    }

    <section class="sprintAdviceCard">
      <div class="between" style="margin-bottom:10px">
        <div class="row">
          <span class="pill blue">💡 智能冲刺建议</span>
          <h2 style="margin:0;font-size:18px">根据你的实时进度与倒计时给出的行动建议</h2>
        </div>
        <small class="muted">有效可学时间约 ${advice.effectiveHours} 小时 · 随时可一键加入你的清单</small>
      </div>
      <p class="sprintAdviceHeadline">${esc(advice.headline)}</p>
      <div class="sprintAdviceGrid">
        ${advice.tips
          .map(
            (tip, idx) => `
          <article class="sprintTipItem tone-${esc(tip.tone)}">
            <div class="between" style="margin-bottom:4px">
              <span class="pill ${esc(tip.tone)}">${esc(tip.badge)}</span>
              <button type="button" class="miniBtn" data-add-advice="${idx}">+ 加入清单</button>
            </div>
            <strong>${esc(tip.title)}</strong>
            <p>${esc(tip.reason)}</p>
          </article>`
          )
          .join('')}
      </div>
    </section>

    <section class="sprintRoiCard">
      <div class="between" style="margin-bottom:12px">
        <div class="row">
          <span class="pill blue">ROI 优先级</span>
          <h2 style="margin:0">按「分值性价比」倒排复习顺序</h2>
        </div>
        <span class="pill ok">${esc(tierMeta.badge)}</span>
      </div>
      <div class="sprintTableWrap">
        <table class="sprintRoiTable">
          <thead>
            <tr>
              <th style="width:150px">优先级梯队</th>
              <th style="width:240px">核心板块</th>
              <th style="width:180px">卷面权重与进度</th>
              <th>为什么先看它（复习策略）</th>
            </tr>
          </thead>
          <tbody>
            ${roiRows
              .map(
                (r, idx) => `
              <tr>
                <td>
                  <div class="roiTierTag tone-${esc(r.tone)}">${esc(r.tierBadge)}</div>
                  <small class="muted">（${esc(r.tierSub)}）</small>
                </td>
                <td><b>${esc(r.module)}</b></td>
                <td>
                  <div><b>${esc(r.weightText)}</b></div>
                  <small class="muted">${esc(r.progressText)}</small>
                </td>
                <td>
                  <div>${esc(r.why)}</div>
                  ${
                    r.link
                      ? `<button type="button" class="sprintJumpPill" style="margin-top:6px" data-roi-jump="${idx}">${linkIcon(
                          r.link.kind
                        )} ${esc(r.link.label)}</button>`
                      : ''
                  }
                </td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </section>

    <section class="sprintChecklistCard">
      <div class="between" style="margin-bottom:14px">
        <div class="row">
          <span class="pill blue">分阶段打卡</span>
          <h2 style="margin:0">${esc(meta.shortName || meta.name)} 冲刺执行清单</h2>
        </div>
        <div class="row">
          <button type="button" class="miniBtn primary noPrint" id="btnShowAddPhase">+ 添加阶段</button>
          <span class="pill ok">自动保存进度</span>
        </div>
      </div>

      ${
        addingPhase
          ? `
        <div class="sprintInlineForm noPrint" id="addPhaseForm">
          <div class="sprintInlineRow">
            <input type="text" id="newPhaseBadge" placeholder="阶段标号（如：阶段三）" value="阶段${plan.phases.length + 1}" style="width:140px" />
            <input type="text" id="newPhaseTitle" placeholder="时段与名称（如：明早 08:30–12:00 · 重点章攻坚）" style="flex:1;min-width:220px" />
          </div>
          <div class="sprintInlineRow">
            <input type="text" id="newPhaseGoal" placeholder="本阶段目标（可选，如：拿下第3、4章客观题与核心大题）" style="flex:1" />
            <button type="button" class="primary miniBtn" id="btnConfirmAddPhase">保存阶段</button>
            <button type="button" class="miniBtn" id="btnCancelAddPhase">取消</button>
          </div>
        </div>`
          : ''
      }

      ${
        plan.phases.length === 0
          ? `<div class="sprintEmpty">还没有任何阶段任务，点击上方「+ 添加阶段」开始制定，或点「⚙️ 制定 / 调整计划」一键生成推荐方案。</div>`
          : plan.phases
              .map((phase) => {
                const isEditingPhase = editingPhaseId === phase.id;
                const phaseDone = phase.items.filter((it) => it.done).length;
                return `
              <div class="sprintPhaseBlock" data-phase-id="${esc(phase.id)}">
                <div class="sprintPhaseHeader">
                  ${
                    isEditingPhase
                      ? `
                    <div class="sprintInlineRow" style="width:100%">
                      <input type="text" data-ep-badge value="${esc(phase.badge)}" style="width:105px" />
                      <input type="text" data-ep-title value="${esc(phase.title)}" style="flex:1;min-width:180px" />
                      <input type="text" data-ep-goal value="${esc(phase.goal)}" placeholder="阶段目标" style="flex:1;min-width:180px" />
                      <button type="button" class="primary miniBtn" data-save-phase="${esc(phase.id)}">保存</button>
                      <button type="button" class="miniBtn" data-cancel-phase>取消</button>
                    </div>`
                      : `
                    <div class="row">
                      <span class="sprintPhaseDot">📌</span>
                      <strong class="sprintPhaseTitle">${esc(phase.badge)} · ${esc(phase.title)}</strong>
                      <span class="pill" style="font-size:12px">${phaseDone}/${phase.items.length}</span>
                    </div>
                    <div class="row">
                      ${phase.goal ? `<small class="sprintPhaseGoal">${esc(phase.goal)}</small>` : ''}
                      <button type="button" class="sprintMicroBtn noPrint" data-add-item-phase="${esc(phase.id)}" title="在本阶段添加任务">+ 任务</button>
                      ${
                        editMode
                          ? `
                        <button type="button" class="sprintMicroBtn noPrint" data-edit-phase="${esc(phase.id)}">✎</button>
                        <button type="button" class="sprintMicroBtn danger noPrint" data-del-phase="${esc(phase.id)}">✕</button>`
                          : ''
                      }
                    </div>`
                  }
                </div>

                <div class="sprintTaskList">
                  ${
                    phase.items.length === 0
                      ? `<div class="sprintTaskEmpty">本阶段还没有任务，点右上角「+ 任务」添加你的计划。</div>`
                      : phase.items
                          .map((it, idx) => {
                            const itemKey = `${phase.id}::${it.id}`;
                            const isEditing = editingItemKey === itemKey;
                            if (isEditing) {
                              return `
                              <div class="sprintInlineForm noPrint" data-edit-item-form="${esc(itemKey)}">
                                <div class="sprintInlineRow">
                                  <input type="text" data-ei-time value="${esc(it.time)}" placeholder="时段（如 18:00–19:15）" style="width:155px" />
                                  <input type="text" data-ei-title value="${esc(it.title)}" placeholder="任务标题" style="flex:1;min-width:200px" />
                                </div>
                                <div class="sprintInlineRow">
                                  <input type="text" data-ei-detail value="${esc(it.detail)}" placeholder="具体做法、题量或注意点" style="flex:1;min-width:220px" />
                                  <select data-ei-action style="width:220px">
                                    ${renderActionSelectOptions(CHAPTERS, inferActionValue(it.links))}
                                  </select>
                                  <button type="button" class="primary miniBtn" data-save-item="${esc(phase.id)}" data-item-id="${esc(it.id)}">保存</button>
                                  <button type="button" class="miniBtn" data-cancel-item>取消</button>
                                </div>
                              </div>`;
                            }
                            return `
                            <div class="sprintTaskRow ${it.done ? 'isDone' : ''}">
                              <label class="sprintCheckLabel">
                                <input type="checkbox" data-toggle-phase="${esc(phase.id)}" data-toggle-item="${esc(it.id)}" ${
                              it.done ? 'checked' : ''
                            } />
                                <span class="sprintTaskContent">
                                  ${it.time ? `<b class="sprintTimeTag">${esc(it.time)}</b> ` : ''}
                                  <b class="sprintTaskTitle">${esc(it.title)}</b>${it.detail ? `：${renderRich(it.detail)}` : ''}
                                  ${
                                    it.links?.length
                                      ? `<span class="sprintLinkGroup noPrint">${it.links
                                          .map(
                                            (lk, lIdx) =>
                                              `<button type="button" class="sprintJumpPill" data-task-jump="${esc(phase.id)}" data-task-item="${esc(
                                                it.id
                                              )}" data-link-idx="${lIdx}">${linkIcon(lk.kind)} ${esc(lk.label)}</button>`
                                          )
                                          .join('')}</span>`
                                      : ''
                                  }
                                </span>
                              </label>
                              ${
                                editMode
                                  ? `
                                <div class="sprintTaskTools noPrint">
                                  <button type="button" class="sprintMicroBtn" data-move-item="${esc(phase.id)}" data-item-id="${esc(it.id)}" data-dir="-1" ${
                                      idx === 0 ? 'disabled' : ''
                                    } title="上移">↑</button>
                                  <button type="button" class="sprintMicroBtn" data-move-item="${esc(phase.id)}" data-item-id="${esc(it.id)}" data-dir="1" ${
                                      idx === phase.items.length - 1 ? 'disabled' : ''
                                    } title="下移">↓</button>
                                  <button type="button" class="sprintMicroBtn" data-edit-item="${esc(itemKey)}" title="编辑">✎</button>
                                  <button type="button" class="sprintMicroBtn danger" data-del-item="${esc(phase.id)}" data-item-id="${esc(it.id)}" title="删除">✕</button>
                                </div>`
                                  : ''
                              }
                            </div>`;
                          })
                          .join('')
                  }

                  ${
                    addingItemPhaseId === phase.id
                      ? `
                    <div class="sprintInlineForm noPrint" data-add-item-form="${esc(phase.id)}">
                      <div class="sprintInlineRow">
                        <input type="text" data-ni-time placeholder="时段/耗时（如 19:30–20:30）" style="width:170px" />
                        <input type="text" data-ni-title placeholder="任务标题（如：第2章客观题速刷 + 整理错题）" style="flex:1;min-width:200px" />
                      </div>
                      <div class="sprintInlineRow">
                        <input type="text" data-ni-detail placeholder="补充说明（可选）" style="flex:1;min-width:200px" />
                        <select data-ni-action style="width:220px">
                          ${renderActionSelectOptions(CHAPTERS, 'none')}
                        </select>
                        <button type="button" class="primary miniBtn" data-confirm-add-item="${esc(phase.id)}">添加</button>
                        <button type="button" class="miniBtn" data-cancel-add-item>取消</button>
                      </div>
                    </div>`
                      : ''
                  }
                </div>
              </div>`;
              })
              .join('')
      }
    </section>

    <div class="sprintBottomGrid">
      <section class="sprintNoteCard survival">
        <div class="between" style="margin-bottom:10px">
          <div>
            <span class="pill ok">保命清单</span>
            <h2 style="margin:6px 0 0">60 分底线必背速查（考前 10 分钟再扫一遍）</h2>
          </div>
          <button type="button" class="miniBtn noPrint" data-add-note="survivalItems">+ 添加一条</button>
        </div>

        ${
          addingNoteField === 'survivalItems'
            ? `
          <div class="sprintInlineForm noPrint">
            <input type="text" id="newNoteTitle" placeholder="必背关键词/公式标题" style="width:100%" />
            <div class="sprintInlineRow">
              <input type="text" id="newNoteDetail" placeholder="具体内容/口诀（支持 $KaTeX$ 公式）" style="flex:1" />
              <button type="button" class="primary miniBtn" data-confirm-note="survivalItems">保存</button>
              <button type="button" class="miniBtn" data-cancel-note>取消</button>
            </div>
          </div>`
            : ''
        }

        <ul class="sprintBulletList">
          ${(plan.survivalItems || [])
            .map(
              (item) => `
            <li>
              <div class="between" style="align-items:flex-start;gap:8px">
                <div><b>${esc(item.title)}</b>${item.detail ? `：${renderRich(item.detail)}` : ''}</div>
                ${
                  editMode || item.custom
                    ? `<button type="button" class="sprintMicroBtn danger noPrint" data-del-note="survivalItems" data-note-id="${esc(item.id)}" title="删除">✕</button>`
                    : ''
                }
              </div>
            </li>`
            )
            .join('')}
        </ul>
      </section>

      <section class="sprintNoteCard skip">
        <div class="between" style="margin-bottom:10px">
          <div>
            <span class="pill warn">战略性放弃</span>
            <h2 style="margin:6px 0 0">不考 / 极低频与冲刺避坑（一秒都别浪费！）</h2>
          </div>
          <button type="button" class="miniBtn noPrint" data-add-note="skipItems">+ 添加一条</button>
        </div>

        ${
          addingNoteField === 'skipItems'
            ? `
          <div class="sprintInlineForm noPrint">
            <input type="text" id="newNoteTitle" placeholder="战略放弃或避坑标题" style="width:100%" />
            <div class="sprintInlineRow">
              <input type="text" id="newNoteDetail" placeholder="为什么跳过 / 考场防丢分提醒" style="flex:1" />
              <button type="button" class="primary miniBtn" data-confirm-note="skipItems">保存</button>
              <button type="button" class="miniBtn" data-cancel-note>取消</button>
            </div>
          </div>`
            : ''
        }

        <ul class="sprintBulletList">
          ${(plan.skipItems || [])
            .map(
              (item) => `
            <li>
              <div class="between" style="align-items:flex-start;gap:8px">
                <div><b>${esc(item.title)}</b>${item.detail ? `：${renderRich(item.detail)}` : ''}</div>
                ${
                  editMode || item.custom
                    ? `<button type="button" class="sprintMicroBtn danger noPrint" data-del-note="skipItems" data-note-id="${esc(item.id)}" title="删除">✕</button>`
                    : ''
                }
              </div>
            </li>`
            )
            .join('')}
        </ul>

        ${
          plan.examTimeNote
            ? `<div class="sprintExamAllocBox">📌 <b>考场时间分配建议：</b>${esc(plan.examTimeNote)}</div>`
            : ''
        }
      </section>
    </div>
  `);

  // Live 1-second exam countdown ticker
  const timer = setInterval(() => {
    const el = root.querySelector('#sprintCountdownClock');
    if (!el) {
      clearInterval(timer);
      return;
    }
    const nextCd = formatCountdown(plan.config.examDateTime);
    el.textContent = nextCd.text;
  }, 1000);
  setSprintTimer(timer);

  // Helper to read config form inputs
  const readFormConfig = () => {
    const titleVal = root.querySelector('#spCfgTitle')?.value?.trim() || '';
    const examInputEl = root.querySelector('#spCfgExam');
    const examVal = examInputEl ? examInputEl.value : cfg.examDateTime;
    const startVal = root.querySelector('#spCfgStart')?.value || cfg.startDateTime;
    const hoursVal = Math.max(1, Math.min(16, Number(root.querySelector('#spCfgHours')?.value) || cfg.dailyHours));
    const tierVal = root.querySelector('#spCfgTier')?.value || cfg.targetTier;
    const baseVal = root.querySelector('#spCfgBaseline')?.value || cfg.baseline;
    const strategyVal = root.querySelector('#spCfgStrategy')?.value?.trim() || '';

    // Only write back to authoritative global exam date store if the student explicitly changed the exam date field
    const examExplicitlyChanged = examVal !== cfg.examDateTime;
    let examDateIsDefault = Boolean(cfg.examDateIsDefault);
    let examDateUpdatedAt = Number(cfg.examDateUpdatedAt) || 0;

    if (examExplicitlyChanged) {
      const datePart = String(examVal || '').slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
        setExamDate(meta.id, datePart);
        reconcileExamDateAcrossSavedPlans(meta.id);
        examDateIsDefault = false;
        examDateUpdatedAt = Date.now();
      } else if (!String(examVal || '').trim()) {
        setExamDate(meta.id, '');
        reconcileExamDateAcrossSavedPlans(meta.id);
        examDateIsDefault = true;
        examDateUpdatedAt = Date.now();
      }
    }

    return {
      title: titleVal,
      examDateTime: examVal || cfg.examDateTime,
      examDateIsDefault,
      examDateUpdatedAt,
      startDateTime: startVal,
      dailyHours: hoursVal,
      targetTier: tierVal,
      baseline: baseVal,
      strategyNote: strategyVal,
      focusChapters: [...draftFocus].sort((a, b) => a - b)
    };
  };

  // Top controls
  root.querySelector('#btnToggleSprintConfig')?.addEventListener('click', () => {
    ui.showConfig = !ui.showConfig;
    renderSprintPlanView(ctx);
  });
  root.querySelector('#btnCloseConfig')?.addEventListener('click', () => {
    ui.showConfig = false;
    renderSprintPlanView(ctx);
  });
  root.querySelector('#btnToggleSprintEdit')?.addEventListener('click', () => {
    ui.editMode = !ui.editMode;
    ui.editingItemKey = null;
    ui.editingPhaseId = null;
    renderSprintPlanView(ctx);
  });
  root.querySelector('#btnResetSprintChecks')?.addEventListener('click', () => {
    if (!progress.done) {
      onNotify('当前还没有已打卡项目');
      return;
    }
    persistPlan(resetSprintProgress(plan));
    onNotify('已重置所有冲刺打卡状态');
  });
  root.querySelector('#btnPrintSprint')?.addEventListener('click', () => window.print());

  // Config form controls
  root.querySelectorAll('[data-quick-hours]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const inp = root.querySelector('#spCfgHours');
      if (inp) inp.value = btn.dataset.quickHours;
      root.querySelectorAll('[data-quick-hours]').forEach((b) => b.classList.toggle('on', b === btn));
    });
  });

  root.querySelectorAll('[data-focus-ch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ch = Number(btn.dataset.focusCh);
      if (draftFocus.has(ch)) draftFocus.delete(ch);
      else draftFocus.add(ch);
      ui.draftFocus = [...draftFocus];
      btn.classList.toggle('on', draftFocus.has(ch));
    });
  });

  root.querySelector('#btnRegenerateSprint')?.addEventListener('click', () => {
    const nextCfg = readFormConfig();
    // Let title & strategy auto-refresh if user kept the previous auto-generated text
    if (nextCfg.title === cfg.title && plan.mode === 'suggested') nextCfg.title = '';
    if (nextCfg.strategyNote === cfg.strategyNote && plan.mode === 'suggested') nextCfg.strategyNote = '';
    const nextPlan = generateSprintPlan({
      subjectMeta: meta,
      subjectData: data,
      subjectDb: db,
      config: nextCfg
    });
    ui.showConfig = false;
    ui.draftFocus = null;
    persistPlan(nextPlan);
    onNotify('✨ 已根据你的最新参数与学习进度重新生成冲刺规划！');
  });

  root.querySelector('#btnSaveConfigOnly')?.addEventListener('click', () => {
    const nextCfg = readFormConfig();
    ui.showConfig = false;
    ui.draftFocus = null;
    persistPlan({
      ...plan,
      updatedAt: Date.now(),
      config: {
        ...plan.config,
        ...nextCfg,
        title: nextCfg.title || plan.config.title,
        strategyNote: nextCfg.strategyNote || plan.config.strategyNote
      }
    });
    onNotify('已保存你的冲刺参数与开考倒计时');
  });

  root.querySelector('#btnStartBlankSprint')?.addEventListener('click', () => {
    const nextCfg = readFormConfig();
    const blank = createBlankSprintPlan({
      subjectMeta: meta,
      subjectData: data,
      subjectDb: db,
      config: nextCfg
    });
    ui.showConfig = false;
    ui.editMode = true;
    ui.draftFocus = null;
    persistPlan(blank);
    onNotify('已切换到空白自定义模式，你可以自由添加阶段与任务');
  });

  // Smart advice "add to checklist" buttons
  root.querySelectorAll('[data-add-advice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tip = advice.tips[Number(btn.dataset.addAdvice)];
      if (!tip?.suggestedItem) return;
      persistPlan(appendSuggestedTaskToPlan(plan, tip.suggestedItem));
      onNotify(`已将建议「${tip.suggestedItem.title}」加入你的冲刺清单`);
    });
  });

  // ROI jump buttons
  root.querySelectorAll('[data-roi-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const row = roiRows[Number(btn.dataset.roiJump)];
      if (row?.link) executeSprintLink(ctx, row.link);
    });
  });

  // Task checkbox toggles
  root.querySelectorAll('[data-toggle-item]').forEach((chk) => {
    chk.addEventListener('change', () => {
      persistPlan(toggleSprintItem(plan, chk.dataset.togglePhase, chk.dataset.toggleItem));
    });
  });

  // Task deep-link jumps
  root.querySelectorAll('[data-task-jump]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const phase = plan.phases.find((p) => p.id === btn.dataset.taskJump);
      const item = phase?.items.find((it) => it.id === btn.dataset.taskItem);
      const link = item?.links?.[Number(btn.dataset.linkIdx)];
      if (link) executeSprintLink(ctx, link);
    });
  });

  // Add Phase
  root.querySelector('#btnShowAddPhase')?.addEventListener('click', () => {
    ui.addingPhase = !ui.addingPhase;
    renderSprintPlanView(ctx);
  });
  root.querySelector('#btnCancelAddPhase')?.addEventListener('click', () => {
    ui.addingPhase = false;
    renderSprintPlanView(ctx);
  });
  root.querySelector('#btnConfirmAddPhase')?.addEventListener('click', () => {
    const badge = root.querySelector('#newPhaseBadge')?.value?.trim();
    const title = root.querySelector('#newPhaseTitle')?.value?.trim();
    const goal = root.querySelector('#newPhaseGoal')?.value?.trim();
    if (!title) {
      onNotify('请填写阶段名称或时段');
      return;
    }
    ui.addingPhase = false;
    persistPlan(addSprintPhase(plan, { badge, title, goal }));
    onNotify(`已添加阶段「${title}」`);
  });

  // Edit / delete Phase
  root.querySelectorAll('[data-edit-phase]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.editingPhaseId = btn.dataset.editPhase;
      renderSprintPlanView(ctx);
    });
  });
  root.querySelectorAll('[data-cancel-phase]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.editingPhaseId = null;
      renderSprintPlanView(ctx);
    });
  });
  root.querySelectorAll('[data-save-phase]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pid = btn.dataset.savePhase;
      const box = btn.closest('.sprintPhaseHeader');
      const badge = box?.querySelector('[data-ep-badge]')?.value;
      const title = box?.querySelector('[data-ep-title]')?.value;
      const goal = box?.querySelector('[data-ep-goal]')?.value;
      ui.editingPhaseId = null;
      persistPlan(updateSprintPhase(plan, pid, { badge, title, goal }));
      onNotify('已更新阶段信息');
    });
  });
  root.querySelectorAll('[data-del-phase]').forEach((btn) => {
    btn.addEventListener('click', () => {
      persistPlan(deleteSprintPhase(plan, btn.dataset.delPhase));
      onNotify('已删除该阶段');
    });
  });

  // Add Item to Phase
  root.querySelectorAll('[data-add-item-phase]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pid = btn.dataset.addItemPhase;
      ui.addingItemPhaseId = ui.addingItemPhaseId === pid ? null : pid;
      renderSprintPlanView(ctx);
    });
  });
  root.querySelectorAll('[data-cancel-add-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.addingItemPhaseId = null;
      renderSprintPlanView(ctx);
    });
  });
  root.querySelectorAll('[data-confirm-add-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pid = btn.dataset.confirmAddItem;
      const form = root.querySelector(`[data-add-item-form="${CSS.escape(pid)}"]`);
      const time = form?.querySelector('[data-ni-time]')?.value || '';
      const title = form?.querySelector('[data-ni-title]')?.value?.trim() || '';
      const detail = form?.querySelector('[data-ni-detail]')?.value || '';
      const actionVal = form?.querySelector('[data-ni-action]')?.value || 'none';
      if (!title) {
        onNotify('请输入任务标题');
        return;
      }
      ui.addingItemPhaseId = null;
      persistPlan(
        addSprintItem(plan, pid, {
          time,
          title,
          detail,
          links: buildLinkFromAction(actionVal, CHAPTERS)
        })
      );
      onNotify(`已添加任务「${title}」`);
    });
  });

  // Edit / Move / Delete Item
  root.querySelectorAll('[data-edit-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.editingItemKey = btn.dataset.editItem;
      renderSprintPlanView(ctx);
    });
  });
  root.querySelectorAll('[data-cancel-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.editingItemKey = null;
      renderSprintPlanView(ctx);
    });
  });
  root.querySelectorAll('[data-save-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pid = btn.dataset.saveItem;
      const iid = btn.dataset.itemId;
      const form = btn.closest('[data-edit-item-form]');
      const time = form?.querySelector('[data-ei-time]')?.value || '';
      const title = form?.querySelector('[data-ei-title]')?.value?.trim() || '';
      const detail = form?.querySelector('[data-ei-detail]')?.value || '';
      const actionVal = form?.querySelector('[data-ei-action]')?.value || 'none';
      if (!title) {
        onNotify('任务标题不能为空');
        return;
      }
      ui.editingItemKey = null;
      persistPlan(
        updateSprintItem(plan, pid, iid, {
          time,
          title,
          detail,
          links: buildLinkFromAction(actionVal, CHAPTERS)
        })
      );
      onNotify('已更新任务');
    });
  });
  root.querySelectorAll('[data-move-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      persistPlan(moveSprintItem(plan, btn.dataset.moveItem, btn.dataset.itemId, Number(btn.dataset.dir)));
    });
  });
  root.querySelectorAll('[data-del-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      persistPlan(deleteSprintItem(plan, btn.dataset.delItem, btn.dataset.itemId));
      onNotify('已删除任务');
    });
  });

  // Bottom dual survival / skip note cards
  root.querySelectorAll('[data-add-note]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const field = btn.dataset.addNote;
      ui.addingNoteField = ui.addingNoteField === field ? null : field;
      renderSprintPlanView(ctx);
    });
  });
  root.querySelectorAll('[data-cancel-note]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.addingNoteField = null;
      renderSprintPlanView(ctx);
    });
  });
  root.querySelectorAll('[data-confirm-note]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const field = btn.dataset.confirmNote;
      const title = root.querySelector('#newNoteTitle')?.value?.trim() || '';
      const detail = root.querySelector('#newNoteDetail')?.value?.trim() || '';
      if (!title) {
        onNotify('请填写条目名称');
        return;
      }
      ui.addingNoteField = null;
      persistPlan(addNoteListItem(plan, field, { title, detail }));
      onNotify(field === 'survivalItems' ? '已添加到保命清单' : '已添加到战略放弃/避坑清单');
    });
  });
  root.querySelectorAll('[data-del-note]').forEach((btn) => {
    btn.addEventListener('click', () => {
      persistPlan(deleteNoteListItem(plan, btn.dataset.delNote, btn.dataset.noteId));
    });
  });
}
