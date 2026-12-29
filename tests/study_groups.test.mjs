import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';

if (!globalThis.crypto) globalThis.crypto = webcrypto;

function createLocalStorageMock() {
  const store = new Map();
  return {
    getItem(k) {
      return store.has(k) ? store.get(k) : null;
    },
    setItem(k, v) {
      store.set(String(k), String(v));
    },
    removeItem(k) {
      store.delete(k);
    },
    clear() {
      store.clear();
    },
    key(i) {
      return [...store.keys()][i] ?? null;
    },
    get length() {
      return store.size;
    }
  };
}

function createGroupsD1Mock() {
  const rateLimits = new Map();
  const rooms = new Map(); // id -> row
  const members = new Map(); // id -> row
  const messages = []; // auto-increment id
  let nextMsgId = 1;

  return {
    rooms,
    members,
    messages,
    prepare(sql) {
      const s = sql.replace(/\s+/g, ' ').trim();
      let params = [];
      const stmt = {
        bind(...args) {
          params = args;
          return stmt;
        },
        async first() {
          if (s.startsWith('SELECT window_start, count FROM rate_limits WHERE ip_hash = ?')) {
            return rateLimits.get(params[0]) || null;
          }
          if (s.startsWith('SELECT id FROM study_rooms WHERE invite_code = ?')) {
            for (const r of rooms.values()) {
              if (r.invite_code === params[0]) return { id: r.id };
            }
            return null;
          }
          if (s.startsWith('SELECT * FROM study_rooms WHERE invite_code = ?')) {
            for (const r of rooms.values()) {
              if (r.invite_code === params[0]) return { ...r };
            }
            return null;
          }
          if (s.startsWith('SELECT * FROM study_rooms WHERE id = ?')) {
            const r = rooms.get(params[0]);
            return r ? { ...r } : null;
          }
          if (
            s.startsWith(
              'SELECT id, room_id, nickname, role, profile_tag, joined_at, last_seen_at FROM room_members WHERE room_id = ? AND member_token_hash = ?'
            ) ||
            s.startsWith('SELECT id, nickname, role, profile_tag FROM room_members WHERE room_id = ? AND member_token_hash = ?')
          ) {
            for (const m of members.values()) {
              if (m.room_id === params[0] && m.member_token_hash === params[1]) return { ...m };
            }
            return null;
          }
          if (s.startsWith('SELECT COUNT(*) AS cnt FROM room_members WHERE room_id = ?')) {
            let cnt = 0;
            for (const m of members.values()) {
              if (m.room_id === params[0]) cnt += 1;
            }
            return { cnt };
          }
          if (s.startsWith('SELECT id, nickname, role FROM room_members WHERE id = ? AND room_id = ?')) {
            const m = members.get(params[0]);
            return m && m.room_id === params[1] ? { ...m } : null;
          }
          if (
            s.startsWith(
              'SELECT id, author_name, msg_type, body, deleted FROM room_messages WHERE id = ? AND room_id = ?'
            ) ||
            s.startsWith('SELECT * FROM room_messages WHERE id = ? AND room_id = ?')
          ) {
            const found = messages.find((m) => m.id === Number(params[0]) && m.room_id === params[1]);
            return found ? { ...found } : null;
          }
          if (s.startsWith('INSERT INTO room_messages') && s.includes('RETURNING *')) {
            const [
              room_id,
              member_id,
              author_name,
              author_role,
              msg_type,
              body,
              payload_json,
              reply_to_id,
              reply_preview,
              created_at
            ] = params;
            const row = {
              id: nextMsgId++,
              room_id,
              member_id,
              author_name,
              author_role,
              msg_type,
              body,
              payload_json,
              reply_to_id,
              reply_preview,
              pinned: 0,
              reactions_json: '{}',
              deleted: 0,
              created_at
            };
            messages.push(row);
            return { ...row };
          }
          return null;
        },
        async all() {
          if (s.startsWith('SELECT * FROM room_messages WHERE room_id = ? AND id > ?')) {
            const [roomId, afterId, limit] = params;
            const rows = messages
              .filter((m) => m.room_id === roomId && m.id > Number(afterId))
              .sort((a, b) => a.id - b.id)
              .slice(0, Number(limit))
              .map((m) => ({ ...m }));
            return { results: rows };
          }
          if (s.startsWith('SELECT * FROM ( SELECT * FROM room_messages WHERE room_id = ? ORDER BY id DESC LIMIT ? )')) {
            const [roomId, limit] = params;
            const rows = messages
              .filter((m) => m.room_id === roomId)
              .sort((a, b) => b.id - a.id)
              .slice(0, Number(limit))
              .reverse()
              .map((m) => ({ ...m }));
            return { results: rows };
          }
          if (s.startsWith('SELECT * FROM room_messages WHERE room_id = ? AND pinned = 1 AND deleted = 0')) {
            const [roomId, limit] = params;
            const rows = messages
              .filter((m) => m.room_id === roomId && m.pinned === 1 && m.deleted === 0)
              .sort((a, b) => b.id - a.id)
              .slice(0, Number(limit))
              .map((m) => ({ ...m }));
            return { results: rows };
          }
          if (s.startsWith('SELECT id, nickname, role, profile_tag, joined_at, last_seen_at FROM room_members WHERE room_id = ?')) {
            const rows = [...members.values()]
              .filter((m) => m.room_id === params[0])
              .sort((a, b) => {
                if (a.role === 'owner' && b.role !== 'owner') return -1;
                if (b.role === 'owner' && a.role !== 'owner') return 1;
                return b.last_seen_at - a.last_seen_at;
              })
              .map((m) => ({ ...m }));
            return { results: rows };
          }
          return { results: [] };
        },
        async run() {
          if (s.startsWith('INSERT INTO rate_limits')) {
            rateLimits.set(params[0], { window_start: params[1], count: 1 });
            return { success: true };
          }
          if (s.startsWith('UPDATE rate_limits SET count = count + 1')) {
            const row = rateLimits.get(params[0]);
            if (row) row.count += 1;
            return { success: true };
          }
          if (s.startsWith('DELETE FROM rate_limits WHERE window_start < ?')) {
            for (const [k, v] of rateLimits.entries()) {
              if (v.window_start < params[0]) rateLimits.delete(k);
            }
            return { success: true };
          }
          if (s.startsWith('INSERT INTO study_rooms')) {
            const [
              id,
              invite_code,
              name,
              description,
              subject_id,
              passcode_hash,
              passcode_salt,
              owner_member_id,
              created_at,
              updated_at
            ] = params;
            rooms.set(id, {
              id,
              invite_code,
              name,
              description,
              subject_id,
              passcode_hash,
              passcode_salt,
              max_members: 50,
              owner_member_id,
              created_at,
              updated_at
            });
            return { success: true };
          }
          if (s.startsWith('INSERT INTO room_members')) {
            const [id, room_id, member_token_hash, nickname, profile_tag, joined_at, last_seen_at] = params;
            const role = s.includes("'owner'") ? 'owner' : 'member';
            members.set(id, {
              id,
              room_id,
              member_token_hash,
              nickname,
              role,
              profile_tag,
              joined_at,
              last_seen_at
            });
            return { success: true };
          }
          if (s.startsWith('INSERT INTO room_messages') && s.includes("'system'")) {
            const [room_id, body, created_at] = params;
            messages.push({
              id: nextMsgId++,
              room_id,
              member_id: 'system',
              author_name: '系统',
              author_role: 'system',
              msg_type: 'system',
              body,
              payload_json: '',
              reply_to_id: null,
              reply_preview: '',
              pinned: 0,
              reactions_json: '{}',
              deleted: 0,
              created_at
            });
            return { success: true };
          }
          if (s.startsWith('UPDATE room_members SET last_seen_at = ? WHERE id = ?')) {
            const m = members.get(params[1]);
            if (m) m.last_seen_at = params[0];
            return { success: true };
          }
          if (s.startsWith('UPDATE room_members SET nickname = ?, profile_tag = ? WHERE id = ?')) {
            const m = members.get(params[2]);
            if (m) {
              m.nickname = params[0];
              m.profile_tag = params[1];
            }
            return { success: true };
          }
          if (s.startsWith('UPDATE room_messages SET reactions_json = ? WHERE id = ? AND room_id = ?')) {
            const msg = messages.find((m) => m.id === Number(params[1]) && m.room_id === params[2]);
            if (msg) msg.reactions_json = params[0];
            return { success: true };
          }
          if (s.startsWith('UPDATE room_messages SET pinned = ? WHERE id = ? AND room_id = ?')) {
            const msg = messages.find((m) => m.id === Number(params[1]) && m.room_id === params[2]);
            if (msg) msg.pinned = params[0];
            return { success: true };
          }
          if (s.startsWith('UPDATE room_messages SET deleted = 1')) {
            const msg = messages.find((m) => m.id === Number(params[0]) && m.room_id === params[1]);
            if (msg) {
              msg.deleted = 1;
              msg.pinned = 0;
              msg.body = '';
              msg.payload_json = '';
              msg.reactions_json = '{}';
            }
            return { success: true };
          }
          if (s.startsWith('UPDATE study_rooms SET name = ?')) {
            const [name, description, subject_id, invite_code, passcode_hash, passcode_salt, updated_at, id] = params;
            const r = rooms.get(id);
            if (r) {
              Object.assign(r, { name, description, subject_id, invite_code, passcode_hash, passcode_salt, updated_at });
            }
            return { success: true };
          }
          if (s.startsWith('DELETE FROM room_members WHERE id = ? AND room_id = ?')) {
            const m = members.get(params[0]);
            if (m && m.room_id === params[1]) members.delete(params[0]);
            return { success: true };
          }
          if (s.startsWith('DELETE FROM room_messages WHERE room_id = ?')) {
            for (let i = messages.length - 1; i >= 0; i--) {
              if (messages[i].room_id === params[0]) messages.splice(i, 1);
            }
            return { success: true };
          }
          if (s.startsWith('DELETE FROM room_members WHERE room_id = ?')) {
            for (const [k, m] of members.entries()) {
              if (m.room_id === params[0]) members.delete(k);
            }
            return { success: true };
          }
          if (s.startsWith('DELETE FROM study_rooms WHERE id = ?')) {
            rooms.delete(params[0]);
            return { success: true };
          }
          return { success: true };
        }
      };
      return stmt;
    }
  };
}

test('Private Study Groups Worker API: invite-only privacy, passcode, mistake cards/packs, reactions, pin, rotate & dissolve', async () => {
  const { default: worker } = await import('../workers/comments-api/src/index.js');
  const db = createGroupsD1Mock();
  const env = { DB: db };
  const origin = 'https://wengqidaifeng-code.github.io';

  async function callApi(method, path, { body = null, token = '', ip = '10.0.0.1' } = {}) {
    const headers = { Origin: origin, 'CF-Connecting-IP': ip, 'Content-Type': 'application/json' };
    if (token) headers['X-Group-Token'] = token;
    const req = new Request(`https://api.example.com${path}`, {
      method,
      headers,
      body: body != null ? JSON.stringify(body) : undefined
    });
    const res = await worker.fetch(req, env);
    const data = await res.json();
    return { status: res.status, data, headers: res.headers };
  }

  // 1. Create private room with passcode
  const created = await callApi('POST', '/groups', {
    body: {
      name: '概率论冲刺小群',
      description: '每天互甩 3 道易错题',
      subject_id: 'probability',
      passcode: 'exam2026',
      nickname: '群主小张',
      profile_tag: '大二上 · 人工智能'
    }
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.room.name, '概率论冲刺小群');
  assert.equal(created.data.room.has_passcode, true);
  assert.match(created.data.room.invite_code, /^[A-Z0-9]{8}$/);
  assert.ok(created.data.member_token.length >= 32);

  const roomId = created.data.room.id;
  const inviteCode = created.data.room.invite_code;
  const ownerToken = created.data.member_token;

  // 2. Unauthenticated sync must be blocked (403)
  const unauth = await callApi('GET', `/groups/${roomId}/sync`);
  assert.equal(unauth.status, 403);

  // 3. Join without passcode -> 403 with need_passcode
  const noPass = await callApi('POST', '/groups/join', {
    body: { invite_code: inviteCode, nickname: '同学小李' },
    ip: '10.0.0.2'
  });
  assert.equal(noPass.status, 403);
  assert.equal(noPass.data.need_passcode, true);

  // 4. Join with wrong passcode -> 403
  const badPass = await callApi('POST', '/groups/join', {
    body: { invite_code: inviteCode, passcode: 'wrong', nickname: '同学小李' },
    ip: '10.0.0.2'
  });
  assert.equal(badPass.status, 403);

  // 5. Join with correct passcode -> 201
  const joined = await callApi('POST', '/groups/join', {
    body: { invite_code: inviteCode, passcode: 'exam2026', nickname: '同学小李' },
    ip: '10.0.0.2'
  });
  assert.equal(joined.status, 201);
  const memberToken = joined.data.member_token;
  const memberId = joined.data.member.id;

  // 6. Send single-question mistake card
  const qMsg = await callApi('POST', `/groups/${roomId}/messages`, {
    token: ownerToken,
    body: {
      msg_type: 'question',
      body: '这道条件概率我老算反',
      payload: {
        subjectId: 'probability',
        subjectName: '概率论',
        questionId: 'prob-q12',
        questionLabel: '第 12 题',
        questionType: '单选题',
        questionPreview: '已知 P(A)=0.5, P(B|A)=0.4...',
        reason: '概念混淆',
        note: '注意贝叶斯分母要展开全概率'
      }
    }
  });
  assert.equal(qMsg.status, 201);
  assert.equal(qMsg.data.message.msg_type, 'question');
  assert.equal(qMsg.data.message.payload.questionId, 'prob-q12');

  // 7. Member sends quoted reply + mistake pack
  const replyMsg = await callApi('POST', `/groups/${roomId}/messages`, {
    token: memberToken,
    body: {
      msg_type: 'text',
      body: '画树状图就不容易反了！',
      reply_to_id: qMsg.data.message.id
    }
  });
  assert.equal(replyMsg.status, 201);
  assert.equal(replyMsg.data.message.reply_to_id, qMsg.data.message.id);
  assert.ok(replyMsg.data.message.reply_preview.includes('群主小张'));

  const packMsg = await callApi('POST', `/groups/${roomId}/messages`, {
    token: memberToken,
    body: {
      msg_type: 'mistake_pack',
      body: '整理了 3 道高频坑题',
      payload: {
        subjectId: 'probability',
        subjectName: '概率论',
        title: '贝叶斯专项错题单',
        questionIds: ['prob-q12', 'prob-q15', 'prob-q21'],
        notesMap: { 'prob-q12': '先画树状图' }
      }
    }
  });
  assert.equal(packMsg.status, 201);
  assert.equal(packMsg.data.message.payload.count, 3);

  // 8. Reactions toggle (add -> count 1, toggle again -> removed)
  const r1 = await callApi('POST', `/groups/${roomId}/messages/${qMsg.data.message.id}/react`, {
    token: memberToken,
    body: { emoji: '💡' }
  });
  assert.equal(r1.status, 200);
  assert.equal(r1.data.message.reactions['💡'], 1);
  assert.deepEqual(r1.data.message.my_reactions, ['💡']);

  const r2 = await callApi('POST', `/groups/${roomId}/messages/${qMsg.data.message.id}/react`, {
    token: memberToken,
    body: { emoji: '💡' }
  });
  assert.equal(r2.status, 200);
  assert.equal(r2.data.message.reactions['💡'], undefined);

  // 9. Pin permissions: member blocked (403), owner succeeds (200)
  const memberPin = await callApi('PATCH', `/groups/${roomId}/messages/${qMsg.data.message.id}/pin`, {
    token: memberToken,
    body: { pinned: true }
  });
  assert.equal(memberPin.status, 403);

  const ownerPin = await callApi('PATCH', `/groups/${roomId}/messages/${qMsg.data.message.id}/pin`, {
    token: ownerToken,
    body: { pinned: true }
  });
  assert.equal(ownerPin.status, 200);
  assert.equal(ownerPin.data.message.pinned, true);

  // 10. Incremental sync after_id returns only newer messages + pinned list
  const fullSync = await callApi('GET', `/groups/${roomId}/sync?after_id=0`, { token: memberToken });
  assert.equal(fullSync.status, 200);
  assert.equal(fullSync.data.member_count, 2);
  assert.equal(fullSync.data.pinned_messages.length, 1);

  const incSync = await callApi('GET', `/groups/${roomId}/sync?after_id=${qMsg.data.message.id}`, {
    token: memberToken
  });
  assert.equal(incSync.status, 200);
  assert.ok(incSync.data.messages.every((m) => m.id > qMsg.data.message.id));

  // 11. Rotate invite code invalidates old code immediately
  const rotated = await callApi('PATCH', `/groups/${roomId}`, {
    token: ownerToken,
    body: { rotate_invite_code: true }
  });
  assert.equal(rotated.status, 200);
  const newCode = rotated.data.room.invite_code;
  assert.notEqual(newCode, inviteCode);

  const oldCodeJoin = await callApi('POST', '/groups/join', {
    body: { invite_code: inviteCode, passcode: 'exam2026', nickname: '新人' },
    ip: '10.0.0.3'
  });
  assert.equal(oldCodeJoin.status, 404);

  // 12. Member recalls own message, cannot delete owner's message
  const badDel = await callApi('DELETE', `/groups/${roomId}/messages/${qMsg.data.message.id}`, {
    token: memberToken
  });
  assert.equal(badDel.status, 403);

  const selfDel = await callApi('DELETE', `/groups/${roomId}/messages/${replyMsg.data.message.id}`, {
    token: memberToken
  });
  assert.equal(selfDel.status, 200);

  // 13. Owner kicks member -> member loses access immediately
  const kick = await callApi('DELETE', `/groups/${roomId}/members/${memberId}`, { token: ownerToken });
  assert.equal(kick.status, 200);

  const kickedSync = await callApi('GET', `/groups/${roomId}/sync`, { token: memberToken });
  assert.equal(kickedSync.status, 403);

  // 14. Owner dissolves room -> all messages & members purged
  const dissolve = await callApi('DELETE', `/groups/${roomId}`, { token: ownerToken });
  assert.equal(dissolve.status, 200);
  assert.equal(db.rooms.size, 0);
  assert.equal(db.members.size, 0);
  assert.equal(db.messages.length, 0);
});

test('Study Groups Frontend Client: importSharedQuestionsToLocal safely stars and appends notes without clobbering', async () => {
  globalThis.localStorage = createLocalStorageMock();
  const { loadSubjectDB, saveSubjectDB } = await import('../src/core/storage.js');
  const { importSharedQuestionsToLocal, normalizeInviteCodeInput } = await import('../src/core/studyGroups.js');

  assert.equal(normalizeInviteCodeInput('https://site.test/#/groups?join=ab34cd78'), 'AB34CD78');
  assert.equal(normalizeInviteCodeInput(' ab34-cd78 '), 'AB34CD78');

  // Pre-seed user's own note and stat for q1
  const db = loadSubjectDB('probability');
  db.stats['q1'] = { tries: 3, errors: 1, lastAt: 1000 };
  db.notes['q1'] = '我自己的原笔记';
  saveSubjectDB('probability', db);

  const first = importSharedQuestionsToLocal(
    'probability',
    ['q1', 'q2'],
    { q1: '注意条件概率分母', q2: '画树状图' },
    '小张'
  );
  assert.equal(first.addedStars, 2);
  assert.equal(first.addedNotes, 2);

  const after1 = loadSubjectDB('probability');
  assert.equal(after1.stats['q1'].errors, 1); // stats untouched
  assert.equal(after1.starred['q1'], true);
  assert.equal(after1.starred['q2'], true);
  assert.ok(after1.notes['q1'].includes('我自己的原笔记'));
  assert.ok(after1.notes['q1'].includes('[群友 小张 笔记] 注意条件概率分母'));

  // Re-importing same shared notes is idempotent
  const second = importSharedQuestionsToLocal(
    'probability',
    ['q1', 'q2'],
    { q1: '注意条件概率分母', q2: '画树状图' },
    '小张'
  );
  assert.equal(second.addedStars, 0);
  assert.equal(second.addedNotes, 0);
});
