/**
 * Native Client Download Center & Lightweight PWA Fallback Modal
 *
 * Allows students to download real native installers (Windows .exe, macOS .dmg, Android .apk)
 * directly through the website (streamed via api.20268686.xyz), with platform auto-detection,
 * WeChat/QQ in-app download guidance, and iOS Safari / PWA fallback.
 */
import { esc } from '../core/escape.js';
import { svgIcon } from '../core/uiAssets.js';
import {
  getPwaInstallState,
  getRecommendedClientPlatform,
  triggerNativePwaInstall,
  getPlatformInstallGuide
} from '../core/pwaInstall.js';
import {
  isNativeClient,
  getNativeRuntimeKind,
  fetchClientDownloads,
  formatBytes
} from '../core/nativeApp.js';

const PLATFORM_META = {
  windows: {
    id: 'windows',
    name: 'Windows 客户端',
    ext: '.exe 安装包',
    icon: '💻',
    desc: '独立桌面软件（约 5–8 MB），无浏览器边框、独立桌面图标与开始菜单，支持离线刷题。'
  },
  android: {
    id: 'android',
    name: 'Android 安卓 App',
    ext: '.apk 安装包',
    icon: '📱',
    desc: '真正安卓独立应用，绕过国产手机快捷方式拦截、无浏览器角标，支持原生返回键。'
  },
  macos: {
    id: 'macos',
    name: 'macOS 客户端',
    ext: '.dmg 安装包',
    icon: '🍎',
    desc: '原生独立窗口与程序坞图标，无需依赖浏览器标签页，断网也能继续复习。'
  }
};

function renderDownloadSlot(meta, releaseInfo, { loading = false, isInAppBrowser = false } = {}) {
  const item = releaseInfo?.downloads?.[meta.id] || null;
  const sizeStr = item?.size ? ` · ${formatBytes(item.size)}` : '';
  const verStr = releaseInfo?.version ? `${releaseInfo.version}` : '';

  if (loading) {
    return `
      <div class="pwaDownloadHero">
        <div class="pwaDownloadTitle">${meta.icon} ${esc(meta.name)} <span class="muted">（正在检测最新版本…）</span></div>
        <p class="muted" style="margin:4px 0 0;font-size:13px">${esc(meta.desc)}</p>
      </div>
    `;
  }

  if (item?.url) {
    return `
      <div class="pwaDownloadHero isAvailable">
        <div class="between" style="gap:8px;flex-wrap:wrap;margin-bottom:6px">
          <strong class="pwaDownloadTitle">${meta.icon} ${esc(meta.name)}</strong>
          ${verStr ? `<span class="annVersionPill">${esc(verStr)}</span>` : ''}
        </div>
        <p class="muted" style="margin:0 0 10px;font-size:13px;line-height:1.55">${esc(meta.desc)}</p>
        ${
          isInAppBrowser
            ? `<div class="pwaWechatWarn">⚠️ 微信 / QQ 内置浏览器会拦截安装包下载，请先点击右上角「···」选择「在浏览器中打开」，再点击下方按钮直接下载！</div>`
            : ''
        }
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <a class="primary pwaDirectDlBtn" href="${esc(item.url)}" download="${esc(item.name || '')}">
            ⬇️ 立即从本站下载 ${esc(meta.ext)}${esc(sizeStr)}
          </a>
        </div>
        <div class="muted" style="margin-top:6px;font-size:12px">文件名：<code>${esc(item.name)}</code> · 官网直连高速下载，与网页版云同步口令完全互通</div>
      </div>
    `;
  }

  return `
    <div class="pwaDownloadHero">
      <div class="pwaDownloadTitle">${meta.icon} ${esc(meta.name)}（新版打包发布中）</div>
      <p class="muted" style="margin:4px 0 8px;font-size:13px;line-height:1.55">
        最新客户端安装包正在云端自动编译上传，完成后此处会自动出现「一键直连下载」按钮；你也可以先点下方查看发布页或暂用网页版。
      </p>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <a class="miniBtn" href="${esc(releaseInfo?.releaseUrl || 'https://github.com/wengqidaifeng-code/final-exam-hub/releases')}" target="_blank" rel="noopener noreferrer">查看客户端发布页 ↗</a>
        <button type="button" class="miniBtn" id="btnRetryFetchDl">🔄 重新检测安装包</button>
      </div>
    </div>
  `;
}

function renderAllPlatformsList(releaseInfo, recommendedId) {
  const keys = ['windows', 'android', 'macos'].filter((k) => k !== recommendedId);
  return keys
    .map((k) => {
      const m = PLATFORM_META[k];
      const item = releaseInfo?.downloads?.[k] || null;
      const sizeStr = item?.size ? ` (${formatBytes(item.size)})` : '';
      return `
        <div class="pwaOtherPlatRow">
          <div>
            <strong>${m.icon} ${esc(m.name)}</strong>
            <div class="muted" style="font-size:12px">${esc(m.ext)}${esc(sizeStr)}</div>
          </div>
          ${
            item?.url
              ? `<a class="miniBtn" href="${esc(item.url)}" download="${esc(item.name || '')}">直接下载</a>`
              : `<span class="muted" style="font-size:12px">打包中</span>`
          }
        </div>
      `;
    })
    .join('');
}

export function openPwaInstallModal({ onNotify, onInstalled } = {}) {
  const existing = document.getElementById('pwaInstallDialog');
  if (existing) existing.remove();

  const state = getPwaInstallState();
  const nativeKind = getNativeRuntimeKind();
  const recommended = getRecommendedClientPlatform(state.platform);
  const guide = getPlatformInstallGuide(state.platform);
  const currentUrl =
    typeof location !== 'undefined' ? location.origin + location.pathname : 'https://20268686.xyz/';

  const dlg = document.createElement('dialog');
  dlg.id = 'pwaInstallDialog';
  dlg.className = 'cleanDialog pwaInstallDialog';
  dlg.setAttribute('aria-labelledby', 'pwaInstallTitle');

  const close = () => {
    dlg.close();
    dlg.remove();
  };

  function renderBody(releaseInfo, { loading = false } = {}) {
    const isNative = isNativeClient();
    const isIOS = recommended === 'ios';

    let primarySectionHtml = '';
    if (isNative) {
      primarySectionHtml = `
        <div class="pwaStatusBox isInstalled">
          <b>✅ 当前正在使用「期末自习室」${nativeKind === 'tauri' ? '桌面原生客户端' : '安卓原生客户端'}</b>
          <p>已享受独立软件图标、无浏览器干扰窗口与本地离线存储；若需给其他设备安装，可在下方直接下载对应安装包。</p>
        </div>
      `;
    } else if (isIOS) {
      primarySectionHtml = `
        <div class="pwaStatusBox">
          <b>🍎 iPhone / iPad 说明</b>
          <p>苹果系统限制网页直接安装独立安装包。在 iOS 上推荐使用 Safari「添加到主屏幕」生成全屏独立图标，并开启云同步防止清理缓存。</p>
        </div>
        <div class="pwaGuideCard">
          <div class="pwaGuideTitle">${esc(guide.headline)}</div>
          <ol class="pwaStepList">
            ${guide.steps.map((step) => `<li>${esc(step)}</li>`).join('')}
          </ol>
        </div>
      `;
    } else {
      const meta = PLATFORM_META[recommended] || PLATFORM_META.windows;
      primarySectionHtml = renderDownloadSlot(meta, releaseInfo, {
        loading,
        isInAppBrowser: state.platform.isInAppBrowser
      });
    }

    const otherPlatformsHtml = renderAllPlatformsList(releaseInfo, isIOS ? '' : recommended);

    const pwaFallbackHtml = isIOS
      ? ''
      : `
      <details class="pwaFallbackDetails">
        <summary>免下载替代方案：使用浏览器网页快捷方式（PWA）</summary>
        <div class="pwaFallbackBody">
          ${
            state.hasNativePrompt
              ? `<div style="margin-bottom:8px"><button type="button" class="miniBtn primary" id="btnPwaNativeInstall">⚡ 一键添加浏览器快捷方式</button></div>`
              : ''
          }
          <ol class="pwaStepList">
            ${guide.steps.map((step) => `<li>${esc(step)}</li>`).join('')}
          </ol>
        </div>
      </details>
    `;

    dlg.innerHTML = `
      <div class="between" style="margin-bottom:10px;gap:10px">
        <span class="pwaBadge">原生客户端 · 官网直连下载</span>
        <button type="button" class="iconBtn" id="pwaCloseBtn" aria-label="关闭">${svgIcon('close')}</button>
      </div>
      <div class="pwaHeroRow">
        <img src="./icon-192.png" alt="期末自习室图标" class="pwaAppIconPreview" width="56" height="56">
        <div>
          <h2 id="pwaInstallTitle" style="margin:0 0 4px;font-size:20px">下载「期末自习室」客户端</h2>
          <p class="muted" style="margin:0;font-size:13.5px">真正的桌面软件与安卓 App，独立图标双击打开，告别浏览器快捷方式的烦恼。</p>
        </div>
      </div>

      ${primarySectionHtml}

      <div class="pwaOtherPlatsCard">
        <div class="pwaOtherPlatsTitle">其他平台安装包（均可从本站直接下载并转发给同学）</div>
        ${otherPlatformsHtml}
      </div>

      ${pwaFallbackHtml}

      <div class="pwaBenefitsGrid">
        <div class="pwaBenefitItem"><b>🚀 独立真软件</b><span>独立图标无浏览器角标，双击即开</span></div>
        <div class="pwaBenefitItem"><b>📦 极轻量离线</b><span>仅约 5–10 MB，内嵌题库断网可用</span></div>
        <div class="pwaBenefitItem"><b>☁️ 数据互通</b><span>与网页版共用加密云同步口令</span></div>
      </div>

      <div class="pwaModalFoot">
        <button type="button" class="miniBtn" id="btnPwaCopyUrl">复制本站网址</button>
        <button type="button" class="secondaryBtn" id="btnPwaDone">我知道了</button>
      </div>
    `;

    dlg.querySelector('#pwaCloseBtn')?.addEventListener('click', close);
    dlg.querySelector('#btnPwaDone')?.addEventListener('click', close);
    dlg.querySelector('#btnPwaCopyUrl')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(currentUrl);
        onNotify?.('已复制网址，可直接粘贴到系统浏览器打开');
      } catch {
        onNotify?.(`请手动复制网址：${currentUrl}`);
      }
    });

    dlg.querySelector('#btnRetryFetchDl')?.addEventListener('click', async () => {
      renderBody(null, { loading: true });
      const fresh = await fetchClientDownloads({ force: true });
      if (dlg.isConnected) renderBody(fresh, { loading: false });
    });

    dlg.querySelector('#btnPwaNativeInstall')?.addEventListener('click', async () => {
      const res = await triggerNativePwaInstall();
      if (res.ok) {
        onNotify?.('🎉 已添加到桌面');
        onInstalled?.();
        close();
      } else {
        onNotify?.('当前浏览器未触发快捷方式安装，建议直接下载上方客户端安装包');
      }
    });
  }

  document.body.append(dlg);
  dlg.addEventListener('cancel', () => dlg.remove());
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) close();
  });

  renderBody(null, { loading: true });
  dlg.showModal();

  fetchClientDownloads().then((info) => {
    if (dlg.isConnected) renderBody(info, { loading: false });
  });

  return dlg;
}
