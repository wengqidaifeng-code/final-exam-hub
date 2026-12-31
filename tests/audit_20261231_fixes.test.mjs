import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { webcrypto } from 'node:crypto';
import { SUBJECTS } from '../src/subjects/registry.js';
import { judgeObjective, isSubjective } from '../src/core/judge.js';

if (!globalThis.crypto) globalThis.crypto = webcrypto;

const ROOT = path.resolve(import.meta.dirname, '..');

test('Audit #2 & #3 & #4: PK Arena multi-blank/judge/image rendering, Secret Paper KaTeX print & formatMsgTime safety', () => {
  const modalSrc = fs.readFileSync(path.join(ROOT, 'src/views/groupSocialModals.js'), 'utf8');
  const viewSrc = fs.readFileSync(path.join(ROOT, 'src/views/studyGroupsView.js'), 'utf8');

  // 1. Multi-blank fill support in PK Arena
  assert.ok(modalSrc.includes('data-pk-fill='), 'PK Arena must render per-blank [data-pk-fill] inputs');
  assert.ok(modalSrc.includes("qMode === 'judge'"), 'PK Arena must render dedicated 对/错 buttons for judge questions');
  assert.ok(modalSrc.includes('renderImageGallery(qImgs') || modalSrc.includes('renderImageGallery(\n        qImgs'), 'PK Arena must render question image gallery');

  // 2. judgeObjective accepts judge synonyms (对/错 & 正确/错误 & T/F)
  const qTrue = { t: '判断题', o: [], a: ['对'] };
  const qFalse = { t: '判断题', o: [], a: ['错'] };
  assert.equal(judgeObjective(qTrue, ['对']), true);
  assert.equal(judgeObjective(qTrue, ['正确']), true);
  assert.equal(judgeObjective(qTrue, ['错']), false);
  assert.equal(judgeObjective(qFalse, ['错']), true);
  assert.equal(judgeObjective(qFalse, ['错误']), true);

  // 3. Secret Paper PDF export uses renderRich + base href + stylesheets (no raw LaTeX dump)
  assert.ok(modalSrc.includes('<base href='), 'Secret Paper print window must include <base href>');
  assert.ok(modalSrc.includes('styleLinksHtml'), 'Secret Paper print window must clone page KaTeX/theme stylesheets');
  assert.ok(modalSrc.includes('spQuestionItem'), 'Secret Paper print rows must render rich HTML items');

  // 4. formatMsgTime catch block has zero dead references to msg or p
  const fmtMatch = viewSrc.match(/function formatMsgTime\(ts\)\s*\{[\s\S]*?\n\}/);
  assert.ok(fmtMatch, 'formatMsgTime function found');
  assert.ok(!fmtMatch[0].includes('msg.msg_type'), 'formatMsgTime catch block must not reference undefined msg');

  // 5. PK submitNow has re-entry lock and recovers to leaderboard on 409
  assert.ok(modalSrc.includes('if (submitting) return;'), 'submitNow must guard against double submission');
  assert.ok(modalSrc.includes('res.status === 409'), 'submitNow must handle 409 by switching to leaderboard');
  assert.ok(
    modalSrc.includes("mode = 'board';") && modalSrc.includes('res.data?.pk'),
    'submitNow must update pk from 409 response and switch to board mode'
  );
});

test('Audit #5: Worker PK endpoint rejects duplicate and post-end submissions and broadcasts on early end', async () => {
  const { default: worker } = await import('../workers/comments-api/src/index.js');
  const broadcasted = [];
  const rateLimits = new Map();
  const rooms = new Map();
  const members = new Map();
  const messages = [];
  const pkSessions = new Map();
  const pkSubmissions = new Map();
  let nextMsgId = 1;

  const db = {
    prepare(sql) {
      const s = sql.replace(/\s+/g, ' ').trim();
      let params = [];
      const stmt = {
        bind(...args) {
          params = args;
          return stmt;
        },
        async first() {
          if (s.startsWith('SELECT window_start, count FROM rate_limits')) return rateLimits.get(params[0]) || null;
          if (s.startsWith('SELECT id FROM study_rooms WHERE invite_code = ?')) {
            for (const r of rooms.values()) if (r.invite_code === params[0]) return { id: r.id };
            return null;
          }
          if (s.startsWith('SELECT * FROM study_rooms WHERE id = ?')) return rooms.get(params[0]) || null;
          if (s.includes('FROM room_members WHERE room_id = ? AND member_token_hash = ?')) {
            for (const m of members.values()) {
              if (m.room_id === params[0] && m.member_token_hash === params[1]) return { ...m };
            }
            return null;
          }
          if (s.startsWith('SELECT * FROM room_pk_sessions WHERE id = ? AND room_id = ?')) {
            const p = pkSessions.get(params[0]);
            return p && p.room_id === params[1] ? { ...p } : null;
          }
          if (s.startsWith('INSERT INTO room_messages') && s.includes('RETURNING *')) {
            const [room_id, member_id, author_name, author_role, body, payload_json, created_at] = params;
            const row = {
              id: nextMsgId++,
              room_id,
              member_id,
              author_name,
              author_role,
              msg_type: 'pk',
              body,
              payload_json,
              pinned: 0,
              reactions_json: '{}',
              deleted: 0,
              created_at
            };
            messages.push(row);
            return row;
          }
          return null;
        },
        async all() {
          if (s.startsWith('SELECT * FROM room_pk_submissions WHERE pk_id = ?')) {
            return { results: [...pkSubmissions.values()].filter((x) => x.pk_id === params[0]) };
          }
          return { results: [] };
        },
        async run() {
          if (s.startsWith('INSERT INTO rate_limits')) rateLimits.set(params[0], { window_start: params[1], count: 1 });
          else if (s.startsWith('INSERT INTO study_rooms')) {
            const [id, invite_code, name, description, subject_id, passcode_hash, passcode_salt, owner_member_id, created_at, updated_at] = params;
            rooms.set(id, { id, invite_code, name, description, subject_id, passcode_hash, passcode_salt, max_members: 50, owner_member_id, created_at, updated_at });
          } else if (s.startsWith('INSERT INTO room_members')) {
            const [id, room_id, member_token_hash, nickname, profile_tag, joined_at, last_seen_at] = params;
            members.set(id, { id, room_id, member_token_hash, nickname, role: 'owner', profile_tag, joined_at, last_seen_at });
          } else if (s.startsWith('INSERT INTO room_pk_sessions')) {
            const [id, room_id, creator_member_id, creator_name, title, subject_id, subject_name, question_ids_json, duration_sec, started_at, ends_at, message_id] = params;
            pkSessions.set(id, { id, room_id, creator_member_id, creator_name, title, subject_id, subject_name, question_ids_json, duration_sec, status: 'active', started_at, ends_at, message_id });
          } else if (s.startsWith('INSERT OR IGNORE INTO room_pk_submissions')) {
            const [id, pk_id, room_id, member_id, nickname, correct_count, total_count, score, elapsed_sec, results_json, submitted_at] = params;
            const k = `${pk_id}:${member_id}`;
            if (!pkSubmissions.has(k)) {
              pkSubmissions.set(k, { id, pk_id, room_id, member_id, nickname, correct_count, total_count, score, elapsed_sec, results_json, submitted_at });
            }
          } else if (s.startsWith("UPDATE room_pk_sessions SET status = 'ended'")) {
            const p = pkSessions.get(params[1]);
            if (p) {
              p.status = 'ended';
              p.ends_at = Math.min(p.ends_at, params[0]);
            }
          }
          return { success: true };
        }
      };
      return stmt;
    }
  };

  const env = {
    DB: db,
    REALTIME_HUB: {
      idFromName: (name) => name,
      get: (name) => ({
        async fetch(_url, init) {
          broadcasted.push({ channel: name, body: JSON.parse(init.body) });
          return new Response(JSON.stringify({ ok: true }), { status: 200 });
        }
      })
    }
  };

  async function api(method, p, { body = null, token = '' } = {}) {
    const headers = { Origin: 'https://20268686.xyz', 'CF-Connecting-IP': '10.9.0.1', 'Content-Type': 'application/json' };
    if (token) headers['X-Group-Token'] = token;
    const res = await worker.fetch(
      new Request(`https://api.20268686.xyz${p}`, { method, headers, body: body ? JSON.stringify(body) : undefined }),
      env
    );
    return { status: res.status, data: await res.json() };
  }

  const roomRes = await api('POST', '/groups', { body: { name: 'PK防作弊测试群', nickname: '群主' } });
  const roomId = roomRes.data.room.id;
  const token = roomRes.data.member_token;

  const pkRes = await api('POST', `/groups/${roomId}/pk`, {
    token,
    body: { subject_id: 'probability', subject_name: '概率论', question_ids: ['q1', 'q2'], duration_sec: 300 }
  });
  const pkId = pkRes.data.pk.id;

  // First submission succeeds
  const sub1 = await api('POST', `/groups/${roomId}/pk/${pkId}/submit`, {
    token,
    body: { results: { q1: true, q2: false }, elapsed_sec: 12 }
  });
  assert.equal(sub1.status, 200);

  // Duplicate re-submission attempt is rejected with 409
  const subDup = await api('POST', `/groups/${roomId}/pk/${pkId}/submit`, {
    token,
    body: { results: { q1: true, q2: true }, elapsed_sec: 1 }
  });
  assert.equal(subDup.status, 409);

  // Early end broadcasts group:pk_updated with status === 'ended'
  broadcasted.length = 0;
  const endRes = await api('POST', `/groups/${roomId}/pk/${pkId}/end`, { token, body: {} });
  assert.equal(endRes.status, 200);
  assert.equal(endRes.data.pk.status, 'ended');
  assert.equal(broadcasted.length, 1);
  assert.equal(broadcasted[0].body.event.type, 'group:pk_updated');
  assert.equal(broadcasted[0].body.event.pk.status, 'ended');

  // Post-end submission is rejected with 409 and returns ended pk report
  pkSubmissions.clear();
  const subAfterEnd = await api('POST', `/groups/${roomId}/pk/${pkId}/submit`, {
    token,
    body: { results: { q1: true, q2: true }, elapsed_sec: 20 }
  });
  assert.equal(subAfterEnd.status, 409);
  assert.equal(subAfterEnd.data.pk?.status, 'ended');

  // Worker uses INSERT OR IGNORE instead of ON CONFLICT DO UPDATE for concurrent safety
  const extrasSrc = fs.readFileSync(path.join(ROOT, 'workers/comments-api/src/groupExtras.js'), 'utf8');
  assert.ok(extrasSrc.includes('INSERT OR IGNORE INTO room_pk_submissions'), 'groupExtras must use INSERT OR IGNORE');
  assert.ok(!extrasSrc.includes('ON CONFLICT(pk_id, member_id) DO UPDATE'), 'groupExtras must not overwrite existing PK submissions');
});

test('Audit #6 & #7 & #9: Missing diagrams attached, 6 exam templates match declared totals & cramPrintModal renders images', () => {
  const expectedScores = {
    'english-translation:eng-warmup': { count: 3, score: 45 },
    'signals-and-systems:ss-final-sim': { count: 22, score: 100 },
    'linux-os:lx-paper-new': { count: 31, score: 100 },
    'csapp:csapp-mix-sim': { count: 23, score: 100 },
    'oop-java:oop-mix-sim': { count: 25, score: 100 },
    'computer-networks:cn-calc-drill': { count: 8, score: 100 }
  };

  for (const sub of SUBJECTS) {
    const p = path.join(ROOT, 'public', sub.dataUrl.replace(/^\.\//, ''));
    const data = JSON.parse(fs.readFileSync(p, 'utf8'));
    const Q = data.questions || [];

    if (sub.id === 'computer-networks') {
      for (const qid of ['cn-ap-5', 'cn-ap-15']) {
        const q = Q.find((x) => x.id === qid);
        assert.ok(q && Array.isArray(q.img) && q.img.length === 1, `${qid} must have attached diagram`);
        assert.ok(fs.existsSync(path.join(ROOT, 'public', q.img[0].slice(2))), `${q.img[0]} file exists`);
      }
    }
    if (sub.id === 'analog-electronics') {
      const q = Q.find((x) => x.id === 'ae-hw-ref-8');
      assert.ok(q && Array.isArray(q.img) && q.img.length === 1, 'ae-hw-ref-8 must have attached diagram');
      assert.ok(!q.q.includes('原图待核'), 'ae-hw-ref-8 stem must not retain 原图待核 placeholder');
      assert.ok(fs.existsSync(path.join(ROOT, 'public', q.img[0].slice(2))), `${q.img[0]} file exists`);
    }

    for (const tpl of data.meta?.examTemplates || []) {
      const key = `${sub.id}:${tpl.id}`;
      if (!expectedScores[key]) continue;
      const picked = new Set();
      let score = 0;
      let count = 0;
      for (const rule of tpl.rules || []) {
        let pool = Q.filter((x) => !picked.has(x.id));
        if (rule.types) pool = pool.filter((x) => rule.types.includes(x.t));
        else if (rule.type) pool = pool.filter((x) => x.t === rule.type);
        if (rule.papers?.length) pool = pool.filter((x) => rule.papers.includes(x.paper));
        else if (rule.paper) pool = pool.filter((x) => x.paper === rule.paper);
        if (rule.onlyHighlight) pool = pool.filter((x) => Boolean(x.ex));
        if (rule.excludeHighlight) pool = pool.filter((x) => !x.ex);
        const sel = rule.count ? pool.slice(0, rule.count) : pool;
        for (const x of sel) {
          picked.add(x.id);
          count++;
          score += rule.weight != null ? rule.weight : x.w != null ? x.w : isSubjective(x) ? 20 : 1;
        }
      }
      assert.equal(count, expectedScores[key].count, `${key} question count`);
      assert.equal(score, expectedScores[key].score, `${key} total score`);
    }
  }

  const cramSrc = fs.readFileSync(path.join(ROOT, 'src/views/cramPrintModal.js'), 'utf8');
  assert.ok(cramSrc.includes('renderImageGallery(qImgs'), 'cramPrintModal renders question images');
  assert.ok(cramSrc.includes("String(q.ans || '').slice"), 'cramPrintModal guards missing q.ans safely');

  const cnBuilderSrc = fs.readFileSync(path.join(ROOT, 'scripts/build_math_info_html_subjects.py'), 'utf8');
  assert.ok(cnBuilderSrc.includes('cn_ap_5.svg'), 'build_math_info_html_subjects.py must preserve cn_ap_5.svg');
  assert.ok(cnBuilderSrc.includes('cn_ap_15.svg'), 'build_math_info_html_subjects.py must preserve cn_ap_15.svg');
});
