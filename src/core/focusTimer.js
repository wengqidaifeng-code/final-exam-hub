/**
 * Drift-free Wall-Clock Focus Timer & Pomodoro Engine.
 *
 * Guarantees:
 * - Uses timestamp arithmetic (`Date.now()`) rather than tick counting -> zero timer drift.
 * - Survives page reload via `localStorage` persistence (`feh-focus-timer-v3`).
 * - Auto-pauses effective study time when tab moves to background (unless paper-mode background allowed).
 * - Detects system sleep / large clock jumps (> 90s gap) so sleep hours are NEVER counted as study time.
 * - Supports Paper-and-Pen Focus Mode (`paperMode`) so long calculation/thinking without clicks isn't penalized.
 * - Multi-tab leader lease (`feh-focus-lock-v3`) prevents two open tabs from double-counting study time.
 * - Distinguishes `effectiveSec` (real study) from `staySec` (total elapsed page stay).
 */
import { safeGetItem, safeSetItem, safeParseJson } from './dataMigration.js';
import { recordFocusChunk } from './studyEvents.js';

export const FOCUS_TIMER_KEY = 'feh-focus-timer-v3';
export const FOCUS_LOCK_KEY = 'feh-focus-lock-v3';

export const TIMER_PRESETS = [
  { id: 'pomodoro_25_5', label: '25+5 番茄钟', focusMin: 25, breakMin: 5, kind: 'countdown' },
  { id: 'pomodoro_45_10', label: '45+10 强化', focusMin: 45, breakMin: 10, kind: 'countdown' },
  { id: 'pomodoro_50_10', label: '50+10 深度', focusMin: 50, breakMin: 10, kind: 'countdown' },
  { id: 'custom', label: '自定义专注', focusMin: 30, breakMin: 5, kind: 'countdown' },
  { id: 'stopwatch', label: '正计时模式', focusMin: 0, breakMin: 0, kind: 'stopwatch' },
  { id: 'task_only', label: '纯任务模式', focusMin: 0, breakMin: 0, kind: 'task_only' }
];

const NORMAL_IDLE_MS = 3 * 60 * 1000; // 3 min inactivity check in normal mode
const PAPER_IDLE_MS = 20 * 60 * 1000; // 20 min in paper-and-pen calculation mode
const SLEEP_GAP_MS = 90 * 1000; // >90s between ticks indicates system sleep / suspended tab
const LOCK_TTL_MS = 6000;

export function createFocusTimer({ onTick, onPhaseComplete, onIdlePrompt, onPauseReason } = {}) {
  const tabId = `tab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  let intervalId = null;
  let lastTickWall = 0;
  let lastActivityAt = Date.now();
  let idlePrompted = false;
  let listenersAttached = false;

  let state = loadState() || defaultState();

  function defaultState() {
    return {
      active: false,
      running: false,
      pausedReason: null, // 'manual' | 'background' | 'idle' | 'sleep' | 'other_tab' | null
      presetId: 'pomodoro_25_5',
      kind: 'countdown',
      phase: 'focus', // 'focus' | 'break'
      focusDurationSec: 25 * 60,
      breakDurationSec: 5 * 60,
      paperMode: false,
      strictMode: false,
      subjectId: 'hub',
      taskId: null,
      phaseElapsedSec: 0,
      effectiveSec: 0,
      staySec: 0,
      unflushedEffectiveSec: 0,
      unflushedStaySec: 0,
      startedAt: 0,
      lastResumedAt: 0,
      updatedAt: 0
    };
  }

  function loadState() {
    const raw = safeParseJson(safeGetItem(FOCUS_TIMER_KEY), null);
    if (!raw || typeof raw !== 'object') return null;
    return { ...defaultState(), ...raw };
  }

  function persist(now = Date.now()) {
    state.updatedAt = now;
    safeSetItem(FOCUS_TIMER_KEY, state);
  }

  function tryAcquireLease(now = Date.now()) {
    const lock = safeParseJson(safeGetItem(FOCUS_LOCK_KEY), null);
    if (!lock || lock.tabId === tabId || now - (lock.ts || 0) > LOCK_TTL_MS) {
      safeSetItem(FOCUS_LOCK_KEY, { tabId, ts: now });
      return true;
    }
    return false;
  }

  function releaseLease() {
    const lock = safeParseJson(safeGetItem(FOCUS_LOCK_KEY), null);
    if (lock && lock.tabId === tabId) {
      safeSetItem(FOCUS_LOCK_KEY, { tabId: null, ts: 0 });
    }
  }

  function flushToLedger(now = Date.now()) {
    const eff = Math.floor(state.unflushedEffectiveSec);
    const stay = Math.floor(state.unflushedStaySec);
    if (eff >= 10 || stay >= 30) {
      recordFocusChunk({
        subjectId: state.subjectId || 'hub',
        effectiveSec: eff,
        staySec: Math.max(eff, stay),
        mode: state.paperMode ? 'focus_paper' : state.presetId,
        taskId: state.taskId,
        ts: now
      });
      state.unflushedEffectiveSec -= eff;
      state.unflushedStaySec -= stay;
      persist(now);
    }
  }

  function getSnapshot(now = Date.now()) {
    let extraFocusSec = 0;
    if (state.active && state.running && state.lastResumedAt > 0 && lastTickWall > 0) {
      const gap = now - lastTickWall;
      if (gap >= 0 && gap <= SLEEP_GAP_MS) {
        extraFocusSec = gap / 1000;
      }
    }
    const phaseElapsed = state.phaseElapsedSec + extraFocusSec;
    const targetSec = state.phase === 'break' ? state.breakDurationSec : state.focusDurationSec;
    const remainingSec = state.kind === 'countdown' ? Math.max(0, Math.ceil(targetSec - phaseElapsed)) : 0;
    return {
      ...state,
      phaseElapsedSec: Math.floor(phaseElapsed),
      remainingSec,
      effectiveSec: Math.floor(state.effectiveSec + (state.phase === 'focus' ? extraFocusSec : 0)),
      staySec: Math.floor(state.staySec + extraFocusSec)
    };
  }

  function advanceByWallClock(now = Date.now()) {
    if (!state.active || !state.running) return;

    // Multi-tab protection: if another tab owns the focus lease, pause locally so we never double-count
    if (!tryAcquireLease(now)) {
      pause('other_tab', now);
      return;
    }

    const deltaMs = lastTickWall > 0 ? Math.max(0, now - lastTickWall) : 0;
    lastTickWall = now;

    // Sleep / suspend protection
    if (deltaMs > SLEEP_GAP_MS) {
      // Do NOT credit sleep duration to effectiveSec; only record capped staySec & pause cleanly
      state.staySec += Math.min(300, Math.round(deltaMs / 1000));
      pause('sleep', now);
      return;
    }

    // Inactivity detection
    const idleLimit = state.paperMode ? PAPER_IDLE_MS : NORMAL_IDLE_MS;
    if (state.phase === 'focus' && now - lastActivityAt > idleLimit) {
      if (!idlePrompted) {
        idlePrompted = true;
        pause('idle', now);
        onIdlePrompt?.({
          paperMode: state.paperMode,
          idleMinutes: Math.round((now - lastActivityAt) / 60000)
        });
      }
      return;
    }

    const deltaSec = deltaMs / 1000;
    state.phaseElapsedSec += deltaSec;
    state.staySec += deltaSec;
    state.unflushedStaySec += deltaSec;

    if (state.phase === 'focus') {
      state.effectiveSec += deltaSec;
      state.unflushedEffectiveSec += deltaSec;
    }

    // Periodically flush effective study chunks every 30s
    if (state.unflushedEffectiveSec >= 30) {
      flushToLedger(now);
    } else {
      persist(now);
    }

    // Check countdown completion
    if (state.kind === 'countdown') {
      const targetSec = state.phase === 'break' ? state.breakDurationSec : state.focusDurationSec;
      if (state.phaseElapsedSec >= targetSec) {
        const finishedPhase = state.phase;
        flushToLedger(now);
        if (finishedPhase === 'focus' && state.breakDurationSec > 0) {
          state.phase = 'break';
          state.phaseElapsedSec = 0;
          state.running = true;
          lastTickWall = now;
        } else {
          state.phase = 'focus';
          state.phaseElapsedSec = 0;
          state.running = false;
          state.pausedReason = 'phase_complete';
          stopInterval();
        }
        persist(now);
        onPhaseComplete?.(finishedPhase, getSnapshot(now));
      }
    }

    onTick?.(getSnapshot(now));
  }

  function startInterval(now = Date.now()) {
    stopInterval();
    lastTickWall = now;
    intervalId = setInterval(() => advanceByWallClock(Date.now()), 1000);
  }

  function stopInterval() {
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
  }

  function markActivity() {
    lastActivityAt = Date.now();
    idlePrompted = false;
  }

  function onVisibilityChange() {
    if (typeof document === 'undefined') return;
    if (document.visibilityState === 'hidden') {
      if (state.active && state.running && state.phase === 'focus' && !state.paperMode) {
        advanceByWallClock(Date.now());
        pause('background', Date.now());
      }
    } else if (document.visibilityState === 'visible') {
      markActivity();
      if (state.active && !state.running && state.pausedReason === 'background') {
        resume(Date.now());
      }
    }
  }

  function attachBrowserListeners() {
    if (listenersAttached || typeof window === 'undefined') return;
    listenersAttached = true;
    document.addEventListener('visibilitychange', onVisibilityChange);
    ['pointerdown', 'keydown', 'scroll'].forEach((evt) => {
      window.addEventListener(evt, markActivity, { passive: true });
    });
    window.addEventListener('beforeunload', () => {
      if (state.active) {
        if (state.running) advanceByWallClock(Date.now());
        flushToLedger(Date.now());
        persist();
        releaseLease();
      }
    });
  }

  function start({
    presetId = 'pomodoro_25_5',
    customFocusMin = 30,
    customBreakMin = 5,
    subjectId = 'hub',
    taskId = null,
    paperMode = false,
    strictMode = false,
    now = Date.now()
  } = {}) {
    attachBrowserListeners();
    const preset = TIMER_PRESETS.find((p) => p.id === presetId) || TIMER_PRESETS[0];
    const focusMin = presetId === 'custom' ? Math.max(1, Math.min(180, Number(customFocusMin) || 30)) : preset.focusMin;
    const breakMin = presetId === 'custom' ? Math.max(0, Math.min(60, Number(customBreakMin) || 5)) : preset.breakMin;

    state = {
      ...defaultState(),
      active: true,
      running: true,
      pausedReason: null,
      presetId: preset.id,
      kind: preset.kind,
      phase: 'focus',
      focusDurationSec: focusMin * 60,
      breakDurationSec: breakMin * 60,
      paperMode: Boolean(paperMode),
      strictMode: Boolean(strictMode),
      subjectId,
      taskId,
      startedAt: now,
      lastResumedAt: now,
      updatedAt: now
    };
    lastActivityAt = now;
    idlePrompted = false;
    tryAcquireLease(now);
    persist(now);
    startInterval(now);
    onTick?.(getSnapshot(now));
    return getSnapshot(now);
  }

  function pause(reason = 'manual', now = Date.now()) {
    if (!state.active || !state.running) return getSnapshot(now);
    state.running = false;
    state.pausedReason = reason;
    stopInterval();
    flushToLedger(now);
    persist(now);
    releaseLease();
    onPauseReason?.(reason, getSnapshot(now));
    onTick?.(getSnapshot(now));
    return getSnapshot(now);
  }

  function resume(now = Date.now()) {
    if (!state.active || state.running) return getSnapshot(now);
    if (!tryAcquireLease(now)) {
      state.pausedReason = 'other_tab';
      persist();
      onPauseReason?.('other_tab', getSnapshot(now));
      return getSnapshot(now);
    }
    state.running = true;
    state.pausedReason = null;
    state.lastResumedAt = now;
    lastActivityAt = now;
    idlePrompted = false;
    persist(now);
    startInterval(now);
    onTick?.(getSnapshot(now));
    return getSnapshot(now);
  }

  function startBreak(now = Date.now()) {
    if (!state.active) return getSnapshot(now);
    flushToLedger(now);
    state.phase = 'break';
    state.phaseElapsedSec = 0;
    state.breakDurationSec = state.breakDurationSec || 5 * 60;
    state.kind = 'countdown';
    state.running = true;
    state.pausedReason = null;
    lastTickWall = now;
    persist(now);
    startInterval(now);
    onTick?.(getSnapshot(now));
    return getSnapshot(now);
  }

  function skipBreak(now = Date.now()) {
    if (!state.active) return getSnapshot(now);
    state.phase = 'focus';
    state.phaseElapsedSec = 0;
    state.running = true;
    state.pausedReason = null;
    lastTickWall = now;
    persist(now);
    startInterval(now);
    onTick?.(getSnapshot(now));
    return getSnapshot(now);
  }

  function setPaperMode(enabled) {
    state.paperMode = Boolean(enabled);
    markActivity();
    persist();
    onTick?.(getSnapshot());
  }

  function setStrictMode(enabled) {
    state.strictMode = Boolean(enabled);
    persist();
    onTick?.(getSnapshot());
  }

  function setSubject(subjectId, taskId = null) {
    if (state.subjectId !== subjectId) {
      flushToLedger(Date.now());
      state.subjectId = subjectId;
    }
    if (taskId !== null) state.taskId = taskId;
    persist();
  }

  function finish(now = Date.now()) {
    if (state.active && state.running) {
      advanceByWallClock(now);
    }
    const finalSnap = getSnapshot(now);
    // Flush any remaining effective seconds (>= 1s) on explicit finish
    const remEff = Math.round(state.unflushedEffectiveSec);
    const remStay = Math.round(state.unflushedStaySec);
    if (remEff > 0 || remStay > 0) {
      recordFocusChunk({
        subjectId: state.subjectId || 'hub',
        effectiveSec: remEff,
        staySec: Math.max(remEff, remStay),
        mode: state.paperMode ? 'focus_paper' : state.presetId,
        taskId: state.taskId,
        ts: now
      });
    }
    stopInterval();
    releaseLease();
    state = defaultState();
    persist();
    onTick?.(getSnapshot(now));
    return finalSnap;
  }

  /**
   * Restore timer across page reloads safely:
   * - If page was closed/reloaded quickly (< SLEEP_GAP_MS), resumes smoothly.
   * - If page was away for longer, restores exact elapsed state in paused mode so away-time isn't faked.
   */
  function restoreIfActive(now = Date.now()) {
    attachBrowserListeners();
    const saved = loadState();
    if (!saved || !saved.active) return null;
    state = saved;
    const gap = now - (state.updatedAt || now);
    if (state.running && gap >= 0 && gap <= SLEEP_GAP_MS && tryAcquireLease(now)) {
      const deltaSec = gap / 1000;
      state.phaseElapsedSec += deltaSec;
      state.staySec += deltaSec;
      state.unflushedStaySec += deltaSec;
      if (state.phase === 'focus') {
        state.effectiveSec += deltaSec;
        state.unflushedEffectiveSec += deltaSec;
      }
      lastActivityAt = now;
      persist(now);
      startInterval(now);
    } else if (state.running) {
      state.running = false;
      state.pausedReason = 'reload_paused';
      persist(now);
    }
    return getSnapshot(now);
  }

  function destroy() {
    stopInterval();
    releaseLease();
  }

  return {
    start,
    pause,
    resume,
    startBreak,
    skipBreak,
    setPaperMode,
    setStrictMode,
    setSubject,
    finish,
    restoreIfActive,
    getSnapshot,
    advanceByWallClock,
    markActivity,
    destroy
  };
}
