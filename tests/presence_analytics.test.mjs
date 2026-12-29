import test from 'node:test';
import assert from 'node:assert/strict';

function createInMemoryPresenceDB({ legacySchema = false } = {}) {
  const activePresence = new Map();
  const dailyStats = new Map();
  const settings = new Map([
    ['comment_moderation_mode', 'post_review'],
    ['show_public_online', 'true']
  ]);

  return {
    activePresence,
    dailyStats,
    prepare(sql) {
      let args = [];
      return {
        bind(...b) {
          args = b;
          return this;
        },
        async first() {
          if (sql.includes('COUNT(*) AS cnt FROM active_presence')) {
            if (legacySchema && sql.includes('is_online')) {
              throw new Error('no such column: is_online');
            }
            const cutoff = args[0];
            let cnt = 0;
            for (const row of activePresence.values()) {
              if (sql.includes("page != 'admin'") && row.page === 'admin') continue;
              if (sql.includes('is_online = 1') && row.is_online !== 1) continue;
              if (row.last_seen >= cutoff) cnt++;
            }
            return { cnt };
          }
          if (sql.includes('FROM course_comments')) return { total: 2, pending: 0, hidden: 0 };
          if (sql.includes('FROM wiki_submissions')) return { total: 1, pending: 0 };
          if (sql.includes('FROM question_reports')) return { total: 0, open_cnt: 0 };
          return null;
        },
        async all() {
          if (sql.includes('FROM site_settings')) {
            return { results: [...settings.entries()].map(([key, value]) => ({ key, value })) };
          }
          if (sql.includes('FROM active_presence') && sql.includes('WHERE day_key = ?')) {
            if (legacySchema && sql.includes('today_active_ms')) {
              throw new Error('no such column: today_active_ms');
            }
            const dayKey = args[0];
            const results = [...activePresence.values()].filter(
              (r) => r.day_key === dayKey && r.page !== 'admin'
            );
            return { results };
          }
          if (sql.includes('FROM active_presence') && sql.includes('day_key != ?')) {
            if (legacySchema) throw new Error('no such column: is_online');
            return { results: [] };
          }
          if (sql.includes('FROM presence_daily_stats')) {
            if (legacySchema) throw new Error('no such table: presence_daily_stats');
            const results = [...dailyStats.values()]
              .sort((a, b) => b.day_key.localeCompare(a.day_key))
              .slice(0, 7);
            return { results };
          }
          return { results: [] };
        },
        async run() {
          if (sql.includes('INSERT INTO active_presence')) {
            if (legacySchema && sql.includes('today_active_ms')) {
              throw new Error('no such column: today_active_ms');
            }
            const [client_id, subject_id, page, first_seen, last_seen, day_key] = args;
            const prev = activePresence.get(client_id);
            if (!prev) {
              activePresence.set(client_id, {
                client_id,
                subject_id,
                page,
                first_seen,
                last_seen,
                day_key,
                session_started_at: last_seen,
                today_active_ms: 0,
                today_sessions: 1,
                is_online: 1
              });
            } else {
              const sessionGap = args[7] ?? 600_000;
              const maxDelta = args[8] ?? 180_000;
              const sameDay = prev.day_key === day_key;
              const gap = last_seen - prev.last_seen;
              const newSession = !sameDay || prev.is_online === 0 || gap > sessionGap;
              const delta = !sameDay || newSession ? 0 : Math.min(Math.max(0, gap), maxDelta);
              activePresence.set(client_id, {
                ...prev,
                subject_id,
                page,
                last_seen,
                day_key,
                today_active_ms: sameDay ? prev.today_active_ms + delta : 0,
                today_sessions: !sameDay ? 1 : newSession ? prev.today_sessions + 1 : prev.today_sessions,
                session_started_at: newSession ? last_seen : prev.session_started_at || last_seen,
                is_online: 1
              });
            }
            return { success: true };
          }
          if (sql.includes('UPDATE active_presence') && sql.includes('is_online = 0')) {
            if (legacySchema) throw new Error('no such column: is_online');
            if (args.length === 1) {
              const row = activePresence.get(args[0]);
              if (row) row.is_online = 0;
            } else {
              const [dayKey, now, maxDelta, lastSeen, clientId] = args;
              const row = activePresence.get(clientId);
              if (row) {
                if (row.day_key === dayKey && row.is_online === 1) {
                  row.today_active_ms += Math.min(Math.max(0, now - row.last_seen), maxDelta);
                }
                row.last_seen = lastSeen;
                row.is_online = 0;
              }
            }
            return { success: true };
          }
          if (sql.includes('INSERT INTO presence_daily_stats')) {
            if (legacySchema) throw new Error('no such table: presence_daily_stats');
            const [day_key, peak_online, peak_at] = args;
            const prev = dailyStats.get(day_key) || {
              day_key,
              peak_online: 0,
              peak_at: 0,
              dau: 0,
              total_active_ms: 0,
              total_sessions: 0
            };
            const isHigher = peak_online > prev.peak_online;
            dailyStats.set(day_key, {
              day_key,
              peak_online: isHigher ? peak_online : prev.peak_online,
              peak_at: isHigher ? peak_at : prev.peak_at,
              dau: args.length >= 7 ? args[3] : prev.dau,
              total_active_ms: args.length >= 7 ? args[4] : prev.total_active_ms,
              total_sessions: args.length >= 7 ? args[5] : prev.total_sessions
            });
            return { success: true };
          }
          return { success: true };
        }
      };
    }
  };
}

test('Presence Analytics: excludes admin console, supports instant /presence/leave & computes rich duration/subject/page/trend stats', async () => {
  const worker = (await import('../workers/comments-api/src/index.js')).default;
  const db = createInMemoryPresenceDB();
  const env = { ADMIN_TOKEN: 'secret-admin-key', DB: db };

  const post = (path, body) =>
    worker.fetch(
      new Request(`https://api.example${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.0.1' },
        body: JSON.stringify(body)
      }),
      env
    );

  // 1. Admin visiting #/admin must NOT be counted as online or DAU
  const adminPing = await post('/presence/ping', {
    client_id: 'admin_client_001',
    subject_id: '',
    page: 'admin'
  });
  assert.equal(adminPing.status, 200);
  const adminPingBody = await adminPing.json();
  assert.equal(adminPingBody.onlineCount, 0);

  // 1b. Localhost / Playwright E2E origin must NOT pollute production active_presence
  const localPing = await worker.fetch(
    new Request('https://api.example/presence/ping', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'http://127.0.0.1:4173',
        'CF-Connecting-IP': '10.0.0.9'
      },
      body: JSON.stringify({ client_id: 'e2e_local_001', subject_id: 'probability', page: 'portal' })
    }),
    env
  );
  assert.equal(localPing.status, 200);
  assert.equal(db.activePresence.has('e2e_local_001'), false);

  // 2. Two real students come online on different subjects & pages
  await post('/presence/ping', { client_id: 'student_a_001', subject_id: 'probability', page: 'practice' });
  await post('/presence/ping', { client_id: 'student_b_002', subject_id: 'csapp', page: 'guide' });

  // Simulate realistic accumulated study durations (student_a: 12 min, student_b: 35 min returning user)
  const now = Date.now();
  const rowA = db.activePresence.get('student_a_001');
  rowA.today_active_ms = 12 * 60 * 1000;
  rowA.today_sessions = 2;
  rowA.session_started_at = now - 5 * 60 * 1000;

  const rowB = db.activePresence.get('student_b_002');
  rowB.first_seen = now - 2 * 24 * 3600 * 1000; // returning user from 2 days ago
  rowB.today_active_ms = 35 * 60 * 1000;
  rowB.today_sessions = 1;
  rowB.session_started_at = now - 10 * 60 * 1000;

  // 3. student_b closes tab -> /presence/leave immediately drops online count to 1
  const leaveRes = await post('/presence/leave', { client_id: 'student_b_002' });
  assert.equal(leaveRes.status, 200);
  assert.equal(db.activePresence.get('student_b_002').is_online, 0);

  // 4. Admin overview returns accurate onlineTotal=1, dauToday=2, durations, buckets, subject & page breakdown
  const ovRes = await worker.fetch(
    new Request('https://api.example/admin/overview', {
      method: 'GET',
      headers: { Authorization: 'Bearer secret-admin-key' }
    }),
    env
  );
  assert.equal(ovRes.status, 200);
  const ov = await ovRes.json();

  assert.equal(ov.schemaUpgraded, true);
  assert.equal(ov.onlineTotal, 1);
  assert.equal(ov.active15m, 2);
  assert.equal(ov.dauToday, 2);
  assert.equal(ov.newUsersToday, 1);
  assert.equal(ov.returningUsersToday, 1);
  assert.equal(ov.onlineWindowMinutes, 3);
  assert.ok(ov.avgDurationSec >= 1400 && ov.avgDurationSec <= 1450, `Expected ~1410s avg, got ${ov.avgDurationSec}`);
  assert.ok(ov.medianDurationSec >= 1400 && ov.medianDurationSec <= 1450);
  assert.equal(ov.avgSessionsPerUser, 1.5);
  assert.ok(ov.totalStudyMinutesToday >= 47);
  assert.equal(ov.onlineBySubject.length, 1);
  assert.equal(ov.onlineBySubject[0].subject_id, 'probability');
  assert.equal(ov.todayBySubject.length, 2);
  assert.equal(ov.todayByPage.length, 2);
  assert.equal(ov.durationBuckets.find((b) => b.key === '5_15m')?.count, 1);
  assert.equal(ov.durationBuckets.find((b) => b.key === 'gt30m')?.count, 1);
  assert.ok(Array.isArray(ov.dailyTrend) && ov.dailyTrend.length >= 1);
});

test('Presence Analytics: gracefully falls back on legacy D1 schema before 0004 migration', async () => {
  const worker = (await import('../workers/comments-api/src/index.js')).default;
  const db = createInMemoryPresenceDB({ legacySchema: true });
  const env = { ADMIN_TOKEN: 'secret-admin-key', DB: db };

  const pingRes = await worker.fetch(
    new Request('https://api.example/presence/ping', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.0.2' },
      body: JSON.stringify({ client_id: 'legacy_student_1', subject_id: 'probability', page: 'practice' })
    }),
    env
  );
  assert.equal(pingRes.status, 200);

  const ovRes = await worker.fetch(
    new Request('https://api.example/admin/overview', {
      method: 'GET',
      headers: { Authorization: 'Bearer secret-admin-key' }
    }),
    env
  );
  assert.equal(ovRes.status, 200);
  const ov = await ovRes.json();
  assert.equal(ov.schemaUpgraded, false);
  assert.equal(ov.onlineTotal, 1);
  assert.equal(ov.dauToday, 1);
});
