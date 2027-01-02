/**
 * Reusable Modal: Share a Single Question or Mistake Pack to a Private Study Group
 *
 * Works from:
 * - Practice view (share current question card with reason + note)
 * - Errors & Stars view (share current filtered list or picked subset as a mistake pack)
 * - Inside the group chat itself (pick from any subject's wrong/starred/noted items)
 */
import { esc } from '../core/escape.js';
import { renderRich, truncateRichText } from '../core/render.js';
import {
  isGroupCloudReady,
  loadJoinedGroups,
  createStudyGroup,
  sendGroupMessage,
  getPreferredGroupNickname
} from '../core/studyGroups.js';

function cleanPreview(text, max = 180) {
  return truncateRichText(text, max);
}

/**
 * Open modal to share either:
 * - mode: 'question' -> { subjectId, subjectName, questionId, questionLabel, questionType, questionPreview, reason, note }
 * - mode: 'pack' -> { subjectId, subjectName, title, items: [{ id, label, preview, note }] }
 */
export function openShareToGroupModal({
  mode = 'question',
  subjectId = '',
  subjectName = '',
  question = null,
  packTitle = '',
  packItems = [],
  defaultRoomId = '',
  onSent = null,
  onNotify = () => {},
  onOpenGroups = null
} = {}) {
  const old = document.getElementById('shareToGroupDialog');
  if (old) old.remove();

  const dlg = document.createElement('dialog');
  dlg.id = 'shareToGroupDialog';
  dlg.className = 'sgDialog';
  dlg.setAttribute('aria-labelledby', 'shareToGroupTitle');

  const cloudReady = isGroupCloudReady();
  let groups = loadJoinedGroups();
  let selectedRoomId = defaultRoomId || groups[0]?.roomId || '';
  const selectedIds = new Set(packItems.slice(0, 60).map((it) => String(it.id)));

  function render() {
    groups = loadJoinedGroups();
    if (!groups.some((g) => g.roomId === selectedRoomId)) {
      selectedRoomId = groups[0]?.roomId || '';
    }

    const isPack = mode === 'pack';
    const titleText = isPack ? '打包错题单发送到学习群' : '分享这道错题到学习群';

    dlg.innerHTML = `
      <div class="between">
        <h2 id="shareToGroupTitle" style="margin:0;font-size:18px">${esc(titleText)}</h2>
        <button type="button" class="miniBtn" id="stgCloseBtn">关闭</button>
      </div>

      ${
        !cloudReady
          ? `<p class="hint" style="margin-top:12px">当前未配置云端 API 服务地址，暂无法使用在线学习群功能。</p>`
          : !groups.length
            ? `
              <div class="sgForm">
                <p class="muted" style="margin:0">你还没有加入任何私密学习群。可以直接在这里一键建群并立刻发送，或先去学习群页面输入邀请码进群。</p>
                <div class="sgField">
                  <label for="stgQuickRoomName">快速创建私密群名称</label>
                  <input id="stgQuickRoomName" maxlength="40" placeholder="例如：${esc(subjectName || '期末')}刷题小分队" value="${esc(subjectName ? `${subjectName}错题互助群` : '')}">
                </div>
                <div class="sgField">
                  <label for="stgQuickNick">我的群昵称</label>
                  <input id="stgQuickNick" maxlength="20" placeholder="例如：光电小王" value="${esc(getPreferredGroupNickname())}">
                </div>
                <div class="sgField">
                  <label for="stgQuickPass">入群口令（可选，4-24位）</label>
                  <input id="stgQuickPass" maxlength="24" placeholder="留空则凭 8 位邀请码即可加入">
                </div>
                <div class="row" style="justify-content:flex-end;gap:8px;margin-top:4px">
                  ${onOpenGroups ? '<button type="button" class="secondaryBtn" id="stgGoGroupsBtn">去输入邀请码进群</button>' : ''}
                  <button type="button" class="primary" id="stgQuickCreateBtn">建群并继续发送</button>
                </div>
              </div>
            `
            : `
              <form class="sgForm" id="stgSendForm">
                <div class="sgField">
                  <label for="stgRoomSelect">选择目标私密群</label>
                  <select id="stgRoomSelect">
                    ${groups
                      .map(
                        (g) =>
                          `<option value="${esc(g.roomId)}" ${g.roomId === selectedRoomId ? 'selected' : ''}>${esc(g.name)}${g.role === 'owner' ? '（群主）' : ''}</option>`
                      )
                      .join('')}
                  </select>
                </div>

                ${
                  isPack
                    ? `
                      <div class="sgField">
                        <label for="stgPackTitle">错题单标题</label>
                        <input id="stgPackTitle" maxlength="50" value="${esc(packTitle || `${subjectName} 错题单`)}" required>
                      </div>
                      <div class="sgField">
                        <div class="between">
                          <label>勾选要分享的题目（已选 <span id="stgPickedCount">${selectedIds.size}</span> / ${Math.min(packItems.length, 60)}，上限 60 题）</label>
                          <div class="row" style="gap:6px">
                            <button type="button" class="miniBtn" id="stgPickAll">全选</button>
                            <button type="button" class="miniBtn" id="stgPickNone">清空</button>
                          </div>
                        </div>
                        <div class="sgPickList">
                          ${packItems
                            .slice(0, 60)
                            .map((it) => {
                              const checked = selectedIds.has(String(it.id)) ? 'checked' : '';
                              return `<label class="sgPickItem">
                                <input type="checkbox" data-pick-qid="${esc(it.id)}" ${checked}>
                                <span><strong>${esc(it.label || it.id)}</strong> · ${esc(cleanPreview(it.preview, 72))}${it.note ? `<br><small class="muted">笔记：${esc(cleanPreview(it.note, 50))}</small>` : ''}</span>
                              </label>`;
                            })
                            .join('')}
                        </div>
                      </div>
                      <label class="row" style="gap:8px;font-size:13px;cursor:pointer">
                        <input type="checkbox" id="stgIncludeNotes" checked>
                        <span>附带我写的个人错题笔记（不包含我的做题成绩与统计）</span>
                      </label>
                    `
                    : `
                      <div class="sgMistakeCard" style="margin-top:0;max-width:none">
                        <div class="sgMistakeHead">
                          <span class="sgMistakeSubTag">${esc(subjectName)} · ${esc(question?.questionType || '题目')}</span>
                          <small class="muted">${esc(question?.questionLabel || question?.questionId || '')}</small>
                        </div>
                        <div class="sgMistakePreview">${renderRich(cleanPreview(question?.questionPreview, 200))}</div>
                      </div>
                      <div class="sgField">
                        <label for="stgNoteInput">附带我的易错笔记（可选）</label>
                        <textarea id="stgNoteInput" rows="2" maxlength="400" placeholder="写下你踩过的坑或解题关键点，群友收藏时会自动带上">${esc(question?.note || '')}</textarea>
                      </div>
                    `
                }

                <div class="sgField">
                  <label for="stgSayInput">顺便在群里说一句（可选）</label>
                  <input id="stgSayInput" maxlength="300" placeholder="${isPack ? '例如：考前把这几道高频坑题过一遍！' : '例如：这道题我老是搞混，大家怎么记的？'}">
                </div>

                <p class="hint" id="stgStatus" style="margin:0" role="status"></p>

                <div class="row" style="justify-content:flex-end;gap:8px">
                  <button type="button" class="secondaryBtn" id="stgCancelBtn">取消</button>
                  <button type="submit" class="primary" id="stgSubmitBtn">发送到群聊</button>
                </div>
              </form>
            `
      }
    `;

    dlg.querySelector('#stgCloseBtn')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#stgCancelBtn')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#stgGoGroupsBtn')?.addEventListener('click', () => {
      dlg.close();
      onOpenGroups?.();
    });

    dlg.querySelector('#stgQuickCreateBtn')?.addEventListener('click', async () => {
      const btn = dlg.querySelector('#stgQuickCreateBtn');
      const name = dlg.querySelector('#stgQuickRoomName')?.value?.trim() || '';
      const nickname = dlg.querySelector('#stgQuickNick')?.value?.trim() || '';
      const passcode = dlg.querySelector('#stgQuickPass')?.value?.trim() || '';
      if (!name) {
        onNotify('请先输入群聊名称');
        return;
      }
      btn.disabled = true;
      btn.textContent = '创建中…';
      const res = await createStudyGroup({ name, subjectId, nickname, passcode });
      if (!res.ok) {
        btn.disabled = false;
        btn.textContent = '建群并继续发送';
        onNotify(res.error || '创建失败');
        return;
      }
      selectedRoomId = res.room.id;
      onNotify(`已创建私密群「${res.room.name}」，邀请码：${res.room.invite_code}`);
      render();
    });

    dlg.querySelector('#stgRoomSelect')?.addEventListener('change', (e) => {
      selectedRoomId = e.target.value;
    });

    const updatePickedCount = () => {
      const el = dlg.querySelector('#stgPickedCount');
      if (el) el.textContent = String(selectedIds.size);
    };

    dlg.querySelectorAll('[data-pick-qid]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const qid = cb.dataset.pickQid;
        if (cb.checked) selectedIds.add(qid);
        else selectedIds.delete(qid);
        updatePickedCount();
      });
    });

    dlg.querySelector('#stgPickAll')?.addEventListener('click', () => {
      packItems.slice(0, 60).forEach((it) => selectedIds.add(String(it.id)));
      dlg.querySelectorAll('[data-pick-qid]').forEach((cb) => {
        cb.checked = true;
      });
      updatePickedCount();
    });

    dlg.querySelector('#stgPickNone')?.addEventListener('click', () => {
      selectedIds.clear();
      dlg.querySelectorAll('[data-pick-qid]').forEach((cb) => {
        cb.checked = false;
      });
      updatePickedCount();
    });

    dlg.querySelector('#stgSendForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const statusEl = dlg.querySelector('#stgStatus');
      const submitBtn = dlg.querySelector('#stgSubmitBtn');
      const targetRoomId = dlg.querySelector('#stgRoomSelect')?.value || selectedRoomId;
      const sayText = dlg.querySelector('#stgSayInput')?.value?.trim() || '';

      if (!targetRoomId) {
        if (statusEl) statusEl.textContent = '请选择要发送的学习群';
        return;
      }

      let msgType = 'question';
      let payload = null;
      if (isPack) {
        const picked = packItems.filter((it) => selectedIds.has(String(it.id)));
        if (!picked.length) {
          if (statusEl) statusEl.textContent = '请至少勾选 1 道题目';
          return;
        }
        const includeNotes = Boolean(dlg.querySelector('#stgIncludeNotes')?.checked);
        const notesMap = {};
        if (includeNotes) {
          for (const it of picked) {
            if (it.note && String(it.note).trim()) {
              notesMap[it.id] = String(it.note).trim().slice(0, 240);
            }
          }
        }
        msgType = 'mistake_pack';
        payload = {
          subjectId,
          subjectName,
          title: dlg.querySelector('#stgPackTitle')?.value?.trim() || `${subjectName} 错题单`,
          questionIds: picked.map((it) => String(it.id)),
          notesMap,
          previews: picked.slice(0, 4).map((it) => `${it.label || it.id}：${cleanPreview(it.preview, 60)}`)
        };
      } else {
        msgType = 'question';
        payload = {
          subjectId,
          subjectName,
          questionId: String(question?.questionId || ''),
          questionLabel: String(question?.questionLabel || ''),
          questionType: String(question?.questionType || ''),
          questionPreview: cleanPreview(question?.questionPreview, 200),
          reason: String(question?.reason || ''),
          note: dlg.querySelector('#stgNoteInput')?.value?.trim() || ''
        };
      }

      submitBtn.disabled = true;
      submitBtn.textContent = '发送中…';
      if (statusEl) statusEl.textContent = '';

      const res = await sendGroupMessage(targetRoomId, {
        msgType,
        body: sayText,
        payload
      });
      if (!res.ok) {
        submitBtn.disabled = false;
        submitBtn.textContent = '发送到群聊';
        if (statusEl) statusEl.textContent = res.error || '发送失败，请重试';
        return;
      }

      dlg.close();
      const targetName = groups.find((g) => g.roomId === targetRoomId)?.name || '学习群';
      onNotify(isPack ? `已发送错题单到「${targetName}」` : `已分享错题卡片到「${targetName}」`);
      onSent?.({ roomId: targetRoomId, message: res.data?.message });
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
