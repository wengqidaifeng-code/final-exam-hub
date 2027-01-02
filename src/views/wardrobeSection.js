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
import { svgIcon, titleIconSvg, skinBadgeIconSvg } from '../core/uiAssets.js';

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
    <span class="skinPreviewLabel">${svgIcon('eye', false, 'ic-sm')}<span>正在试穿：<b>${esc(skinMeta.name)}</b>（15 秒后自动还原）</span></span>
    <button type="button" class="miniBtn primary skinPreviewEndBtn" id="btnCancelSkinPreview">结束预览</button>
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
    <div class="motDlgHead">
      <h2 class="motDlgTitle"><span class="motDlgTitleIcon">${svgIcon('camera', false, 'ic-sm')}</span><span>今日自习战报卡片</span></h2>
      <button type="button" class="iconBtn" id="rcCloseBtn" aria-label="关闭">${svgIcon('close')}</button>
    </div>
    <p class="motPanelDesc">自动匹配当前穿戴皮肤与荣誉称号，本地高清渲染，可保存分享给学习群或留存复盘。</p>
    <div id="rcBody" class="reportModalBody">正在渲染高清战报卡片…</div>
    <div class="reportModalFoot">
      <button type="button" class="secondaryBtn" id="rcCloseBtn2">关闭</button>
      <a class="primary reportDownloadLink" id="rcDownloadLink" download="期末自习室-今日战报.png">${svgIcon('download', false, 'ic-sm')}<span>保存高清战报</span></a>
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
    mottoMode: prof.mottoMode || evalRes.state.mottoMode,
    mottoId: prof.mottoId || evalRes.state.mottoId,
    customMotto: prof.customMotto || evalRes.state.customMotto,
    mottoText: prof.mottoText || '',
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
        body.classList.add('isReady');
        body.innerHTML = `<img src="${dataUrl}" alt="今日自习战报卡片" class="reportCardPreviewImg">`;
      }
      if (dl) {
        dl.href = dataUrl;
        dl.download = `期末自习室-战报-${getLocalDateKey()}.png`;
        dl.classList.add('isVisible');
      }
    })
    .catch(() => {
      onNotify?.('生成战报卡片失败，请稍后重试');
    });
}

function renderSkinMiniUiPreview(skin) {
  const pillText = skin.id === 'song-celadon' ? '朱印' : skin.id === 'oscilloscope' ? 'CH1' : skin.id === 'gauss-blueprint' ? 'FIG.1' : '单选';
  return `
    <div class="miniUiFrame" data-mini-skin="${esc(skin.id)}" aria-hidden="true">
      <div class="miniUiNav">
        <div class="miniUiNavLeft">
          <span class="miniUiDot"></span>
          <span class="miniUiBar"></span>
          <span class="miniUiBar short"></span>
        </div>
        <span class="miniUiPill">${esc(pillText)}</span>
      </div>
      <div class="miniUiOpts">
        <div class="miniUiOpt isSel">
          <span class="miniUiKey">A</span>
          <span class="miniUiLine"></span>
          <span class="miniUiCta">确认</span>
        </div>
        <div class="miniUiOpt">
          <span class="miniUiKey">B</span>
          <span class="miniUiLine w65"></span>
        </div>
      </div>
    </div>
  `;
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
        <div class="wardrobeSectionHead">
          <div>
            <div class="wardrobeBadgeRow">
              <span class="pill gold">${svgIcon('palette', false, 'ic-xs')}<span>馆藏限定皮肤 · 已解锁 ${evalRes.unlockedSkinsCount} / ${evalRes.totalExclusiveSkins}</span></span>
              ${
                isSkinPreviewActive()
                  ? `<span class="pill blue">${svgIcon('eye', false, 'ic-xs')}<span>试穿预览中：${esc(getSkinMeta(activeRenderedSkin).name)}</span></span>`
                  : ''
              }
            </div>
            <h2 class="wardrobeHeading">限定主题皮肤衣柜</h2>
            <small class="wardrobeSub">每套皮肤独立定制材质肌理、边框高光与做题界面配色；任意未解锁皮肤均支持 15 秒全站实时试穿。</small>
          </div>
          <button type="button" class="miniBtn" id="btnOpenReportCard">${svgIcon('camera', false, 'ic-sm')}<span>生成今日战报卡</span></button>
        </div>

        <div class="skinGalleryGrid">
          ${evalRes.skins
            .map((sk) => {
              const isDefault = sk.id === 'default';
              const artStyle = !isDefault && sk.cardArt ? `background-image:url('${esc(sk.cardArt)}')` : '';
              const toneLabel = sk.tone === 'dark' ? '深色沉浸' : sk.tone === 'light' ? '日间清雅' : '自适应';
              return `
                <article class="skinCard ${sk.equipped ? 'isEquipped' : ''}">
                  <div class="skinCardArt ${isDefault ? 'isDefaultArt' : ''} ${sk.tone === 'light' ? 'isLightArt' : ''}" style="${artStyle}">
                    <div class="skinCardArtScrim"></div>
                    <div class="skinCardArtTop">
                      <span class="skinTierPill ${sk.equipped ? 'isEquippedPill' : ''}">
                        ${sk.equipped ? svgIcon('check', false, 'ic-xs') : skinBadgeIconSvg(sk.id, 'ic-xs')}
                        <span>${sk.equipped ? '当前穿戴中' : esc(sk.badge)}</span>
                      </span>
                      <span class="skinSwatchRow" aria-hidden="true">
                        ${sk.swatches.map((hex) => `<i class="skinSwatchDot" style="background:${esc(hex)}"></i>`).join('')}
                      </span>
                    </div>
                    ${renderSkinMiniUiPreview(sk)}
                  </div>
                  <div class="skinCardBody">
                    <div class="skinCardTitleRow">
                      <h3>${esc(sk.name)}</h3>
                      <span class="subtleTag">${toneLabel}</span>
                    </div>
                    <div class="skinCardDesc">${esc(sk.subtitle)}</div>
                    <div class="skinUnlockBox">
                      <div class="skinUnlockTop">
                        <span>${sk.unlocked ? '已永久收藏' : '解锁条件'}</span>
                        <span>${sk.unlocked ? '100%' : `${sk.progressPct}%`}</span>
                      </div>
                      ${!sk.unlocked ? `<div class="skinUnlockTrack"><i style="width:${sk.progressPct}%"></i></div>` : ''}
                      <div>${esc(sk.unlockDesc)}</div>
                    </div>
                    <div class="skinCardCredit">${esc(sk.credit)}</div>
                    <div class="skinCardActions">
                      ${
                        sk.unlocked
                          ? `<button type="button" class="miniBtn ${sk.equipped ? 'on' : 'primary'}" data-equip-skin="${esc(
                              sk.id
                            )}" ${sk.equipped ? 'disabled' : ''}>${
                              sk.equipped
                                ? `${svgIcon('check', false, 'ic-sm')}<span>使用中</span>`
                                : `${svgIcon('sparkles', false, 'ic-sm')}<span>立即穿戴</span>`
                            }</button>`
                          : `<button type="button" class="miniBtn" disabled>${svgIcon('lock', false, 'ic-sm')}<span>尚未解锁</span></button>`
                      }
                      ${
                        !isDefault && !sk.equipped
                          ? `<button type="button" class="miniBtn" data-preview-skin="${esc(sk.id)}">${svgIcon('eye', false, 'ic-sm')}<span>试穿 15s</span></button>`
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
        <div class="wardrobeSectionHead">
          <div>
            <h2 class="wardrobeHeading">可佩戴荣誉称号（已解锁 ${evalRes.unlockedTitlesCount} / ${evalRes.totalTitlesCount}）</h2>
            <small class="wardrobeSub">佩戴后将展示在全站顶栏、今日灯塔榜及战报卡片上，全部源自真实不可刷取的学习与共建里程碑。</small>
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
                <div class="titleCardHead">
                  <span class="titleCardName">${titleIconSvg(t.id, 'ic-sm')}<span>${esc(t.name)}</span></span>
                  <span class="pill ${t.unlocked ? esc(t.tone) : ''}">${esc(t.track)}</span>
                </div>
                <div class="titleCardDesc">${esc(t.desc)}</div>
                <div class="titleCardFoot">
                  <small class="muted">${t.unlocked ? (t.unlockedAt ? `解锁于 ${getLocalDateKey(t.unlockedAt)}` : '已解锁') : '待解锁'}</small>
                  ${
                    t.unlocked
                      ? `<button type="button" class="miniBtn titleEquipBtn ${t.equipped ? 'on' : 'primary'}" data-equip-title="${esc(
                          t.id
                        )}" ${t.equipped ? 'disabled' : ''}>${t.equipped ? '佩戴中' : '佩戴'}</button>`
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
          <div class="contractHead">
            <div>
              <span class="pill ${contract.completed ? 'ok' : 'gold'}">${svgIcon('seal', false, 'ic-xs')}<span>7 天期末自律契约</span></span>
              <h2 class="contractTitle">本周不掉队打卡印章</h2>
            </div>
            ${
              !contract.signed
                ? `<button type="button" class="miniBtn primary" id="btnSignContract">签署本周契约（5天达标）</button>`
                : `<span class="pill ${contract.completed ? 'ok' : 'blue'}">${
                    contract.completed
                      ? `${svgIcon('check', false, 'ic-xs')}<span>本周印章已点亮</span>`
                      : `已达标 ${contract.metDays} / ${contract.targetDays} 天`
                  }</span>`
            }
          </div>
          <p class="contractDesc">
            ${
              contract.signed
                ? `本周目标：7 天内至少 ${contract.targetDays} 天完成 ≥ ${contract.minDailyMin} 分钟有效专注或 ≥ 10 题（支持最小任务日防弃坑）。累计已完成 ${contract.completedContracts} 份周契约。`
                : '签署周契约后，每日达标自动点亮一枚印记；达成当周目标即永久解锁「契约履行者」称号。'
            }
          </p>
          <div class="contractSealRow">
            ${contract.days
              .map(
                (d) => `
                <div class="contractDayCell ${d.met ? 'met' : ''} ${d.isToday ? 'today' : ''}">
                  <div>${esc(d.shortDate)}</div>
                  <div class="contractDayGlyph">${d.met ? svgIcon('check', false, 'ic-sm') : d.isFuture ? '·' : '○'}</div>
                  <small>${d.met ? `${d.effMin || 1}m` : d.isToday ? '今天' : '—'}</small>
                </div>`
              )
              .join('')}
          </div>
        </section>

        <section>
          <span class="pill blue">${svgIcon('book', false, 'ic-xs')}<span>知识共建荣誉</span></span>
          <h2 class="contractTitle">帮助同窗，收藏传世皮肤</h2>
          <p class="contractDesc">
            提交题库勘误被采纳、分享高赞巧记口诀或补充课程百科过审，均可自动点亮认证称号并直接解锁 <b>「宋瓷青韵 · 千里江山」</b> 皮肤。
          </p>
          <div class="honorsKpiGrid">
            <div class="summaryKpi">
              <small class="honorsKpiLabel">${svgIcon('search', false, 'ic-xs')}<span>勘误采纳</span></small>
              <strong>${honors.resolvedReports}</strong>
              <span>题库侦探</span>
            </div>
            <div class="summaryKpi">
              <small class="honorsKpiLabel">${svgIcon('lightbulb', false, 'ic-xs')}<span>口诀获赞</span></small>
              <strong>${honors.maxCommentLikes}</strong>
              <span>累计 ${honors.totalCommentLikes} 赞</span>
            </div>
            <div class="summaryKpi">
              <small class="honorsKpiLabel">${svgIcon('book', false, 'ic-xs')}<span>百科过审</span></small>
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
      onNotify?.(`已切换皮肤：${res.skin.name}`);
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
        onNotify?.(`正在试穿「${meta.name}」，可自由切换页面体验 15 秒`);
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
      onNotify?.(`已佩戴称号：${res.title.name}`);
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
    onNotify?.('已签署本周 7 天自律契约，达标 5 天即可点亮印章');
    onRefresh?.();
  });

  container.querySelector('#btnOpenReportCard')?.addEventListener('click', () => {
    openReportCardModal({ evalRes, cloudSnapshot: cloudSnap, onNotify });
  });
}
