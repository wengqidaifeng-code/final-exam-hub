import test from 'node:test';
import assert from 'node:assert/strict';
import { validateCommentAuthorLocal, validateCommentBodyLocal } from '../src/core/contentFilter.js';

function createCommentMockEnv(extraEnv = {}) {
  const comments = [];
  const rateStore = new Map();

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
          if (sql.includes('FROM course_comments WHERE id = ? AND subject_id = ?')) {
            return comments.find((c) => c.id === args[0] && c.subject_id === args[1] && c.status === 'approved') || null;
          }
          return null;
        },
        async all() {
          if (sql.includes('FROM site_settings')) {
            return { results: [{ key: 'comment_moderation_mode', value: 'post_review' }] };
          }
          if (sql.includes('GROUP BY COALESCE(question_id')) {
            const sub = args[0];
            const map = new Map();
            for (const c of comments) {
              if (c.subject_id === sub && c.status === 'approved') {
                const qid = c.question_id || '';
                map.set(qid, (map.get(qid) || 0) + 1);
              }
            }
            return { results: [...map.entries()].map(([question_id, cnt]) => ({ question_id, cnt })) };
          }
          if (sql.includes('FROM course_comments')) {
            const sub = args[0];
            let list = comments.filter((c) => c.subject_id === sub && c.status === 'approved');
            if (sql.includes('AND question_id = ?')) {
              list = list.filter((c) => c.question_id === args[1]);
            } else if (sql.includes("COALESCE(question_id, '') = ''")) {
              list = list.filter((c) => !c.question_id);
            } else if (sql.includes("COALESCE(question_id, '') != ''")) {
              list = list.filter((c) => Boolean(c.question_id));
            }
            return { results: list };
          }
          return { results: [] };
        },
        async run() {
          if (sql.includes('INSERT INTO rate_limits')) {
            rateStore.set(args[0], { window_start: args[1], count: 1 });
          } else if (sql.includes('UPDATE rate_limits SET count = count + 1')) {
            const cur = rateStore.get(args[0]);
            if (cur) cur.count += 1;
          } else if (sql.includes('INSERT INTO course_comments')) {
            comments.push({
              id: args[0],
              subject_id: args[1],
              question_id: args[2],
              question_label: args[3],
              parent_id: args[4],
              reply_to: args[5],
              author: args[6],
              tag: args[7],
              body: args[8],
              likes: 0,
              delete_token: args[9],
              status: args[10],
              pinned: 0,
              created_at: args[11]
            });
          }
          return { success: true };
        }
      };
    }
  };

  return { DB: mockDB, ...extraEnv };
}

test('Worker supports per-question discussions, reply inheritance, scoped queries, and counts', async () => {
  const worker = (await import('../workers/comments-api/src/index.js')).default;
  const env = createCommentMockEnv();

  // 1. Post a course-level comment
  const r1 = await worker.fetch(
    new Request('https://api.example/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.1.1.1' },
      body: JSON.stringify({
        subject_id: 'maogai',
        author: '学长A',
        tag: '经验分享',
        body: '考前刷两遍题库稳过'
      })
    }),
    env
  );
  assert.equal(r1.status, 201);
  const c1 = await r1.json();
  assert.equal(c1.question_id, '');

  // 2. Post a question-level mnemonic
  const r2 = await worker.fetch(
    new Request('https://api.example/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.1.1.2' },
      body: JSON.stringify({
        subject_id: 'maogai',
        question_id: 'ch1_sc_03',
        question_label: '第1章 · 单选',
        author: '同学B',
        tag: '巧记口诀',
        body: '记住“实事求是”是精髓，看到思想路线直接选它'
      })
    }),
    env
  );
  assert.equal(r2.status, 201);
  const c2 = await r2.json();
  assert.equal(c2.question_id, 'ch1_sc_03');
  assert.equal(c2.question_label, '第1章 · 单选');
  assert.equal(c2.tag, '巧记口诀');

  // 3. Reply to the question comment without passing question_id -> inherits from parent
  const r3 = await worker.fetch(
    new Request('https://api.example/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.1.1.3' },
      body: JSON.stringify({
        subject_id: 'maogai',
        parent_id: c2.id,
        reply_to: '同学B',
        author: '同学C',
        tag: '回复',
        body: '太好记了感谢！'
      })
    }),
    env
  );
  assert.equal(r3.status, 201);
  const c3 = await r3.json();
  assert.equal(c3.question_id, 'ch1_sc_03');
  assert.equal(c3.question_label, '第1章 · 单选');

  // 4. Scoped GET queries
  const qOnly = await (
    await worker.fetch(new Request('https://api.example/comments?subject_id=maogai&question_id=ch1_sc_03'), env)
  ).json();
  assert.equal(qOnly.length, 2);

  const courseOnly = await (
    await worker.fetch(new Request('https://api.example/comments?subject_id=maogai&scope=course'), env)
  ).json();
  assert.equal(courseOnly.length, 1);
  assert.equal(courseOnly[0].id, c1.id);

  const allAggregated = await (
    await worker.fetch(new Request('https://api.example/comments?subject_id=maogai'), env)
  ).json();
  assert.equal(allAggregated.length, 3);

  // 5. Counts endpoint
  const counts = await (
    await worker.fetch(new Request('https://api.example/comments/counts?subject_id=maogai'), env)
  ).json();
  assert.equal(counts.total, 3);
  assert.equal(counts.courseCount, 1);
  assert.equal(counts.questionTotal, 2);
  assert.equal(counts.byQuestion.ch1_sc_03, 2);
});

test('Worker CORS allows custom ALLOWED_ORIGINS and LAN dev origins while rejecting unknown origins', async () => {
  const worker = (await import('../workers/comments-api/src/index.js')).default;
  const env = createCommentMockEnv({ ALLOWED_ORIGINS: 'https://exam.example.cn, https://hub.school.edu.cn' });

  const customRes = await worker.fetch(
    new Request('https://api.example/health', {
      headers: { Origin: 'https://exam.example.cn' }
    }),
    env
  );
  assert.equal(customRes.headers.get('Access-Control-Allow-Origin'), 'https://exam.example.cn');

  const lanRes = await worker.fetch(
    new Request('https://api.example/health', {
      headers: { Origin: 'http://192.168.1.25:5173' }
    }),
    env
  );
  assert.equal(lanRes.headers.get('Access-Control-Allow-Origin'), 'http://192.168.1.25:5173');

  const badRes = await worker.fetch(
    new Request('https://api.example/health', {
      headers: { Origin: 'https://evil.attacker.com' }
    }),
    env
  );
  assert.equal(badRes.headers.get('Access-Control-Allow-Origin'), 'https://wengqidaifeng-code.github.io');
});

test('Comment Content Moderation: blocks profanity/ads/impersonation while allowing Maogai & CS academic terms', async () => {
  const worker = (await import('../workers/comments-api/src/index.js')).default;
  const env = createCommentMockEnv();

  const post = (author, body, ip = '2.2.2.2') =>
    worker.fetch(
      new Request('https://api.example/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip },
        body: JSON.stringify({ subject_id: 'maogai', author, tag: '巧记口诀', body })
      }),
      env
    );

  // Legitimate academic discussions MUST pass (zero false positives on Maogai / Linux / CS / admin bug reports)
  const validCases = [
    ['学长A', '口诀：毛泽东思想活的灵魂是实事求是、群众路线、独立自主，中国共产党领导新民主主义革命。'],
    ['24级小陈', 'Linux 用 root 权限配置 system 服务，本地回环地址 127.0.0.1 和 192.168.1.100 注意区分。'],
    ['', '请问管理员，毛概第21题的解析里有个标点是不是多打了一个？'],
    ['SignalSystem', 'AVX 指令集和方根计算 squareRoot 在这里可以类比记忆。']
  ];
  for (let i = 0; i < validCases.length; i++) {
    const [author, body] = validCases[i];
    assert.equal(validateCommentAuthorLocal(author).ok, true, `Local author should pass: ${author}`);
    assert.equal(validateCommentBodyLocal(body).ok, true, `Local body should pass: ${body}`);
    const res = await post(author, body, `2.2.2.${i + 1}`);
    assert.equal(res.status, 201, `Server comment should pass: ${body}`);
  }

  // Offending comment bodies MUST be blocked both locally and on Worker
  const badBodies = [
    '这道题出得像个傻逼一样 nmsl',
    'f1u2c3k this exam',
    '期末代考包过，保分稳过',
    '有答案加微:abc123456',
    '色情裸聊约炮',
    '法轮功宣传',
    '啊'.repeat(16)
  ];
  for (let i = 0; i < badBodies.length; i++) {
    const body = badBodies[i];
    assert.equal(validateCommentBodyLocal(body).ok, false, `Local body should block: ${body}`);
    const res = await post('同学A', body, `3.3.3.${i + 1}`);
    assert.equal(res.status, 400, `Server body should block: ${body}`);
  }

  // Offending or impersonating comment authors MUST be blocked both locally and on Worker
  const badAuthors = ['官方管理员', '大傻逼', 'admin', '加微13800138000', 'test.com'];
  for (let i = 0; i < badAuthors.length; i++) {
    const author = badAuthors[i];
    assert.equal(validateCommentAuthorLocal(author).ok, false, `Local author should block: ${author}`);
    const res = await post(author, '正常学习经验分享', `4.4.4.${i + 1}`);
    assert.equal(res.status, 400, `Server author should block: ${author}`);
  }
});
