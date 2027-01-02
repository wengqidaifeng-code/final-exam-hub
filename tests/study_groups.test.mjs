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
  const pkSessions = new Map(); // id -> row
  const pkSubmissions = new Map(); // `${pk_id}:${member_id}` -> row
  const focusSessions = new Map(); // `${room_id}:${member_id}` -> row
  const roomImages = new Map(); // id -> row
  let nextMsgId = 1;

  return {
    rooms,
    members,
    messages,
    pkSessions,
    pkSubmissions,
    focusSessions,
    roomImages,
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
          if (s.startsWith('SELECT COUNT(*) AS cnt FROM room_messages WHERE room_id = ? AND id > ? AND deleted = 0 AND member_id != ?')) {
            const [roomId, afterId, selfMemberId] = params;
            const cnt = messages.filter(
              (m) => m.room_id === roomId && m.id > Number(afterId) && !m.deleted && m.member_id !== selfMemberId
            ).length;
            return { cnt };
          }
          if (s.startsWith('SELECT id, nickname, role FROM room_members WHERE room_id = ? AND member_token_hash = ?')) {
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
          if (s.startsWith('SELECT * FROM room_pk_sessions WHERE id = ? AND room_id = ?')) {
            const p = pkSessions.get(params[0]);
            return p && p.room_id === params[1] ? { ...p } : null;
          }
          if (s.startsWith('SELECT subject_id, subject_name, duration_min, started_at FROM room_focus_sessions WHERE room_id = ? AND member_id = ?')) {
            const f = focusSessions.get(`${params[0]}:${params[1]}`);
            return f ? { ...f } : null;
          }
          if (s.startsWith('SELECT content_type, data_base64 FROM room_images WHERE id = ?')) {
            const img = roomImages.get(params[0]);
            return img ? { ...img } : null;
          }
          if (s.startsWith('INSERT INTO room_messages') && s.includes('RETURNING *')) {
            let room_id, member_id, author_name, author_role, msg_type, body, payload_json, reply_to_id, reply_preview, created_at;
            if (s.includes("'focus_report'")) {
              [room_id, member_id, author_name, author_role, body, payload_json, created_at] = params;
              msg_type = 'focus_report';
              reply_to_id = null;
              reply_preview = '';
            } else if (s.includes("'pk'")) {
              [room_id, member_id, author_name, author_role, body, payload_json, created_at] = params;
              msg_type = 'pk';
              reply_to_id = null;
              reply_preview = '';
            } else {
              [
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
            }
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
          if (s.startsWith('SELECT * FROM ( SELECT * FROM room_messages WHERE room_id = ? AND id < ? ORDER BY id DESC LIMIT ? )')) {
            const [roomId, beforeId, limit] = params;
            const rows = messages
              .filter((m) => m.room_id === roomId && m.id < Number(beforeId))
              .sort((a, b) => b.id - a.id)
              .slice(0, Number(limit))
              .reverse()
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
          if (s.startsWith('SELECT member_id, nickname, subject_id, subject_name, duration_min, started_at, ends_at FROM room_focus_sessions')) {
            const [roomId, now] = params;
            const rows = [...focusSessions.values()]
              .filter((f) => f.room_id === roomId && f.ends_at > now)
              .sort((a, b) => a.started_at - b.started_at);
            return { results: rows };
          }
          if (s.startsWith('SELECT p.*, (SELECT COUNT(*) FROM room_pk_submissions')) {
            const roomId = params[0];
            const rows = [...pkSessions.values()]
              .filter((p) => p.room_id === roomId)
              .sort((a, b) => b.started_at - a.started_at)
              .slice(0, 5)
              .map((p) => {
                let cnt = 0;
                for (const sub of pkSubmissions.values()) {
                  if (sub.pk_id === p.id) cnt += 1;
                }
                return { ...p, participant_count: cnt };
              });
            return { results: rows };
          }
          if (s.startsWith('SELECT * FROM room_pk_submissions WHERE pk_id = ?')) {
            const pkId = params[0];
            const rows = [...pkSubmissions.values()]
              .filter((sub) => sub.pk_id === pkId)
              .sort((a, b) => b.score - a.score || a.elapsed_sec - b.elapsed_sec);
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
          if (s.startsWith('INSERT INTO room_images')) {
            const [id, room_id, member_id, content_type, data_base64, byte_size, created_at] = params;
            roomImages.set(id, { id, room_id, member_id, content_type, data_base64, byte_size, created_at });
            return { success: true };
          }
          if (s.startsWith('DELETE FROM room_focus_sessions WHERE room_id = ? AND ends_at <= ?')) {
            for (const [k, v] of focusSessions.entries()) {
              if (v.room_id === params[0] && v.ends_at <= params[1]) focusSessions.delete(k);
            }
            return { success: true };
          }
          if (s.startsWith('DELETE FROM room_focus_sessions WHERE room_id = ? AND member_id = ?')) {
            focusSessions.delete(`${params[0]}:${params[1]}`);
            return { success: true };
          }
          if (s.startsWith('INSERT INTO room_focus_sessions')) {
            const [room_id, member_id, nickname, subject_id, subject_name, duration_min, started_at, ends_at] = params;
            focusSessions.set(`${room_id}:${member_id}`, {
              room_id,
              member_id,
              nickname,
              subject_id,
              subject_name,
              duration_min,
              started_at,
              ends_at
            });
            return { success: true };
          }
          if (s.startsWith('INSERT INTO room_pk_sessions')) {
            const [
              id,
              room_id,
              creator_member_id,
              creator_name,
              title,
              subject_id,
              subject_name,
              question_ids_json,
              duration_sec,
              started_at,
              ends_at,
              message_id
            ] = params;
            pkSessions.set(id, {
              id,
              room_id,
              creator_member_id,
              creator_name,
              title,
              subject_id,
              subject_name,
              question_ids_json,
              duration_sec,
              status: 'active',
              started_at,
              ends_at,
              message_id
            });
            return { success: true };
          }
          if (s.startsWith('INSERT OR IGNORE INTO room_pk_submissions')) {
            const [
              id,
              pk_id,
              room_id,
              member_id,
              nickname,
              correct_count,
              total_count,
              score,
              elapsed_sec,
              results_json,
              submitted_at
            ] = params;
            const k = `${pk_id}:${member_id}`;
            if (!pkSubmissions.has(k)) {
              pkSubmissions.set(k, {
                id,
                pk_id,
                room_id,
                member_id,
                nickname,
                correct_count,
                total_count,
                score,
                elapsed_sec,
                results_json,
                submitted_at
              });
            }
            return { success: true };
          }
          if (s.startsWith("UPDATE room_pk_sessions SET status = 'ended'")) {
            const p = pkSessions.get(params[1]);
            if (p) {
              p.status = 'ended';
              p.ends_at = Math.min(p.ends_at, params[0]);
            }
            return { success: true };
          }
          if (s.startsWith('DELETE FROM room_pk_submissions WHERE room_id = ?')) {
            for (const [k, v] of pkSubmissions.entries()) if (v.room_id === params[0]) pkSubmissions.delete(k);
            return { success: true };
          }
          if (s.startsWith('DELETE FROM room_pk_sessions WHERE room_id = ?')) {
            for (const [k, v] of pkSessions.entries()) if (v.room_id === params[0]) pkSessions.delete(k);
            return { success: true };
          }
          if (s.startsWith('DELETE FROM room_focus_sessions WHERE room_id = ?')) {
            for (const [k, v] of focusSessions.entries()) if (v.room_id === params[0]) focusSessions.delete(k);
            return { success: true };
          }
          if (s.startsWith('DELETE FROM room_images WHERE room_id = ?')) {
            for (const [k, v] of roomImages.entries()) if (v.room_id === params[0]) roomImages.delete(k);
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

  // Saved mistake reason resolves human-readable reasonLabel for group mistake card sharing
  const { saveQuestionMistake, getQuestionMistake } = await import('../src/core/mistakeAnalysis.js');
  saveQuestionMistake('probability', 'q1', 'calculation', '积分上下限算反');
  const mk = getQuestionMistake('probability', 'q1');
  assert.equal(mk.reason, 'calculation');
  assert.equal(mk.reasonLabel, '计算错误');
});

test('Group Social Features: PK Room leaderboard + fatality rate, Cloud Focus Desk, Image upload/serve & Secret Paper ranking', async () => {
  const { default: worker } = await import('../workers/comments-api/src/index.js');
  const { buildGroupHotMistakes } = await import('../src/core/studyGroups.js');
  const db = createGroupsD1Mock();
  const env = { DB: db };
  const origin = 'https://20268686.xyz';

  async function callApi(method, path, { body = null, token = '', ip = '10.0.1.1' } = {}) {
    const headers = { Origin: origin, 'CF-Connecting-IP': ip, 'Content-Type': 'application/json' };
    if (token) headers['X-Group-Token'] = token;
    const req = new Request(`https://api.20268686.xyz${path}`, {
      method,
      headers,
      body: body != null ? JSON.stringify(body) : undefined
    });
    const res = await worker.fetch(req, env);
    const ct = res.headers.get('Content-Type') || '';
    const data = ct.includes('application/json') ? await res.json() : await res.arrayBuffer();
    return { status: res.status, data, headers: res.headers };
  }

  const created = await callApi('POST', '/groups', { body: { name: '模电冲刺房', nickname: '小张' } });
  assert.equal(created.status, 201);
  assert.equal(created.headers.get('Access-Control-Allow-Origin'), 'https://20268686.xyz');
  const roomId = created.data.room.id;
  const ownerToken = created.data.member_token;

  const joined = await callApi('POST', '/groups/join', {
    body: { invite_code: created.data.room.invite_code, nickname: '小李' },
    ip: '10.0.1.2'
  });
  const memberToken = joined.data.member_token;

  const pkRes = await callApi('POST', `/groups/${roomId}/pk`, {
    token: ownerToken,
    body: {
      title: '模电十连绝杀',
      subject_id: 'analog-electronics',
      subject_name: '模电',
      question_ids: ['q1', 'q2', 'q3'],
      duration_sec: 300
    }
  });
  assert.equal(pkRes.status, 201);
  const pkId = pkRes.data.pk.id;

  await callApi('POST', `/groups/${roomId}/pk/${pkId}/submit`, {
    token: ownerToken,
    body: { results: { q1: true, q2: false, q3: true }, elapsed_sec: 85 }
  });
  const sub2 = await callApi('POST', `/groups/${roomId}/pk/${pkId}/submit`, {
    token: memberToken,
    body: { results: { q1: true, q2: false, q3: false }, elapsed_sec: 60 }
  });
  assert.equal(sub2.status, 200);
  assert.equal(sub2.data.pk.leaderboard[0].nickname, '小张');
  assert.equal(sub2.data.pk.hardest_question.question_id, 'q2');
  assert.equal(sub2.data.pk.hardest_question.wrong_rate, 100);

  const fStart = await callApi('POST', `/groups/${roomId}/focus/start`, {
    token: memberToken,
    body: { subject_id: 'analog-electronics', subject_name: '模电', duration_min: 25 }
  });
  assert.equal(fStart.status, 200);
  assert.equal(fStart.data.active_focus.length, 1);

  const syncWithFocus = await callApi('GET', `/groups/${roomId}/sync?after_id=0`, { token: ownerToken });
  assert.equal(syncWithFocus.data.active_focus.length, 1);
  assert.equal(syncWithFocus.data.active_pks.length, 1);

  const fFinish = await callApi('POST', `/groups/${roomId}/focus/finish`, {
    token: memberToken,
    body: { completed: true, actual_min: 25, done_delta: 14, mastered_delta: 5, note: '拿下共射放大电路' }
  });
  assert.equal(fFinish.status, 200);
  assert.equal(fFinish.data.active_focus.length, 0);
  assert.equal(fFinish.data.message.msg_type, 'focus_report');
  assert.equal(fFinish.data.message.payload.doneDelta, 14);

  const fakeJpeg = Buffer.alloc(128, 0xff).toString('base64');
  const up = await callApi('POST', `/groups/${roomId}/images`, {
    token: ownerToken,
    body: { content_type: 'image/jpeg', data_base64: fakeJpeg }
  });
  assert.equal(up.status, 201);
  assert.ok(up.data.url.startsWith('/groups/images/'));

  const imgGet = await callApi('GET', up.data.url);
  assert.equal(imgGet.status, 200);
  assert.equal(imgGet.headers.get('Content-Type'), 'image/jpeg');
  assert.equal(imgGet.data.byteLength, 128);

  const hot = buildGroupHotMistakes([
    {
      id: 1,
      msg_type: 'question',
      created_at: Date.now(),
      pinned: true,
      reactions: { '❓': 3, '🔥': 2 },
      payload: { subjectId: 'probability', subjectName: '概率论', questionId: 'p1', questionLabel: '第1题', note: '易错' }
    },
    {
      id: 2,
      msg_type: 'question',
      created_at: Date.now(),
      pinned: false,
      reactions: {},
      payload: { subjectId: 'probability', subjectName: '概率论', questionId: 'p2', questionLabel: '第2题' }
    }
  ]);
  assert.equal(hot.length, 2);
  assert.equal(hot[0].questionId, 'p1');
  assert.ok(hot[0].heat > hot[1].heat);
});

test('RealtimeHub Durable Object: WebSocket broadcasts, question scoping, typing relay & auth guard', async () => {
  const { RealtimeHub } = await import('../workers/comments-api/src/realtimeHub.js');
  const { default: worker } = await import('../workers/comments-api/src/index.js');
  const { buildRealtimeWsUrl } = await import('../src/core/realtimeClient.js');

  assert.ok(buildRealtimeWsUrl('/ws/group/abc').startsWith('wss://'));

  // Mock DO ctx with two connected WebSockets (one scoped to q1, one scoped to q2)
  function createMockWs(attachment) {
    const sent = [];
    let att = attachment;
    return {
      sent,
      send(msg) {
        sent.push(JSON.parse(msg));
      },
      close() {},
      serializeAttachment(v) {
        att = v;
      },
      deserializeAttachment() {
        return att;
      }
    };
  }

  const ws1 = createMockWs({ channelType: 'subject', questionId: 'q1' });
  const ws2 = createMockWs({ channelType: 'subject', questionId: 'q2' });
  const hub = new RealtimeHub({ getWebSockets: () => [ws1, ws2] }, {});

  const bRes = await hub.fetch(
    new Request('https://do.internal/broadcast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: { type: 'comment:created', question_id: 'q1', comment: { id: 'c1', body: '口诀' } },
        filterQuestionId: 'q1'
      })
    })
  );
  assert.equal(bRes.status, 200);
  assert.equal(ws1.sent.length, 1);
  assert.equal(ws1.sent[0].type, 'comment:created');
  assert.equal(ws2.sent.length, 0); // strictly isolated to q1!

  // Group typing relay excludes sender and delivers to peers
  const g1 = createMockWs({ channelType: 'group', memberId: 'm1', nickname: '小张' });
  const g2 = createMockWs({ channelType: 'group', memberId: 'm2', nickname: '小李' });
  const groupHub = new RealtimeHub({ getWebSockets: () => [g1, g2] }, {});
  await groupHub.webSocketMessage(g1, JSON.stringify({ type: 'typing' }));
  assert.equal(g1.sent.length, 0);
  assert.equal(g2.sent.length, 1);
  assert.equal(g2.sent[0].type, 'group:typing');
  assert.equal(g2.sent[0].nickname, '小张');

  // Unauthenticated WS upgrade to /ws/group/:id must be rejected with 403
  const db = createGroupsD1Mock();
  const dummyHubBinding = {
    idFromName: (k) => k,
    get: () => ({ fetch: async () => new Response('ok') })
  };
  const unauthWs = await worker.fetch(
    new Request('https://api.20268686.xyz/ws/group/12345678-1234-1234-1234-123456789012', {
      headers: { Upgrade: 'websocket' }
    }),
    { DB: db, REALTIME_HUB: dummyHubBinding }
  );
  assert.equal(unauthWs.status, 403);
});

test('Cloud Sync Transfer Bundle preserves and merges joined private study groups across origins/devices', async () => {
  globalThis.localStorage = createLocalStorageMock();
  const { upsertJoinedGroup, loadJoinedGroups } = await import('../src/core/studyGroups.js');
  const { buildTransferBundle, previewAndMergeBundle, commitMergedBundle } = await import(
    '../src/core/storage/transferBundle.js'
  );

  // Device A has group 1
  upsertJoinedGroup({
    roomId: 'room-1',
    inviteCode: 'AAAA1111',
    name: '高数冲刺群',
    memberId: 'm1',
    memberToken: 'tok-room-1-secret-123456',
    role: 'owner',
    nickname: '小张',
    lastReadMsgId: 12
  });
  const bundleFromA = buildTransferBundle(null);
  assert.equal(bundleFromA.v3.studyGroups.length, 1);

  // Simulate fresh Device B / new domain with group 2
  globalThis.localStorage.clear();
  upsertJoinedGroup({
    roomId: 'room-2',
    inviteCode: 'BBBB2222',
    name: '模电互助群',
    memberId: 'm2',
    memberToken: 'tok-room-2-secret-654321',
    role: 'member',
    nickname: '小张',
    lastReadMsgId: 5
  });

  const preview = previewAndMergeBundle(bundleFromA);
  assert.equal(preview.eventsChanged, true);
  const res = commitMergedBundle(bundleFromA, preview.mergedMap, preview.mergedV3);
  assert.equal(res.ok, true);

  const merged = loadJoinedGroups();
  assert.equal(merged.length, 2);
  assert.ok(merged.some((g) => g.roomId === 'room-1' && g.role === 'owner' && g.memberToken === 'tok-room-1-secret-123456'));
  assert.ok(merged.some((g) => g.roomId === 'room-2'));
});

test('Phase 1 Sync & Speed: group mutations fire sync events, leave tombstones prevent resurrection, SWR cache caps size & Worker uses D1 batch', async () => {
  const prevLS = globalThis.localStorage;
  const prevWindow = globalThis.window;
  const prevCustomEvent = globalThis.CustomEvent;
  globalThis.localStorage = createLocalStorageMock();

  const mutatedKeys = [];
  globalThis.CustomEvent = class MockCustomEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.detail = init.detail;
    }
  };
  globalThis.window = {
    dispatchEvent(ev) {
      if (ev?.type === 'feh-storage-mutated') mutatedKeys.push(ev.detail?.key);
    }
  };

  try {
    const {
      GROUPS_STORAGE_KEY,
      GROUPS_LEFT_STORAGE_KEY,
      upsertJoinedGroup,
      removeJoinedGroup,
      markGroupRead,
      loadJoinedGroups,
      saveGroupRoomCache,
      loadGroupRoomCache,
      clearGroupRoomCache
    } = await import('../src/core/studyGroups.js');
    const { buildTransferBundle, previewAndMergeBundle, commitMergedBundle } = await import(
      '../src/core/storage/transferBundle.js'
    );

    // 1. Adding a group fires feh-storage-mutated; markGroupRead does NOT spam cloud sync
    upsertJoinedGroup({
      roomId: 'room-sync-1',
      inviteCode: 'SYNC1111',
      name: '概率冲刺群',
      memberId: 'm-a',
      memberToken: 'tok-sync-1-secret-123456',
      role: 'owner',
      nickname: '小王',
      joinedAt: 1000
    });
    assert.ok(mutatedKeys.includes(GROUPS_STORAGE_KEY), 'Joining/creating a group must trigger cloud sync mutation event');

    mutatedKeys.length = 0;
    markGroupRead('room-sync-1', 42);
    assert.equal(mutatedKeys.length, 0, 'markGroupRead must not trigger full cloud sync');

    // Capture Device B snapshot (still in room-sync-1)
    const bundleWithGroup = buildTransferBundle(null);

    // 2. Device A leaves room-sync-1 -> records tombstone & fires sync mutation
    removeJoinedGroup('room-sync-1');
    assert.equal(loadJoinedGroups().length, 0);
    assert.ok(mutatedKeys.includes(GROUPS_STORAGE_KEY));
    assert.ok(mutatedKeys.includes(GROUPS_LEFT_STORAGE_KEY));

    // Merging older Device B snapshot must NOT resurrect the left group
    const previewAfterLeave = previewAndMergeBundle(bundleWithGroup);
    commitMergedBundle(bundleWithGroup, previewAfterLeave.mergedMap, previewAfterLeave.mergedV3);
    assert.equal(loadJoinedGroups().length, 0, 'Leave tombstone must prevent group resurrection during cross-device merge');

    // 3. SWR room cache preserves latest 60 messages and evicts beyond 6 rooms
    for (let i = 1; i <= 7; i++) {
      const msgs = Array.from({ length: 75 }, (_, idx) => ({ id: idx + 1, body: `m${idx + 1}` }));
      saveGroupRoomCache(`room-cache-${i}`, {
        room: { id: `room-cache-${i}`, name: `群${i}` },
        me: { id: 'm1', nickname: '小王', role: 'owner' },
        members: [],
        onlineCount: 1,
        messages: msgs,
        pinnedMessages: [],
        activeFocus: [],
        activePks: [],
        latestId: 75
      });
    }
    assert.equal(loadGroupRoomCache('room-cache-1'), null, 'Oldest room cache should be evicted beyond cap of 6');
    const latestCache = loadGroupRoomCache('room-cache-7');
    assert.ok(latestCache);
    assert.equal(latestCache.messages.length, 60, 'Room SWR cache should retain at most 60 messages');
    assert.equal(latestCache.messages[0].id, 16);
    clearGroupRoomCache('room-cache-7');
    assert.equal(loadGroupRoomCache('room-cache-7'), null);

    // 4. Worker /groups/:roomId/sync batches D1 queries when env.DB.batch is available
    const worker = (await import('../workers/comments-api/src/index.js')).default;
    const baseDb = createGroupsD1Mock();
    let batchCalls = 0;
    const batchedDb = {
      ...baseDb,
      prepare: baseDb.prepare.bind(baseDb),
      async batch(stmts) {
        batchCalls += 1;
        const out = [];
        for (const st of stmts) {
          // Determine whether statement is a write or read
          const res = await st.all();
          if (res && Array.isArray(res.results) && res.results.length > 0) {
            out.push(res);
          } else {
            const single = await st.first();
            if (single) out.push({ results: [single] });
            else {
              await st.run();
              out.push({ results: [] });
            }
          }
        }
        return out;
      }
    };
    const env = { DB: batchedDb };

    const createRes = await worker.fetch(
      new Request('https://api.20268686.xyz/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.99' },
        body: JSON.stringify({ name: '批处理验证群', nickname: '小王' })
      }),
      env
    );
    assert.equal(createRes.status, 201);
    const created = await createRes.json();

    batchCalls = 0;
    const syncRes = await worker.fetch(
      new Request(`https://api.20268686.xyz/groups/${created.room.id}/sync?after_id=0`, {
        headers: { 'X-Group-Token': created.member_token }
      }),
      env
    );
    assert.equal(syncRes.status, 200);
    const synced = await syncRes.json();
    assert.equal(synced.ok, true);
    assert.equal(synced.room.id, created.room.id);
    assert.equal(synced.members.length, 1);
    assert.equal(batchCalls, 2, 'Sync should collapse auth + all room queries into exactly 2 D1 batch round-trips');
  } finally {
    globalThis.localStorage = prevLS;
    globalThis.window = prevWindow;
    globalThis.CustomEvent = prevCustomEvent;
  }
});

test('Study Groups Audit Fixes: /groups/summaries unread counts, WS disconnect presence drop, PK my_submission, persistent local focus & safe LaTeX truncation', async () => {
  const prevLS = globalThis.localStorage;
  globalThis.localStorage = createLocalStorageMock();
  try {
    const { default: worker } = await import('../workers/comments-api/src/index.js');
    const { RealtimeHub } = await import('../workers/comments-api/src/realtimeHub.js');
    const { saveLocalGroupFocus, loadLocalGroupFocus, clearLocalGroupFocus } = await import('../src/core/studyGroups.js');
    const { truncateRichText } = await import('../src/core/render.js');

    const db = createGroupsD1Mock();
    const env = { DB: db };
    const api = async (method, p, { body = null, token = '', ip = '10.2.0.1' } = {}) => {
      const headers = { Origin: 'https://20268686.xyz', 'CF-Connecting-IP': ip, 'Content-Type': 'application/json' };
      if (token) headers['X-Group-Token'] = token;
      const res = await worker.fetch(
        new Request(`https://api.20268686.xyz${p}`, {
          method,
          headers,
          body: body != null ? JSON.stringify(body) : undefined
        }),
        env
      );
      return { status: res.status, data: await res.json() };
    };

    // 1. Create room & join second member, send messages, check /groups/summaries unread counts
    const cRes = await api('POST', '/groups', { body: { name: '概统互助群', nickname: '小张' } });
    const roomId = cRes.data.room.id;
    const ownerTok = cRes.data.member_token;
    const jRes = await api('POST', '/groups/join', {
      body: { invite_code: cRes.data.room.invite_code, nickname: '小李' },
      ip: '10.2.0.2'
    });
    const memTok = jRes.data.member_token;

    const m1 = await api('POST', `/groups/${roomId}/messages`, { token: ownerTok, body: { body: '第一条消息' } });
    const m2 = await api('POST', `/groups/${roomId}/messages`, { token: ownerTok, body: { body: '第二条消息' } });
    assert.equal(m1.status, 201);
    assert.equal(m2.status, 201);

    // 1b. Paginate older messages with before_id
    const olderRes = await api('GET', `/groups/${roomId}/messages?before_id=${m2.data.message.id}&limit=10`, {
      token: memTok
    });
    assert.equal(olderRes.status, 200);
    assert.equal(olderRes.data.ok, true);
    assert.ok(olderRes.data.messages.some((m) => m.id === m1.data.message.id));
    assert.ok(olderRes.data.messages.every((m) => m.id < m2.data.message.id));
    assert.equal(olderRes.data.has_more, false);

    const sumRes = await api('POST', '/groups/summaries', {
      body: {
        rooms: [
          { room_id: roomId, member_token: memTok, after_id: m1.data.message.id },
          { room_id: '11111111-1111-1111-1111-111111111111', member_token: 'invalid-token-1234567890', after_id: 0 }
        ]
      }
    });
    assert.equal(sumRes.status, 200);
    assert.equal(sumRes.data.summaries.length, 2);
    assert.equal(sumRes.data.summaries[0].valid, true);
    assert.equal(sumRes.data.summaries[0].unread_count, 1);
    assert.ok(sumRes.data.summaries[0].last_message_preview.includes('第二条消息'));
    assert.equal(sumRes.data.summaries[1].valid, false);

    // 2. PK GET returns viewer-scoped my_submission
    const pkCreate = await api('POST', `/groups/${roomId}/pk`, {
      token: ownerTok,
      body: { title: '复盘测试PK', subject_id: 'probability', subject_name: '概率论', question_ids: ['q1', 'q2'], duration_sec: 300 }
    });
    const pkId = pkCreate.data.pk.id;
    await api('POST', `/groups/${roomId}/pk/${pkId}/submit`, {
      token: memTok,
      body: { results: { q1: true, q2: false }, elapsed_sec: 30 }
    });
    const pkGetMem = await api('GET', `/groups/${roomId}/pk/${pkId}`, { token: memTok });
    assert.equal(pkGetMem.data.pk.my_submission.correct_count, 1);
    assert.equal(pkGetMem.data.pk.my_submission.results.q2, false);
    const pkGetOwner = await api('GET', `/groups/${roomId}/pk/${pkId}`, { token: ownerTok });
    assert.equal(pkGetOwner.data.pk.my_submission, null);

    // 3. RealtimeHub webSocketClose immediately excludes closing socket from presence broadcast
    const createMockWs = (att) => {
      const sent = [];
      let attachment = att;
      return {
        sent,
        readyState: 1,
        send(s) {
          sent.push(JSON.parse(s));
        },
        close() {
          this.readyState = 3;
        },
        serializeAttachment(v) {
          attachment = v;
        },
        deserializeAttachment() {
          return attachment;
        }
      };
    };
    const wsA = createMockWs({ channelType: 'group', memberId: 'mA', nickname: 'A' });
    const wsB = createMockWs({ channelType: 'group', memberId: 'mB', nickname: 'B' });
    const hub = new RealtimeHub({ getWebSockets: () => [wsA, wsB] }, {});
    await hub.webSocketMessage(wsA, JSON.stringify({ type: 'update_profile', nickname: 'A改名' }));
    assert.equal(wsA.deserializeAttachment().nickname, 'A改名');
    await hub.webSocketClose(wsA);
    const lastPresence = wsB.sent.filter((e) => e.type === 'group:presence').pop();
    assert.ok(lastPresence);
    assert.deepEqual(lastPresence.presence.online_member_ids, ['mB']);

    // 4. Persistent local focus desk survives reload and supports post-timer settlement
    saveLocalGroupFocus(roomId, {
      subjectId: 'probability',
      subjectName: '概率论',
      durationMin: 25,
      startedAt: Date.now() - 26 * 60 * 1000,
      endsAt: Date.now() - 60 * 1000,
      baseline: { done: 10, mastered: 2 }
    });
    const loadedFocus = loadLocalGroupFocus(roomId);
    assert.ok(loadedFocus);
    assert.equal(loadedFocus.baseline.done, 10);
    clearLocalGroupFocus(roomId);
    assert.equal(loadLocalGroupFocus(roomId), null);

    // 5. truncateRichText avoids slicing inline LaTeX in half
    const texSample = '已知随机变量服从正态分布，求概率 $P(X > \\mu + 2\\sigma)$ 的近似值并比较大小';
    const cut = truncateRichText(texSample, 24);
    const dollarCnt = (cut.match(/(?<!\\)\$/g) || []).length;
    assert.equal(dollarCnt % 2, 0, `Truncated rich preview must keep balanced inline $: ${cut}`);
  } finally {
    globalThis.localStorage = prevLS;
  }
});
