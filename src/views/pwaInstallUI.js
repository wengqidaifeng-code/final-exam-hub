/**
 * Interactive PWA Install Modal — 1-click native install + platform-aware desktop/mobile guide.
 */
import { esc } from '../core/escape.js';
import { svgIcon } from '../core/uiAssets.js';
import {
  getPwaInstallState,
  triggerNativePwaInstall,
  getPlatformInstallGuide
} from '../core/pwaInstall.js';

export function openPwaInstallModal({ onNotify, onInstalled } = {}) {
  const existing = document.getElementById('pwaInstallDialog');
  if (existing) existing.remove();

  const state = getPwaInstallState();
  const guide = getPlatformInstallGuide(state.platform);
  const currentUrl = typeof location !== 'undefined' ? location.origin + location.pathname : 'https://20268686.xyz/';

  const dlg = document.createElement('dialog');
  dlg.id = 'pwaInstallDialog';
  dlg.className = 'cleanDialog pwaInstallDialog';
  dlg.setAttribute('aria-labelledby', 'pwaInstallTitle');

  const statusHtml = state.standalone
    ? `<div class="pwaStatusBox isInstalled">
        <b>✅ 已作为独立应用运行</b>
        <p>你当前正通过桌面/主屏幕图标打开「期末自习室」，支持离线缓存与自动更新检查。</p>
      </div>`
    : state.hasNativePrompt
      ? `<div class="pwaStatusBox isReady">
          <b>🚀 当前浏览器支持一键安装</b>
          <p>点击下方按钮即可在桌面/手机主屏幕创建「期末自习室」软件图标，无地址栏干扰、秒开且支持离线刷题。</p>
          <div class="row" style="margin-top:10px;gap:8px;flex-wrap:wrap">
            <button type="button" class="primary" id="btnPwaNativeInstall">📲 立即安装到桌面 / 手机</button>
          </div>
        </div>`
      : `<div class="pwaStatusBox">
          <b>📱 按下方步骤添加图标到桌面 / 手机主屏幕</b>
          <p>无需去应用商店下载，占用空间极小，添加后直接点击桌面图标就能打开期末自习室。</p>
        </div>`;

  dlg.innerHTML = `
    <div class="between" style="margin-bottom:10px;gap:10px">
      <span class="pwaBadge">${esc(guide.badge)}</span>
      <button type="button" class="iconBtn" id="pwaCloseBtn" aria-label="关闭">${svgIcon('close')}</button>
    </div>
    <div class="pwaHeroRow">
      <img src="./icon-192.png" alt="期末自习室图标" class="pwaAppIconPreview" width="56" height="56">
      <div>
        <h2 id="pwaInstallTitle" style="margin:0 0 4px;font-size:20px">把「期末自习室」安装到桌面</h2>
        <p class="muted" style="margin:0;font-size:13.5px">像原生软件一样，桌面 / 手机主屏幕一键直达，免去每次找网址的麻烦。</p>
      </div>
    </div>

    ${statusHtml}

    <div class="pwaGuideCard">
      <div class="pwaGuideTitle">${esc(guide.headline)}</div>
      <ol class="pwaStepList">
        ${guide.steps.map((step) => `<li>${esc(step)}</li>`).join('')}
      </ol>
    </div>

    <div class="pwaBenefitsGrid">
      <div class="pwaBenefitItem"><b>⚡ 一键直达</b><span>桌面图标直接打开，无需记网址</span></div>
      <div class="pwaBenefitItem"><b>📶 离线刷题</b><span>图书馆弱网/断网也能继续复习</span></div>
      <div class="pwaBenefitItem"><b>🔄 自动更新</b><span>题库与新功能上线时自动通知</span></div>
    </div>

    <div class="pwaModalFoot">
      <button type="button" class="miniBtn" id="btnPwaCopyUrl">复制本站网址</button>
      <button type="button" class="secondaryBtn" id="btnPwaDone">我知道了</button>
    </div>
  `;

  document.body.append(dlg);

  const close = () => {
    dlg.close();
    dlg.remove();
  };

  dlg.querySelector('#pwaCloseBtn')?.addEventListener('click', close);
  dlg.querySelector('#btnPwaDone')?.addEventListener('click', close);
  dlg.addEventListener('cancel', () => dlg.remove());
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) close();
  });

  dlg.querySelector('#btnPwaCopyUrl')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      onNotify?.('已复制网址，可直接粘贴到系统浏览器打开');
    } catch {
      onNotify?.(`请手动复制网址：${currentUrl}`);
    }
  });

  dlg.querySelector('#btnPwaNativeInstall')?.addEventListener('click', async () => {
    const btn = dlg.querySelector('#btnPwaNativeInstall');
    if (btn) {
      btn.disabled = true;
      btn.textContent = '正在拉起安装…';
    }
    const res = await triggerNativePwaInstall();
    if (res.ok) {
      onNotify?.('🎉 安装成功！「期末自习室」图标已添加到你的桌面');
      onInstalled?.();
      close();
    } else if (res.outcome === 'dismissed') {
      if (btn) {
        btn.disabled = false;
        btn.textContent = '📲 立即安装到桌面 / 手机';
      }
      onNotify?.('已取消安装，你随时可以在右上角或设置中再次安装');
    } else {
      if (btn) {
        btn.disabled = false;
        btn.textContent = '请参考下方步骤手动添加';
      }
      onNotify?.('当前浏览器未触发一键安装，请按下方步骤添加到桌面');
    }
  });

  dlg.showModal();
  return dlg;
}
