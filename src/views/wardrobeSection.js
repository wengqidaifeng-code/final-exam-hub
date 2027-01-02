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
  getSkinPreviewRemainingSec,
  getSkinMeta,
  TITLE_RARITY_META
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

let previewCountdownInterval = null;

function clearPreviewCountdown() {
  if (previewCountdownInterval) {
    clearInterval(previewCountdownInterval);
    previewCountdownInterval = null;
  }
}

function showSkinPreviewFloatingBar(skinMeta, onRestore) {
  clearPreviewCountdown();
  document.getElementById('fehSkinPreviewBar')?.remove();
  const bar = document.createElement('div');
  bar.id = 'fehSkinPreviewBar';
  bar.className = 'skinPreviewBanner';
  const initSec = getSkinPreviewRemainingSec() || 15;
  bar.innerHTML = `
    <span class="skinPreviewLabel">${svgIcon('eye', false, 'ic-sm')}<span>正在试穿：<b>${esc(skinMeta.name)}</b>（<strong id="fehPreviewCountdown">${initSec}</strong> 秒后还原）</span></span>
    <button type="button" class="miniBtn primary skinPreviewEndBtn" id="btnCancelSkinPreview">结束预览</button>
  `;
  bar.querySelector('#btnCancelSkinPreview')?.addEventListener('click', () => {
    clearPreviewCountdown();
    cancelSkinPreview({ restore: true });
    bar.remove();
    safeWardrobeRefresh(onRestore);
  });
  document.body.append(bar);

  previewCountdownInterval = setInterval(() => {
    const rem = getSkinPreviewRemainingSec();
    const numEl = document.getElementById('fehPreviewCountdown');
    if (!bar.isConnected || rem <= 0) {
      clearPreviewCountdown();
      return;
    }
    if (numEl) numEl.textContent = String(rem);
  }, 500);
}

/**
 * Interactive Museum-Grade Unlock Celebration Card (replaces ephemeral text-only toast).
 * Allows immediate 1-click equipping of newly unlocked skins or titles.
 */
export function showCosmeticUnlockToast({ skin = null, title = null, onEquipSkin, onEquipTitle, onOpenWardrobe } = {}) {
  if (typeof document === 'undefined' || (!skin && !title)) return;
  if (document.body?.classList?.contains?.('in-exam-view')) return;
  document.getElementById('fehUnlockCeremonyToast')?.remove();

  const isSkin = Boolean(skin);
  const el = document.createElement('div');
  el.id = 'fehUnlockCeremonyToast';
  el.className = `unlockCeremonyCard ${isSkin ? 'isSkin' : `isTitle isRarity-${esc(title.rarity || 'common')}`}`;
  el.setAttribute('role', 'status');

  const rarityLabel = !isSkin ? (TITLE_RARITY_META[title.rarity]?.label || '荣誉') : skin.tier || '馆藏';
  const thumbHtml = isSkin
    ? `<div class="unlockThumb" style="${skin.cardArt ? `background-image:url('${esc(skin.cardArt)}')` : ''}">${skinBadgeIconSvg(skin.id, 'ic-sm')}</div>`
    : `<div class="unlockThumb isTitleThumb">${titleIconSvg(title.id, 'ic-md')}</div>`;

  el.innerHTML = `
    ${thumbHtml}
    <div class="unlockCeremonyBody">
      <div class="unlockCeremonyMeta">
        <span class="unlockTierTag">${isSkin ? '新馆藏皮肤解锁' : `${esc(rarityLabel)}称号解锁`}</span>
      </div>
      <div class="unlockCeremonyTitle">${esc(isSkin ? skin.name : title.name)}</div>
      <div class="unlockCeremonySub">${esc(isSkin ? (skin.curatorNote || skin.subtitle) : title.desc)}</div>
    </div>
    <div class="unlockCeremonyActions">
      <button type="button" class="miniBtn primary" id="btnUnlockQuickEquip">${isSkin ? '立即穿戴' : '立即佩戴'}</button>
      <button type="button" class="iconBtn unlockCloseBtn" id="btnUnlockClose" aria-label="关闭">${svgIcon('close', false, 'ic-xs')}</button>
    </div>
  `;

  let autoDismissTimer = setTimeout(() => el.remove(), 9000);
  const close = () => {
    clearTimeout(autoDismissTimer);
    el.remove();
  };

  el.querySelector('#btnUnlockClose')?.addEventListener('click', close);
  el.querySelector('#btnUnlockQuickEquip')?.addEventListener('click', () => {
    close();
    if (isSkin) {
      onEquipSkin?.(skin.id);
    } else {
      onEquipTitle?.(title.id);
    }
  });
  el.querySelector('.unlockCeremonyBody')?.addEventListener('click', () => {
    close();
    onOpenWardrobe?.();
  });

  document.body.append(el);
}

function openReportCardModal({ evalRes, cloudSnapshot, onNotify }) {
  document.getElementById('studyReportCardDialog')?.remove();
  const dlg = document.createElement('dialog');
  dlg.id = 'studyReportCardDialog';
  dlg.className = 'motivationDialog';
  dlg.innerHTML = `
    <div class="motDlgHead">
      <h2 class="motDlgTitle"><span class="motDlgTitleIcon">${svgIcon('camera', false, 'ic-sm')}</span><span>今日自习战报海报</span></h2>
      <button type="button" class="iconBtn" id="rcCloseBtn" aria-label="关闭">${svgIcon('close')}</button>
    </div>
    <div class="reportModalTopBar">
      <p class="motPanelDesc" style="margin:0">按当前皮肤专属版式与荣誉称号本地高清绘制，可直接保存分享。</p>
      <label class="reportPrivacyToggle">
        <input type="checkbox" id="rcHideRank">
        <span>隐藏全站排名</span>
      </label>
    </div>
    <div id="rcBody" class="reportModalBody">正在渲染高清战报海报…</div>
    <div class="reportModalFoot">
      <button type="button" class="secondaryBtn" id="rcCloseBtn2">关闭</button>
      <a class="primary reportDownloadLink" id="rcDownloadLink" download="期末自习室-今日战报.png">${svgIcon('download', false, 'ic-sm')}<span>保存高清海报</span></a>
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

  const renderPoster = (hideRank = false) => {
    const body = dlg.querySelector('#rcBody');
    const dl = dlg.querySelector('#rcDownloadLink');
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
      isCrown: Boolean(me?.isCrown),
      hideRank
    })
      .then((dataUrl) => {
        if (body) {
          body.classList.add('isReady');
          body.innerHTML = `<img src="${dataUrl}" alt="今日自习战报海报" class="reportCardPreviewImg">`;
        }
        if (dl) {
          dl.href = dataUrl;
          dl.download = `期末自习室-战报-${getLocalDateKey()}.png`;
          dl.classList.add('isVisible');
        }
      })
      .catch(() => {
        onNotify?.('生成战报海报失败，请稍后重试');
      });
  };

  dlg.querySelector('#rcHideRank')?.addEventListener('change', (e) => {
    renderPoster(Boolean(e.target.checked));
  });

  renderPoster(false);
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
                evalRes.resonance
                  ? `<span class="pill ok wardrobeResonancePill" title="${esc(evalRes.resonance.desc)}">${svgIcon('sparkles', false, 'ic-xs')}<span>套装共鸣 · ${esc(evalRes.resonance.label)}</span></span>`
                  : ''
              }
              ${
                isSkinPreviewActive()
                  ? `<span class="pill blue">${svgIcon('eye', false, 'ic-xs')}<span>试穿预览中：${esc(getSkinMeta(activeRenderedSkin).name)}</span></span>`
                  : ''
              }
            </div>
            <h2 class="wardrobeHeading">限定主题皮肤衣柜</h2>
            <small class="wardrobeSub">每套皮肤独立定制材质肌理、边框高光、刷题反馈与战报海报版式；任意未解锁皮肤均支持 15 秒全站实时试穿。</small>
          </div>
          <button type="button" class="miniBtn" id="btnOpenReportCard">${svgIcon('camera', false, 'ic-sm')}<span>生成今日战报海报</span></button>
        </div>

        ${
          evalRes.nearMissTargets?.length
            ? `<div class="nearMissStrip">
                 <span class="nearMissLead">${svgIcon('bolt', false, 'ic-xs')}<span>即将解锁</span></span>
                 <div class="nearMissItems">
                   ${evalRes.nearMissTargets
                     .map((item) => {
                       const rem = Math.max(1, (item.progress?.target || 1) - (item.progress?.current || 0));
                       return `<span class="nearMissChip">${item.kind === 'skin' ? '🎨' : '🏅'} <b>${esc(item.name)}</b> · 还差 ${rem}${esc(item.progress?.unit || '')}（${item.progressPct}%）</span>`;
                     })
                     .join('')}
                 </div>
               </div>`
            : ''
        }

        <div class="skinGalleryGrid">
          ${evalRes.skins
            .map((sk) => {
              const isDefault = sk.id === 'default';
              const artStyle = !isDefault && sk.cardArt ? `background-image:url('${esc(sk.cardArt)}')` : '';
              const toneLabel = sk.tone === 'dark' ? '深色沉浸' : sk.tone === 'light' ? '日间清雅' : '自适应';
              const progText = !sk.unlocked && sk.progress?.target > 1
                ? `${sk.progress.current} / ${sk.progress.target} ${sk.progress.unit || ''} · ${sk.progressPct}%`
                : `${sk.progressPct}%`;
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
                    ${
                      sk.craftTags?.length
                        ? `<div class="skinCraftTags">${sk.craftTags.map((tg) => `<span>${esc(tg)}</span>`).join('')}</div>`
                        : ''
                    }
                    ${sk.curatorNote ? `<div class="skinCuratorNote">${esc(sk.curatorNote)}</div>` : ''}
                    <div class="skinUnlockBox">
                      <div class="skinUnlockTop">
                        <span>${sk.unlocked ? '已永久收藏' : '解锁进度'}</span>
                        <span>${sk.unlocked ? '100%' : esc(progText)}</span>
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
            <small class="wardrobeSub">按「启程 / 精进 / 典藏 / 传说」四阶铭牌呈现，佩戴后展示在顶栏、灯塔 Top 5 榜、微光鼓励及战报海报上。</small>
          </div>
          ${
            evalRes.state.equippedTitle
              ? `<button type="button" class="miniBtn" id="btnUnequipTitle">卸下当前称号</button>`
              : ''
          }
        </div>
        <div class="titleGrid">
          ${evalRes.titles
            .map((t) => {
              const rem = Math.max(0, (t.progress?.target || 1) - (t.progress?.current || 0));
              const progLabel = t.unlocked
                ? (t.unlockedAt ? `解锁于 ${getLocalDateKey(t.unlockedAt)}` : '已解锁')
                : t.progress?.target > 1
                  ? `${t.progress.current} / ${t.progress.target} ${t.progress.unit || ''}（还差 ${rem}）`
                  : '待达成条件';
              return `
              <article class="titleCard isRarity-${esc(t.rarity || 'common')} ${t.unlocked ? 'unlocked' : ''} ${t.equipped ? 'equipped' : ''}">
                <div class="titleCardHead">
                  <span class="titleCardName">${titleIconSvg(t.id, 'ic-sm')}<span>${esc(t.name)}</span></span>
                  <div class="titleBadgeCluster">
                    <span class="titleRarityTag isRarity-${esc(t.rarity || 'common')}">${esc(t.rarityLabel || '启程')}</span>
                    <span class="pill ${t.unlocked ? esc(t.tone) : ''}">${esc(t.track)}</span>
                  </div>
                </div>
                <div class="titleCardDesc">${esc(t.desc)}</div>
                ${
                  !t.unlocked
                    ? `<div class="titleProgTrack"><i style="width:${t.progressPct}%"></i></div>`
                    : ''
                }
                <div class="titleCardFoot">
                  <small class="muted">${esc(progLabel)}</small>
                  ${
                    t.unlocked
                      ? `<button type="button" class="miniBtn titleEquipBtn ${t.equipped ? 'on' : 'primary'}" data-equip-title="${esc(
                          t.id
                        )}" ${t.equipped ? 'disabled' : ''}>${t.equipped ? '佩戴中' : '佩戴'}</button>`
                      : ''
                  }
                </div>
              </article>`;
            })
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
      clearPreviewCountdown();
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
