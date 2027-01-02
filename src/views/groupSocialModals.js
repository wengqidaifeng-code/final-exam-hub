/**
 * Group Social Modals:
 * 1. Timed Quiz PK Room (Create + Live Countdown Arena + Leaderboard + Per-Question 阵亡率 + Pin Hardest)
 * 2. Group High-Frequency Mistake Secret Paper (《本群考前绝密卷》 Online Exam + Printable PDF Export)
 * 3. Cloud Co-Study Focus Desk (Pomodoro Co-Study + Auto Study Report Card)
 * 4. Client-Side Image Compression for Handwritten Solutions / Exam Photos
 */
import { esc } from '../core/escape.js';
import { renderRich, renderImageGallery, truncateRichText } from '../core/render.js';
import { getMode, isSubjective, judgeObjective, formatCorrectAnswer, isAnswered } from '../core/judge.js';
import { formatStructuredExplanation } from '../core/uiAssets.js';
import { SUBJECTS, getSubjectMeta } from '../subjects/registry.js';
import { loadSubjectDB } from '../core/storage.js';
import { isWeakStat } from '../core/mastery.js';
import { hasMemberSubmittedPk, computePkElapsedSec, shouldAutoSubmitPk } from '../core/pkTiming.js';
import {
  createGroupPk,
  fetchGroupPk,
  submitGroupPk,
  endGroupPk,
  startGroupFocus,
  finishGroupFocus,
  sendGroupMessage,
  pinGroupMessage,
  buildGroupHotMistakes
} from '../core/studyGroups.js';

/**
 * Compress an image File/Blob via Canvas to <= 220 KB JPEG/WebP base64
 */
export async function compressImageFileToBase64(file, { maxSide = 1280, maxBytes = 220 * 1024 } = {}) {
  if (!file || !file.type?.startsWith('image/')) {
    throw new Error('请选择有效的图片文件');
  }
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('读取图片失败'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('无法解析图片'));
    el.src = dataUrl;
  });

  let w = img.naturalWidth || img.width;
  let h = img.naturalHeight || img.height;
  if (w > maxSide || h > maxSide) {
    const ratio = Math.min(maxSide / w, maxSide / h);
    w = Math.max(1, Math.round(w * ratio));
    h = Math.max(1, Math.round(h * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  let quality = 0.82;
  let out = canvas.toDataURL('image/jpeg', quality);
  while (out.length * 0.75 > maxBytes && quality > 0.35) {
    quality -= 0.12;
    out = canvas.toDataURL('image/jpeg', quality);
  }
  if (out.length * 0.75 > maxBytes) {
    // Shrink dimensions once more if still large
    canvas.width = Math.max(1, Math.round(w * 0.72));
    canvas.height = Math.max(1, Math.round(h * 0.72));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    out = canvas.toDataURL('image/jpeg', 0.68);
  }

  const base64 = out.replace(/^data:image\/[a-z0-9.+-]+;base64,/i, '');
  return {
    contentType: 'image/jpeg',
    dataBase64: base64,
    width: canvas.width,
    height: canvas.height
  };
}

function snapshotSubjectProgress(subjectId) {
  const sids = subjectId ? [subjectId] : SUBJECTS.map((s) => s.id);
  let done = 0;
  let mastered = 0;
  for (const sid of sids) {
    const db = loadSubjectDB(sid);
    for (const st of Object.values(db.stats || {})) {
      if ((st.tries || 0) > 0) done += 1;
      if ((st.streak || 0) >= 2 && (st.errors || 0) > 0) mastered += 1;
    }
  }
  return { done, mastered };
}

function formatSecClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

// ==================== 1. Create Timed Quiz PK Modal ====================
export function openCreatePkModal({
  roomId,
  defaultSubjectId = '',
  messages = [],
  fetchSubjectData,
  onCreated = () => {},
  onNotify = () => {}
}) {
  document.getElementById('sgCreatePkDlg')?.remove();
  const dlg = document.createElement('dialog');
  dlg.id = 'sgCreatePkDlg';
  dlg.className = 'sgDialog';

  const initSid = defaultSubjectId || SUBJECTS[0]?.id || '';
  dlg.innerHTML = `
    <div class="between">
      <h2 style="margin:0;font-size:18px">⚔️ 发起群内限时刷题 PK</h2>
      <button type="button" class="miniBtn" id="pkCreateClose">关闭</button>
    </div>
    <p class="muted" style="margin:6px 0 0;font-size:13px">群里所有人同步倒计时抢答，结束后自动生成速度/正确率榜单与全群阵亡率最高题。</p>
    <form class="sgForm" id="pkCreateForm">
      <div class="sgField">
        <label for="pkSubSel">选择科目</label>
        <select id="pkSubSel">
          ${SUBJECTS.map((s) => `<option value="${esc(s.id)}" ${s.id === initSid ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
        </select>
      </div>
      <div class="sgField">
        <label for="pkSourceSel">抽题来源</label>
        <select id="pkSourceSel">
          <option value="mixed">优先群内高频错题 + 科目真题补足（推荐）</option>
          <option value="wrong">我的错题 + 科目随机题补足</option>
          <option value="random">该科目全库随机抽客观题</option>
        </select>
      </div>
      <div class="row" style="gap:10px">
        <div class="sgField" style="flex:1">
          <label for="pkCountSel">题量</label>
          <select id="pkCountSel">
            <option value="5">5 题（极速热身）</option>
            <option value="10" selected>10 题（经典 PK）</option>
            <option value="15">15 题（考前加练）</option>
          </select>
        </div>
        <div class="sgField" style="flex:1">
          <label for="pkDurSel">限时</label>
          <select id="pkDurSel">
            <option value="300" selected>5 分钟</option>
            <option value="600">10 分钟</option>
            <option value="900">15 分钟</option>
          </select>
        </div>
      </div>
      <div class="sgField">
        <label for="pkTitleInput">PK 标题（可选）</label>
        <input id="pkTitleInput" maxlength="50" placeholder="留空自动按科目命名，例如：今晚宿舍模电十连绝杀">
      </div>
      <p class="hint" id="pkCreateErr" style="margin:0"></p>
      <div class="row" style="justify-content:flex-end;gap:8px">
        <button type="button" class="secondaryBtn" id="pkCreateCancel">取消</button>
        <button type="submit" class="primary" id="pkCreateSubmit">立即发起 PK</button>
      </div>
    </form>
  `;

  dlg.querySelector('#pkCreateClose')?.addEventListener('click', () => dlg.close());
  dlg.querySelector('#pkCreateCancel')?.addEventListener('click', () => dlg.close());
  dlg.querySelector('#pkCreateForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = dlg.querySelector('#pkCreateErr');
    const btn = dlg.querySelector('#pkCreateSubmit');
    const sid = dlg.querySelector('#pkSubSel').value;
    const source = dlg.querySelector('#pkSourceSel').value;
    const count = Number(dlg.querySelector('#pkCountSel').value) || 10;
    const durationSec = Number(dlg.querySelector('#pkDurSel').value) || 300;
    const customTitle = dlg.querySelector('#pkTitleInput').value.trim();

    const meta = getSubjectMeta(sid);
    if (!meta || !fetchSubjectData) {
      errEl.textContent = '无法加载该科目题库';
      return;
    }

    btn.disabled = true;
    btn.textContent = '抽题并创建中…';
    errEl.textContent = '';

    try {
      const data = await fetchSubjectData(meta);
      const allQs = data?.questions || [];
      const objectiveQs = allQs.filter((q) => !isSubjective(q));
      const pool = objectiveQs.length >= count ? objectiveQs : allQs;
      const validSet = new Set(pool.map((q) => q.id));
      const picked = [];

      if (source === 'mixed') {
        const hot = buildGroupHotMistakes(messages, { days: 30, subjectId: sid });
        for (const h of hot) {
          if (validSet.has(h.questionId) && !picked.includes(h.questionId)) {
            picked.push(h.questionId);
          }
          if (picked.length >= count) break;
        }
      } else if (source === 'wrong') {
        const db = loadSubjectDB(sid);
        for (const q of pool) {
          const st = db.stats?.[q.id] || {};
          if ((isWeakStat(st) || (st.errors || 0) > 0) && !picked.includes(q.id)) {
            picked.push(q.id);
          }
          if (picked.length >= count) break;
        }
      }

      // Fill remaining randomly
      const rest = pool.map((q) => q.id).filter((id) => !picked.includes(id));
      for (let i = rest.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [rest[i], rest[j]] = [rest[j], rest[i]];
      }
      while (picked.length < count && rest.length) {
        picked.push(rest.pop());
      }

      if (picked.length < 2) {
        errEl.textContent = '该科目可用题目不足 2 题';
        return;
      }

      const subName = meta.shortName || meta.name;
      const res = await createGroupPk(roomId, {
        title: customTitle || `${subName} ${picked.length}题限时 PK`,
        subjectId: sid,
        subjectName: subName,
        questionIds: picked,
        durationSec
      });
      if (!res.ok) {
        errEl.textContent = res.error || '发起 PK 失败';
        return;
      }

      dlg.close();
      onNotify(`PK「${res.data.pk.title}」已开始！`);
      onCreated(res.data);
    } catch {
      errEl.textContent = '加载题库或发起 PK 时出错，请重试';
    } finally {
      btn.disabled = false;
      btn.textContent = '立即发起 PK';
    }
  });

  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}

// ==================== 2. Live PK Arena & Leaderboard Modal ====================
export async function openPkArenaModal({
  roomId,
  pkId,
  me,
  fetchSubjectData,
  onLaunchPractice = null,
  onPostedMessage = () => {},
  onNotify = () => {}
}) {
  document.getElementById('sgPkArenaDlg')?.remove();
  const dlg = document.createElement('dialog');
  dlg.id = 'sgPkArenaDlg';
  dlg.className = 'sgDialog sgWideDialog';
  dlg.innerHTML = `<div class="between"><h2 style="margin:0;font-size:18px">⚔️ 正在加载 PK 战况…</h2><button type="button" class="miniBtn" id="pkArenaClose">关闭</button></div>`;
  dlg.querySelector('#pkArenaClose')?.addEventListener('click', () => dlg.close());
  document.body.append(dlg);
  dlg.showModal();

  let pk = null;
  let qMap = new Map();
  let mode = 'board'; // 'play' | 'board'
  let curIdx = 0;
  let startedAtLocal = null; // set ONCE when the user first enters play mode (anti speed-farming)
  let lastSubmitFailAt = 0;
  const answers = {}; // qid -> selected array or boolean for subjective
  let timer = null;
  let submitting = false;

  function hasMeSubmitted() {
    return hasMemberSubmittedPk(pk, me?.id);
  }

  function markPlayStarted() {
    if (startedAtLocal == null) startedAtLocal = Date.now();
  }

  function stopTimer() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  async function loadPk({ initial = false } = {}) {
    const res = await fetchGroupPk(roomId, pkId);
    if (!res.ok) {
      dlg.innerHTML = `<div class="between"><h2 style="margin:0">加载 PK 失败</h2><button type="button" class="miniBtn" id="pkArenaClose">关闭</button></div><p class="muted">${esc(res.error || '请稍后重试')}</p>`;
      dlg.querySelector('#pkArenaClose')?.addEventListener('click', () => dlg.close());
      return false;
    }
    pk = res.data.pk;
    const meta = getSubjectMeta(pk.subject_id);
    if (meta && fetchSubjectData && !qMap.size) {
      try {
        const data = await fetchSubjectData(meta);
        qMap = new Map((data?.questions || []).map((q) => [q.id, q]));
      } catch {
        // ignore
      }
    }
    if (initial) {
      mode = pk.status === 'active' && !hasMeSubmitted() ? 'play' : 'board';
      if (mode === 'play') markPlayStarted();
    } else if (mode === 'play' && (pk.status !== 'active' || hasMeSubmitted())) {
      // Refresh never forces the user into play mode; only leave play when it is no longer valid
      mode = 'board';
    }
    return true;
  }

  function isPkQuestionAnswered(qid) {
    const q = qMap.get(qid);
    const a = answers[qid];
    if (!q) return Array.isArray(a) ? a.some((v) => String(v ?? '').trim().length > 0) : typeof a === 'boolean';
    if (isSubjective(q)) return typeof a === 'boolean';
    return isAnswered(q, Array.isArray(a) ? a : a ? [a] : []);
  }

  async function submitNow() {
    if (submitting) return;
    submitting = true;
    const btn = dlg.querySelector('#pkSubmitBtn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = '交卷中…';
    }
    try {
      const results = {};
      for (const qid of pk.question_ids) {
        const q = qMap.get(qid);
        const ans = answers[qid];
        if (!q) {
          results[qid] = false;
        } else if (isSubjective(q)) {
          results[qid] = Boolean(ans);
        } else {
          const draft = Array.isArray(ans) ? ans : ans ? [ans] : [];
          const hasInput = draft.some((v) => String(v ?? '').trim().length > 0);
          results[qid] = hasInput && Boolean(judgeObjective(q, draft));
        }
      }
      const elapsedSec = computePkElapsedSec(startedAtLocal);
      const res = await submitGroupPk(roomId, pkId, { results, elapsedSec });
      if (!res.ok) {
        onNotify(res.error || '交卷失败');
        if (res.status === 409) {
          stopTimer();
          if (res.data?.pk) pk = res.data.pk;
          else await loadPk();
          mode = 'board';
          render();
          return;
        }
        // Network / 5xx failure: keep the clock running so auto-submit retries before grace expires
        lastSubmitFailAt = Date.now();
        render();
        return;
      }
      stopTimer();
      pk = res.data.pk;
      mode = 'board';
      onNotify('已交卷！快看看你的排名和全群阵亡率');
      render();
    } finally {
      submitting = false;
    }
  }

  function renderPlay() {
    const qid = pk.question_ids[curIdx];
    const q = qMap.get(qid);
    const total = pk.question_ids.length;
    const rem = Math.max(0, Math.ceil((pk.ends_at - Date.now()) / 1000));
    const draft = answers[qid];

    let bodyHtml = '<p class="muted">题目加载中…</p>';
    if (q) {
      const qMode = getMode(q);
      const qImgs = Array.isArray(q.img) ? q.img : q.img ? [q.img] : [];
      const matHtml = q.mat
        ? `<div class="matBox" style="margin-bottom:8px"><b>【材料 / 原文】</b>\n${renderRich(q.mat, qImgs)}</div>`
        : '';
      const stemHtml = `<div class="sgPkStem">${renderRich(q.q || '', qImgs)}</div>${renderImageGallery(
        qImgs,
        `${q.mat || ''} ${q.q || ''}`
      )}`;

      if (isSubjective(q)) {
        const refAnsHtml = q.ans
          ? formatStructuredExplanation(q.ans, renderRich, qImgs)
          : renderRich(formatCorrectAnswer(q), qImgs);
        bodyHtml = `
          ${matHtml}
          ${stemHtml}
          <details style="margin-top:8px"><summary>查看参考答案并自评</summary><div style="margin-top:6px">${refAnsHtml}</div></details>
          <div class="row" style="gap:8px;margin-top:10px">
            <button type="button" class="miniBtn ${draft === true ? 'on' : ''}" data-pk-sub="1">✅ 我会做 / 做对了</button>
            <button type="button" class="miniBtn ${draft === false ? 'on' : ''}" data-pk-sub="0">❌ 卡住了 / 做错了</button>
          </div>
        `;
      } else if (qMode === 'judge') {
        const selected = Array.isArray(draft) ? draft : [];
        bodyHtml = `
          ${matHtml}
          ${stemHtml}
          <div class="sgPkOpts">
            ${[
              ['对', '✓ 正确（对）'],
              ['错', '✕ 错误（错）']
            ]
              .map(([val, label]) => {
                const isOn = selected[0] === val;
                return `<button type="button" class="sgPkOptBtn ${isOn ? 'isSelected' : ''}" data-pk-opt="${val}" data-pk-multi="0"><strong>${label}</strong></button>`;
              })
              .join('')}
          </div>
        `;
      } else if (Array.isArray(q.o) && q.o.length) {
        const selected = Array.isArray(draft) ? draft : [];
        bodyHtml = `
          ${matHtml}
          ${stemHtml}
          ${qMode === 'multi' ? '<small class="muted" style="display:block;margin-top:6px">多选题：点击可勾选多项</small>' : ''}
          <div class="sgPkOpts">
            ${q.o
              .map((opt, oi) => {
                const key = String.fromCharCode(65 + oi);
                const isOn = selected.includes(key);
                return `<button type="button" class="sgPkOptBtn ${isOn ? 'isSelected' : ''}" data-pk-opt="${key}" data-pk-multi="${qMode === 'multi' ? '1' : '0'}"><strong>${key}.</strong> <span>${renderRich(opt, qImgs)}</span></button>`;
              })
              .join('')}
          </div>
        `;
      } else {
        const blankCount = Math.max(1, Array.isArray(q.a) ? q.a.length : 1);
        const vals = Array.isArray(draft) ? draft : [];
        bodyHtml = `
          ${matHtml}
          ${stemHtml}
          <div class="sgPkFillList" style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
            ${Array.from({ length: blankCount }, (_, bi) => {
              const val = vals[bi] || '';
              const label = blankCount > 1 ? `第 ${bi + 1} 空` : '';
              const ph = blankCount > 1 ? `输入第 ${bi + 1} 空答案…` : '输入你的答案…';
              return `<label style="display:flex;align-items:center;gap:8px">
                ${label ? `<span class="muted" style="min-width:52px;font-size:13px">${label}</span>` : ''}
                <input id="${bi === 0 ? 'pkFillInput' : `pkFillInput_${bi}`}" data-pk-fill="${bi}" value="${esc(val)}" placeholder="${ph}" style="flex:1;width:100%;padding:9px;border:1px solid var(--line);border-radius:10px">
              </label>`;
            }).join('')}
          </div>
        `;
      }
    }

    const answeredCnt = pk.question_ids.filter(isPkQuestionAnswered).length;
    const navDotsHtml = pk.question_ids
      .map((id, idx) => {
        const isAns = isPkQuestionAnswered(id);
        return `<button type="button" class="sgPkNavDot ${idx === curIdx ? 'isCur' : ''} ${isAns ? 'isDone' : ''}" data-pk-jump="${idx}" title="第 ${idx + 1} 题${isAns ? '（已答）' : '（未答）'}">${idx + 1}</button>`;
      })
      .join('');

    dlg.innerHTML = `
      <div class="between">
        <div>
          <h2 style="margin:0;font-size:18px">⚔️ ${esc(pk.title)}</h2>
          <small class="muted" id="pkProgressMeta">${esc(pk.subject_name)} · 第 ${curIdx + 1} / ${total} 题 · 已答 ${answeredCnt}/${total}</small>
        </div>
        <div class="row" style="gap:8px">
          <span class="sgOnlinePill" id="pkClock">⏱ ${formatSecClock(rem)}</span>
          <button type="button" class="miniBtn" id="pkSwitchBoard">看榜单</button>
          <button type="button" class="miniBtn" id="pkArenaClose">关闭</button>
        </div>
      </div>

      <div class="sgPkNavStrip" id="pkNavStrip">${navDotsHtml}</div>

      <div style="margin-top:10px">${bodyHtml}</div>

      <div class="between" style="margin-top:14px">
        <div class="row" style="gap:8px">
          <button type="button" class="secondaryBtn miniBtn" id="pkPrev" ${curIdx === 0 ? 'disabled' : ''}>上一题</button>
          <button type="button" class="secondaryBtn miniBtn" id="pkNext" ${curIdx >= total - 1 ? 'disabled' : ''}>下一题</button>
        </div>
        <button type="button" class="primary" id="pkSubmitBtn">交卷看排名 (${answeredCnt}/${total})</button>
      </div>
    `;

    dlg.querySelector('#pkArenaClose')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#pkSwitchBoard')?.addEventListener('click', () => {
      mode = 'board';
      render();
    });
    dlg.querySelectorAll('[data-pk-jump]').forEach((b) => {
      b.addEventListener('click', () => {
        const nextIdx = Number(b.dataset.pkJump);
        if (Number.isFinite(nextIdx) && nextIdx >= 0 && nextIdx < total) {
          curIdx = nextIdx;
          render();
        }
      });
    });
    dlg.querySelector('#pkPrev')?.addEventListener('click', () => {
      curIdx = Math.max(0, curIdx - 1);
      render();
    });
    dlg.querySelector('#pkNext')?.addEventListener('click', () => {
      curIdx = Math.min(total - 1, curIdx + 1);
      render();
    });
    dlg.querySelector('#pkSubmitBtn')?.addEventListener('click', submitNow);
    dlg.querySelectorAll('[data-pk-opt]').forEach((b) => {
      b.addEventListener('click', () => {
        const key = b.dataset.pkOpt;
        const isMulti = b.dataset.pkMulti === '1';
        if (isMulti) {
          const cur = Array.isArray(answers[qid]) ? [...answers[qid]] : [];
          const i = cur.indexOf(key);
          if (i >= 0) cur.splice(i, 1);
          else cur.push(key);
          cur.sort();
          answers[qid] = cur;
        } else {
          answers[qid] = [key];
        }
        render();
      });
    });
    dlg.querySelectorAll('[data-pk-sub]').forEach((b) => {
      b.addEventListener('click', () => {
        answers[qid] = b.dataset.pkSub === '1';
        render();
      });
    });
    dlg.querySelectorAll('[data-pk-fill]').forEach((inp) => {
      inp.addEventListener('input', (e) => {
        const bi = Number(inp.dataset.pkFill) || 0;
        const blankCount = Math.max(1, Array.isArray(q?.a) ? q.a.length : 1);
        const cur = Array.isArray(answers[qid])
          ? [...answers[qid]]
          : Array.from({ length: blankCount }, () => '');
        while (cur.length < blankCount) cur.push('');
        cur[bi] = e.target.value;
        answers[qid] = cur;
        const nextCnt = pk.question_ids.filter(isPkQuestionAnswered).length;
        const metaEl = dlg.querySelector('#pkProgressMeta');
        if (metaEl) {
          metaEl.textContent = `${pk.subject_name} · 第 ${curIdx + 1} / ${total} 题 · 已答 ${nextCnt}/${total}`;
        }
        const subBtn = dlg.querySelector('#pkSubmitBtn');
        if (subBtn) {
          subBtn.textContent = `交卷看排名 (${nextCnt}/${total})`;
        }
      });
    });
  }

  function renderBoard() {
    const alreadySubmitted = pk.leaderboard.some((r) => r.member_id === me?.id);
    const canEnd = pk.status === 'active' && (me?.role === 'owner' || me?.id === pk.creator_member_id);
    const hardest = pk.hardest_question;
    const hardestQ = hardest ? qMap.get(hardest.question_id) : null;
    const liveRem = Math.max(0, Math.ceil((pk.ends_at - Date.now()) / 1000));
    const mySub = pk.my_submission || null;
    const myWrongIds = mySub?.results
      ? pk.question_ids.filter((qid) => mySub.results[qid] === false)
      : [];
    const qStats = Array.isArray(pk.question_stats) ? pk.question_stats : [];

    dlg.innerHTML = `
      <div class="between">
        <div>
          <h2 style="margin:0;font-size:18px">🏆 ${esc(pk.title)} · 战报榜单</h2>
          <small class="muted">${esc(pk.subject_name)} · ${pk.question_ids.length} 题 · <span id="pkBoardStatusText">${pk.status === 'ended' || liveRem <= 0 ? '已结束' : `剩余 ${formatSecClock(liveRem)}`}</span> · ${pk.participant_count} 人交卷</small>
        </div>
        <div class="row" style="gap:6px">
          ${pk.status === 'active' && liveRem > 0 && !alreadySubmitted ? '<button type="button" class="primary miniBtn" id="pkPlayBtn">⚔️ 加入抢答</button>' : ''}
          ${canEnd && liveRem > 0 ? '<button type="button" class="secondaryBtn miniBtn" id="pkEndBtn">提前结束</button>' : ''}
          <button type="button" class="miniBtn" id="pkRefreshBtn">刷新</button>
          <button type="button" class="miniBtn" id="pkArenaClose">关闭</button>
        </div>
      </div>

      <div class="sgForm">
        ${
          hardest && hardest.wrong_rate > 0
            ? `<div class="sgMistakeCard" style="max-width:none;border-color:var(--bad)">
                <div class="sgMistakeHead">
                  <span class="sgMistakeReason">💀 全群阵亡率最高：${hardest.wrong_rate}%（${hardest.wrong}/${hardest.attempts} 人做错）</span>
                  <small class="muted">${esc(hardestQ?.n ? `第 ${hardestQ.n} 题` : hardest.question_id)}</small>
                </div>
                <div class="sgMistakePreview">${renderRich(truncateRichText(hardestQ?.q || hardest.question_id, 160))}</div>
                <div class="sgCardActions">
                  <button type="button" class="primary miniBtn" id="pkPinHardestBtn">📌 一键发进群${me?.role === 'owner' ? '并置顶' : ''}讨论</button>
                </div>
              </div>`
            : ''
        }

        <div>
          <h3 style="margin:0 0 8px;font-size:15px">排行榜（按正确率 + 速度）</h3>
          ${
            pk.leaderboard.length
              ? `<div style="display:flex;flex-direction:column;gap:6px">
                  ${pk.leaderboard
                    .map(
                      (r) => `<div class="sgMemberRow">
                        <div class="row" style="gap:8px">
                          <strong>#${r.rank}</strong>
                          <span>${esc(r.nickname)}${r.member_id === me?.id ? ' <span class="tag">我</span>' : ''}</span>
                        </div>
                        <div class="row" style="gap:10px;font-size:13px">
                          <span>答对 <strong>${r.correct_count}/${r.total_count}</strong></span>
                          <span class="muted">用时 ${r.elapsed_sec}s</span>
                        </div>
                      </div>`
                    )
                    .join('')}
                </div>`
              : `<p class="muted" style="margin:0">还没有人交卷，快来抢第一名！</p>`
          }
        </div>

        ${
          (mySub || pk.status === 'ended') && qStats.length
            ? `<div>
                <div class="between" style="margin-bottom:8px;flex-wrap:wrap;gap:6px">
                  <h3 style="margin:0;font-size:15px">📋 逐题复盘与全群阵亡率</h3>
                  ${
                    onLaunchPractice && myWrongIds.length
                      ? `<button type="button" class="primary miniBtn" id="pkRetryWrongBtn">⚡ 重刷我做错的 ${myWrongIds.length} 题</button>`
                      : ''
                  }
                </div>
                <div class="sgPkReviewList">
                  ${qStats
                    .map((st, idx) => {
                      const q = qMap.get(st.question_id);
                      const myOk = mySub?.results && Object.prototype.hasOwnProperty.call(mySub.results, st.question_id)
                        ? Boolean(mySub.results[st.question_id])
                        : null;
                      const badge =
                        myOk === true
                          ? '<span class="pill ok">✓ 答对</span>'
                          : myOk === false
                            ? '<span class="pill bad">✕ 做错</span>'
                            : '';
                      const ansText = q ? formatCorrectAnswer(q) : '';
                      return `<details class="sgPkReviewItem ${myOk === false ? 'isWrong' : ''}">
                        <summary class="sgPkReviewHead">
                          <div class="row" style="gap:6px;min-width:0">
                            <strong>#${idx + 1}</strong>
                            ${badge}
                            <span class="sgPkReviewStem">${renderRich(truncateRichText(q?.q || st.question_id, 72))}</span>
                          </div>
                          <span class="muted" style="font-size:12px;flex-shrink:0">阵亡率 ${st.wrong_rate}% (${st.wrong}/${st.attempts})</span>
                        </summary>
                        <div class="sgPkReviewBody">
                          ${ansText ? `<div><strong>参考答案：</strong>${renderRich(ansText)}</div>` : ''}
                          ${q?.ans ? `<div style="margin-top:4px;font-size:12.5px">${formatStructuredExplanation(q.ans, renderRich, Array.isArray(q.img) ? q.img : q.img ? [q.img] : [])}</div>` : ''}
                        </div>
                      </details>`;
                    })
                    .join('')}
                </div>
              </div>`
            : ''
        }
      </div>
    `;

    dlg.querySelector('#pkArenaClose')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#pkRefreshBtn')?.addEventListener('click', async () => {
      await loadPk();
      render();
    });
    dlg.querySelector('#pkRetryWrongBtn')?.addEventListener('click', () => {
      if (!myWrongIds.length || !onLaunchPractice) return;
      dlg.close();
      onLaunchPractice(pk.subject_id, myWrongIds, `${pk.title} · 我的错题复盘`);
    });
    dlg.querySelector('#pkPlayBtn')?.addEventListener('click', () => {
      markPlayStarted();
      curIdx = 0;
      mode = 'play';
      render();
    });
    dlg.querySelector('#pkEndBtn')?.addEventListener('click', async () => {
      const res = await endGroupPk(roomId, pkId);
      if (!res.ok) return onNotify(res.error || '操作失败');
      pk = res.data.pk;
      onNotify('PK 已结束');
      render();
    });
    dlg.querySelector('#pkPinHardestBtn')?.addEventListener('click', async () => {
      if (!hardest) return;
      const res = await sendGroupMessage(roomId, {
        msgType: 'question',
        body: `💀 刚刚 PK 全群阵亡率 ${hardest.wrong_rate}% 的头号坑题，大家快来复盘！`,
        payload: {
          subjectId: pk.subject_id,
          subjectName: pk.subject_name,
          questionId: hardest.question_id,
          questionLabel: hardestQ?.n ? `第 ${hardestQ.n} 题` : hardest.question_id,
          questionType: hardestQ?.t || '',
          questionPreview: String(hardestQ?.q || '').replace(/\s+/g, ' ').slice(0, 180),
          reason: `PK 阵亡率 ${hardest.wrong_rate}%`,
          note: ''
        }
      });
      if (!res.ok) return onNotify(res.error || '发送失败');
      if (me?.role === 'owner' && res.data?.message?.id) {
        await pinGroupMessage(roomId, res.data.message.id, true);
      }
      onPostedMessage(res.data?.message);
      onNotify(me?.role === 'owner' ? '已发进群并置顶该高阵亡率坑题！' : '已发进群讨论！');
      dlg.close();
    });
  }

  function render() {
    if (!pk) return;
    if (mode === 'play') renderPlay();
    else renderBoard();
  }

  function onLivePkUpdate(ev) {
    const nextPk = ev?.detail;
    if (!nextPk || nextPk.id !== pkId) return;
    const wasPlaying = mode === 'play';
    // Preserve personal submission breakdown if broadcast omitted viewer-scoped `my_submission`
    pk = {
      ...nextPk,
      my_submission: nextPk.my_submission || pk?.my_submission || null
    };
    if (nextPk.status === 'ended' && wasPlaying) {
      stopTimer();
      mode = 'board';
      onNotify('本场 PK 已结束，正在展示最新战报榜单');
      render();
    } else if (mode === 'board') {
      render();
    }
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('feh:pk-updated', onLivePkUpdate);
  }

  dlg.addEventListener('close', () => {
    stopTimer();
    if (typeof window !== 'undefined') {
      window.removeEventListener('feh:pk-updated', onLivePkUpdate);
    }
    dlg.remove();
  });

  const ok = await loadPk({ initial: true });
  if (ok) {
    render();
    timer = setInterval(() => {
      if (!pk) return;
      const now = Date.now();
      const rem = Math.max(0, Math.ceil((pk.ends_at - now) / 1000));
      const clock = dlg.querySelector('#pkClock');
      if (clock) clock.textContent = `⏱ ${formatSecClock(rem)}`;
      const boardStatus = dlg.querySelector('#pkBoardStatusText');
      if (boardStatus) {
        boardStatus.textContent = pk.status === 'ended' || rem <= 0 ? '已结束' : `剩余 ${formatSecClock(rem)}`;
      }
      // Auto-submit regardless of the currently displayed view (play or board)
      if (
        shouldAutoSubmitPk({ pk, memberId: me?.id, startedAtLocal, submitting, lastFailAt: lastSubmitFailAt, now })
      ) {
        submitNow();
      }
    }, 1000);
  }
}

// ==================== 3. Group Secret Exam Paper (《本群考前绝密卷》) ====================
export function openSecretPaperModal({
  roomName = '学习群',
  messages = [],
  fetchSubjectData,
  onLaunchPractice = () => {},
  onNotify = () => {}
}) {
  document.getElementById('sgSecretPaperDlg')?.remove();
  const dlg = document.createElement('dialog');
  dlg.id = 'sgSecretPaperDlg';
  dlg.className = 'sgDialog sgWideDialog';

  let days = 7;
  let subjectFilter = '';

  function render() {
    const allHot = buildGroupHotMistakes(messages, { days });
    const subjectsInHot = [...new Map(allHot.map((h) => [h.subjectId, h.subjectName])).entries()];
    if (subjectFilter && !subjectsInHot.some(([id]) => id === subjectFilter)) {
      subjectFilter = '';
    }
    const list = (subjectFilter ? allHot.filter((h) => h.subjectId === subjectFilter) : allHot).slice(0, 20);
    const primarySid = subjectFilter || list[0]?.subjectId || '';
    const primaryIds = list.filter((x) => x.subjectId === primarySid).map((x) => x.questionId);

    dlg.innerHTML = `
      <div class="between">
        <h2 style="margin:0;font-size:18px">📑 《${esc(roomName)} · 考前绝密卷》</h2>
        <button type="button" class="miniBtn" id="spClose">关闭</button>
      </div>
      <p class="muted" style="margin:6px 0 0;font-size:13px">自动汇总本群最近分享过、且被点「❓ / 🔥」最多的高频坑题，一键开刷或导出打印版 PDF。</p>

      <div class="sgForm">
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <button type="button" class="miniBtn ${days === 7 ? 'on' : ''}" data-sp-days="7">近 7 天</button>
          <button type="button" class="miniBtn ${days === 30 ? 'on' : ''}" data-sp-days="30">近 30 天</button>
          <button type="button" class="miniBtn ${days === 0 ? 'on' : ''}" data-sp-days="0">全部历史</button>
          ${
            subjectsInHot.length > 1
              ? `<select id="spSubSel" style="width:auto;padding:4px 8px">
                  <option value="">按热度汇总全部科目</option>
                  ${subjectsInHot.map(([id, name]) => `<option value="${esc(id)}" ${id === subjectFilter ? 'selected' : ''}>仅看：${esc(name)}</option>`).join('')}
                </select>`
              : ''
          }
        </div>

        ${
          list.length
            ? `
              <div class="sgPickList" style="max-height:280px">
                ${list
                  .map(
                    (it, idx) => `<div class="sgPickItem" style="cursor:default">
                      <span class="tag">#${idx + 1}</span>
                      <span>
                        <strong>${esc(it.subjectName)} · ${esc(it.questionLabel)}</strong>
                        <small class="muted">（热度 ${it.heat} · 分享 ${it.shares} 次${it.hotVotes ? ` · 票数 ${it.hotVotes}` : ''}）</small>
                        ${it.questionPreview ? `<br><small>${esc(it.questionPreview.slice(0, 90))}</small>` : ''}
                      </span>
                    </div>`
                  )
                  .join('')}
              </div>

              <div class="row" style="justify-content:flex-end;gap:8px;flex-wrap:wrap">
                <button type="button" class="secondaryBtn" id="spPrintBtn">🖨️ 导出打印版 PDF</button>
                <button type="button" class="primary" id="spPracticeBtn">⚡ 在线限时刷这套（${primaryIds.length} 题）</button>
              </div>
            `
            : `<p class="muted" style="margin:12px 0">当前时间范围内群里还没有分享过的错题卡片。在群里多甩几道错题并点 ❓/🔥，这里就会自动生成本群考前绝密卷！</p>`
        }
      </div>
    `;

    dlg.querySelector('#spClose')?.addEventListener('click', () => dlg.close());
    dlg.querySelectorAll('[data-sp-days]').forEach((b) => {
      b.addEventListener('click', () => {
        days = Number(b.dataset.spDays);
        render();
      });
    });
    dlg.querySelector('#spSubSel')?.addEventListener('change', (e) => {
      subjectFilter = e.target.value;
      render();
    });
    dlg.querySelector('#spPracticeBtn')?.addEventListener('click', () => {
      if (!primarySid || !primaryIds.length) return;
      dlg.close();
      onLaunchPractice(primarySid, primaryIds, `《${roomName}》考前绝密卷`);
    });
    dlg.querySelector('#spPrintBtn')?.addEventListener('click', async () => {
      if (!list.length || !fetchSubjectData) return;
      const btn = dlg.querySelector('#spPrintBtn');
      btn.disabled = true;
      btn.textContent = '排版生成中…';
      try {
        const subIds = [...new Set(list.map((x) => x.subjectId))];
        const dataBySub = {};
        for (const sid of subIds) {
          const meta = getSubjectMeta(sid);
          if (meta) dataBySub[sid] = await fetchSubjectData(meta);
        }
        const rowsHtml = list
          .map((item, idx) => {
            const q = (dataBySub[item.subjectId]?.questions || []).find((x) => x.id === item.questionId);
            const qImgs = Array.isArray(q?.img) ? q.img : q?.img ? [q.img] : [];
            const stem = q ? q.q : item.questionPreview || item.questionId;
            const matHtml = q?.mat
              ? `<div class="matBox" style="margin:6px 0;padding:8px 10px;background:#f8f9fc;border-left:3px solid #6366f1;border-radius:4px;font-size:13px"><strong>【材料 / 原文】</strong><br>${renderRich(
                  q.mat,
                  qImgs
                )}</div>`
              : '';
            const galleryHtml = renderImageGallery(qImgs, `${q?.mat || ''} ${stem}`);
            const opts = Array.isArray(q?.o) && q.o.length
              ? `<ol type="A" style="margin:6px 0 0 22px">${q.o
                  .map((o) => `<li style="margin-bottom:2px">${renderRich(o, qImgs)}</li>`)
                  .join('')}</ol>`
              : '';
            const ans = q ? formatCorrectAnswer(q) : '';
            const explainHtml = q?.ans ? formatStructuredExplanation(q.ans, renderRich, qImgs) : '';
            const note = item.notes[0]
              ? `<div style="color:#9a6518;font-size:12px;margin-top:4px">📝 群友避坑笔记：${esc(item.notes[0])}</div>`
              : '';
            return `<div class="spQuestionItem" style="margin-bottom:16px;page-break-inside:avoid;break-inside:avoid">
              ${matHtml}
              <div><strong>${idx + 1}. [${esc(item.subjectName)}${q?.t ? ` · ${esc(q.t)}` : ''}]</strong> ${renderRich(
                stem,
                qImgs
              )}</div>
              ${galleryHtml}
              ${opts}
              ${note}
              ${
                ans || explainHtml
                  ? `<div class="ansBlock" style="margin-top:6px;padding:8px 10px;background:#f4f5fa;border-radius:6px;font-size:12.5px">
                      ${ans ? `<div><strong>参考答案：</strong>${renderRich(ans, qImgs)}</div>` : ''}
                      ${explainHtml ? `<div style="margin-top:4px">${explainHtml}</div>` : ''}
                    </div>`
                  : ''
              }
            </div>`;
          })
          .join('');

        const baseHref = typeof document !== 'undefined' && document.baseURI ? document.baseURI : location.href;
        const styleLinksHtml =
          typeof document !== 'undefined'
            ? [...document.head.querySelectorAll('link[rel="stylesheet"], style')]
                .map((el) => el.outerHTML)
                .join('\n')
            : '';

        const win = window.open('', '_blank');
        if (!win) {
          // Graceful fallback when popup is blocked (e.g. mobile WeChat / PWA standalone WebView)
          let sheet = document.getElementById('cramPrintSheet');
          if (sheet) sheet.remove();
          sheet = document.createElement('div');
          sheet.id = 'cramPrintSheet';
          sheet.className = 'cramPrintSheet';
          sheet.innerHTML = `
            <div class="cramSheetHeader">
              <h1>《${esc(roomName)}》考前高频坑题绝密卷</h1>
              <small>共 ${list.length} 题 · 自动汇总自本群高频分享与 ❓/🔥 投票 · 期末自习室生成</small>
            </div>
            <div>${rowsHtml}</div>
          `;
          document.body.append(sheet);
          document.body.classList.add('printingCram');
          dlg.close();
          const cleanup = () => {
            document.body.classList.remove('printingCram');
            sheet.remove();
            window.removeEventListener('afterprint', cleanup);
          };
          window.addEventListener('afterprint', cleanup);
          setTimeout(() => {
            window.print();
            setTimeout(cleanup, 1500);
          }, 80);
          onNotify('已打开系统打印面板，可选择“另存为 PDF”');
          return;
        }
        win.document.write(`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><base href="${esc(baseHref)}"><title>${esc(roomName)} 考前绝密卷</title>
          ${styleLinksHtml}
          <style>
            html,body{background:#fff!important;color:#111!important;font-family:"PingFang SC","Microsoft YaHei",sans-serif;line-height:1.65;height:auto!important;overflow:visible!important}
            body{max-width:780px;margin:24px auto!important;padding:0 16px!important}
            .noPrint{margin-bottom:18px;padding:10px 14px;background:#eef0ff;border-radius:10px;display:flex;gap:12px;align-items:center}
            .qImg{max-width:380px;max-height:240px;width:auto;height:auto;display:block;margin:8px 0;border-radius:6px}
            .imgGallery{display:flex;flex-wrap:wrap;gap:12px;margin:8px 0}
            .imgGallery figure{margin:0}
            .imgGallery figcaption{font-size:11.5px;color:#666}
            .codeBlock{background:#f6f8fa;padding:8px 10px;border-radius:6px;overflow-x:auto;font-size:12.5px}
            @media print{.noPrint{display:none!important}}
          </style></head><body>
          <div class="noPrint">
            <button onclick="window.print()" style="padding:6px 14px;cursor:pointer">🖨️ 打印 / 另存为 PDF</button>
            <label style="cursor:pointer"><input type="checkbox" checked onchange="document.querySelectorAll('.ansBlock').forEach(e=>e.style.display=this.checked?'block':'none')"> 显示参考答案与解析</label>
          </div>
          <h1 style="margin:0 0 6px;font-size:22px">《${esc(roomName)}》考前高频坑题绝密卷</h1>
          <p style="color:#555;font-size:13px;margin:0 0 20px">共 ${list.length} 题 · 自动汇总自本群高频分享与 ❓/🔥 投票 · 期末自习室生成</p>
          ${rowsHtml}</body></html>`);
        win.document.close();
      } catch {
        onNotify('生成打印卷失败，请稍后重试');
      } finally {
        btn.disabled = false;
        btn.textContent = '🖨️ 导出打印版 PDF';
      }
    });
  }

  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  render();
  dlg.showModal();
}

// ==================== 4. Cloud Co-Study Focus Desk Modal ====================
export function openFocusDeskModal({
  roomId,
  defaultSubjectId = '',
  activeFocus = [],
  myFocus = null,
  localFocus = null,
  onUpdated = () => {},
  onNotify = () => {}
}) {
  document.getElementById('sgFocusDlg')?.remove();
  const dlg = document.createElement('dialog');
  dlg.id = 'sgFocusDlg';
  dlg.className = 'sgDialog';

  const effectiveMyFocus = myFocus
    ? {
        subject_id: myFocus.subject_id || localFocus?.subjectId || '',
        subject_name: myFocus.subject_name || localFocus?.subjectName || '自主复习',
        duration_min: Number(myFocus.duration_min || localFocus?.durationMin || 25),
        started_at: Number(myFocus.started_at || localFocus?.startedAt || Date.now()),
        ends_at: Number(myFocus.ends_at || localFocus?.endsAt || Date.now())
      }
    : localFocus
      ? {
          subject_id: localFocus.subjectId || '',
          subject_name: localFocus.subjectName || '自主复习',
          duration_min: Number(localFocus.durationMin || 25),
          started_at: Number(localFocus.startedAt || Date.now()),
          ends_at: Number(localFocus.endsAt || Date.now())
        }
      : null;

  const isRunning = Boolean(effectiveMyFocus);
  const isFinishedWaitingSettle = Boolean(effectiveMyFocus && effectiveMyFocus.ends_at <= Date.now());
  const baseline = localFocus?.baseline || null;
  const curSnap = snapshotSubjectProgress(effectiveMyFocus?.subject_id || '');
  const autoDone = baseline ? Math.max(0, curSnap.done - baseline.done) : 0;
  const autoMastered = baseline ? Math.max(0, curSnap.mastered - baseline.mastered) : 0;
  const elapsedMin = effectiveMyFocus
    ? Math.min(
        effectiveMyFocus.duration_min || 180,
        Math.max(1, Math.round((Math.min(Date.now(), effectiveMyFocus.ends_at) - effectiveMyFocus.started_at) / 60000))
      )
    : 25;

  dlg.innerHTML = `
    <div class="between">
      <h2 style="margin:0;font-size:18px">🍅 云端自习桌（番茄钟共学）</h2>
      <button type="button" class="miniBtn" id="fdClose">关闭</button>
    </div>

    <div class="sgForm">
      ${
        activeFocus.length
          ? `<div>
              <small class="muted">当前正在桌上专注的同学（${activeFocus.length} 人）：</small>
              <div style="display:flex;flex-direction:column;gap:6px;margin-top:6px">
                ${activeFocus
                  .map(
                    (f) => `<div class="sgMemberRow">
                      <span>🍅 <strong>${esc(f.nickname)}</strong> 正在刷 <strong>${esc(f.subject_name)}</strong></span>
                      <span class="sgOnlinePill" data-fd-ends="${Number(f.ends_at || 0)}">剩 ${formatSecClock(Math.max(0, Math.ceil((f.ends_at - Date.now()) / 1000)))}</span>
                    </div>`
                  )
                  .join('')}
              </div>
            </div>`
          : `<p class="muted" style="margin:0;font-size:13px">桌上目前空着，快来开启第一轮 25 分钟共同专注吧！</p>`
      }

      <hr style="border:none;border-top:1px solid var(--line);margin:4px 0">

      ${
        isRunning
          ? `
            <h3 style="margin:0;font-size:15px">${
              isFinishedWaitingSettle
                ? `🎉 本轮「${esc(effectiveMyFocus.subject_name)}」已满时 · 结算并发送战报`
                : `结算本轮「${esc(effectiveMyFocus.subject_name)}」自习并发送战报`
            }</h3>
            <div class="row" style="gap:10px">
              <div class="sgField" style="flex:1">
                <label for="fdDoneInput">本轮刷题数</label>
                <input type="number" id="fdDoneInput" min="0" max="300" value="${autoDone}">
              </div>
              <div class="sgField" style="flex:1">
                <label for="fdMasterInput">攻克错题数</label>
                <input type="number" id="fdMasterInput" min="0" max="300" value="${autoMastered}">
              </div>
            </div>
            <div class="sgField">
              <label for="fdNoteInput">战报感言（可选）</label>
              <input id="fdNoteInput" maxlength="120" placeholder="例如：终于把贝叶斯公式理顺了！">
            </div>
            <div class="row" style="justify-content:flex-end;gap:8px">
              <button type="button" class="miniBtn isDanger" id="fdAbortBtn">取消本次专注</button>
              <button type="button" class="primary" id="fdFinishBtn">完成并发送自习战报</button>
            </div>
          `
          : `
            <h3 style="margin:0;font-size:15px">开启我的番茄钟共学</h3>
            <div class="row" style="gap:10px">
              <div class="sgField" style="flex:1">
                <label for="fdSubSel">本轮学习科目</label>
                <select id="fdSubSel">
                  <option value="">全科自主复习</option>
                  ${SUBJECTS.map((s) => `<option value="${esc(s.id)}" ${s.id === defaultSubjectId ? 'selected' : ''}>${esc(s.shortName || s.name)}</option>`).join('')}
                </select>
              </div>
              <div class="sgField" style="width:130px">
                <label for="fdDurSel">专注时长</label>
                <select id="fdDurSel">
                  <option value="15">15 分钟</option>
                  <option value="25" selected>25 分钟</option>
                  <option value="45">45 分钟</option>
                </select>
              </div>
            </div>
            <div class="row" style="justify-content:flex-end;gap:8px">
              <button type="button" class="primary" id="fdStartBtn">🍅 上桌开始专注</button>
            </div>
          `
      }
    </div>
  `;

  const fdTimer = setInterval(() => {
    const now = Date.now();
    dlg.querySelectorAll('[data-fd-ends]').forEach((el) => {
      const endsAt = Number(el.dataset.fdEnds || 0);
      const rem = Math.max(0, Math.ceil((endsAt - now) / 1000));
      el.textContent = rem > 0 ? `剩 ${formatSecClock(rem)}` : '已满时';
    });
  }, 1000);

  dlg.querySelector('#fdClose')?.addEventListener('click', () => dlg.close());

  dlg.querySelector('#fdStartBtn')?.addEventListener('click', async () => {
    const sid = dlg.querySelector('#fdSubSel').value;
    const subName = sid ? getSubjectMeta(sid)?.shortName || sid : '自主复习';
    const dur = Number(dlg.querySelector('#fdDurSel').value) || 25;
    const startBaseline = snapshotSubjectProgress(sid);
    const res = await startGroupFocus(roomId, { subjectId: sid, subjectName: subName, durationMin: dur });
    if (!res.ok) return onNotify(res.error || '开启专注失败');
    dlg.close();
    onNotify(`已开启 ${dur} 分钟「${subName}」云端共学！`);
    onUpdated({
      activeFocus: res.data.active_focus,
      startedSession: {
        ...(res.data.session || {}),
        subjectId: sid,
        subjectName: subName,
        durationMin: dur,
        baseline: startBaseline
      }
    });
  });

  dlg.querySelector('#fdFinishBtn')?.addEventListener('click', async () => {
    const doneDelta = Number(dlg.querySelector('#fdDoneInput').value) || 0;
    const masteredDelta = Number(dlg.querySelector('#fdMasterInput').value) || 0;
    const note = dlg.querySelector('#fdNoteInput').value.trim();
    const res = await finishGroupFocus(roomId, {
      completed: true,
      subjectId: effectiveMyFocus?.subject_id || '',
      subjectName: effectiveMyFocus?.subject_name || '自主复习',
      actualMin: elapsedMin,
      doneDelta,
      masteredDelta,
      note
    });
    if (!res.ok) return onNotify(res.error || '发送战报失败');
    dlg.close();
    onNotify('自习战报已发送到群聊！');
    onUpdated({ activeFocus: res.data.active_focus, message: res.data.message, clearedLocalFocus: true });
  });

  dlg.querySelector('#fdAbortBtn')?.addEventListener('click', async () => {
    const res = await finishGroupFocus(roomId, { completed: false });
    if (!res.ok) return onNotify(res.error || '取消失败');
    dlg.close();
    onNotify('已离开云端自习桌');
    onUpdated({ activeFocus: res.data.active_focus, clearedLocalFocus: true });
  });

  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
  dlg.addEventListener('close', () => {
    clearInterval(fdTimer);
    dlg.remove();
  });
  document.body.append(dlg);
  dlg.showModal();
}
