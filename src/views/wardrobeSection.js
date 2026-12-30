/**
 * Wardrobe, Titles, Weekly Self-Discipline Contract, Knowledge Contributor Honors & Report Card View.
 *
 * Mounted inside `achievements.js` so students get tangible, handcrafted visual rewards
 * for every real study milestone (6 museum-grade skins + 15 titles + weekly wax-seal contract).
 */
import { esc } from '../core/escape.js';
import { getLocalDateKey } from '../core/dateUtils.js';
import { getTodaySummary } from '../core/studyEvents.js';
import {
  evaluateSkinsAndTitles,
  evaluateWeeklyContract,
  signWeeklyContract,
  equipSkin,
  equipTitle,
  startSkinPreview,
  cancelSkinPreview,
  getActiveRenderedSkin,
  isSkinPreviewActive,
  getSkinMeta
} from '../core/skinsAndTitles.js';
import {
  getCachedMotivationSnapshot,
  updateMotivationProfile
} from '../core/motivationApi.js';
import { generateStudyReportCardDataUrl } from '../core/reportCardGenerator.js';
import { svgIcon } from '../core/uiAssets.js';

function safeWardrobeRefresh(onRefresh) {
  if (typeof document !== 'undefined' && !document.getElementById('wardrobeSkinsSection')?.isConnected) {
    return;
  }
  onRefresh?.();
}

function showSkinPreviewFloatingBar(skinMeta, onRestore) {
  document.getElementById('fehSkinPreviewBar')?.remove();
  const bar = document.createElement('div');
  bar.id = 'fehSkinPreviewBar';
  bar.className = 'skinPreviewBanner';
  bar.innerHTML = `
    <span>👁 正在实时试穿：<b>${esc(skinMeta.name)}</b>（15 秒后自动还原）</span>
    <button type="button" class="miniBtn primary" id="btnCancelSkinPreview" style="min-height:30px">立即结束预览</button>
  `;
  bar.querySelector('#btnCancelSkinPreview')?.addEventListener('click', () => {
    cancelSkinPreview({ restore: true });
    bar.remove();
    safeWardrobeRefresh(onRestore);
  });
  document.body.append(bar);
}

function openReportCardModal({ evalRes, cloudSnapshot, onNotify }) {
  document.getElementById('studyReportCardDialog')?.remove();
  const dlg = document.createElement('dialog');
  dlg.id = 'studyReportCardDialog';
  dlg.className = 'motivationDialog';
  dlg.innerHTML = `
    <div class="between" style="margin-bottom:10px">
      <h2 style="margin:0;font-size:20px">📸 我的今日自习战报卡片</h2>
      <button type="button" class="iconBtn" id="rcCloseBtn" aria-label="关闭">${svgIcon('close')}</button>
    </div>
    <p class="muted" style="margin:0 0 8px;font-size:13.5px">已自动匹配你当前穿戴的皮肤主题与称号，纯本地高清渲染，可保存分享给学习群或朋友圈。</p>
    <div id="rcBody" style="text-align:center;padding:24px 0">正在渲染高清战报卡片…</div>
    <div class="row" style="justify-content:flex-end;gap:8px;margin-top:8px">
      <button type="button" class="secondaryBtn" id="rcCloseBtn2">关闭</button>
      <a class="primary" id="rcDownloadLink" download="期末自习室-今日战报.png" style="display:none;align-items:center;text-decoration:none;min-height:44px;border-radius:10px;padding:0 20px">⬇ 保存高清战报图片</a>
    </div>
  `;

  dlg.querySelector('#rcCloseBtn')?.addEventListener('click', () => dlg.close());
  dlg.querySelector('#rcCloseBtn2')?.addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
  dlg.addEventListener('close', () => dlg.remove());

  document.body.append(dlg);
  dlg.showModal();

  const todaySum = getTodaySummary(getLocalDateKey());
  const me = cloudSnapshot?.me || null;
  const prof = me?.profile || {};
  const displayName =
    prof.displayName ||
    (evalRes.state.displayMode === 'nickname' && evalRes.state.nickname
      ? evalRes.state.nickname
      : evalRes.state.anonAlias || '自习室同学');

  generateStudyReportCardDataUrl({
    displayName,
    skinId: evalRes.state.equippedSkin,
    titleId: evalRes.state.equippedTitle,
    mottoId: evalRes.state.mottoId,
    todayEffectiveSec: Math.max(todaySum.effectiveSec || 0, me?.effectiveSec || 0),
    todayAnswered: Math.max(todaySum.answered || 0, me?.answeredCount || 0),
    conqueredWrongs: evalRes.ctx.conqueredWrongs || 0,
    currentStreak: evalRes.ctx.currentStreak || 0,
    rank: me?.rank || null,
    isCrown: Boolean(me?.isCrown)
  })
    .then((dataUrl) => {
      const body = dlg.querySelector('#rcBody');
      const dl = dlg.querySelector('#rcDownloadLink');
      if (body) {
        body.style.padding = '0';
        body.innerHTML = `<img src="${dataUrl}" alt="今日自习战报卡片" class="reportCardPreviewImg">`;
      }
      if (dl) {
        dl.href = dataUrl;
        dl.download = `期末自习室-战报-${getLocalDateKey()}.png`;
        dl.style.display = 'inline-flex';
      }
    })
    .catch(() => {
      onNotify?.('生成战报卡片失败，请稍后重试');
    });
}

export function renderWardrobeSectionsHtml({ subjectDataMap = {}, scopeId = null } = {}) {
  const cloudSnap = getCachedMotivationSnapshot();
  const evalRes = evaluateSkinsAndTitles({ subjectDataMap, cloudSnapshot: cloudSnap });
  const contract = evaluateWeeklyContract(new Date(), scopeId);
  const honors = evalRes.ctx.honors;
  const activeRenderedSkin = getActiveRenderedSkin();

  return {
    evalRes,
    cloudSnap,
    contract,
    html: `
      <section id="wardrobeSkinsSection">
        <div class="between" style="flex-wrap:wrap;gap:10px;margin-bottom:6px">
          <div>
            <div class="row" style="gap:6px;margin-bottom:4px">
              <span class="pill gold">🎨 馆藏实景限定皮肤 · 已解锁 ${evalRes.unlockedSkinsCount} / ${evalRes.totalExclusiveSkins}</span>
              ${isSkinPreviewActive() ? `<span class="pill blue">👁 试穿预览中：${esc(getSkinMeta(activeRenderedSkin).name)}</span>` : ''}
            </div>
            <h2 style="margin:0">限定主题皮肤衣柜</h2>
            <small class="muted">每套皮肤融合馆藏名画/实景素材、专属配色与纸面质感；未解锁皮肤均支持 15 秒全站实时试穿预览。</small>
          </div>
          <div class="row" style="gap:8px">
            <button type="button" class="miniBtn" id="btnOpenReportCard">📸 生成今日战报卡</button>
          </div>
        </div>

        <div class="skinGalleryGrid">
          ${evalRes.skins
            .map((sk) => {
              const isDefault = sk.id === 'default';
              const artStyle = !isDefault && sk.cardArt ? `background-image:url('${esc(sk.cardArt)}')` : '';
              return `
                <article class="skinCard ${sk.equipped ? 'isEquipped' : ''}">
                  <div class="skinCardArt ${isDefault ? 'isDefaultArt' : ''} ${sk.tone === 'light' ? 'isLightArt' : ''}" style="${artStyle}">
                    <div class="skinCardArtScrim"></div>
                    <div class="skinCardArtTop">
                      <span class="skinTierPill">${esc(sk.badge)}</span>
                      <span class="skinSwatchRow" aria-hidden="true">
                        ${sk.swatches.map((hex) => `<i class="skinSwatchDot" style="background:${esc(hex)}"></i>`).join('')}
                      </span>
                    </div>
                    <div class="skinCardArtBot">
                      <span class="skinTierPill ${sk.equipped ? 'isEquippedPill' : ''}">
                        ${sk.equipped ? '✓ 当前穿戴中' : sk.unlocked ? '已永久收藏' : `解锁进度 ${sk.progressPct}%`}
                      </span>
                    </div>
                  </div>
                  <div class="skinCardBody">
                    <div class="between" style="gap:6px">
                      <h3>${esc(sk.name)}</h3>
                      <span class="subtleTag">${sk.tone === 'dark' ? '深色沉浸' : sk.tone === 'light' ? '日间清雅' : '自适应'}</span>
                    </div>
                    <div class="muted" style="font-size:13px">${esc(sk.subtitle)}</div>
                    <div style="font-size:12.5px;color:var(--ink)">
                      <b>解锁条件：</b>${esc(sk.unlockDesc)}
                    </div>
                    ${
                      !sk.unlocked
                        ? `<div class="bar" style="margin:2px 0"><div style="width:${sk.progressPct}%"></div></div>`
                        : ''
                    }
                    <div class="skinCardCredit">${esc(sk.credit)}</div>
                    <div class="skinCardActions">
                      ${
                        sk.unlocked
                          ? `<button type="button" class="miniBtn ${sk.equipped ? 'on' : 'primary'}" data-equip-skin="${esc(
                              sk.id
                            )}" ${sk.equipped ? 'disabled' : ''}>${sk.equipped ? '✓ 使用中' : '✦ 立即穿戴'}</button>`
                          : `<button type="button" class="miniBtn" disabled>🔒 尚未解锁</button>`
                      }
                      ${
                        !isDefault && !sk.equipped
                          ? `<button type="button" class="miniBtn" data-preview-skin="${esc(sk.id)}">👁 试穿 15 秒</button>`
                          : ''
                      }
                    </div>
                  </div>
                </article>
              `;
            })
            .join('')}
        </div>
      </section>

      <section id="wardrobeTitlesSection">
        <div class="between" style="flex-wrap:wrap;gap:8px;margin-bottom:6px">
          <div>
            <h2 style="margin:0">🏅 可佩戴荣誉称号（已解锁 ${evalRes.unlockedTitlesCount} / ${evalRes.totalTitlesCount}）</h2>
            <small class="muted">佩戴后将展示在全站顶栏、今日灯塔榜及战报卡片上，全部源自真实不可作弊的学习与共建成果。</small>
          </div>
          ${
            evalRes.state.equippedTitle
              ? `<button type="button" class="miniBtn" id="btnUnequipTitle">卸下当前称号</button>`
              : ''
          }
        </div>
        <div class="titleGrid">
          ${evalRes.titles
            .map(
              (t) => `
              <article class="titleCard ${t.unlocked ? 'unlocked' : ''} ${t.equipped ? 'equipped' : ''}">
                <div class="between" style="gap:6px">
                  <b>${t.icon} ${esc(t.name)}</b>
                  <span class="pill ${t.unlocked ? esc(t.tone) : ''}">${esc(t.track)}</span>
                </div>
                <small class="muted" style="line-height:1.5">${esc(t.desc)}</small>
                <div class="row" style="margin-top:auto;padding-top:4px;justify-content:space-between">
                  <small class="muted">${t.unlocked ? (t.unlockedAt ? `解锁于 ${getLocalDateKey(t.unlockedAt)}` : '已解锁') : '未解锁'}</small>
                  ${
                    t.unlocked
                      ? `<button type="button" class="miniBtn ${t.equipped ? 'on' : 'primary'}" data-equip-title="${esc(
                          t.id
                        )}" ${t.equipped ? 'disabled' : ''} style="min-height:28px;font-size:12px">${
                          t.equipped ? '✓ 佩戴中' : '佩戴'
                        }</button>`
                      : ''
                  }
                </div>
              </article>`
            )
            .join('')}
        </div>
      </section>

      <div class="grid">
        <section>
          <div class="between" style="flex-wrap:wrap;gap:8px">
            <div>
              <span class="pill ${contract.completed ? 'ok' : 'gold'}">🔖 7 天期末自律契约</span>
              <h2 style="margin:6px 0 4px">本周不掉队打卡印章</h2>
            </div>
            ${
              !contract.signed
                ? `<button type="button" class="miniBtn primary" id="btnSignContract">签署本周契约（5天达标）</button>`
                : `<span class="pill ${contract.completed ? 'ok' : 'blue'}">${
                    contract.completed
                      ? '✓ 本周火漆印章已点亮'
                      : `已达标 ${contract.metDays} / ${contract.targetDays} 天`
                  }</span>`
            }
          </div>
          <p class="muted" style="margin:4px 0 0;font-size:13.5px">
            ${
              contract.signed
                ? `本周目标：7 天内至少 ${contract.targetDays} 天完成 ≥ ${contract.minDailyMin} 分钟有效专注或 ≥ 10 题（允许用最小任务日防弃坑）。累计已完成 ${contract.completedContracts} 份周契约。`
                : '签署周契约后，每天达标自动盖下一枚绿印；完成当周目标即永久解锁「契约履行者」称号。'
            }
          </p>
          <div class="contractSealRow">
            ${contract.days
              .map(
                (d) => `
                <div class="contractDayCell ${d.met ? 'met' : ''} ${d.isToday ? 'today' : ''}">
                  <div>${esc(d.shortDate)}</div>
                  <div style="font-size:15px;margin:2px 0">${d.met ? '✦' : d.isFuture ? '·' : '○'}</div>
                  <small>${d.met ? `${d.effMin || 1}m` : d.isToday ? '今天' : '—'}</small>
                </div>`
              )
              .join('')}
          </div>
        </section>

        <section>
          <span class="pill blue">📖 知识共建荣誉（机制 5）</span>
          <h2 style="margin:6px 0 4px">帮助同窗，解锁典藏皮肤</h2>
          <p class="muted" style="margin:0 0 12px;font-size:13.5px">
            提交题库勘误被采纳、分享高赞巧记口诀或补充课程百科过审，均可自动点亮认证称号并直接解锁 <b>「宋瓷青韵 · 千里江山」</b> 皮肤！
          </p>
          <div class="summaryKpiGrid" style="grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
            <div class="summaryKpi">
              <small>🔍 勘误被采纳</small>
              <strong>${honors.resolvedReports}</strong>
              <span>题库侦探</span>
            </div>
            <div class="summaryKpi">
              <small>💡 口诀最高赞</small>
              <strong>${honors.maxCommentLikes}</strong>
              <span>累计获赞 ${honors.totalCommentLikes}</span>
            </div>
            <div class="summaryKpi">
              <small>📖 百科过审</small>
              <strong>${honors.approvedWikis}</strong>
              <span>学科编委</span>
            </div>
          </div>
        </section>
      </div>
    `
  };
}

export function bindWardrobeSectionEvents(container, { evalRes, cloudSnap, onRefresh, onNotify } = {}) {
  if (!container) return;

  container.querySelectorAll('[data-equip-skin]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sid = btn.dataset.equipSkin;
      const res = equipSkin(sid);
      if (!res.ok) {
        onNotify?.(res.error || '无法切换皮肤');
        return;
      }
      document.getElementById('fehSkinPreviewBar')?.remove();
      updateMotivationProfile({ equipped_skin: sid }).catch(() => {});
      onNotify?.(`✦ 已切换皮肤：${res.skin.name}`);
      onRefresh?.();
    });
  });

  container.querySelectorAll('[data-preview-skin]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sid = btn.dataset.previewSkin;
      const meta = startSkinPreview(sid, {
        durationMs: 15000,
        onEnd: () => {
          document.getElementById('fehSkinPreviewBar')?.remove();
          onNotify?.('试穿预览已结束，已还原你当前穿戴的皮肤');
          safeWardrobeRefresh(onRefresh);
        }
      });
      if (meta) {
        showSkinPreviewFloatingBar(meta, onRefresh);
        onNotify?.(`👁 正在试穿「${meta.name}」，可自由切换页面体验 15 秒`);
        safeWardrobeRefresh(onRefresh);
      }
    });
  });

  container.querySelectorAll('[data-equip-title]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tid = btn.dataset.equipTitle;
      const res = equipTitle(tid);
      if (!res.ok) {
        onNotify?.(res.error || '无法佩戴称号');
        return;
      }
      updateMotivationProfile({ equipped_title: tid }).catch(() => {});
      onNotify?.(`🏅 已佩戴称号：${res.title.icon} ${res.title.name}`);
      onRefresh?.();
    });
  });

  container.querySelector('#btnUnequipTitle')?.addEventListener('click', () => {
    equipTitle('');
    updateMotivationProfile({ equipped_title: '' }).catch(() => {});
    onNotify?.('已卸下当前称号');
    onRefresh?.();
  });

  container.querySelector('#btnSignContract')?.addEventListener('click', () => {
    signWeeklyContract({ targetDays: 5, minDailyMin: 20 });
    onNotify?.('🔖 已签署本周 7 天自律契约，达标 5 天即可点亮火漆印章！');
    onRefresh?.();
  });

  container.querySelector('#btnOpenReportCard')?.addEventListener('click', () => {
    openReportCardModal({ evalRes, cloudSnapshot: cloudSnap, onNotify });
  });
}
