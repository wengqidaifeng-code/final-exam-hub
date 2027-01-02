/**
 * Physics-Inspired 3D Tilt & Holographic Foil Pointer Shader Controller.
 *
 * Pure CSS custom properties + rAF-throttled pointer events (zero WebGL overhead).
 * Respects `prefers-reduced-motion: reduce` and skips touch-only coarse pointers.
 */

const REDUCED_MOTION =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : () => false;

const COARSE_POINTER =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? () => window.matchMedia('(hover: none) and (pointer: coarse)').matches
    : () => false;

export function attachHoloTilt(el, { maxTilt = 7, glareOpacity = 0.85 } = {}) {
  if (!el || el.dataset.holoBound === '1') return () => {};
  if (REDUCED_MOTION() || COARSE_POINTER()) return () => {};

  el.dataset.holoBound = '1';
  el.classList.add('holoInteractive');

  let rafId = 0;
  let lastEvt = null;

  const applyFrame = () => {
    rafId = 0;
    if (!lastEvt || !el.isConnected) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = Math.max(0, Math.min(1, (lastEvt.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (lastEvt.clientY - rect.top) / rect.height));
    const rx = ((0.5 - py) * maxTilt * 2).toFixed(2);
    const ry = ((px - 0.5) * maxTilt * 2).toFixed(2);

    el.style.setProperty('--holo-px', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--holo-py', `${(py * 100).toFixed(1)}%`);
    el.style.setProperty('--holo-rx', `${rx}deg`);
    el.style.setProperty('--holo-ry', `${ry}deg`);
    el.style.setProperty('--holo-o', String(glareOpacity));
  };

  const onMove = (e) => {
    if (e.pointerType === 'touch') return;
    lastEvt = e;
    if (!rafId) rafId = requestAnimationFrame(applyFrame);
  };

  const onLeave = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastEvt = null;
    el.style.setProperty('--holo-px', '50%');
    el.style.setProperty('--holo-py', '50%');
    el.style.setProperty('--holo-rx', '0deg');
    el.style.setProperty('--holo-ry', '0deg');
    el.style.setProperty('--holo-o', '0');
  };

  el.addEventListener('pointermove', onMove, { passive: true });
  el.addEventListener('pointerleave', onLeave, { passive: true });

  return () => {
    if (rafId) cancelAnimationFrame(rafId);
    el.removeEventListener('pointermove', onMove);
    el.removeEventListener('pointerleave', onLeave);
    delete el.dataset.holoBound;
  };
}

export function bindHoloCardsInContainer(root, selector = '.skinCard, .titleCard.unlocked') {
  if (!root || REDUCED_MOTION() || COARSE_POINTER()) return;
  root.querySelectorAll(selector).forEach((card) => {
    const isTitle = card.classList.contains('titleCard');
    attachHoloTilt(card, {
      maxTilt: isTitle ? 5.5 : 6.5,
      glareOpacity: card.classList.contains('isRarity-legendary') ? 0.95 : isTitle ? 0.72 : 0.8
    });
  });
}
