import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  PK_AUTO_SUBMIT_RETRY_MS,
  hasMemberSubmittedPk,
  computePkElapsedSec,
  shouldAutoSubmitPk
} from '../src/core/pkTiming.js';

const ROOT = path.resolve(import.meta.dirname, '..');

const basePk = (over = {}) => ({ id: 'pk1', status: 'active', ends_at: 10_000, leaderboard: [], ...over });

test('PK timing: auto-submit fires after time-out regardless of view, and retries after a failed submit', () => {
  const args = { pk: basePk(), memberId: 'm1', startedAtLocal: 1_000, submitting: false, lastFailAt: 0 };
  assert.equal(shouldAutoSubmitPk({ ...args, now: 9_999 }), false, 'not before ends_at');
  assert.equal(shouldAutoSubmitPk({ ...args, now: 10_000 }), true, 'fires at ends_at');
  assert.equal(shouldAutoSubmitPk({ ...args, submitting: true, now: 11_000 }), false, 'guarded while submitting');
  assert.equal(shouldAutoSubmitPk({ ...args, startedAtLocal: null, now: 11_000 }), false, 'never played -> nothing to submit');
  assert.equal(shouldAutoSubmitPk({ ...args, pk: basePk({ status: 'ended' }), now: 11_000 }), false, 'ended by owner');
  assert.equal(
    shouldAutoSubmitPk({ ...args, pk: basePk({ leaderboard: [{ member_id: 'm1' }] }), now: 11_000 }),
    false,
    'already submitted'
  );
  // Retry after a network failure, throttled
  const failAt = 10_500;
  assert.equal(shouldAutoSubmitPk({ ...args, lastFailAt: failAt, now: failAt + 1_000 }), false, 'throttled right after failure');
  assert.equal(shouldAutoSubmitPk({ ...args, lastFailAt: failAt, now: failAt + PK_AUTO_SUBMIT_RETRY_MS }), true, 'retries after backoff');
});

test('PK timing: elapsed is measured from first entry to play and helpers are null-safe', () => {
  assert.equal(computePkElapsedSec(0, 42_000), 42);
  assert.equal(computePkElapsedSec(null, 42_000), 1);
  assert.equal(computePkElapsedSec(50_000, 42_000), 1, 'clamped to >= 1');
  assert.equal(hasMemberSubmittedPk(null, 'm1'), false);
  assert.equal(hasMemberSubmittedPk({ leaderboard: [{ member_id: 'm1' }] }, 'm1'), true);
});

test('PK arena wiring: no timer stop before submit succeeds, no elapsed reset, refresh never forces play', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/views/groupSocialModals.js'), 'utf8');
  const submitBody = src.match(/async function submitNow\(\) \{[\s\S]*?\n  \}\r?\n/)[0];
  // stopTimer must only appear after the network call resolves
  const firstStop = submitBody.indexOf('stopTimer()');
  const call = submitBody.indexOf('await submitGroupPk(');
  assert.ok(firstStop > call, 'submitNow must not stop the clock before the submit request resolves');
  assert.ok(submitBody.includes('lastSubmitFailAt = Date.now()'), 'failed submit records retry timestamp');

  assert.ok(!/startedAtLocal = Date\.now\(\)/.test(src.replace('if (startedAtLocal == null) startedAtLocal = Date.now()', '')),
    'startedAtLocal may only be assigned once via markPlayStarted');
  assert.ok(src.includes('loadPk({ initial: true })'), 'only the initial load decides play/board mode');
  assert.ok(!src.includes("if (!pk || mode !== 'play') return;"), 'auto-submit timer must not depend on current view');
  assert.ok(src.includes('shouldAutoSubmitPk('), 'timer uses shouldAutoSubmitPk');
});
