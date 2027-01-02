/**
 * "One Skin, One Soundscape" — Zero-Asset Procedural Web Audio Tactile Feedback.
 *
 * Synthesizes ultra-subtle, museum-grade tactile chimes & micro-clicks tailored to each skin
 * with zero audio file downloads (works 100% offline). Users can toggle SFX anytime in Wardrobe.
 */
import { safeGetItem, safeSetItem } from './dataMigration.js';

export const SKIN_SFX_KEY = 'feh-skin-sfx-enabled-v1';

let sharedCtx = null;

export function isSkinSfxEnabled() {
  const raw = safeGetItem(SKIN_SFX_KEY);
  if (raw === null || raw === undefined || raw === '') return true;
  return raw !== '0' && raw !== 'false';
}

export function setSkinSfxEnabled(enabled) {
  safeSetItem(SKIN_SFX_KEY, enabled ? '1' : '0');
  return Boolean(enabled);
}

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) {
    try {
      sharedCtx = new Ctor();
    } catch {
      return null;
    }
  }
  return sharedCtx;
}

function playTone(ctx, { freq = 520, endFreq = null, type = 'sine', start = 0, dur = 0.14, gain = 0.045 } = {}) {
  const now = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq && endFreq !== freq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
  }
  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), now + Math.min(0.015, dur * 0.25));
  amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

// Per-skin harmonic recipes for 'correct' answer chime
const SKIN_CHIME_PROFILES = {
  default: [{ freq: 587.33, type: 'sine', dur: 0.12, gain: 0.035 }, { freq: 880, type: 'sine', start: 0.06, dur: 0.14, gain: 0.03 }],
  'gilded-library': [
    // Warm antique brass bell fifth
    { freq: 440, type: 'triangle', dur: 0.22, gain: 0.04 },
    { freq: 659.25, type: 'sine', start: 0.055, dur: 0.26, gain: 0.035 }
  ],
  'song-celadon': [
    // Guqin pentatonic harmonic pluck (D5 -> A5)
    { freq: 587.33, type: 'triangle', dur: 0.24, gain: 0.038 },
    { freq: 880, type: 'sine', start: 0.07, dur: 0.3, gain: 0.03 }
  ],
  oscilloscope: [
    // Crisp CRT lab pulse lock
    { freq: 920, endFreq: 1240, type: 'square', dur: 0.055, gain: 0.018 },
    { freq: 1380, type: 'sine', start: 0.055, dur: 0.09, gain: 0.025 }
  ],
  'gauss-blueprint': [
    // Clean drafting compass tap + clear fifth
    { freq: 660, type: 'sine', dur: 0.11, gain: 0.032 },
    { freq: 990, type: 'sine', start: 0.05, dur: 0.15, gain: 0.026 }
  ],
  'aurora-observatory': [
    // Ethereal ice-chime triad
    { freq: 523.25, type: 'sine', dur: 0.26, gain: 0.032 },
    { freq: 783.99, type: 'sine', start: 0.06, dur: 0.28, gain: 0.028 },
    { freq: 1046.5, type: 'sine', start: 0.12, dur: 0.32, gain: 0.02 }
  ],
  'warm-lamp-study': [
    // Soft Rhodes-like warm piano interval
    { freq: 392, type: 'sine', dur: 0.2, gain: 0.04 },
    { freq: 493.88, type: 'triangle', start: 0.055, dur: 0.22, gain: 0.026 }
  ],
  'chalkboard-hall': [
    // Dry soft chalk tap + warm classroom chime
    { freq: 320, endFreq: 210, type: 'triangle', dur: 0.05, gain: 0.035 },
    { freq: 523.25, type: 'sine', start: 0.045, dur: 0.16, gain: 0.03 }
  ],
  'amber-terminal': [
    // Vintage 1983 terminal two-tone beep
    { freq: 800, type: 'square', dur: 0.045, gain: 0.016 },
    { freq: 1200, type: 'square', start: 0.055, dur: 0.06, gain: 0.016 }
  ],
  'dunhuang-star': [
    // Tang bronze chime (Bianzhong) resonant pentatonic
    { freq: 493.88, type: 'triangle', dur: 0.28, gain: 0.038 },
    { freq: 739.99, type: 'sine', start: 0.075, dur: 0.34, gain: 0.03 }
  ],
  'swiss-bauhaus': [
    // Precision Swiss mechanical tick + crisp high note
    { freq: 740, type: 'sine', dur: 0.075, gain: 0.032 },
    { freq: 1108.73, type: 'sine', start: 0.045, dur: 0.1, gain: 0.025 }
  ]
};

export function playSkinSfx(eventKind = 'correct', skinId = 'default') {
  if (!isSkinSfxEnabled()) return;
  if (typeof document !== 'undefined' && document.body?.classList?.contains?.('focus-mode-strict')) {
    return;
  }
  const ctx = getAudioContext();
  if (!ctx) return;

  const schedule = () => {
    try {
      if (ctx.state !== 'running') return;
      if (eventKind === 'correct') {
        const notes = SKIN_CHIME_PROFILES[skinId] || SKIN_CHIME_PROFILES.default;
        for (const n of notes) playTone(ctx, n);
        return;
      }

      if (eventKind === 'unlock') {
        // Museum unveiling arpeggio (C5 - E5 - G5 - B5 - C6)
        const seq = [523.25, 659.25, 783.99, 987.77, 1046.5];
        seq.forEach((f, i) => {
          playTone(ctx, { freq: f, type: i === 4 ? 'triangle' : 'sine', start: i * 0.075, dur: 0.34, gain: 0.038 });
        });
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate([14, 30, 22]);
        }
        return;
      }

      if (eventKind === 'equip' || eventKind === 'seal') {
        playTone(ctx, { freq: 440, type: 'triangle', start: 0, dur: 0.1, gain: 0.032 });
        playTone(ctx, { freq: 659.25, type: 'sine', start: 0.055, dur: 0.18, gain: 0.034 });
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(10);
        }
        return;
      }

      if (eventKind === 'cheer') {
        playTone(ctx, { freq: 659.25, type: 'sine', start: 0, dur: 0.16, gain: 0.03 });
        playTone(ctx, { freq: 987.77, type: 'sine', start: 0.08, dur: 0.22, gain: 0.028 });
      }
    } catch {
      // Ignore audio policy restrictions gracefully
    }
  };

  // Prevent scheduling oscillators while AudioContext is suspended (avoids delayed burst on later click)
  if (ctx.state === 'suspended') {
    const isUserGestureEvent = eventKind === 'correct' || eventKind === 'equip' || eventKind === 'seal';
    if (!isUserGestureEvent) return;
    ctx.resume().then(schedule).catch(() => {});
    return;
  }
  schedule();
}
