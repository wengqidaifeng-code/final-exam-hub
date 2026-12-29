/**
 * Dual-Domain Migration Announcement Banner & Interactive Modal
 *
 * - Legacy domain (`wengqidaifeng-code.github.io`): prominent notice + 1-click record transfer to 20268686.xyz
 * - New domain (`20268686.xyz`): welcome notice + legacy data recovery guide + shareable class-group copy
 */
import { esc } from '../core/escape.js';
import { svgIcon } from '../core/uiAssets.js';
import {
  NEW_DOMAIN_HOST,
  NEW_DOMAIN_URL,
  LEGACY_DOMAIN_URL,
  SHARE_ANNOUNCEMENT_TEXT,
  detectDomainMode,
  getBannerDisplayState,
  setLegacyBannerCollapsed,
  dismissNewDomainBanner,
  markNoticeModalAcked,
  shouldShowNoticeBanner,
  getLocalMigrationDataSummary,
  prepareLegacyMigration
} from '../core/domainNotice.js';

async function copyTextWithFallback(text, onNotify, successMsg, failMsg) {
  try {
    await navigator.clipboard.writeText(text);
    onNotify?.(successMsg);
    return true;
  } catch {
    onNotify?.(failMsg || '当前浏览器禁止自动复制，请长按或手动复制链接');
    return false;
  }
}

export function renderDomainNoticeBanner(
  hostEl,
  { routeView = 'portal', onOpenSync, onNotify, onStateChanged } = {}
) {
  if (!hostEl) return { visible: false, mode: 'other' };

  const mode = detectDomainMode();
  if (!shouldShowNoticeBanner({ mode, routeView })) {
    hostEl.hidden = true;
    hostEl.innerHTML = '';
    return { visible: false, mode };
  }

  const displayState = getBannerDisplayState(mode);
  const summary = mode === 'legacy' ? getLocalMigrationDataSummary() : null;

  hostEl.hidden = false;

  if (mode === 'legacy' && displayState === 'collapsed') {
    hostEl.innerHTML = `
      <div class="domainNoticeBar isLegacy isCompact" role="region" aria-label="域名迁移公告">
        <div class="domainNoticeMain">
          <span class="domainNoticeBadge">📢 域名迁移</span>
          <span class="domainNoticeCompactText">期末自习室已启用新域名 <b>${esc(NEW_DOMAIN_HOST)}</b>，当前旧站保留过渡，记录可随时一键迁出。</span>
        </div>
        <div class="domainNoticeActions">
          <button type="button" class="miniBtn primary" id="btnDomainQuickMigrate">一键迁移到新域名 →</button>
          <button type="button" class="miniBtn" id="btnDomainExpand">展开公告</button>
        </div>
      </div>
    `;
    const syncAfterChange = () => {
      renderDomainNoticeBanner(hostEl, { routeView, onOpenSync, onNotify, onStateChanged });
      onStateChanged?.();
    };
    hostEl.querySelector('#btnDomainQuickMigrate')?.addEventListener('click', () => {
      openDomainNoticeModal({
        mode: 'legacy',
        autoTriggerMigration: true,
        onOpenSync,
        onNotify,
        onStateChanged: syncAfterChange
      });
    });
    hostEl.querySelector('#btnDomainExpand')?.addEventListener('click', () => {
      setLegacyBannerCollapsed(false);
      syncAfterChange();
    });
    return { visible: true, mode };
  }

  if (mode === 'legacy') {
    const localHint = summary?.summaryParts?.length
      ? `检测到本机旧站存有 <b>${esc(summary.summaryParts.join('、'))}</b>，点击右侧按钮可一键打包带往新站。`
      : '若你之前在本旧站刷过题或加过私密学习群，可随时通过右侧按钮把记录完整迁至新域名。';

    hostEl.innerHTML = `
      <div class="domainNoticeBar isLegacy" role="region" aria-label="站点域名迁移公告">
        <div class="domainNoticeMain">
          <div class="domainNoticeTitleRow">
            <span class="domainNoticeBadge">📢 站点迁移公告 · 旧站仍可用</span>
            <strong>已启用全新主域名 <code>${esc(NEW_DOMAIN_HOST)}</code>（国内直连更快更稳）</strong>
          </div>
          <p class="domainNoticeDesc">旧地址将继续保留一段时间供大家过渡和转移记录，刷题与学习群均可照常使用。${localHint}</p>
        </div>
        <div class="domainNoticeActions">
          <button type="button" class="miniBtn primary" id="btnDomainQuickMigrate">一键迁移记录到新域名 →</button>
          <button type="button" class="miniBtn" id="btnDomainOpenDetails">迁移说明</button>
          <button type="button" class="miniBtn" id="btnDomainCollapse">收起</button>
        </div>
      </div>
    `;

    const syncAfterChange = () => {
      renderDomainNoticeBanner(hostEl, { routeView, onOpenSync, onNotify, onStateChanged });
      onStateChanged?.();
    };
    hostEl.querySelector('#btnDomainQuickMigrate')?.addEventListener('click', () => {
      openDomainNoticeModal({
        mode: 'legacy',
        autoTriggerMigration: true,
        onOpenSync,
        onNotify,
        onStateChanged: syncAfterChange
      });
    });
    hostEl.querySelector('#btnDomainOpenDetails')?.addEventListener('click', () => {
      openDomainNoticeModal({
        mode: 'legacy',
        onOpenSync,
        onNotify,
        onStateChanged: syncAfterChange
      });
    });
    hostEl.querySelector('#btnDomainCollapse')?.addEventListener('click', () => {
      setLegacyBannerCollapsed(true);
      syncAfterChange();
    });
    return { visible: true, mode };
  }

  // New domain banner (`20268686.xyz` / `www.20268686.xyz`)
  hostEl.innerHTML = `
    <div class="domainNoticeBar isNew" role="region" aria-label="新域名启用公告">
      <div class="domainNoticeMain">
        <div class="domainNoticeTitleRow">
          <span class="domainNoticeBadge isNew">🎉 全站公告 · 已启用新域名</span>
          <strong>欢迎来到新主域名 <code>${esc(NEW_DOMAIN_HOST)}</code>（建议收藏并转发通知同学）</strong>
        </div>
        <p class="domainNoticeDesc">原 GitHub Pages 旧地址仍保留可用；如果你之前在旧站有刷题记录、错题本或私密学习群，可前往旧站一键打包迁回，或直接输入同步口令/6位短码恢复。</p>
      </div>
      <div class="domainNoticeActions">
        <a class="miniBtn primary domainNoticeLinkBtn" href="${esc(LEGACY_DOMAIN_URL)}" target="_blank" rel="noopener noreferrer">去旧站迁回记录 ↗</a>
        <button type="button" class="miniBtn" id="btnDomainNewOpenSync">口令 / 短码恢复</button>
        <button type="button" class="miniBtn" id="btnDomainOpenDetails">公告详情</button>
        <button type="button" class="miniBtn" id="btnDomainDismissNew">已知晓</button>
      </div>
    </div>
  `;

  const syncAfterChange = () => {
    renderDomainNoticeBanner(hostEl, { routeView, onOpenSync, onNotify, onStateChanged });
    onStateChanged?.();
  };
  hostEl.querySelector('#btnDomainNewOpenSync')?.addEventListener('click', () => {
    onOpenSync?.();
  });
  hostEl.querySelector('#btnDomainOpenDetails')?.addEventListener('click', () => {
    openDomainNoticeModal({
      mode: 'new',
      onOpenSync,
      onNotify,
      onStateChanged: syncAfterChange
    });
  });
  hostEl.querySelector('#btnDomainDismissNew')?.addEventListener('click', () => {
    dismissNewDomainBanner();
    markNoticeModalAcked('new');
    syncAfterChange();
    onNotify?.('已收起新域名公告（随时可在右上角「身份与学习空间」或「设置」中重新查看）');
  });

  return { visible: true, mode };
}

export function openDomainNoticeModal({
  mode = detectDomainMode(),
  autoTriggerMigration = false,
  onOpenSync,
  onNotify,
  onStateChanged
} = {}) {
  const effectiveMode = mode === 'legacy' ? 'legacy' : 'new';
  const existing = document.getElementById('domainNoticeDialog');
  if (existing) existing.remove();

  const summary = getLocalMigrationDataSummary();
  const dlg = document.createElement('dialog');
  dlg.id = 'domainNoticeDialog';
  dlg.className = 'cleanDialog domainNoticeDialog';
  dlg.setAttribute('aria-labelledby', 'domainNoticeModalTitle');

  if (effectiveMode === 'legacy') {
    const localSummaryHtml = summary.hasAnyData
      ? `<div class="domainNoticeStatusBox hasData">
          <b>📦 检测到本机旧站存有学习记录</b>
          <p>包含：${esc(summary.summaryParts.join(' · '))}。点击下方按钮会自动加密打包并跳转至新域名恢复，旧站原记录不会被删除。</p>
        </div>`
      : `<div class="domainNoticeStatusBox">
          <b>✨ 本机旧站暂无本地刷题记录</b>
          <p>你可以直接前往新域名 <code>${esc(NEW_DOMAIN_HOST)}</code> 使用，如在其他浏览器有旧记录再随时回来迁移。</p>
        </div>`;

    dlg.innerHTML = `
      <div class="between" style="margin-bottom:10px;gap:10px">
        <span class="domainNoticeBadge">📢 重要公告 · 域名升级迁移</span>
        <button type="button" class="iconBtn" id="dnCloseBtn" aria-label="关闭">${svgIcon('close')}</button>
      </div>
      <h2 id="domainNoticeModalTitle" style="margin:0 0 8px;font-size:21px">期末自习室已启用全新主域名 ${esc(NEW_DOMAIN_HOST)}</h2>
      <p class="muted" style="margin:0 0 12px;font-size:14.5px;line-height:1.65">
        为提供更稳定的国内直连访问体验，本站已正式切换至新域名 <b>${esc(NEW_DOMAIN_URL)}</b>。
        <b>原旧地址将继续保留使用一段时间</b>，方便大家从容迁移历史刷题进度、错题本、考试计划与私密学习群（含群主身份）。
      </p>

      <div class="domainNoticeUrlCard">
        <div>
          <small class="muted">全新主域名（推荐收藏）</small>
          <div class="domainNoticeUrlValue"><code>${esc(NEW_DOMAIN_URL)}</code></div>
        </div>
        <div class="row" style="gap:6px">
          <button type="button" class="miniBtn" id="dnCopyNewUrl">复制网址</button>
          <button type="button" class="miniBtn" id="dnCopyShareNotice">复制群通知</button>
        </div>
      </div>

      ${localSummaryHtml}

      <div class="domainNoticeMigrateCard">
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <button type="button" class="primary" id="dnStartMigrateBtn">🚀 一键打包记录并前往新域名 →</button>
          <button type="button" class="secondaryBtn" id="dnOpenOfflineSyncBtn">手动打开同步面板</button>
        </div>
        <div id="dnMigrateResult" class="domainNoticeResult" hidden></div>
      </div>

      <div class="domainNoticeFoot">
        <a class="flatBtn compact" href="${esc(NEW_DOMAIN_URL)}" target="_blank" rel="noopener noreferrer">直接打开新域名 ↗</a>
        <button type="button" class="secondaryBtn" id="dnStayLegacyBtn">我知道了，先继续在旧站使用</button>
      </div>
    `;
  } else {
    dlg.innerHTML = `
      <div class="between" style="margin-bottom:10px;gap:10px">
        <span class="domainNoticeBadge isNew">🎉 全站公告 · 新域名正式上线</span>
        <button type="button" class="iconBtn" id="dnCloseBtn" aria-label="关闭">${svgIcon('close')}</button>
      </div>
      <h2 id="domainNoticeModalTitle" style="margin:0 0 8px;font-size:21px">欢迎访问期末自习室新域名 ${esc(NEW_DOMAIN_HOST)}</h2>
      <p class="muted" style="margin:0 0 12px;font-size:14.5px;line-height:1.65">
        本站已从原 GitHub Pages 地址升级至国内直连新域名 <b>${esc(NEW_DOMAIN_URL)}</b>，加载更顺畅。
        欢迎把新地址加入书签并转发给还不知道已换域名的同学！
      </p>

      <div class="domainNoticeUrlCard">
        <div>
          <small class="muted">全新主域名</small>
          <div class="domainNoticeUrlValue"><code>${esc(NEW_DOMAIN_URL)}</code></div>
        </div>
        <div class="row" style="gap:6px">
          <button type="button" class="miniBtn" id="dnCopyNewUrl">复制网址</button>
          <button type="button" class="miniBtn" id="dnCopyShareNotice">复制群通知</button>
        </div>
      </div>

      <div class="domainNoticeStatusBox hasData">
        <b>📦 老用户如何找回旧域名里的刷题记录和学习群？</b>
        <p style="margin:6px 0 0">因浏览器按域名隔离本地数据，旧站记录不会自动消失，<b>旧域名目前依然可以正常打开</b>：</p>
        <ol class="domainNoticeSteps">
          <li>点击下方「前往旧地址一键迁回记录」打开原站点；</li>
          <li>在旧站点击「一键迁移记录到新域名」，系统会自动打包你的全部刷题进度、错题本、考试计划与私密学习群（含群主身份）并跳回本域名；</li>
          <li>如果已经记下云同步口令（<code>FEH-...</code>）或 6 位短码，也可以直接点击「打开同步面板」立即恢复。</li>
        </ol>
      </div>

      <div class="domainNoticeFoot">
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <a class="primary domainNoticeLinkBtn" href="${esc(LEGACY_DOMAIN_URL)}" target="_blank" rel="noopener noreferrer">前往旧地址迁回记录 ↗</a>
          <button type="button" class="secondaryBtn" id="dnNewOpenSyncBtn">打开同步面板恢复</button>
        </div>
        <button type="button" class="secondaryBtn" id="dnAckNewBtn">我知道了，开始学习</button>
      </div>
    `;
  }

  const closeAndAck = () => {
    markNoticeModalAcked(effectiveMode);
    dlg.close();
    onStateChanged?.();
  };

  dlg.querySelector('#dnCloseBtn')?.addEventListener('click', closeAndAck);
  dlg.querySelector('#dnStayLegacyBtn')?.addEventListener('click', closeAndAck);
  dlg.querySelector('#dnAckNewBtn')?.addEventListener('click', closeAndAck);

  dlg.querySelector('#dnCopyNewUrl')?.addEventListener('click', () => {
    copyTextWithFallback(
      NEW_DOMAIN_URL,
      onNotify,
      `已复制新网址：${NEW_DOMAIN_URL}`,
      `请手动复制新网址：${NEW_DOMAIN_URL}`
    );
  });

  dlg.querySelector('#dnCopyShareNotice')?.addEventListener('click', () => {
    copyTextWithFallback(
      SHARE_ANNOUNCEMENT_TEXT,
      onNotify,
      '已复制转发公告文案，可直接粘贴到班级群 / 学习群通知同学！',
      '复制失败，请手动分享网址 https://20268686.xyz/'
    );
  });

  dlg.querySelector('#dnOpenOfflineSyncBtn')?.addEventListener('click', () => {
    markNoticeModalAcked(effectiveMode);
    dlg.close();
    onOpenSync?.();
  });

  dlg.querySelector('#dnNewOpenSyncBtn')?.addEventListener('click', () => {
    markNoticeModalAcked('new');
    dlg.close();
    onOpenSync?.();
  });

  const runLegacyMigration = async () => {
    const btn = dlg.querySelector('#dnStartMigrateBtn');
    const resultBox = dlg.querySelector('#dnMigrateResult');
    if (!btn || !resultBox) return;
    btn.disabled = true;
    const origText = btn.textContent;
    btn.textContent = '正在加密打包全部记录…';
    resultBox.hidden = false;
    resultBox.innerHTML = `<p class="muted" style="margin:0;font-size:13.5px">正在打包各科进度、错题本、学习计划与私密学习群（含群主身份）…</p>`;

    try {
      const res = await prepareLegacyMigration();
      if (res.ok && res.method === 'direct') {
        resultBox.innerHTML = `
          <div class="domainMigrateDone">
            <p style="margin:0 0 8px">本机旧站暂无需要搬家的记录，可直接打开新域名开始使用：</p>
            <a class="primary domainNoticeLinkBtn" href="${esc(res.url)}" target="_blank" rel="noopener noreferrer">立即前往新域名 ${esc(NEW_DOMAIN_HOST)} →</a>
          </div>
        `;
      } else if (res.ok && res.method === 'vault') {
        resultBox.innerHTML = `
          <div class="domainMigrateDone">
            <p style="margin:0 0 6px">✅ 已将旧站最新进度与学习群同步至云端（v${esc(String(res.revision || 1))}）！点击下方按钮到新域名确认绑定即可完整恢复：</p>
            <div class="domainMigrateCodeRow">
              <span>同步口令：<code>${esc(res.passphrase)}</code></span>
              <button type="button" class="miniBtn" id="dnCopyResultSecret">复制口令</button>
            </div>
            <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap">
              <a class="primary domainNoticeLinkBtn" href="${esc(res.url)}" target="_blank" rel="noopener noreferrer">立即打开新域名并恢复记录 →</a>
            </div>
          </div>
        `;
        resultBox.querySelector('#dnCopyResultSecret')?.addEventListener('click', () => {
          copyTextWithFallback(res.passphrase, onNotify, '同步口令已复制', `请记住口令：${res.passphrase}`);
        });
      } else if (res.ok && res.method === 'relay') {
        resultBox.innerHTML = `
          <div class="domainMigrateDone">
            <p style="margin:0 0 6px">✅ 已为本机全部记录生成专属迁移短码（10 分钟内有效，支持 2 次拉取）：</p>
            <div class="domainMigrateCodeRow">
              <strong class="domainMigrateDigits">${esc(res.formattedCode)}</strong>
              <button type="button" class="miniBtn" id="dnCopyResultSecret">复制短码</button>
            </div>
            <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap">
              <a class="primary domainNoticeLinkBtn" href="${esc(res.url)}" target="_blank" rel="noopener noreferrer">立即打开新域名并导入记录 →</a>
            </div>
            <small class="muted" style="display:block;margin-top:6px">若你在微信内打开，点击按钮后如未能直接跳转，也可在浏览器打开 ${esc(NEW_DOMAIN_HOST)} → 同步面板 → 输入上方 6 位短码。</small>
          </div>
        `;
        resultBox.querySelector('#dnCopyResultSecret')?.addEventListener('click', () => {
          copyTextWithFallback(res.code, onNotify, `迁移短码 ${res.formattedCode} 已复制`, `请记住短码：${res.formattedCode}`);
        });
      } else {
        resultBox.innerHTML = `
          <div class="domainMigrateErr">
            <p style="margin:0 0 8px">⚠️ ${esc(res.error || '云端打包暂时不可用')}</p>
            <div class="row" style="gap:8px;flex-wrap:wrap">
              <button type="button" class="primary" id="dnFallbackOfflineBtn">改用离线进度码 / JSON 导出</button>
              <a class="secondaryBtn domainNoticeLinkBtn" href="${esc(NEW_DOMAIN_URL)}" target="_blank" rel="noopener noreferrer">打开新域名 ↗</a>
            </div>
          </div>
        `;
        resultBox.querySelector('#dnFallbackOfflineBtn')?.addEventListener('click', () => {
          markNoticeModalAcked('legacy');
          dlg.close();
          onOpenSync?.({ initialTab: 'offline' });
        });
      }
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  };

  dlg.querySelector('#dnStartMigrateBtn')?.addEventListener('click', runLegacyMigration);

  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) closeAndAck();
  });
  dlg.addEventListener('cancel', () => {
    markNoticeModalAcked(effectiveMode);
    onStateChanged?.();
  });
  dlg.addEventListener('close', () => dlg.remove());

  document.body.append(dlg);
  dlg.showModal();

  if (effectiveMode === 'legacy' && autoTriggerMigration) {
    runLegacyMigration();
  }
}
