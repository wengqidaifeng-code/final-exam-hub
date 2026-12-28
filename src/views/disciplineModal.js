/**
 * Self-Discipline Challenge Mode Configuration & Deferral Reason Modals.
 */
import { esc } from '../core/render.js';
import {
  DEFER_REASONS,
  loadDisciplineState,
  updateDisciplineConfig
} from '../core/disciplineChallenge.js';

export function openDisciplineConfigModal({ onSaved = null, onNotify = null } = {}) {
  const old = document.getElementById('disciplineConfigDialog');
  if (old) old.remove();

  const state = loadDisciplineState();
  const cfg = { ...state.config };
  const dlg = document.createElement('dialog');
  dlg.id = 'disciplineConfigDialog';
  dlg.className = 'transferDialog';

  function render() {
    dlg.innerHTML = `
      <div class="between">
        <h2>🛡️ 自律挑战模式设置（自愿开启）</h2>
        <button type="button" id="btnCloseDiscCfg">关闭</button>
      </div>
      <p class="muted">为备考期提供温和但清晰的护栏：设定每日最低有效下限、记录改期原因、限制每日改期次数，并在低状态日支持一键切换最小学习任务防止积压弃坑。</p>

      <label class="checkCard" style="margin:10px 0 14px">
        <input type="checkbox" id="chkDiscEnabled" ${cfg.enabled ? 'checked' : ''}>
        <div>
          <b>🔥 开启自律挑战模式</b>
          <small>开启后将追踪每日最低有效目标、要求改期填写原因并限制每日改期次数；随时可关闭，不锁定任何学习内容。</small>
        </div>
      </label>

      <div class="planCfgRow" style="margin-top:8px">
        <label>每日最低有效时长（分钟）
          <input type="number" id="inpDiscMinMinutes" min="5" max="180" value="${cfg.minDailyMinutes}">
        </label>
        <label>或每日最低有效作答（题）
          <input type="number" id="inpDiscMinAnswered" min="1" max="100" value="${cfg.minDailyAnswered}">
        </label>
        <label>每日最多改期次数
          <select id="selDiscMaxDefer">
            <option value="0" ${cfg.maxDeferralsPerDay === 0 ? 'selected' : ''}>0 次（禁止当日改期，仅可切最小任务日）</option>
            <option value="1" ${cfg.maxDeferralsPerDay === 1 ? 'selected' : ''}>1 次 / 天（推荐）</option>
            <option value="2" ${cfg.maxDeferralsPerDay === 2 ? 'selected' : ''}>2 次 / 天</option>
          </select>
        </label>
      </div>

      <div class="planCfgRow" style="margin-top:10px">
        <label>低状态「最小任务日」时长上限（分钟）
          <input type="number" id="inpDiscMinimalMin" min="5" max="30" value="${cfg.minimalDayMinutes}">
        </label>
        <label>低状态「最小任务日」题量上限（题）
          <input type="number" id="inpDiscMinimalItems" min="2" max="15" value="${cfg.minimalDayItems}">
        </label>
      </div>

      <div class="row" style="justify-content:flex-end;margin-top:16px">
        <button type="button" id="btnCancelDiscCfg">取消</button>
        <button type="button" class="primary" id="btnSaveDiscCfg">保存自律规则</button>
      </div>
    `;

    dlg.querySelector('#btnCloseDiscCfg')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#btnCancelDiscCfg')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#chkDiscEnabled')?.addEventListener('change', (e) => {
      cfg.enabled = e.target.checked;
    });
    dlg.querySelector('#inpDiscMinMinutes')?.addEventListener('input', (e) => {
      cfg.minDailyMinutes = Math.max(5, Math.min(180, Number(e.target.value) || 20));
    });
    dlg.querySelector('#inpDiscMinAnswered')?.addEventListener('input', (e) => {
      cfg.minDailyAnswered = Math.max(1, Math.min(100, Number(e.target.value) || 10));
    });
    dlg.querySelector('#selDiscMaxDefer')?.addEventListener('change', (e) => {
      cfg.maxDeferralsPerDay = Math.max(0, Math.min(5, Number(e.target.value) || 0));
    });
    dlg.querySelector('#inpDiscMinimalMin')?.addEventListener('input', (e) => {
      cfg.minimalDayMinutes = Math.max(5, Math.min(30, Number(e.target.value) || 10));
    });
    dlg.querySelector('#inpDiscMinimalItems')?.addEventListener('input', (e) => {
      cfg.minimalDayItems = Math.max(2, Math.min(15, Number(e.target.value) || 5));
    });
    dlg.querySelector('#btnSaveDiscCfg')?.addEventListener('click', () => {
      const next = updateDisciplineConfig(cfg);
      dlg.close();
      onNotify?.(next.config.enabled ? '🛡️ 已开启自律挑战模式' : '已保存自律设置（当前为普通模式）');
      onSaved?.(next);
    });
  }

  dlg.addEventListener('click', (ev) => {
    if (ev.target === dlg) dlg.close();
  });
  dlg.addEventListener('close', () => dlg.remove());
  render();
  document.body.append(dlg);
  dlg.showModal();
}

export function openDeferReasonModal({
  remainingItemCount = 0,
  deferAllowance = { allowed: true, usedToday: 0, maxPerDay: 1, remaining: 1 },
  onConfirmDefer = null,
  onSwitchMinimalDay = null,
  onNotify = null
} = {}) {
  const old = document.getElementById('deferReasonDialog');
  if (old) old.remove();

  const dlg = document.createElement('dialog');
  dlg.id = 'deferReasonDialog';
  dlg.className = 'transferDialog';

  let selectedReason = '';
  let note = '';

  function render() {
    const blocked = !deferAllowance.allowed;
    const selectedMeta = DEFER_REASONS.find((r) => r.id === selectedReason);

    dlg.innerHTML = `
      <div class="between">
        <h2>⏭ 自律挑战 · 改期登记</h2>
        <button type="button" id="btnCloseDeferDlg">取消</button>
      </div>
      ${
        blocked
          ? `<div class="warn" style="margin:10px 0">
              <b>⚠ 今日改期次数已达上限（${deferAllowance.usedToday}/${deferAllowance.maxPerDay} 次）</b>
              <p style="margin:6px 0 0">自律挑战模式已限制连续改期，避免明天任务越滚越多。如果今天确实状态不好，强烈建议切换为「低状态最小任务日」，只需完成 5 题 / 10 分钟即可保住节奏且不积压明日任务！</p>
            </div>
            <div class="row" style="justify-content:flex-end;margin-top:14px">
              <button type="button" id="btnDeferBlockedClose">返回继续学习</button>
              <button type="button" class="primary" id="btnDeferToMinimal">🌙 切换今日最小任务日 →</button>
            </div>`
          : `<p class="muted">当前剩余 <b>${remainingItemCount}</b> 题（今日剩余改期额度：<b>${deferAllowance.remaining}/${deferAllowance.maxPerDay}</b> 次）。请诚实记录本次改期原因，系统将在每周复盘帮你找出可调整的根因：</p>
            <div class="mistakeChipRow" style="margin:10px 0">
              ${DEFER_REASONS.map(
                (r) =>
                  `<button type="button" class="miniBtn ${selectedReason === r.id ? 'on' : ''}" data-defer-reason="${esc(r.id)}">${esc(
                    r.label
                  )}</button>`
              ).join('')}
            </div>
            ${selectedMeta ? `<div class="hint" style="margin:8px 0">💡 ${esc(selectedMeta.suggestion)}</div>` : ''}
            <label style="display:block;margin-top:8px">
              <small class="muted">补充说明（可选，用于每周复盘）：</small>
              <input type="text" id="inpDeferNote" value="${esc(note)}" placeholder="如：今晚实验课到 21:30，明天上午先做模电..." style="width:100%;margin-top:4px">
            </label>
            <div class="between" style="margin-top:14px;flex-wrap:wrap;gap:8px">
              <button type="button" class="miniBtn" id="btnDeferToMinimal">🌙 状态不好？改用最小任务日（不积压）</button>
              <div class="row">
                <button type="button" id="btnDeferCancel">取消</button>
                <button type="button" class="primary" id="btnDeferSubmit" ${!selectedReason ? 'disabled' : ''}>确认记录并改期至明日</button>
              </div>
            </div>`
      }
    `;

    dlg.querySelector('#btnCloseDeferDlg')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#btnDeferCancel')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#btnDeferBlockedClose')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#btnDeferToMinimal')?.addEventListener('click', () => {
      dlg.close();
      onSwitchMinimalDay?.();
    });
    dlg.querySelectorAll('[data-defer-reason]').forEach((b) => {
      b.addEventListener('click', () => {
        selectedReason = b.dataset.deferReason;
        render();
      });
    });
    dlg.querySelector('#inpDeferNote')?.addEventListener('input', (e) => {
      note = e.target.value;
    });
    dlg.querySelector('#btnDeferSubmit')?.addEventListener('click', () => {
      if (!selectedReason) {
        onNotify?.('请先选择一个改期原因');
        return;
      }
      dlg.close();
      onConfirmDefer?.({ reasonId: selectedReason, note });
    });
  }

  dlg.addEventListener('click', (ev) => {
    if (ev.target === dlg) dlg.close();
  });
  dlg.addEventListener('close', () => dlg.remove());
  render();
  document.body.append(dlg);
  dlg.showModal();
}
