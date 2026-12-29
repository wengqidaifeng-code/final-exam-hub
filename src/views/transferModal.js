import { esc } from '../core/escape.js';
import {
  buildTransferBundle,
  encodeProgressCode,
  decodeProgressCode,
  normalizeIncomingPayload,
  previewAndMergeBundle,
  commitMergedBundle
} from '../core/storage.js';
import { hasCloudApi } from '../core/cloudApi.js';
import {
  generateSyncPassphrase,
  normalizeSyncPassphrase,
  formatRelayCode,
  loadSyncConfig,
  bindSyncPassphrase,
  syncVaultNow,
  unbindSyncPassphrase,
  createQuickRelay,
  claimQuickRelay,
  buildSyncShareUrl
} from '../core/cloudSync.js';
import { renderQrSvg } from '../core/qrSvg.js';
import { getSubjectMeta } from '../subjects/registry.js';
import { precacheAllResources, getOfflineCacheStatus } from '../core/offlineCache.js';

function formatSyncTime(ts) {
  if (!ts) return '尚未同步';
  try {
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return '刚刚';
  }
}

export function openTransferModal({
  subjectId = null,
  onMerged = null,
  initialTab = null,
  initialRelay = '',
  initialKey = '',
  fromLegacy = false
} = {}) {
  const old = document.getElementById('transferDialog');
  if (old) old.remove();

  const meta = subjectId ? getSubjectMeta(subjectId) : null;
  const scopeTitle = meta ? `${meta.name} · 跨设备同步进度` : '全站跨设备同步学习进度';
  const cloudAvailable = hasCloudApi();
  const cleanRelay = String(initialRelay || '').replace(/\D/g, '').slice(0, 6);
  const cleanKey = normalizeSyncPassphrase(initialKey || '');
  const currentSyncCfg = loadSyncConfig();
  const sameVaultAlreadyBound = Boolean(
    cleanKey && currentSyncCfg.enabled && currentSyncCfg.passphrase === cleanKey
  );

  let activeTab = initialTab;
  if (!activeTab) {
    if (cleanRelay) activeTab = 'relay';
    else if (cleanKey) activeTab = 'cloud';
    else activeTab = cloudAvailable ? 'cloud' : 'offline';
  }

  const dialog = document.createElement('dialog');
  dialog.id = 'transferDialog';
  dialog.className = 'transferDialog';
  dialog.setAttribute('aria-labelledby', 'transferTitle');

  let relayCountdownTimer = null;

  dialog.innerHTML = `
    <div class="between">
      <h2 id="transferTitle">${esc(scopeTitle)}</h2>
      <button type="button" id="closeTransferBtn">关闭</button>
    </div>
    <p class="muted" style="margin-top:4px">无需注册账号，支持云端自动同步、6 位短码/扫码快传，以及离线进度码与 JSON 文件兜底。</p>
    ${
      fromLegacy
        ? `<div class="domainLegacyArrivalBanner" role="status">
            <strong>🎉 欢迎来到新域名 20268686.xyz！</strong>
            <span>${
              cleanRelay
                ? `已自动填入来自旧站的 6 位迁移短码 <b>${esc(formatRelayCode(cleanRelay))}</b>，点击下方「拉取并合并」即可完整恢复各科进度、错题本、考试计划与私密学习群（含群主身份）。`
                : sameVaultAlreadyBound
                  ? '本机已绑定同一云同步口令，点击下方「立即双向同步」即可拉取旧站最新进度与私密学习群。'
                  : cleanKey
                    ? '已自动带回来自旧站的云同步口令，点击下方「绑定并同步」即可完整恢复全部记录并开启自动同步。'
                    : '在下方输入同步口令、6 位短码，或导入离线进度码 / JSON 文件，即可恢复旧站全部学习记录与私密学习群。'
            }</span>
          </div>`
        : ''
    }

    <div class="syncTabBar" role="tablist" aria-label="同步方式">
      <button type="button" role="tab" class="syncTabBtn" data-sync-tab="cloud" aria-selected="${activeTab === 'cloud'}">☁️ 云端自动同步</button>
      <button type="button" role="tab" class="syncTabBtn" data-sync-tab="relay" aria-selected="${activeTab === 'relay'}">⚡ 6位短码 / 扫码</button>
      <button type="button" role="tab" class="syncTabBtn" data-sync-tab="offline" aria-selected="${activeTab === 'offline'}">📦 进度码 / JSON</button>
    </div>

    <!-- Tab 1: Cloud Auto-Sync Vault -->
    <div class="syncTabPanel" data-sync-panel="cloud" ${activeTab === 'cloud' ? '' : 'hidden'}>
      <div id="cloudVaultBody"></div>
    </div>

    <!-- Tab 2: One-Time 6-Digit Relay + QR -->
    <div class="syncTabPanel" data-sync-panel="relay" ${activeTab === 'relay' ? '' : 'hidden'}>
      <div class="transferScope" style="margin-bottom:10px">
        <label class="inlineLabel">
          <span>快传范围：</span>
          <select id="relayScope">
            <option value="all" ${!subjectId ? 'selected' : ''}>全部科目（推荐）</option>
            ${meta ? `<option value="${esc(meta.id)}" selected>仅当前科目：${esc(meta.name)}</option>` : ''}
          </select>
        </label>
      </div>

      ${
        !cloudAvailable
          ? `<p class="hint">当前未配置云端 API 服务地址，请使用“进度码 / JSON”离线同步。</p>`
          : `
        <div class="syncCard">
          <h3 style="margin-top:0">① 本机发出（生成 6 位短码 + 二维码）</h3>
          <p class="muted" style="margin:0 0 10px;font-size:13px">临时中转 10 分钟有效，接收一次后自动销毁，不长期留存云端。</p>
          <div class="row">
            <button type="button" class="primary" id="btnGenRelay">生成 6 位同步短码</button>
          </div>
          <div id="relayOutBox" class="syncRelayOut" hidden></div>
        </div>

        <div class="syncCard">
          <h3 style="margin-top:0">② 本机接收（输入 6 位短码）</h3>
          <div class="row" style="align-items:center">
            <input type="text" id="relayCodeInput" class="syncCodeInput" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="例如 482 917" value="${esc(formatRelayCode(cleanRelay))}" aria-label="6 位数字同步短码">
            <button type="button" class="primary" id="btnClaimRelay">拉取并合并</button>
          </div>
        </div>
      `
      }
    </div>

    <!-- Tab 3: Offline Progress Code + JSON + Offline Cache -->
    <div class="syncTabPanel" data-sync-panel="offline" ${activeTab === 'offline' ? '' : 'hidden'}>
      <div class="transferScope">
        <label class="inlineLabel">
          <span>导出范围：</span>
          <select id="exportScope">
            <option value="all" ${!subjectId ? 'selected' : ''}>全部科目（推荐）</option>
            ${meta ? `<option value="${esc(meta.id)}" selected>仅当前科目：${esc(meta.name)}</option>` : ''}
          </select>
        </label>
      </div>

      <h3>① 从当前设备发出（离线兜底）</h3>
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

      <h3>③ 离线刷题资源包</h3>
      <div class="row">
        <button type="button" id="btnModalPrecache">📥 一键缓存全站 13 科题库与高清题图</button>
        <small id="modalOfflineStatus">检测中…</small>
      </div>
    </div>

    <p class="hint" id="transferResult" role="status">合并前会按真实作答时间自动去重，不会重复计数，且保留本机未交卷的模考草稿。</p>
  `;

  document.body.append(dialog);
  dialog.addEventListener('close', () => {
    if (relayCountdownTimer) clearInterval(relayCountdownTimer);
    dialog.remove();
  });
  dialog.querySelector('#closeTransferBtn').addEventListener('click', () => dialog.close());

  const statusEl = dialog.querySelector('#transferResult');
  const codeField = dialog.querySelector('#progressCodeInput');
  const scopeSelect = dialog.querySelector('#exportScope');
  const relayScopeSelect = dialog.querySelector('#relayScope');
  const modalOfflineEl = dialog.querySelector('#modalOfflineStatus');
  const cloudVaultBody = dialog.querySelector('#cloudVaultBody');

  function setStatus(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  function switchTab(nextTab) {
    activeTab = nextTab;
    dialog.querySelectorAll('[data-sync-tab]').forEach((btn) => {
      const on = btn.dataset.syncTab === nextTab;
      btn.setAttribute('aria-selected', String(on));
      btn.classList.toggle('isActive', on);
    });
    dialog.querySelectorAll('[data-sync-panel]').forEach((panel) => {
      panel.hidden = panel.dataset.syncPanel !== nextTab;
    });
  }
  switchTab(activeTab);
  dialog.querySelectorAll('[data-sync-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.syncTab));
  });

  // ==================== Tab 1: Cloud Sync Vault UI ====================
  let showVaultQr = Boolean(cleanKey);

  function renderCloudVaultPanel() {
    if (!cloudVaultBody) return;
    if (!cloudAvailable) {
      cloudVaultBody.innerHTML = `<p class="hint">当前未配置云端 API 服务地址，请使用“进度码 / JSON”离线同步。</p>`;
      return;
    }
    const cfg = loadSyncConfig();
    if (!cfg.enabled || !cfg.passphrase) {
      cloudVaultBody.innerHTML = `
        <div class="syncCard">
          <h3 style="margin-top:0">✨ 新建同步口令（推荐）</h3>
          <p class="muted" style="margin:0 0 10px;font-size:13px">一键生成专属同步口令并上传当前进度。端到端 AES-256 加密，服务端不保存明文口令与学习数据，后续做题自动同步。</p>
          <button type="button" class="primary" id="btnCreateVault">一键开启云端自动同步</button>
        </div>
        <div class="syncCard">
          <h3 style="margin-top:0">🔗 已有口令？绑定到本设备</h3>
          <p class="muted" style="margin:0 0 10px;font-size:13px">输入另一台设备生成的同步口令（如 <code>FEH-XXXX-XXXX-XXXX</code>），立即双向合并进度。</p>
          <div class="row" style="align-items:center">
            <input type="text" id="vaultKeyInput" class="syncKeyInput" placeholder="输入同步口令 FEH-XXXX-XXXX-XXXX" value="${esc(cleanKey)}" spellcheck="false" autocomplete="off" aria-label="同步口令">
            <button type="button" class="primary" id="btnBindVault">绑定并同步</button>
          </div>
        </div>
      `;

      cloudVaultBody.querySelector('#btnCreateVault')?.addEventListener('click', async (ev) => {
        const btn = ev.currentTarget;
        btn.disabled = true;
        setStatus('正在加密并创建云端同步空间…');
        const newKey = generateSyncPassphrase();
        const res = await bindSyncPassphrase(newKey);
        btn.disabled = false;
        if (!res.ok) {
          setStatus(`❌ 开启失败：${res.error}`);
          return;
        }
        showVaultQr = true;
        renderCloudVaultPanel();
        setStatus(`✓ 云端自动同步已开启（v${res.revision}）！在另一台设备扫码或输入上方口令即可自动同步。`);
        if (res.mergedFromRemote && typeof onMerged === 'function') onMerged();
      });

      cloudVaultBody.querySelector('#btnBindVault')?.addEventListener('click', async (ev) => {
        const btn = ev.currentTarget;
        const input = cloudVaultBody.querySelector('#vaultKeyInput');
        const raw = input?.value?.trim() || '';
        const normalized = normalizeSyncPassphrase(raw);
        if (!normalized) {
          setStatus('请输入有效的同步口令（至少 8 位字母或数字）。');
          return;
        }
        btn.disabled = true;
        setStatus('正在拉取云端进度并加密合并…');
        const res = await bindSyncPassphrase(normalized);
        btn.disabled = false;
        if (!res.ok) {
          setStatus(`❌ 绑定失败：${res.error}`);
          return;
        }
        showVaultQr = false;
        renderCloudVaultPanel();
        setStatus(
          res.mergedFromRemote
            ? `✓ 绑定成功并已合并云端最新进度（v${res.revision}）！后续做题将自动双向同步。`
            : `✓ 绑定成功（v${res.revision}），当前已与云端保持一致，后续做题自动同步。`
        );
        if (typeof onMerged === 'function') onMerged();
      });
      return;
    }

    const shareUrl = buildSyncShareUrl({ key: cfg.passphrase });
    let qrMarkup = '';
    if (showVaultQr) {
      try {
        qrMarkup = renderQrSvg(shareUrl, { sizePx: 164, label: '扫码绑定云端同步口令' });
      } catch {
        qrMarkup = '';
      }
    }

    const incomingDifferentKey = cleanKey && cleanKey !== cfg.passphrase ? cleanKey : '';
    cloudVaultBody.innerHTML = `
      ${
        incomingDifferentKey
          ? `<div class="syncCard" style="border-color:var(--brand);margin-bottom:10px">
              <h3 style="margin-top:0">🔗 检测到扫码传入的新同步口令</h3>
              <p class="muted" style="margin:0 0 8px;font-size:13px">当前设备已绑定 <code>${esc(cfg.passphrase)}</code>，是否切换绑定到 <code>${esc(incomingDifferentKey)}</code> 并合并两份进度？</p>
              <button type="button" class="primary" id="btnSwitchIncomingVault">切换绑定并合并进度</button>
            </div>`
          : ''
      }
      <div class="syncCard isConnected">
        <div class="between" style="flex-wrap:wrap;gap:8px">
          <span class="syncStatusPill">● 自动同步已开启 · v${esc(String(cfg.revision || 1))}</span>
          <small class="muted">上次同步：${esc(formatSyncTime(cfg.lastSyncAt))}</small>
        </div>
        ${cfg.lastError ? `<p class="hint" style="color:var(--bad);margin:6px 0 0">上次同步异常：${esc(cfg.lastError)}</p>` : ''}

        <div class="syncPassBox">
          <span class="muted" style="font-size:12px">我的同步口令（端到端加密钥匙，请妥善保存）</span>
          <code class="syncPassCode" id="vaultPassDisplay">${esc(cfg.passphrase)}</code>
          <div class="row" style="margin-top:8px">
            <button type="button" id="btnCopyVaultKey">复制口令</button>
            <button type="button" id="btnCopyVaultLink">复制直达链接</button>
            <button type="button" id="btnToggleVaultQr">${showVaultQr ? '隐藏二维码' : '显示绑定二维码'}</button>
          </div>
        </div>

        ${
          showVaultQr && qrMarkup
            ? `<div class="syncQrWrap">
                <div class="syncQrBox">${qrMarkup}</div>
                <small class="muted">用另一台设备的相机或微信扫码，打开后一键绑定同一同步空间</small>
              </div>`
            : ''
        }

        <div class="row" style="margin-top:12px">
          <button type="button" class="primary" id="btnSyncVaultNow">↻ 立即双向同步</button>
          <button type="button" id="btnUnbindVault">解绑此设备</button>
        </div>
      </div>
    `;

    cloudVaultBody.querySelector('#btnSwitchIncomingVault')?.addEventListener('click', async (ev) => {
      if (!incomingDifferentKey) return;
      const btn = ev.currentTarget;
      btn.disabled = true;
      setStatus('正在切换绑定新口令并双向合并进度…');
      const res = await bindSyncPassphrase(incomingDifferentKey);
      btn.disabled = false;
      if (!res.ok) {
        setStatus(`❌ 切换绑定失败：${res.error}`);
        return;
      }
      showVaultQr = false;
      renderCloudVaultPanel();
      setStatus(`✓ 已切换至新口令 ${incomingDifferentKey}（v${res.revision}）并完成合并！`);
      if (typeof onMerged === 'function') onMerged();
    });

    cloudVaultBody.querySelector('#btnCopyVaultKey')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(cfg.passphrase);
        setStatus('同步口令已复制！在另一台设备的“云端自动同步”粘贴即可绑定。');
      } catch {
        setStatus(`请手动复制同步口令：${cfg.passphrase}`);
      }
    });

    cloudVaultBody.querySelector('#btnCopyVaultLink')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setStatus('绑定直达链接已复制（含口令，请仅发给自己）。');
      } catch {
        setStatus('复制失败，请直接复制同步口令或展示二维码扫码。');
      }
    });

    cloudVaultBody.querySelector('#btnToggleVaultQr')?.addEventListener('click', () => {
      showVaultQr = !showVaultQr;
      renderCloudVaultPanel();
    });

    cloudVaultBody.querySelector('#btnSyncVaultNow')?.addEventListener('click', async (ev) => {
      const btn = ev.currentTarget;
      btn.disabled = true;
      setStatus('正在与云端双向同步…');
      const res = await syncVaultNow({ silent: false });
      btn.disabled = false;
      renderCloudVaultPanel();
      if (!res.ok) {
        setStatus(`❌ 同步失败：${res.error}`);
        return;
      }
      setStatus(
        res.mergedFromRemote
          ? `✓ 同步完成（v${res.revision}），已合并另一台设备的新进度！`
          : `✓ 同步完成（v${res.revision}），当前已上传最新进度。`
      );
      if (res.mergedFromRemote && typeof onMerged === 'function') onMerged();
    });

    cloudVaultBody.querySelector('#btnUnbindVault')?.addEventListener('click', async () => {
      if (!confirm('确认解绑当前设备的云同步？本地学习记录会完整保留，不会删除。')) return;
      const deleteCloud = confirm('是否同时清除云端加密副本？（点“取消”仅解绑本机，其他设备仍可继续使用该口令）');
      await unbindSyncPassphrase({ deleteCloud });
      showVaultQr = false;
      renderCloudVaultPanel();
      setStatus(deleteCloud ? '已解绑本机并清除云端同步副本（本地记录已保留）。' : '已解绑本机云同步（本地记录已保留）。');
    });
  }

  renderCloudVaultPanel();

  // ==================== Tab 2: One-Time 6-Digit Relay ====================
  const relayOutBox = dialog.querySelector('#relayOutBox');
  const relayCodeInput = dialog.querySelector('#relayCodeInput');

  relayCodeInput?.addEventListener('input', () => {
    const digits = relayCodeInput.value.replace(/\D/g, '').slice(0, 6);
    relayCodeInput.value = digits.length > 3 ? `${digits.slice(0, 3)} ${digits.slice(3)}` : digits;
  });

  dialog.querySelector('#btnGenRelay')?.addEventListener('click', async (ev) => {
    const btn = ev.currentTarget;
    btn.disabled = true;
    setStatus('正在压缩进度并生成 6 位短码…');
    const scope = relayScopeSelect?.value === 'all' ? null : relayScopeSelect?.value || null;
    const res = await createQuickRelay({ scope, maxUses: 1 });
    btn.disabled = false;
    if (!res.ok) {
      setStatus(`❌ 生成短码失败：${res.error}`);
      return;
    }
    let qrSvg = '';
    try {
      qrSvg = renderQrSvg(res.shareUrl, { sizePx: 168, label: `扫码拉取同步短码 ${res.formattedCode}` });
    } catch {
      qrSvg = '';
    }
    if (relayOutBox) {
      relayOutBox.hidden = false;
      relayOutBox.innerHTML = `
        <div class="syncRelayDigits">${esc(res.formattedCode)}</div>
        <div class="muted" id="relayCountdown" style="font-size:13px;margin-bottom:10px">有效倒计时 10:00 · 接收一次后自动销毁</div>
        ${qrSvg ? `<div class="syncQrBox" style="margin:0 auto 10px">${qrSvg}</div>` : ''}
        <div class="row" style="justify-content:center">
          <button type="button" id="btnCopyRelayCode">复制 6 位短码</button>
          <button type="button" id="btnCopyRelayLink">复制扫码链接</button>
        </div>
      `;
      relayOutBox.querySelector('#btnCopyRelayCode')?.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(res.code);
          setStatus(`短码 ${res.formattedCode} 已复制！`);
        } catch {
          setStatus(`请记住短码：${res.formattedCode}`);
        }
      });
      relayOutBox.querySelector('#btnCopyRelayLink')?.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(res.shareUrl);
          setStatus('直达同步链接已复制，在另一台设备打开即可接收。');
        } catch {
          setStatus('复制失败，请直接输入 6 位短码或扫码。');
        }
      });

      if (relayCountdownTimer) clearInterval(relayCountdownTimer);
      const tick = () => {
        const leftMs = Math.max(0, res.expiresAt - Date.now());
        const el = relayOutBox.querySelector('#relayCountdown');
        if (!el) return;
        if (leftMs <= 0) {
          el.textContent = '该短码已过期，请重新生成';
          clearInterval(relayCountdownTimer);
          relayCountdownTimer = null;
          return;
        }
        const sec = Math.ceil(leftMs / 1000);
        const mm = String(Math.floor(sec / 60)).padStart(2, '0');
        const ss = String(sec % 60).padStart(2, '0');
        el.textContent = `有效倒计时 ${mm}:${ss} · 接收一次后自动销毁`;
      };
      tick();
      relayCountdownTimer = setInterval(tick, 1000);
    }
    setStatus(`✓ 已生成同步短码 ${res.formattedCode}，请在另一台设备输入或扫码接收。`);
  });

  dialog.querySelector('#btnClaimRelay')?.addEventListener('click', async (ev) => {
    const btn = ev.currentTarget;
    const raw = relayCodeInput?.value || '';
    const digits = raw.replace(/\D/g, '');
    if (digits.length !== 6) {
      setStatus('请输入完整的 6 位数字同步短码。');
      return;
    }
    btn.disabled = true;
    setStatus('正在拉取云端短码进度…');
    const res = await claimQuickRelay(digits);
    btn.disabled = false;
    if (!res.ok) {
      setStatus(`❌ 拉取失败：${res.error}`);
      return;
    }
    if (relayCodeInput) relayCodeInput.value = '';
    await handleIncoming(res.bundle);
  });

  // ==================== Tab 3: Offline Progress Code + JSON + Offline Cache ====================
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
      setStatus(`全站离线资源已就绪（共缓存 ${res.cached} 项），断网也能刷全科题库与电路图。`);
    } catch (err) {
      if (modalOfflineEl) modalOfflineEl.textContent = err.message || '缓存失败';
    } finally {
      btn.disabled = false;
    }
  });

  dialog.querySelector('#btnCopyCode')?.addEventListener('click', async () => {
    try {
      const scope = scopeSelect.value === 'all' ? null : scopeSelect.value;
      const code = await encodeProgressCode(buildTransferBundle(scope));
      codeField.value = code;
      try {
        await navigator.clipboard.writeText(code);
        setStatus('进度码已复制到剪贴板！发给另一台设备后粘贴并点击“合并进度码”。');
      } catch {
        codeField.focus();
        codeField.select();
        setStatus('已选中进度码，请手动复制；若内容较长可直接保存 JSON 文件。');
      }
    } catch {
      setStatus('生成进度码失败，请改用保存 JSON 文件。');
    }
  });

  dialog.querySelector('#btnShareFile')?.addEventListener('click', async () => {
    try {
      const scope = scopeSelect.value === 'all' ? null : scopeSelect.value;
      const bundle = buildTransferBundle(scope);
      const name = `final-exam-${scope || 'all'}-${new Date().toISOString().slice(0, 10)}.json`;
      const file = new File([JSON.stringify(bundle, null, 2)], name, { type: 'application/json' });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file] });
          setStatus('已调用系统分享，请在另一台设备选择该文件合并。');
          return;
        } catch (err) {
          if (err.name === 'AbortError') {
            setStatus('已取消分享。');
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
      setStatus(`已下载 ${name}，在另一台设备选择此文件即可无冲突合并。`);
    } catch {
      setStatus('保存文件失败，请尝试复制进度码。');
    }
  });

  async function handleIncoming(rawObj) {
    const bundle = normalizeIncomingPayload(rawObj, subjectId || 'maogai');
    const { changes, mergedMap, mergedV3, eventsChanged } = previewAndMergeBundle(bundle);
    const hasDiff = changes.some((c) => c.changed) || eventsChanged;
    if (!hasDiff) {
      setStatus('当前已是最新进度，未产生重复记录。');
      return;
    }
    const lines = changes
      .filter((c) => c.changed)
      .map((c) => `• ${c.name}：练习 ${c.beforeT} → ${c.afterT} 次，模考 ${c.beforeH} → ${c.afterH} 场`);
    if (eventsChanged) {
      lines.push('• 学习事件、每日计划与自律统计将按唯一 ID 去重合并');
    }
    if (!confirm(`检测到以下学习进度更新：\n${lines.join('\n')}\n\n本机未交卷草稿将保留，确认合并？`)) {
      setStatus('已取消合并，本地数据未改动。');
      return;
    }
    const commitRes = commitMergedBundle(bundle, mergedMap, mergedV3);
    if (!commitRes.ok) {
      setStatus(`❌ 合并写入失败：${commitRes.error || '存储空间不足'}。请先导出备份或清理浏览器存储空间后重试。`);
      return;
    }
    if (codeField) codeField.value = '';
    setStatus('✓ 合并成功！本地进度与学习事件已去重同步更新。');
    if (typeof onMerged === 'function') onMerged();
  }

  dialog.querySelector('#progressFileInput')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      if (file.size > 10_000_000) throw new Error('文件过大');
      const parsed = JSON.parse(await file.text());
      await handleIncoming(parsed);
    } catch (err) {
      setStatus(err.message || '无法读取该 JSON 文件，请确认文件完整。');
    }
  });

  dialog.querySelector('#btnMergeCode')?.addEventListener('click', async () => {
    const val = codeField.value.trim();
    if (!val) {
      setStatus('请先粘贴进度码。');
      return;
    }
    try {
      const parsed = await decodeProgressCode(val);
      await handleIncoming(parsed);
    } catch (err) {
      setStatus(err.message || '进度码解析失败，请确认粘贴完整。');
    }
  });

  dialog.showModal();
  if (cleanRelay) {
    setStatus(`已识别扫码短码 ${formatRelayCode(cleanRelay)}，点击“拉取并合并”即可同步。`);
  } else if (cleanKey) {
    setStatus('已识别扫码同步口令，点击“绑定并同步”即可开启多端自动同步。');
  }
}
