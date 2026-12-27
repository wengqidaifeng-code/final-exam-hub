import { esc } from '../core/render.js';
import {
  buildTransferBundle,
  encodeProgressCode,
  decodeProgressCode,
  normalizeIncomingPayload,
  previewAndMergeBundle,
  commitMergedBundle
} from '../core/storage.js';
import { getSubjectMeta } from '../subjects/registry.js';
import { precacheAllResources, getOfflineCacheStatus } from '../core/offlineCache.js';

export function openTransferModal({ subjectId = null, onMerged = null } = {}) {
  const old = document.getElementById('transferDialog');
  if (old) old.remove();

  const meta = subjectId ? getSubjectMeta(subjectId) : null;
  const scopeTitle = meta ? `${meta.name} · 跨设备合并进度` : '全站跨设备合并学习进度';

  const dialog = document.createElement('dialog');
  dialog.id = 'transferDialog';
  dialog.className = 'transferDialog';
  dialog.setAttribute('aria-labelledby', 'transferTitle');
  dialog.innerHTML = `
    <div class="between">
      <h2 id="transferTitle">${esc(scopeTitle)}</h2>
      <button type="button" id="closeTransferBtn">关闭</button>
    </div>
    <p class="muted">无需注册账号，也不用连同一 Wi-Fi。通过进度码或 JSON 文件把手机、平板、电脑上的刷题记录无冲突合并（兼容旧版毛概单文件 JSON 备份）。</p>

    <div class="transferScope">
      <label class="inlineLabel">
        <span>导出范围：</span>
        <select id="exportScope">
          <option value="all" ${!subjectId ? 'selected' : ''}>全部科目（推荐）</option>
          ${meta ? `<option value="${esc(meta.id)}" selected>仅当前科目：${esc(meta.name)}</option>` : ''}
        </select>
      </label>
    </div>

    <h3>① 从当前设备发出</h3>
    <div class="row">
      <button type="button" class="primary" id="btnCopyCode">复制进度码</button>
      <button type="button" id="btnShareFile">保存 / 分享 JSON 文件</button>
    </div>

    <h3>② 在接收设备合并</h3>
    <label class="fileLabel">
      <span>选择 JSON 进度文件（支持全站进度包或旧版单科备份）</span>
      <input type="file" id="progressFileInput" accept=".json,application/json">
    </label>
    <textarea id="progressCodeInput" aria-label="进度码" placeholder="或直接在这里粘贴另一台设备复制的 FEZ.xxx 进度码" spellcheck="false"></textarea>
    <div class="row">
      <button type="button" class="primary" id="btnMergeCode">合并进度码</button>
    </div>
    <p class="hint" id="transferResult" role="status">合并前会展示各科变化明细；两端均有新记录时不会重复计数，且保留本机未交卷的模考草稿。</p>

    <h3>③ 离线刷题资源包</h3>
    <div class="row">
      <button type="button" id="btnModalPrecache">📥 一键缓存全科题库与 58 张电路图</button>
      <small id="modalOfflineStatus">检测中…</small>
    </div>
  `;

  document.body.append(dialog);
  dialog.addEventListener('close', () => dialog.remove());
  dialog.querySelector('#closeTransferBtn').addEventListener('click', () => dialog.close());

  const statusEl = dialog.querySelector('#transferResult');
  const codeField = dialog.querySelector('#progressCodeInput');
  const scopeSelect = dialog.querySelector('#exportScope');
  const modalOfflineEl = dialog.querySelector('#modalOfflineStatus');

  getOfflineCacheStatus().then(({ supported, count }) => {
    if (!modalOfflineEl) return;
    modalOfflineEl.textContent = !supported
      ? '浏览器不支持离线缓存'
      : count > 10
        ? `✓ 已缓存 ${count} 项资源`
        : `仅缓存 ${count} 项基础壳层`;
  });

  dialog.querySelector('#btnModalPrecache')?.addEventListener('click', async (ev) => {
    const btn = ev.currentTarget;
    btn.disabled = true;
    try {
      const res = await precacheAllResources(({ done, total }) => {
        if (modalOfflineEl) modalOfflineEl.textContent = `缓存中 ${done}/${total}…`;
      });
      if (modalOfflineEl) modalOfflineEl.textContent = `✓ 已缓存 ${res.cached}/${res.total} 项`;
      statusEl.textContent = `全站离线资源已就绪（共缓存 ${res.cached} 项），断网也能刷全科题库与电路图。`;
    } catch (err) {
      if (modalOfflineEl) modalOfflineEl.textContent = err.message || '缓存失败';
    } finally {
      btn.disabled = false;
    }
  });

  dialog.querySelector('#btnCopyCode').addEventListener('click', async () => {
    try {
      const scope = scopeSelect.value === 'all' ? null : scopeSelect.value;
      const code = await encodeProgressCode(buildTransferBundle(scope));
      codeField.value = code;
      try {
        await navigator.clipboard.writeText(code);
        statusEl.textContent = '进度码已复制到剪贴板！发给另一台设备后粘贴并点击“合并进度码”。';
      } catch {
        codeField.focus();
        codeField.select();
        statusEl.textContent = '已选中进度码，请手动复制；若内容较长可直接保存 JSON 文件。';
      }
    } catch {
      statusEl.textContent = '生成进度码失败，请改用保存 JSON 文件。';
    }
  });

  dialog.querySelector('#btnShareFile').addEventListener('click', async () => {
    try {
      const scope = scopeSelect.value === 'all' ? null : scopeSelect.value;
      const bundle = buildTransferBundle(scope);
      const name = `final-exam-${scope || 'all'}-${new Date().toISOString().slice(0, 10)}.json`;
      const file = new File([JSON.stringify(bundle, null, 2)], name, { type: 'application/json' });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file] });
          statusEl.textContent = '已调用系统分享，请在另一台设备选择该文件合并。';
          return;
        } catch (err) {
          if (err.name === 'AbortError') {
            statusEl.textContent = '已取消分享。';
            return;
          }
        }
      }
      const a = document.createElement('a');
      const url = URL.createObjectURL(file);
      a.download = name;
      a.href = url;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      statusEl.textContent = `已下载 ${name}，在另一台设备选择此文件即可无冲突合并。`;
    } catch {
      statusEl.textContent = '保存文件失败，请尝试复制进度码。';
    }
  });

  async function handleIncoming(rawObj) {
    const bundle = normalizeIncomingPayload(rawObj, subjectId || 'maogai');
    const { changes, mergedMap, mergedV3, eventsChanged } = previewAndMergeBundle(bundle);
    const hasDiff = changes.some((c) => c.changed) || eventsChanged;
    if (!hasDiff) {
      statusEl.textContent = '当前已是最新进度，未产生重复记录。';
      return;
    }
    const lines = changes
      .filter((c) => c.changed)
      .map((c) => `• ${c.name}：练习 ${c.beforeT} → ${c.afterT} 次，模考 ${c.beforeH} → ${c.afterH} 场`);
    if (eventsChanged) {
      lines.push('• 学习事件、每日计划与自律统计将按唯一 ID 去重合并');
    }
    if (!confirm(`检测到以下学习进度更新：\n${lines.join('\n')}\n\n本机未交卷草稿将保留，确认合并？`)) {
      statusEl.textContent = '已取消合并，本地数据未改动。';
      return;
    }
    const commitRes = commitMergedBundle(bundle, mergedMap, mergedV3);
    if (!commitRes.ok) {
      statusEl.textContent = `❌ 合并写入失败：${commitRes.error || '存储空间不足'}。请先导出备份或清理浏览器存储空间后重试。`;
      return;
    }
    codeField.value = '';
    statusEl.textContent = '✓ 合并成功！本地进度与学习事件已去重同步更新。';
    if (typeof onMerged === 'function') onMerged();
  }

  dialog.querySelector('#progressFileInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      if (file.size > 10_000_000) throw new Error('文件过大');
      const parsed = JSON.parse(await file.text());
      await handleIncoming(parsed);
    } catch (err) {
      statusEl.textContent = err.message || '无法读取该 JSON 文件，请确认文件完整。';
    }
  });

  dialog.querySelector('#btnMergeCode').addEventListener('click', async () => {
    const val = codeField.value.trim();
    if (!val) {
      statusEl.textContent = '请先粘贴进度码。';
      return;
    }
    try {
      const parsed = await decodeProgressCode(val);
      await handleIncoming(parsed);
    } catch (err) {
      statusEl.textContent = err.message || '进度码解析失败，请确认粘贴完整。';
    }
  });

  dialog.showModal();
}
