import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { webcrypto } from 'node:crypto';

if (!globalThis.crypto) globalThis.crypto = webcrypto;

test('P0 Hardening: SW cache version matches offlineCache, non-navigate offline returns 503, Worker enforces rate limits & wiki review idempotency', async () => {
  const { OFFLINE_CACHE_NAME } = await import('../src/core/offlineCache.js');
  const swSource = fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
  assert.ok(
    swSource.includes(`const CACHE_NAME = '${OFFLINE_CACHE_NAME}'`),
    `sw.js CACHE_NAME must match OFFLINE_CACHE_NAME (${OFFLINE_CACHE_NAME})`
  );
  assert.ok(
    swSource.includes("req.mode === 'navigate'"),
    'sw.js should only fall back to ./index.html for navigate requests'
  );

  const worker = (await import('../workers/comments-api/src/index.js')).default;
  const rateStore = new Map();
  const wikiSubs = new Map([
    [
      'sub-1',
      {
        id: 'sub-1',
        subject_id: 'probability',
        author: 'Tester',
        payload_json: JSON.stringify({
          newTip: {
            title: 'T1',
            content: 'C1',
            tag: '经验',
            author: 'Tester',
            date: '2026-12-28'
          }
        }),
        status: 'pending'
      }
    ]
  ]);
  const wikiOverrides = new Map();

  const mockDB = {
    prepare(sql) {
      let args = [];
      return {
        bind(...b) {
          args = b;
          return this;
        },
        async first() {
          if (sql.includes('FROM rate_limits')) {
            return rateStore.get(args[0]) || null;
          }
          if (sql.includes('FROM wiki_submissions WHERE id = ?')) {
            const row = wikiSubs.get(args[0]);
            return row ? { ...row } : null;
          }
          if (sql.includes('FROM wiki_overrides WHERE subject_id = ?')) {
            const w = wikiOverrides.get(args[0]);
            return w ? { wiki_json: w } : null;
          }
          return null;
        },
        async run() {
          if (sql.includes('INSERT INTO rate_limits')) {
            rateStore.set(args[0], { window_start: args[1], count: 1 });
          } else if (sql.includes('UPDATE rate_limits SET count = count + 1')) {
            const cur = rateStore.get(args[0]);
            if (cur) cur.count += 1;
          } else if (sql.includes('INSERT INTO wiki_overrides')) {
            wikiOverrides.set(args[0], args[1]);
          } else if (sql.includes('UPDATE wiki_submissions SET status = ?')) {
            const row = wikiSubs.get(args[3]);
            if (row) row.status = args[0];
          }
          return { success: true };
        }
      };
    }
  };

  const env = { ADMIN_TOKEN: 'secret-token-xyz', DB: mockDB };

  // 1. Wiki review is idempotent: first approve succeeds (200), second returns 409 without duplicating tips
  const approveReq = () =>
    new Request('https://api.example/admin/wiki-submissions/sub-1/review', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer secret-token-xyz',
        'CF-Connecting-IP': '1.2.3.4'
      },
      body: JSON.stringify({ action: 'approve', review_note: 'ok' })
    });

  const firstApprove = await worker.fetch(approveReq(), env);
  assert.equal(firstApprove.status, 200);
  const secondApprove = await worker.fetch(approveReq(), env);
  assert.equal(secondApprove.status, 409);
  const savedWiki = JSON.parse(wikiOverrides.get('probability'));
  assert.equal(savedWiki.tips.length, 1);

  // 2. Admin brute-force fails are rate-limited after 15 failed attempts
  for (let i = 0; i < 15; i++) {
    const r = await worker.fetch(
      new Request('https://api.example/admin/overview', {
        method: 'GET',
        headers: { Authorization: 'Bearer wrong', 'CF-Connecting-IP': '9.9.9.9' }
      }),
      env
    );
    assert.equal(r.status, 401);
  }
  const blockedAdmin = await worker.fetch(
    new Request('https://api.example/admin/overview', {
      method: 'GET',
      headers: { Authorization: 'Bearer wrong', 'CF-Connecting-IP': '9.9.9.9' }
    }),
    env
  );
  assert.equal(blockedAdmin.status, 429);

  // 3. Like endpoint enforces rate limiting after 40 requests
  for (let i = 0; i < 40; i++) {
    await worker.fetch(
      new Request('https://api.example/comments/nonexistent/like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '8.8.8.8' },
        body: JSON.stringify({ delta: 1 })
      }),
      env
    );
  }
  const blockedLike = await worker.fetch(
    new Request('https://api.example/comments/nonexistent/like', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '8.8.8.8' },
      body: JSON.stringify({ delta: 1 })
    }),
    env
  );
  assert.equal(blockedLike.status, 429);
});
