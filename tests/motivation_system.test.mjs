import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { validateNickname, validateMotto, PRESET_ANON_ALIASES, PRESET_MOTTOS } from '../workers/comments-api/src/motivation.js';
import {
  SKIN_CATALOG,
  TITLE_CATALOG,
  validateNicknameLocal,
  validateMottoLocal,
  resolveCosmeticsMotto,
  evaluateSkinsAndTitles,
  equipSkin,
  equipTitle,
  signWeeklyContract,
  evaluateWeeklyContract,
  mergeCosmeticsState,
  loadCosmeticsState,
  applySkinToDocument
} from '../src/core/skinsAndTitles.js';
import { reconcileReportedLedgerAfterSync, loadReportedLedger } from '../src/core/motivationApi.js';
import { recordFocusChunk } from '../src/core/studyEvents.js';
import { buildTransferBundle, previewAndMergeBundle, commitMergedBundle } from '../src/core/storage/transferBundle.js';

function createMemoryLocalStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
    get length() {
      return map.size;
    },
    key: (i) => [...map.keys()][i] ?? null
  };
}

function createInMemoryMotivationDB() {
  const profiles = new Map();
  const board = new Map(); // `${day_key}::${client_id}`
  const nickReports = new Map();
  const settings = new Map([
    ['comment_moderation_mode', 'post_review'],
    ['show_public_online', 'true'],
    ['show_study_beacon', 'true'],
    ['daily_pool_target_min', '120'] // 2h target for easy test milestone verification
  ]);
  const rateLimits = new Map();
  const comments = [];
  const wikis = [];
  const reports = [];

  return {
    profiles,
    board,
    nickReports,
    comments,
    wikis,
    reports,
    prepare(sql) {
      let args = [];
      return {
        bind(...b) {
          args = b;
          return this;
        },
        async first() {
          if (sql.includes('FROM rate_limits')) {
            return rateLimits.get(args[0]) || null;
          }
          if (sql.includes('FROM study_profiles WHERE client_id = ?')) {
            return profiles.get(args[0]) || null;
          }
          if (sql.includes('COUNT(DISTINCT client_id) AS participants') && sql.includes('day_key >= ? AND day_key <= ?')) {
            const [startKey, endKey] = args;
            const rows = [...board.values()].filter(
              (r) => r.day_key >= startKey && r.day_key <= endKey && r.hidden_from_board === 0 && r.effective_sec > 0
            );
            return {
              total_sec: rows.reduce((s, r) => s + r.effective_sec, 0),
              total_conq: rows.reduce((s, r) => s + r.conquered_count, 0),
              participants: new Set(rows.map((r) => r.client_id)).size
            };
          }
          if (sql.includes('COUNT(DISTINCT day_key) AS active_days') && sql.includes('client_id = ?')) {
            const [startKey, endKey, cid] = args;
            const rows = [...board.values()].filter(
              (r) =>
                r.day_key >= startKey &&
                r.day_key <= endKey &&
                r.client_id === cid &&
                r.hidden_from_board === 0 &&
                r.effective_sec > 0
            );
            return {
              total_sec: rows.reduce((s, r) => s + r.effective_sec, 0),
              total_ans: rows.reduce((s, r) => s + r.answered_count, 0),
              total_conq: rows.reduce((s, r) => s + r.conquered_count, 0),
              active_days: new Set(rows.map((r) => r.day_key)).size
            };
          }
          if (sql.includes('COALESCE(SUM(effective_sec), 0) AS total_sec')) {
            const dayKey = args[0];
            const list = [...board.values()].filter(
              (r) => r.day_key === dayKey && r.hidden_from_board === 0 && r.effective_sec > 0
            );
            return {
              total_sec: list.reduce((s, r) => s + r.effective_sec, 0),
              total_conq: list.reduce((s, r) => s + r.conquered_count, 0),
              participants: list.filter((r) => r.effective_sec >= 60).length,
              qualified: list.filter((r) => r.effective_sec >= 900 || r.conquered_count >= 5).length,
              total_ranked: list.length
            };
          }
          if (sql.includes('FROM daily_study_leaderboard') && sql.includes('WHERE day_key = ? AND client_id = ?')) {
            return board.get(`${args[0]}::${args[1]}`) || null;
          }
          if (sql.includes('FROM daily_study_leaderboard') && sql.includes('LIMIT 1')) {
            const dayKey = args[0];
            const list = [...board.values()]
              .filter((r) => r.day_key === dayKey && r.hidden_from_board === 0 && r.effective_sec > 0)
              .sort((a, b) => b.effective_sec - a.effective_sec || a.updated_at - b.updated_at);
            return list[0] || null;
          }
          if (sql.includes('FROM question_reports WHERE client_id = ?')) {
            return { cnt: reports.filter((x) => x.client_id === args[0] && x.status === 'resolved').length };
          }
          if (sql.includes('FROM wiki_submissions WHERE client_id = ?')) {
            return { cnt: wikis.filter((x) => x.client_id === args[0] && x.status === 'approved').length };
          }
          if (sql.includes('FROM course_comments') && sql.includes('WHERE client_id = ?')) {
            const mine = comments.filter((x) => x.client_id === args[0] && x.status === 'approved');
            const maxLikes = mine.reduce((m, c) => Math.max(m, c.likes || 0), 0);
            const sumLikes = mine.reduce((s, c) => s + (c.likes || 0), 0);
            return { cnt: mine.length, max_likes: maxLikes, sum_likes: sumLikes };
          }
          return null;
        },
        async all() {
          if (sql.includes('FROM site_settings')) {
            return { results: [...settings.entries()].map(([key, value]) => ({ key, value })) };
          }
          if (sql.includes('GROUP BY l.client_id') && sql.includes('l.day_key >= ? AND l.day_key <= ?')) {
            const [startKey, endKey] = args;
            const grouped = new Map();
            for (const r of board.values()) {
              if (r.day_key < startKey || r.day_key > endKey || r.hidden_from_board !== 0 || r.effective_sec <= 0) {
                continue;
              }
              const cur = grouped.get(r.client_id) || {
                client_id: r.client_id,
                total_sec: 0,
                total_ans: 0,
                total_conq: 0,
                days: new Set(),
                last_updated_at: 0
              };
              cur.total_sec += r.effective_sec;
              cur.total_ans += r.answered_count;
              cur.total_conq += r.conquered_count;
              cur.days.add(r.day_key);
              cur.last_updated_at = Math.max(cur.last_updated_at, r.updated_at || 0);
              grouped.set(r.client_id, cur);
            }
            const results = [...grouped.values()]
              .map((g) => {
                const p = profiles.get(g.client_id) || {};
                return {
                  ...p,
                  client_id: g.client_id,
                  total_sec: g.total_sec,
                  total_ans: g.total_ans,
                  total_conq: g.total_conq,
                  active_days: g.days.size,
                  last_updated_at: g.last_updated_at
                };
              })
              .sort((a, b) => b.total_sec - a.total_sec || b.active_days - a.active_days || a.last_updated_at - b.last_updated_at);
            return { results };
          }
          if (sql.includes('FROM daily_study_leaderboard l') && sql.includes('JOIN study_profiles p')) {
            const dayKey = args[0];
            const includeHidden = !sql.includes('hidden_from_board = 0');
            const nickOnly = sql.includes("p.display_mode = 'nickname'");
            const subLike = sql.includes('l.subject_sec_json LIKE ?') ? String(args[1] || '').replace(/%/g, '') : '';
            const results = [...board.values()]
              .filter((r) => {
                if (r.day_key !== dayKey) return false;
                if (!includeHidden && (r.hidden_from_board !== 0 || r.effective_sec <= 0)) return false;
                if (subLike && !String(r.subject_sec_json || '').includes(subLike)) return false;
                if (nickOnly) {
                  const p = profiles.get(r.client_id);
                  const hasNick = Boolean(p && p.display_mode === 'nickname' && p.nickname);
                  const hasCustomMotto = Boolean(p && String(p.motto_id || '').startsWith('custom:'));
                  if (!hasNick && !hasCustomMotto) return false;
                }
                return true;
              })
              .sort((a, b) => b.effective_sec - a.effective_sec || a.updated_at - b.updated_at)
              .map((r) => {
                const p = profiles.get(r.client_id) || {};
                return { ...p, ...r };
              });
            return { results };
          }
          if (sql.includes('FROM nickname_reports')) {
            return { results: [...nickReports.values()] };
          }
          return { results: [] };
        },
        async run() {
          if (sql.includes('INSERT INTO rate_limits')) {
            rateLimits.set(args[0], { window_start: args[1], count: 1 });
            return { success: true };
          }
          if (sql.includes('UPDATE rate_limits SET count = count + 1')) {
            const row = rateLimits.get(args[0]);
            if (row) row.count += 1;
            return { success: true };
          }
          if (sql.includes('INSERT INTO site_settings')) {
            settings.set(args[0], args[1]);
            return { success: true };
          }
          if (sql.includes('INSERT OR IGNORE INTO study_profiles')) {
            const [client_id, anon_alias, created_at, updated_at] = args;
            if (!profiles.has(client_id)) {
              profiles.set(client_id, {
                client_id,
                display_mode: 'anon',
                anon_alias,
                nickname: '',
                motto_id: 'steady',
                equipped_title: '',
                equipped_skin: 'default',
                nickname_changed_day: '',
                nickname_changes_today: 0,
                nickname_banned: 0,
                crown_count: 0,
                crown_total_sec: 0,
                cheers_sent: 0,
                cheers_received: 0,
                created_at,
                updated_at
              });
            }
            return { success: true };
          }
          if (sql.includes('INSERT INTO daily_study_leaderboard')) {
            const [
              day_key, client_id, effective_sec, answered_count, conquered_count,
              active_subject_id, subject_sec_json, last_study_at, continuous_no_answer_sec,
              suspicious_flags, updated_at
            ] = args;
            const key = `${day_key}::${client_id}`;
            if (!board.has(key)) {
              board.set(key, {
                day_key,
                client_id,
                effective_sec,
                answered_count,
                conquered_count,
                active_subject_id: active_subject_id || '',
                subject_sec_json,
                last_study_at,
                continuous_no_answer_sec,
                suspicious_flags,
                hidden_from_board: 0,
                updated_at
              });
            }
            return { success: true };
          }
          if (sql.includes('UPDATE daily_study_leaderboard') && sql.includes('AND last_study_at = ?')) {
            const [
              effective_sec, answered_count, conquered_count, sub1, sub2,
              subject_sec_json, last_study_at, continuous_no_answer_sec,
              suspicious_delta, updated_at, day_key, client_id, prev_last
            ] = args;
            const key = `${day_key}::${client_id}`;
            const prev = board.get(key);
            if (!prev || prev.last_study_at !== prev_last) {
              return { success: true, meta: { changes: 0 } };
            }
            Object.assign(prev, {
              effective_sec,
              answered_count,
              conquered_count,
              active_subject_id: sub1 ? sub2 : prev.active_subject_id,
              subject_sec_json,
              last_study_at,
              continuous_no_answer_sec,
              suspicious_flags: prev.suspicious_flags + (suspicious_delta || 0),
              updated_at
            });
            return { success: true, meta: { changes: 1 } };
          }
          if (sql.includes('UPDATE study_profiles') && sql.includes('crown_count = crown_count + ?')) {
            const [dc, dsec, now, cid] = args;
            const p = profiles.get(cid);
            if (p) {
              p.crown_count += dc;
              p.crown_total_sec += dsec;
              p.updated_at = now;
            }
            return { success: true };
          }
          if (sql.includes('UPDATE study_profiles') && sql.includes('cheers_sent = cheers_sent + 1')) {
            const [now, cid] = args;
            const p = profiles.get(cid);
            if (p) {
              p.cheers_sent += 1;
              p.updated_at = now;
            }
            return { success: true };
          }
          if (sql.includes('UPDATE study_profiles') && sql.includes('SET display_mode = ?, anon_alias = ?')) {
            const [dm, anon, nick, motto, title, skin, chDay, chCnt, now, cid] = args;
            const p = profiles.get(cid);
            if (p) {
              Object.assign(p, {
                display_mode: dm,
                anon_alias: anon,
                nickname: nick,
                motto_id: motto,
                equipped_title: title,
                equipped_skin: skin,
                nickname_changed_day: chDay,
                nickname_changes_today: chCnt,
                updated_at: now
              });
            }
            return { success: true };
          }
          if (sql.includes("UPDATE study_profiles SET display_mode = 'anon', nickname = '', nickname_banned = 1")) {
            const [now, cid] = args;
            const p = profiles.get(cid);
            if (p) {
              Object.assign(p, {
                display_mode: 'anon',
                nickname: '',
                nickname_banned: 1,
                motto_id: String(p.motto_id || '').startsWith('custom:') ? 'steady' : p.motto_id,
                updated_at: now
              });
            }
            return { success: true };
          }
          if (sql.includes("UPDATE study_profiles SET motto_id = 'steady', updated_at = ?")) {
            const [now, cid] = args;
            const p = profiles.get(cid);
            if (p) Object.assign(p, { motto_id: 'steady', updated_at: now });
            return { success: true };
          }
          if (sql.includes('UPDATE study_profiles SET display_mode = \'anon\', nickname = \'\', updated_at = ?')) {
            const [now, cid] = args;
            const p = profiles.get(cid);
            if (p) Object.assign(p, { display_mode: 'anon', nickname: '', updated_at: now });
            return { success: true };
          }
          if (sql.includes('UPDATE study_profiles SET nickname_banned = 0')) {
            const [now, cid] = args;
            const p = profiles.get(cid);
            if (p) Object.assign(p, { nickname_banned: 0, updated_at: now });
            return { success: true };
          }
          if (sql.includes('UPDATE daily_study_leaderboard SET hidden_from_board =')) {
            const hide = sql.includes('hidden_from_board = 1') ? 1 : 0;
            const [now, dayKey, cid] = args;
            const row = board.get(`${dayKey}::${cid}`);
            if (row) {
              row.hidden_from_board = hide;
              row.updated_at = now;
            }
            return { success: true };
          }
          if (sql.includes('INSERT INTO nickname_reports')) {
            const [id, target_client_id, reported_nickname, reason, reporter_client_id, created_at] = args;
            nickReports.set(id, {
              id,
              target_client_id,
              reported_nickname,
              reason,
              reporter_client_id,
              status: 'open',
              created_at,
              reviewed_at: ''
            });
            return { success: true };
          }
          if (sql.includes('UPDATE nickname_reports SET status =')) {
            if (sql.includes('WHERE target_client_id = ?')) {
              const [nowIso, cid] = args;
              for (const r of nickReports.values()) {
                if (r.target_client_id === cid && r.status === 'open') {
                  r.status = 'resolved';
                  r.reviewed_at = nowIso;
                }
              }
            } else {
              const [st, nowIso, rid] = args;
              const r = nickReports.get(rid);
              if (r) {
                r.status = st;
                r.reviewed_at = nowIso;
              }
            }
            return { success: true };
          }
          return { success: true };
        }
      };
    }
  };
}

test('Motivation Nickname Moderation: enforces length, charset, anti-evasion profanity, anti-ad, anti-cheating & impersonation', () => {
  // Valid names (including benign CS/EE technical names that must NOT false-positive)
  for (const okName of ['概率论稳赢', '模电小能手_01', 'Gauss·2026', '拉普拉斯喵', 'SignalSystem', 'squareRoot', 'AVX向量']) {
    const srv = validateNickname(okName);
    const cli = validateNicknameLocal(okName);
    assert.equal(srv.ok, true, `Expected valid server nickname: ${okName}`);
    assert.equal(cli.ok, true, `Expected valid local nickname: ${okName}`);
  }

  // Invalid / abusive / spam / obfuscated / Traditional / spaced-digit names
  const badNames = [
    'a', // too short
    '这是一个非常非常非常非常长的违规测试昵称', // too long
    '123456', // pure digits
    '大傻逼学霸', // profanity
    '傻_逼_123', // obfuscated profanity
    '傻1逼学霸', // digit-interleaved evasion
    'f1u2c3k', // digit-interleaved EN evasion
    'f.u.c.k.u', // obfuscated EN profanity
    '傻\u200B逼', // zero-width evasion
    '加微13800138000', // contact/phone
    '138-0013-8000', // hyphenated phone digits (>=7 digits)
    '期末代考包过', // cheating solicitation
    '官方管理员', // impersonation
    '系統通知員', // Traditional impersonation
    'admin', // exact impersonation token
    'test.com', // URL/domain
    '哈哈哈哈哈哈哈' // repeated char spam
  ];
  for (const bad of badNames) {
    const srv = validateNickname(bad);
    const cli = validateNicknameLocal(bad);
    assert.equal(srv.ok, false, `Expected rejected server nickname: ${bad}`);
    assert.equal(cli.ok, false, `Expected rejected local nickname: ${bad}`);
  }

  assert.ok(PRESET_ANON_ALIASES.length >= 20);
  assert.ok(PRESET_MOTTOS.length >= 8);
});

test('Motivation Worker E2E: anti-cheat heartbeat, beacon crown, subject leader, pool, profile compliance, cheers & admin ban', async () => {
  const worker = (await import('../workers/comments-api/src/index.js')).default;
  const db = createInMemoryMotivationDB();
  db.reports.push({ client_id: 'student_alpha_001', status: 'resolved' });
  db.wikis.push({ client_id: 'student_alpha_001', status: 'approved' });
  db.comments.push({ client_id: 'student_alpha_001', status: 'approved', likes: 12 });

  const env = { ADMIN_TOKEN: 'admin-secret-xyz', DB: db };
  const req = (method, p, body = null, extraHeaders = {}) =>
    worker.fetch(
      new Request(`https://api.example${p}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '10.0.0.8',
          ...extraHeaders
        },
        body: body != null ? JSON.stringify(body) : undefined
      }),
      env
    );

  // 1. Anti-cheat heartbeat cap: claiming 250s on first ping is capped to <= 65s and flagged
  const hb1 = await req('POST', '/motivation/heartbeat', {
    client_id: 'student_alpha_001',
    subject_id: 'probability',
    delta_effective_sec: 250,
    delta_answered: 4,
    delta_conquered: 2
  });
  assert.equal(hb1.status, 200);
  const hb1Body = await hb1.json();
  assert.equal(hb1Body.creditedSec, 65);
  assert.equal(hb1Body.beacon.isSelf, true);
  assert.equal(hb1Body.beacon.isAnon, true);
  assert.equal(hb1Body.me.isCrown, true);
  assert.equal(hb1Body.subjectLeader.subjectId, 'probability');
  assert.equal(hb1Body.contributorHonors.resolvedReports, 1);
  assert.equal(hb1Body.contributorHonors.approvedWikis, 1);
  assert.equal(hb1Body.contributorHonors.maxCommentLikes, 12);

  // 1b. Immediate rapid-fire spam heartbeat (<5s elapsed) gets 0s credit (no +10s wall-clock inflation!)
  const hb1Spam = await req('POST', '/motivation/heartbeat', {
    client_id: 'student_alpha_001',
    subject_id: 'probability',
    delta_effective_sec: 60,
    delta_answered: 0,
    delta_conquered: 0
  });
  assert.equal(hb1Spam.status, 200);
  const hb1SpamBody = await hb1Spam.json();
  assert.equal(hb1SpamBody.creditedSec, 0);

  // 2. Rejected offensive nickname; valid nickname accepted; daily limit enforced after 2 edits
  const badProf = await req('POST', '/motivation/profile', {
    client_id: 'student_alpha_001',
    display_mode: 'nickname',
    nickname: '代考包过vx1234567'
  });
  assert.equal(badProf.status, 400);

  const goodProf = await req('POST', '/motivation/profile', {
    client_id: 'student_alpha_001',
    display_mode: 'nickname',
    nickname: '概率论灯塔侠',
    motto_id: 'errors',
    equipped_skin: 'gilded-library',
    equipped_title: 'beacon_crown'
  });
  assert.equal(goodProf.status, 200);
  const goodProfBody = await goodProf.json();
  assert.equal(goodProfBody.beacon.displayName, '概率论灯塔侠');
  assert.equal(goodProfBody.beacon.isAnon, false);

  // 3. Second student studies Analog Electronics and gets per-subject leader for analog-electronics
  const hb2 = await req('POST', '/motivation/heartbeat', {
    client_id: 'student_beta_002',
    subject_id: 'analog-electronics',
    delta_effective_sec: 60,
    delta_answered: 3,
    delta_conquered: 1
  });
  assert.equal(hb2.status, 200);
  const hb2Body = await hb2.json();
  assert.equal(hb2Body.me.rank, 2);
  assert.equal(hb2Body.subjectLeader.subjectId, 'analog-electronics');
  assert.equal(hb2Body.subjectLeader.isSelf, true);
  assert.equal(hb2Body.pool.totalEffectiveSec, 125);
  assert.equal(hb2Body.pool.totalConquered, 3);

  // 4. Ambient zero-text cheer + cooldown enforcement
  const c1 = await req('POST', '/motivation/cheer', {
    client_id: 'student_beta_002',
    subject_id: 'analog-electronics',
    kind: 'spark'
  });
  assert.equal(c1.status, 200);
  const c2 = await req('POST', '/motivation/cheer', {
    client_id: 'student_beta_002',
    subject_id: 'analog-electronics',
    kind: 'clap'
  });
  assert.equal(c2.status, 429);

  // 5. Beta reports Alpha's nickname -> Admin bans Alpha's custom nickname -> Alpha reverts to anon automatically
  const repRes = await req('POST', '/motivation/report-nickname', {
    client_id: 'student_beta_002',
    public_ref: goodProfBody.beacon.publicRef,
    reason: '测试举报流程'
  });
  assert.equal(repRes.status, 201);

  const adminView = await req('GET', '/admin/motivation', null, { Authorization: 'Bearer admin-secret-xyz' });
  assert.equal(adminView.status, 200);
  const adminViewBody = await adminView.json();
  assert.equal(adminViewBody.reports.length, 1);
  assert.equal(adminViewBody.board.length, 2);

  const banRes = await req(
    'POST',
    '/admin/motivation/moderate',
    { action: 'ban_nickname', client_id: 'student_alpha_001' },
    { Authorization: 'Bearer admin-secret-xyz' }
  );
  assert.equal(banRes.status, 200);

  const afterBanSnap = await req('GET', '/motivation/snapshot', null, { 'X-Client-Id': 'student_alpha_001' });
  const afterBanBody = await afterBanSnap.json();
  assert.equal(afterBanBody.beacon.isAnon, true);
  assert.equal(afterBanBody.me.profile.nicknameBanned, true);

  const retryNick = await req('POST', '/motivation/profile', {
    client_id: 'student_alpha_001',
    display_mode: 'nickname',
    nickname: '新的昵称'
  });
  assert.equal(retryNick.status, 403);
});

test('Skins Assets, Wardrobe Progression, Weekly Contract, CSS Balance & Cloud Sync Merge', () => {
  // 1. All 6 exclusive skins reference real optimized WebP artwork on disk
  const exclusiveSkins = SKIN_CATALOG.filter((s) => s.id !== 'default');
  assert.equal(exclusiveSkins.length, 6);
  for (const sk of exclusiveSkins) {
    const cardPath = path.resolve(process.cwd(), 'public', sk.cardArt.replace(/^\.\//, ''));
    const bgPath = path.resolve(process.cwd(), 'public', sk.bgArt.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(cardPath), `Missing skin card artwork: ${cardPath}`);
    assert.ok(fs.existsSync(bgPath), `Missing skin bg artwork: ${bgPath}`);
    assert.ok(fs.statSync(cardPath).size > 5000, `Skin card artwork unexpectedly empty: ${sk.id}`);
    assert.ok(fs.statSync(cardPath).size < 180_000, `Skin card artwork too heavy: ${sk.id}`);
  }

  // 2. motivationSkins.css exists with balanced braces and defines all 6 skins
  const css = fs.readFileSync(path.resolve(process.cwd(), 'src/styles/motivationSkins.css'), 'utf8');
  assert.equal((css.match(/\{/g) || []).length, (css.match(/\}/g) || []).length, 'Unbalanced braces in motivationSkins.css');
  for (const sk of exclusiveSkins) {
    assert.ok(css.includes(`[data-skin="${sk.id}"]`), `CSS missing skin rules for ${sk.id}`);
  }
  assert.ok(TITLE_CATALOG.length >= 15);

  // 3. Local evaluation, unlock persistence, equip guard, weekly contract & transfer bundle sync merge
  const prevLS = globalThis.localStorage;
  globalThis.localStorage = createMemoryLocalStorage();
  try {
    // Locked skin cannot be equipped before unlocking
    const lockedRes = equipSkin('gilded-library');
    assert.equal(lockedRes.ok, false);

    // Crown snapshot unlocks gilded-library & beacon_crown permanently
    const eval1 = evaluateSkinsAndTitles({
      cloudSnapshot: {
        me: { isCrown: true, isTop3: true, effectiveSec: 1800, profile: { crownCount: 1, cheersSent: 3 } },
        pool: { milestoneReached: true },
        contributorHonors: { resolvedReports: 1, approvedWikis: 1, maxCommentLikes: 8 }
      }
    });
    assert.equal(eval1.skins.find((s) => s.id === 'gilded-library').unlocked, true);
    assert.equal(eval1.skins.find((s) => s.id === 'song-celadon').unlocked, true);
    assert.equal(eval1.titles.find((t) => t.id === 'beacon_crown').unlocked, true);
    assert.equal(eval1.titles.find((t) => t.id === 'errata_detective').unlocked, true);
    assert.equal(eval1.titles.find((t) => t.id === 'warm_lantern').unlocked, true);

    assert.equal(equipSkin('gilded-library').ok, true);
    assert.equal(equipTitle('beacon_crown').ok, true);

    // Weekly contract signing works
    const c = signWeeklyContract({ targetDays: 5, minDailyMin: 20 });
    assert.equal(c.signed, true);
    assert.equal(evaluateWeeklyContract().targetDays, 5);

    // Cloud transfer bundle preserves & merges cosmetics cleanly across devices
    const bundle = buildTransferBundle(null);
    assert.equal(bundle.v3.cosmetics.equippedSkin, 'gilded-library');
    assert.equal(bundle.v3.cosmetics.equippedTitle, 'beacon_crown');

    // Simulate fresh second device receiving bundle
    globalThis.localStorage.clear();
    const { mergedMap, mergedV3 } = previewAndMergeBundle(bundle);
    const committed = commitMergedBundle(bundle, mergedMap, mergedV3);
    assert.equal(committed.ok, true);
    const restored = loadCosmeticsState();
    assert.equal(restored.equippedSkin, 'gilded-library');
    assert.equal(restored.equippedTitle, 'beacon_crown');
    assert.ok(restored.unlockedSkins['song-celadon'] > 0);

    // Merge helper unions unlocked skins, blocks un-unlocked titles, and never resurrects cleared nicknames
    const merged = mergeCosmeticsState(
      {
        equippedSkin: 'default',
        equippedTitle: 'beacon_crown',
        nickname: '旧昵称',
        unlockedSkins: { default: 1, oscilloscope: 100 },
        unlockedTitles: { beacon_crown: 100 },
        updatedAt: 50
      },
      {
        equippedSkin: 'song-celadon',
        equippedTitle: 'crown_legend', // NOT unlocked -> must be cleared!
        nickname: '', // intentionally cleared on newer device -> must NOT resurrect '旧昵称'
        unlockedSkins: { default: 1, 'song-celadon': 200 },
        unlockedTitles: {},
        updatedAt: 300
      }
    );
    assert.equal(merged.equippedSkin, 'song-celadon');
    assert.equal(merged.equippedTitle, '');
    assert.equal(merged.nickname, '');
    assert.equal(merged.unlockedSkins.oscilloscope, 100);
    assert.equal(merged.unlockedSkins['song-celadon'], 200);

    // Cross-device Cloud Sync reconciliation prevents Device B from double-reporting imported study time
    recordFocusChunk({ subjectId: 'probability', effectiveSec: 600, staySec: 600 });
    reconcileReportedLedgerAfterSync();
    const recLedger = loadReportedLedger();
    assert.equal(recLedger.effectiveSec, 600);

    // applySkinToDocument coordinates data-color-mode cleanly with dark/light skins and restores base mode on default
    const prevDoc = globalThis.document;
    let metaColor = '#f7f8fc';
    const props = new Map();
    globalThis.document = {
      baseURI: 'https://20268686.xyz/',
      documentElement: {
        dataset: { colorMode: 'warm', theme: 'warm' },
        style: {
          setProperty: (k, v) => props.set(k, v),
          removeProperty: (k) => props.delete(k)
        }
      },
      getElementById: (id) =>
        id === 'themeColorMeta' ? { setAttribute: (_a, v) => { metaColor = v; } } : null
    };
    try {
      applySkinToDocument('gilded-library');
      assert.equal(globalThis.document.documentElement.dataset.colorMode, 'dark');
      assert.equal(globalThis.document.documentElement.dataset.skinTone, 'dark');
      applySkinToDocument('song-celadon');
      assert.equal(globalThis.document.documentElement.dataset.colorMode, 'light');
      assert.equal(globalThis.document.documentElement.dataset.skinTone, 'light');
      applySkinToDocument('default');
      assert.equal(globalThis.document.documentElement.dataset.skin, undefined);
      assert.equal(metaColor, '#f7f8fc');
    } finally {
      globalThis.document = prevDoc;
    }
  } finally {
    globalThis.localStorage = prevLS;
  }
});

test('Custom Lighthouse Motto: compliance validation, Worker E2E persistence, daily limit, report & admin reset/ban', async () => {
  // 1. Local & server validation parity
  for (const okMotto of ['稳住节奏，期末高分上岸！', '毛概必过，冲鸭~', 'Gauss 2026，每天攻克一章', '今天把模电刷穿！']) {
    assert.equal(validateMotto(okMotto).ok, true, `Expected valid server motto: ${okMotto}`);
    assert.equal(validateMottoLocal(okMotto).ok, true, `Expected valid local motto: ${okMotto}`);
  }
  for (const badMotto of [
    'a', // too short
    '这是一句超过二十四个字符限制的超长自定义灯塔宣言测试文本', // too long (>24)
    '123456', // pure digits
    '！！！。。。', // pure punctuation
    '傻逼都别卷了', // profanity
    '傻1逼加油', // digit-interleaved profanity
    'f1u2c3k exam', // EN profanity evasion
    '期末代考包过加v12345', // exam cheating / ad
    '加微13800138000', // phone/contact
    'https://spam.xyz', // URL
    '官方管理员认证', // impersonation
    '哈哈哈哈哈哈哈' // repeated char spam
  ]) {
    assert.equal(validateMotto(badMotto).ok, false, `Expected rejected server motto: ${badMotto}`);
    assert.equal(validateMottoLocal(badMotto).ok, false, `Expected rejected local motto: ${badMotto}`);
  }

  // 2. Worker E2E custom motto lifecycle
  const worker = (await import('../workers/comments-api/src/index.js')).default;
  const db = createInMemoryMotivationDB();
  const env = { ADMIN_TOKEN: 'admin-secret-motto', DB: db };
  const req = (method, p, body = null, extraHeaders = {}) =>
    worker.fetch(
      new Request(`https://api.example${p}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '10.0.1.9',
          ...extraHeaders
        },
        body: body != null ? JSON.stringify(body) : undefined
      }),
      env
    );

  // Heartbeat so student appears on board while staying anonymous
  const hb = await req('POST', '/motivation/heartbeat', {
    client_id: 'student_motto_001',
    subject_id: 'maogai',
    delta_effective_sec: 60,
    delta_answered: 2
  });
  assert.equal(hb.status, 200);

  // Reject offending custom motto
  const badRes = await req('POST', '/motivation/profile', {
    client_id: 'student_motto_001',
    motto_mode: 'custom',
    custom_motto: '代考包过vx123456'
  });
  assert.equal(badRes.status, 400);

  // Accept compliant custom motto on anonymous learner
  const okRes = await req('POST', '/motivation/profile', {
    client_id: 'student_motto_001',
    display_mode: 'anon',
    motto_mode: 'custom',
    custom_motto: '稳住节奏，期末满绩上岸！'
  });
  assert.equal(okRes.status, 200);
  const okBody = await okRes.json();
  assert.equal(okBody.beacon.mottoMode, 'custom');
  assert.equal(okBody.beacon.isCustomMotto, true);
  assert.equal(okBody.beacon.mottoText, '稳住节奏，期末满绩上岸！');
  assert.equal(okBody.me.profile.customMotto, '稳住节奏，期末满绩上岸！');
  assert.equal(okBody.me.profile.remainingMottoChanges, 2);

  // Another student can report an anonymous learner's custom motto!
  const repRes = await req('POST', '/motivation/report-nickname', {
    client_id: 'student_reporter_002',
    public_ref: okBody.beacon.publicRef,
    reason: '测试举报自定义宣言'
  });
  assert.equal(repRes.status, 201);
  assert.equal(db.nickReports.size, 1);
  const storedReport = [...db.nickReports.values()][0];
  assert.ok(storedReport.reported_nickname.includes('稳住节奏，期末满绩上岸！'));

  // Daily change limit enforced after 3 distinct custom mottos
  assert.equal(
    (await req('POST', '/motivation/profile', { client_id: 'student_motto_001', motto_mode: 'custom', custom_motto: '第二条冲刺宣言' })).status,
    200
  );
  assert.equal(
    (await req('POST', '/motivation/profile', { client_id: 'student_motto_001', motto_mode: 'custom', custom_motto: '第三条冲刺宣言' })).status,
    200
  );
  const fourth = await req('POST', '/motivation/profile', {
    client_id: 'student_motto_001',
    motto_mode: 'custom',
    custom_motto: '第四条应被限流'
  });
  assert.equal(fourth.status, 429);

  // Admin can reset custom motto back to preset cleanly
  const resetRes = await req(
    'POST',
    '/admin/motivation/moderate',
    { action: 'reset_motto', client_id: 'student_motto_001' },
    { Authorization: 'Bearer admin-secret-motto' }
  );
  assert.equal(resetRes.status, 200);
  const snapAfterReset = await (await req('GET', '/motivation/snapshot', null, { 'X-Client-Id': 'student_motto_001' })).json();
  assert.equal(snapAfterReset.beacon.isCustomMotto, false);
  assert.equal(snapAfterReset.beacon.mottoId, 'steady');

  // Admin ban blocks future custom mottos too
  await req(
    'POST',
    '/admin/motivation/moderate',
    { action: 'ban_nickname', client_id: 'student_motto_001' },
    { Authorization: 'Bearer admin-secret-motto' }
  );
  const bannedMottoRes = await req('POST', '/motivation/profile', {
    client_id: 'student_motto_001',
    motto_mode: 'custom',
    custom_motto: '封禁后尝试自定义宣言'
  });
  assert.equal(bannedMottoRes.status, 403);

  // Cosmetics merge preserves custom motto & resolveCosmeticsMotto returns custom text
  const merged = mergeCosmeticsState(
    { mottoMode: 'preset', mottoId: 'steady', customMotto: '', updatedAt: 10 },
    { mottoMode: 'custom', mottoId: 'steady', customMotto: '期末全科冲满绩！', updatedAt: 99 }
  );
  assert.equal(merged.mottoMode, 'custom');
  assert.equal(merged.customMotto, '期末全科冲满绩！');
  assert.equal(resolveCosmeticsMotto(merged).mottoText, '期末全科冲满绩！');
});

test('Leaderboard Audit Fixes: tie gap>=1s, sub-60s participant & subject board consistency, profile preserves subject snapshot, and cross-timezone ledger', async () => {
  const worker = (await import('../workers/comments-api/src/index.js')).default;
  const db = createInMemoryMotivationDB();
  const env = { ADMIN_TOKEN: 'admin-secret-audit', DB: db };
  const req = (method, p, body = null, extraHeaders = {}) =>
    worker.fetch(
      new Request(`https://api.example${p}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '10.0.2.9',
          ...extraHeaders
        },
        body: body != null ? JSON.stringify(body) : undefined
      }),
      env
    );

  // Two learners both log 45s in probability (tie on effective_sec, < 60s)
  const a1 = await (
    await req('POST', '/motivation/heartbeat', {
      client_id: 'tie_learner_alpha',
      subject_id: 'probability',
      delta_effective_sec: 45,
      delta_answered: 2
    })
  ).json();
  assert.equal(a1.pool.participantsCount, 1);
  assert.equal(a1.subjectTopList.length, 1);
  assert.equal(a1.me.subjectRank, 1);
  assert.equal(a1.me.isSubjectLeader, false); // <60s should not unlock subject_pilot crown yet

  const b1 = await (
    await req('POST', '/motivation/heartbeat', {
      client_id: 'tie_learner_beta',
      subject_id: 'probability',
      delta_effective_sec: 45,
      delta_answered: 2
    })
  ).json();
  assert.equal(b1.me.rank, 2);
  assert.ok(b1.me.gapToPrevSec >= 1, 'Tied #2 learner must never see "距上一名仅差 0 秒"');
  assert.equal(b1.me.subjectRank, 2);
  assert.ok(b1.me.subjectGapToPrevSec >= 1, 'Tied #2 in subject track must have gap >= 1s');

  // Updating profile with subject_id preserves subjectTopList in returned snapshot
  const profRes = await (
    await req('POST', '/motivation/profile', {
      client_id: 'tie_learner_beta',
      subject_id: 'probability',
      display_mode: 'nickname',
      nickname: '概率冲刺生'
    })
  ).json();
  assert.equal(profRes.ok, true);
  assert.equal(profRes.subjectTopList.length, 2);
  assert.equal(profRes.subjectTopList[1].displayName, '概率冲刺生');

  // Seed yesterday record for alpha so 7d steady board aggregates 2 active days and yesterday review finds alpha
  const yDate = new Date(Date.now() + 8 * 3600 * 1000 - 86400 * 1000);
  const yKey = `${yDate.getUTCFullYear()}-${String(yDate.getUTCMonth() + 1).padStart(2, '0')}-${String(yDate.getUTCDate()).padStart(2, '0')}`;
  db.board.set(`${yKey}::tie_learner_alpha`, {
    day_key: yKey,
    client_id: 'tie_learner_alpha',
    effective_sec: 600,
    answered_count: 12,
    conquered_count: 3,
    active_subject_id: 'probability',
    subject_sec_json: JSON.stringify({ probability: 600 }),
    last_study_at: Date.now() - 86400 * 1000,
    continuous_no_answer_sec: 0,
    suspicious_flags: 0,
    hidden_from_board: 0,
    updated_at: Date.now() - 86400 * 1000
  });

  const yestRes = await (
    await req('GET', '/motivation/history?range=yesterday', null, { 'X-Client-Id': 'tie_learner_alpha' })
  ).json();
  assert.equal(yestRes.ok, true);
  assert.equal(yestRes.range, 'yesterday');
  assert.equal(yestRes.list.length, 1);
  assert.equal(yestRes.list[0].effectiveSec, 600);

  const weekRes = await (
    await req('GET', '/motivation/history?range=7d', null, { 'X-Client-Id': 'tie_learner_alpha' })
  ).json();
  assert.equal(weekRes.ok, true);
  assert.equal(weekRes.range, '7d');
  assert.equal(weekRes.list[0].effectiveSec, 645);
  assert.equal(weekRes.list[0].activeDays, 2);
  assert.equal(weekRes.me.rank, 1);
  assert.equal(weekRes.me.activeDays, 2);

  // Cross-timezone reported ledger keeps baseline across China midnight while local date is unchanged,
  // and resets cleanly when local date rolls over.
  const prevLS = globalThis.localStorage;
  globalThis.localStorage = createMemoryLocalStorage();
  try {
    globalThis.localStorage.setItem(
      'feh-motivation-reported-v1',
      JSON.stringify({
        dayKey: '2027-01-01',
        localDateKey: '2027-01-01',
        effectiveSec: 300,
        answered: 10,
        conquered: 2,
        subjectSec: { probability: 300 }
      })
    );
    const sameLocalNextChina = loadReportedLedger('2027-01-02', { localDateKey: '2027-01-01' });
    assert.equal(sameLocalNextChina.effectiveSec, 300);

    const nextLocalSameChina = loadReportedLedger('2027-01-01', { localDateKey: '2027-01-02' });
    assert.equal(nextLocalSameChina.effectiveSec, 0);
  } finally {
    globalThis.localStorage = prevLS;
  }
});
