/**
 * Pure timing helpers for the group PK arena (no DOM / network deps, unit-testable).
 */

/** Minimum gap between automatic re-submission attempts after a failed submit. */
export const PK_AUTO_SUBMIT_RETRY_MS = 5000;

export function hasMemberSubmittedPk(pk, memberId) {
  if (!pk || !Array.isArray(pk.leaderboard) || memberId == null) return false;
  return pk.leaderboard.some((r) => r.member_id === memberId);
}

/**
 * Elapsed seconds since the user FIRST entered play mode.
 * Never re-based by switching views / refreshing, so speed bonus cannot be farmed.
 */
export function computePkElapsedSec(startedAtLocal, now = Date.now()) {
  if (startedAtLocal == null || !Number.isFinite(Number(startedAtLocal))) return 1;
  return Math.max(1, Math.round((now - Number(startedAtLocal)) / 1000));
}

/**
 * Whether the arena should auto-submit right now. Independent of which view
 * (play / board) is currently displayed, and keeps retrying after a failed submit.
 */
export function shouldAutoSubmitPk({ pk, memberId, startedAtLocal, submitting, lastFailAt = 0, now = Date.now() }) {
  if (!pk || submitting) return false;
  if (pk.status === 'ended') return false;
  if (startedAtLocal == null) return false; // never entered play: nothing to submit
  if (hasMemberSubmittedPk(pk, memberId)) return false;
  if (now < Number(pk.ends_at || 0)) return false;
  if (lastFailAt && now - lastFailAt < PK_AUTO_SUBMIT_RETRY_MS) return false;
  return true;
}
