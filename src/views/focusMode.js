/**
 * Immersive Focus Mode & Pomodoro UI Controller (P1).
 *
 * - Normal Focus vs Strict Focus (hides header/nav/distracting buttons, keeps core practice + notes + star + pause/exit).
 * - Fullscreen API toggle.
 * - Reliable wall-clock Pomodoro (25+5 / 45+10 / 50+10 / custom / stopwatch / task-only).
 * - Paper-and-Pen mode toggle (protects long calculation/reading from idle pause).
 * - Clean idle/sleep/multi-tab notification handling.
 */
import { esc } from '../core/render.js';
import { createFocusTimer, TIMER_PRESETS } from '../core/focusTimer.js';
import { formatDurationCompact } from '../core/dateUtils.js';

let singleton = null;
let listeners = new Set();

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function getFocusManager(onNotify) {
  if (!singleton) {
    let notifyFn = onNotify || (() => {});
    const timer = createFocusTimer({
      onTick(snap) {
        syncBodyClasses(snap);
        for (const fn of listeners) fn(snap);
      },
      onPhaseComplete(finishedPhase, snap) {
        if (finishedPhase === 'focus') {
          notifyFn(`🎉 专注时段完成！有效学习 ${formatDurationCompact(snap.effectiveSec)}，已进入休息倒计时`);
        } else {
          notifyFn('⏰ 休息结束！随时点击“继续专注”开始下一轮');
        }
      },
      onIdlePrompt({ paperMode, idleMinutes }) {
        if (!paperMode) {
          notifyFn(`⏸ 已超过 ${idleMinutes} 分钟无网页操作，计时已自动暂停。如在纸笔演算请开启「纸笔模式」`);
        }
      },
      onPauseReason(reason) {
        if (reason === 'sleep') {
          notifyFn('⏸ 检测到休眠或长时间切出，已自动暂停并剔除无效时长');
        } else if (reason === 'other_tab') {
          notifyFn('⏸ 检测到另一标签页正在专注计时，本页已暂停以防重复累计');
        }
      }
    });

    const restored = timer.restoreIfActive();
    if (restored) syncBodyClasses(restored);

    singleton = {
      timer,
      setNotify(fn) {
        if (typeof fn === 'function') notifyFn = fn;
      },
      subscribe(fn) {
        listeners.add(fn);
        return () => listeners.delete(fn);
      },
      getSnapshot() {
        return timer.getSnapshot();
      },
      enterFocus(opts = {}) {
        const snap = timer.start(opts);
        syncBodyClasses(snap);
        return snap;
      },
      exitFocus({ finishTimer = true } = {}) {
        let snap = timer.getSnapshot();
        if (finishTimer && snap.active) {
          snap = timer.finish();
        }
        clearBodyClasses();
        return snap;
      },
      toggleFullscreen() {
        if (typeof document === 'undefined') return;
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
      }
    };
  } else if (onNotify) {
    singleton.setNotify(onNotify);
  }
  return singleton;
}

export function syncBodyClasses(snap) {
  if (typeof document === 'undefined') return;
  const active = Boolean(snap?.active);
  const strict = Boolean(snap?.active && snap?.strictMode);
  document.body.classList.toggle('focus-mode-active', active);
  document.body.classList.toggle('focus-mode-strict', strict);
}

export function clearBodyClasses() {
  if (typeof document === 'undefined') return;
  document.body.classList.remove('focus-mode-active', 'focus-mode-strict');
}

/**
 * Render the compact Focus Timer Bar displayed at the top of Practice or Focus View.
 */
export function renderFocusBarHtml(snap, taskTitle = '') {
  if (!snap || !snap.active) {
    return `
      <div class="focusMiniPrompt noPrint">
        <div class="row">
          <span class="pill blue">🍅 专注计时未开启</span>
          <small class="muted">开启沉浸专注与番茄钟，精准记录真实有效学习时长</small>
        </div>
        <div class="row">
          <button type="button" class="miniBtn" data-focus-quick="pomodoro_25_5">25+5 番茄钟</button>
          <button type="button" class="miniBtn" data-focus-quick="stopwatch">正计时</button>
          <button type="button" class="miniBtn primary" data-focus-config="1">进入专注模式</button>
        </div>
      </div>
    `;
  }

  const timeText =
    snap.kind === 'countdown'
      ? formatClock(snap.remainingSec)
      : snap.kind === 'stopwatch'
        ? formatClock(snap.phaseElapsedSec)
        : formatDurationCompact(snap.effectiveSec);

  const phaseLabel =
    snap.phase === 'break'
      ? '☕ 休息中'
      : snap.pausedReason === 'idle'
        ? '⏸ 无操作暂停'
        : snap.pausedReason === 'sleep'
          ? '⏸ 休眠暂停'
          : snap.pausedReason === 'background'
            ? '⏸ 切出暂停'
            : snap.pausedReason === 'other_tab'
              ? '⏸ 另一标签页计时中'
              : snap.running
                ? snap.paperMode
                  ? '📝 纸笔专注中'
                  : '🍅 专注中'
                : '⏸ 已暂停';

  return `
    <div class="focusActiveBar ${snap.phase === 'break' ? 'isBreak' : ''} ${snap.strictMode ? 'isStrict' : ''} noPrint" id="focusActiveBar">
      <div class="focusBarLeft">
        <span class="pill ${snap.phase === 'break' ? 'ok' : snap.running ? 'gold' : 'warn'}" id="focusPhasePill">${esc(phaseLabel)}</span>
        <strong class="focusClockNum" id="focusClockNum">${esc(timeText)}</strong>
        <span class="muted focusEffStat" id="focusEffStat">有效 ${esc(formatDurationCompact(snap.effectiveSec))}</span>
        ${taskTitle ? `<small class="focusTaskName muted">· ${esc(taskTitle)}</small>` : ''}
      </div>
      <div class="focusBarRight row">
        <button type="button" class="miniBtn ${snap.paperMode ? 'on' : ''}" data-focus-paper="1" title="纸笔演算/读电路图时开启，防止无点击自动暂停">📝 纸笔${snap.paperMode ? '已开' : ''}</button>
        <button type="button" class="miniBtn ${snap.strictMode ? 'on' : ''}" data-focus-strict="1" title="严格模式：隐藏顶部导航与无关按钮">${snap.strictMode ? '严格模式' : '普通模式'}</button>
        ${
          snap.phase === 'break'
            ? '<button type="button" class="miniBtn primary" data-focus-skip-break="1">结束休息</button>'
            : snap.running
              ? '<button type="button" class="miniBtn" data-focus-pause="1">暂停</button>'
              : '<button type="button" class="miniBtn primary" data-focus-resume="1">继续</button>'
        }
        ${snap.phase === 'focus' ? '<button type="button" class="miniBtn" data-focus-break="1">休息</button>' : ''}
        <button type="button" class="miniBtn" data-focus-full="1" title="全屏切换">⛶</button>
        <button type="button" class="miniBtn" data-focus-exit="1">退出专注</button>
      </div>
    </div>
  `;
}

/**
 * Open a clean modal to choose Focus Timer preset, Custom duration, Paper mode & Strict mode.
 */
export function openFocusConfigModal({ subjectId = 'hub', taskId = null, onStarted, onNotify } = {}) {
  const old = document.getElementById('focusConfigDialog');
  if (old) old.remove();

  const fm = getFocusManager(onNotify);
  const dlg = document.createElement('dialog');
  dlg.id = 'focusConfigDialog';
  dlg.className = 'transferDialog';

  let selectedPreset = 'pomodoro_25_5';
  let customFocusMin = 30;
  let customBreakMin = 5;
  let paperMode =
    subjectId === 'analog-electronics' ||
    subjectId === 'analog-electronics-opto' ||
    subjectId === 'probability' ||
    subjectId === 'probability-statistics' ||
    subjectId === 'signals-and-systems';
  let strictMode = false;

  function render() {
    dlg.innerHTML = `
      <div class="between">
        <h2>🍅 沉浸式专注设置</h2>
        <button type="button" id="btnCloseFocusCfg">关闭</button>
      </div>
      <p class="muted">采用系统时间戳防漂移计时；切换后台默认暂停有效时长，多标签页自动防重复累计。</p>

      <h3>选择计时模式</h3>
      <div class="presetGrid">
        ${TIMER_PRESETS.map(
          (p) => `
          <button type="button" class="presetChip ${selectedPreset === p.id ? 'on' : ''}" data-preset="${esc(p.id)}">
            <b>${esc(p.label)}</b>
            <small>${p.kind === 'countdown' ? (p.id === 'custom' ? '自由设定时长' : `${p.focusMin}分专注 / ${p.breakMin}分休息`) : p.kind === 'stopwatch' ? '自由累计有效时长' : '不显示倒计时，仅专注做题'}</small>
          </button>`
        ).join('')}
      </div>

      ${
        selectedPreset === 'custom'
          ? `<div class="row" style="margin-top:12px">
              <label class="inlineLabel"><span>专注（分钟）</span><input type="number" id="customFocusInp" min="1" max="180" value="${customFocusMin}" style="width:90px"></label>
              <label class="inlineLabel"><span>休息（分钟）</span><input type="number" id="customBreakInp" min="0" max="60" value="${customBreakMin}" style="width:90px"></label>
            </div>`
          : ''
      }

      <h3>防干扰与场景适配</h3>
      <div class="focusOptList">
        <label class="checkCard">
          <input type="checkbox" id="chkPaperMode" ${paperMode ? 'checked' : ''}>
          <div>
            <b>📝 纸笔专注模式（推荐模电 / 概率论计算）</b>
            <small>纸笔演算或长时间读电路图时不会因无网页操作被误判暂停，且允许切出查公式时保留计时。</small>
          </div>
        </label>
        <label class="checkCard">
          <input type="checkbox" id="chkStrictMode" ${strictMode ? 'checked' : ''}>
          <div>
            <b>🔒 严格专注模式</b>
            <small>隐藏页面顶部导航与非核心按钮，只保留题干、作答区、笔记、收藏、暂停与退出。</small>
          </div>
        </label>
      </div>

      <div class="row" style="justify-content:flex-end;margin-top:16px">
        <button type="button" id="btnCancelFocusCfg">取消</button>
        <button type="button" class="primary" id="btnStartFocusNow">立即开始专注 →</button>
      </div>
    `;

    dlg.querySelector('#btnCloseFocusCfg')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#btnCancelFocusCfg')?.addEventListener('click', () => dlg.close());
    dlg.querySelectorAll('[data-preset]').forEach((b) => {
      b.addEventListener('click', () => {
        selectedPreset = b.dataset.preset;
        render();
      });
    });
    dlg.querySelector('#customFocusInp')?.addEventListener('input', (e) => {
      customFocusMin = Number(e.target.value) || 30;
    });
    dlg.querySelector('#customBreakInp')?.addEventListener('input', (e) => {
      customBreakMin = Number(e.target.value) || 0;
    });
    dlg.querySelector('#chkPaperMode')?.addEventListener('change', (e) => {
      paperMode = e.target.checked;
    });
    dlg.querySelector('#chkStrictMode')?.addEventListener('change', (e) => {
      strictMode = e.target.checked;
    });
    dlg.querySelector('#btnStartFocusNow')?.addEventListener('click', () => {
      const snap = fm.enterFocus({
        presetId: selectedPreset,
        customFocusMin,
        customBreakMin,
        subjectId,
        taskId,
        paperMode,
        strictMode
      });
      dlg.close();
      onStarted?.(snap);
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

export function bindFocusBarControls(container, { subjectId, taskId, onUpdated, onExitToSummary, onNotify }) {
  const fm = getFocusManager(onNotify);
  container.querySelectorAll('[data-focus-quick]').forEach((b) => {
    b.addEventListener('click', () => {
      fm.enterFocus({ presetId: b.dataset.focusQuick, subjectId, taskId });
      onUpdated?.();
    });
  });
  container.querySelector('[data-focus-config]')?.addEventListener('click', () => {
    openFocusConfigModal({ subjectId, taskId, onStarted: () => onUpdated?.(), onNotify });
  });
  container.querySelector('[data-focus-paper]')?.addEventListener('click', () => {
    const cur = fm.getSnapshot();
    fm.timer.setPaperMode(!cur.paperMode);
    onNotify?.(!cur.paperMode ? '已开启纸笔专注模式（放宽无操作检测）' : '已关闭纸笔专注模式');
    onUpdated?.();
  });
  container.querySelector('[data-focus-strict]')?.addEventListener('click', () => {
    const cur = fm.getSnapshot();
    fm.timer.setStrictMode(!cur.strictMode);
    syncBodyClasses(fm.getSnapshot());
    onUpdated?.();
  });
  container.querySelector('[data-focus-pause]')?.addEventListener('click', () => {
    fm.timer.pause('manual');
    onUpdated?.();
  });
  container.querySelector('[data-focus-resume]')?.addEventListener('click', () => {
    fm.timer.resume();
    onUpdated?.();
  });
  container.querySelector('[data-focus-break]')?.addEventListener('click', () => {
    fm.timer.startBreak();
    onUpdated?.();
  });
  container.querySelector('[data-focus-skip-break]')?.addEventListener('click', () => {
    fm.timer.skipBreak();
    onUpdated?.();
  });
  container.querySelector('[data-focus-full]')?.addEventListener('click', () => {
    fm.toggleFullscreen();
  });
  container.querySelector('[data-focus-exit]')?.addEventListener('click', () => {
    const finalSnap = fm.exitFocus({ finishTimer: true });
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    if (typeof onExitToSummary === 'function' && finalSnap.effectiveSec >= 15) {
      onExitToSummary(finalSnap);
    } else {
      onUpdated?.();
    }
  });

  // Live lightweight text update every second without full DOM re-render
  return fm.subscribe((snap) => {
    const clockEl = container.querySelector('#focusClockNum');
    const effEl = container.querySelector('#focusEffStat');
    if (clockEl && snap.active) {
      clockEl.textContent =
        snap.kind === 'countdown'
          ? formatClock(snap.remainingSec)
          : snap.kind === 'stopwatch'
            ? formatClock(snap.phaseElapsedSec)
            : formatDurationCompact(snap.effectiveSec);
    }
    if (effEl && snap.active) {
      effEl.textContent = `有效 ${formatDurationCompact(snap.effectiveSec)}`;
    }
  });
}
