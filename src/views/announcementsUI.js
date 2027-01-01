/**
 * Actionable Release Announcements Modal
 *
 * Displays latest & historical update announcements with executable action buttons
 * (install PWA, refresh to latest SW bundle, jump to new features, open calculator,
 * precache offline resources, open cloud sync).
 */
import { esc } from '../core/escape.js';
import { svgIcon } from '../core/uiAssets.js';
import {
  getAllAnnouncements,
  getLatestAnnouncement,
  markAnnouncementRead
} from '../core/announcements.js';

function renderActionButton(action, idx, releaseIdx) {
  const cls = action.primary ? 'miniBtn primary' : 'miniBtn';
  return `<button type="button" class="${cls}" data-ann-rel="${releaseIdx}" data-ann-act="${idx}">${esc(
    action.label
  )}</button>`;
}

function renderReleaseCard(rel, relIdx, { isLatest = false } = {}) {
  const highlightsHtml = (rel.highlights || [])
    .map(
      (h) => `<li><strong>${esc(h.title)}</strong><span>${esc(h.desc)}</span></li>`
    )
    .join('');

  const actionsHtml = (rel.actions || [])
    .map((act, idx) => renderActionButton(act, idx, relIdx))
    .join('');

  if (isLatest) {
    return `
      <article class="annCard isLatest">
        <div class="annCardHead">
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <span class="annVersionPill">${esc(rel.version)}</span>
            ${rel.tag ? `<span class="annTagPill">${esc(rel.tag)}</span>` : ''}
          </div>
          <time class="muted" style="font-size:12.5px">${esc(rel.date)}</time>
        </div>
        <h3 class="annCardTitle">${esc(rel.title)}</h3>
        <p class="annCardSummary">${esc(rel.summary)}</p>
        ${highlightsHtml ? `<ul class="annHighlightList">${highlightsHtml}</ul>` : ''}
        ${
          actionsHtml
            ? `<div class="annActionsRow" role="group" aria-label="快捷操作">${actionsHtml}</div>`
            : ''
        }
      </article>
    `;
  }

  return `
    <details class="annHistoryItem">
      <summary class="annHistorySummary">
        <span class="annVersionPill isMuted">${esc(rel.version)}</span>
        <strong class="annHistoryTitle">${esc(rel.title)}</strong>
        <time class="muted annHistoryDate">${esc(rel.date)}</time>
      </summary>
      <div class="annHistoryBody">
        <p class="annCardSummary">${esc(rel.summary)}</p>
        ${highlightsHtml ? `<ul class="annHighlightList">${highlightsHtml}</ul>` : ''}
        ${actionsHtml ? `<div class="annActionsRow">${actionsHtml}</div>` : ''}
      </div>
    </details>
  `;
}

export function openAnnouncementsModal({
  hasPendingSwUpdate = false,
  onAction,
  onMarkedRead
} = {}) {
  const existing = document.getElementById('announcementsDialog');
  if (existing) existing.remove();

  const all = getAllAnnouncements();
  const latest = getLatestAnnouncement();
  const history = all.slice(1);

  const dlg = document.createElement('dialog');
  dlg.id = 'announcementsDialog';
  dlg.className = 'cleanDialog announcementsDialog';
  dlg.setAttribute('aria-labelledby', 'announcementsModalTitle');

  const swBannerHtml = hasPendingSwUpdate
    ? `<div class="annPendingUpdateBar">
        <div>
          <b>✨ 检测到新版本已准备就绪</b>
          <div class="muted" style="font-size:12.5px">立即刷新即可切换到最新界面与题库，本地学习记录不会丢失。</div>
        </div>
        <button type="button" class="miniBtn primary" id="btnAnnReloadLatest">🔄 立即刷新升级</button>
      </div>`
    : '';

  dlg.innerHTML = `
    <div class="between" style="margin-bottom:10px;gap:10px">
      <span class="annHeaderBadge">📢 版本更新公告</span>
      <button type="button" class="iconBtn" id="annCloseBtn" aria-label="关闭">${svgIcon('close')}</button>
    </div>
    <h2 id="announcementsModalTitle" style="margin:0 0 6px;font-size:21px">期末自习室 · 更新动态</h2>
    <p class="muted" style="margin:0 0 14px;font-size:13.5px">每次重要更新都会在此同步说明，可直接点击下方按钮立即体验或操作。</p>

    ${swBannerHtml}

    ${latest ? renderReleaseCard(latest, 0, { isLatest: true }) : '<p class="muted">暂无更新公告</p>'}

    ${
      history.length
        ? `<div class="annHistorySection">
            <div class="annHistoryHeading">往期更新记录（${history.length} 条）</div>
            ${history.map((rel, i) => renderReleaseCard(rel, i + 1, { isLatest: false })).join('')}
          </div>`
        : ''
    }

    <div class="annModalFoot">
      <span class="muted" style="font-size:12.5px">当前版本：<b>${esc(latest?.version || 'v4.5.0')}</b></span>
      <button type="button" class="primary" id="btnAnnAck">我知道了</button>
    </div>
  `;

  document.body.append(dlg);

  const finishRead = () => {
    if (latest?.id) {
      markAnnouncementRead(latest.id);
      onMarkedRead?.();
    }
  };

  const close = () => {
    finishRead();
    dlg.close();
    dlg.remove();
  };

  dlg.querySelector('#annCloseBtn')?.addEventListener('click', close);
  dlg.querySelector('#btnAnnAck')?.addEventListener('click', close);
  dlg.addEventListener('cancel', () => {
    finishRead();
    dlg.remove();
  });
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) close();
  });

  dlg.querySelector('#btnAnnReloadLatest')?.addEventListener('click', () => {
    finishRead();
    onAction?.({ type: 'reload_latest', label: '立即刷新升级' });
  });

  dlg.querySelectorAll('[data-ann-rel][data-ann-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const relIdx = Number(btn.getAttribute('data-ann-rel'));
      const actIdx = Number(btn.getAttribute('data-ann-act'));
      const action = all[relIdx]?.actions?.[actIdx];
      if (!action) return;
      close();
      onAction?.(action);
    });
  });

  dlg.showModal();
  return dlg;
}
