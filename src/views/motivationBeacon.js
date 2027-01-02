/**
 * Global & Subject-Unified Study Beacon Bar, Leaderboard & Compliance Modal,
 * and Zero-Text Ambient Cheer Toast.
 *
 * Calm, editorial, zero-emoji-noise UI with unified linear SVG iconography,
 * commercial segmented controls, crafted empty states, and clean vertical forms.
 */
import { esc } from '../core/escape.js';
import { SUBJECTS, getSubjectMeta } from '../subjects/registry.js';
import { formatDurationCompact } from '../core/dateUtils.js';
import {
  PRESET_ANON_ALIASES,
  PRESET_MOTTOS,
  CHEER_KINDS,
  getTitleMeta,
  loadCosmeticsState,
  validateNicknameLocal,
  validateMottoLocal
} from '../core/skinsAndTitles.js';
import {
  updateMotivationProfile,
  sendStudyCheer,
  reportLeaderboardNickname,
  fetchMotivationSnapshot,
  fetchMotivationHistory,
  syncVerifiedStudyDelta,
  getCheerCooldownRemainingSec
} from '../core/motivationApi.js';
import { svgIcon, titleIconSvg, cheerIconSvg } from '../core/uiAssets.js';

function subjectShort(sid) {
  if (!sid) return '';
  return getSubjectMeta(sid)?.shortName || sid;
}

function fmtHoursMin(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  if (s < 60) return `${s}秒`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} 分钟`;
  const h = Math.floor(m / 60);
  const rm = m % 60;
  return rm > 0 ? `${h}h ${rm}m` : `${h}h`;
}

/**
 * Render the single unified Beacon Strip under the header.
 * On subject pages, merges subject pilot & global beacon into one compact bar
 * so top chrome never stacks multiple redundant banners.
 */
export function renderBeaconBar(
  hostEl,
  { snapshot = null, subjectId = '', subjectName = '', routeView = '', onOpenModal, onOpenWardrobe, onSendCheer } = {}
) {
  if (!hostEl) return;
  if (routeView === 'admin' || (snapshot && snapshot.enabled === false)) {
    hostEl.hidden = true;
    hostEl.innerHTML = '';
    return;
  }

  const beacon = snapshot?.beacon || null;
  const pool = snapshot?.pool || null;
  const subLeader = subjectId && snapshot?.subjectLeader?.subjectId === subjectId ? snapshot.subjectLeader : null;
  const me = snapshot?.me || null;
  const localCos = loadCosmeticsState();
  const activeTitle = getTitleMeta(localCos.equippedTitle);
  const isSubjectPage = routeView === 'subject' && Boolean(subjectId);
  const subLabel = subjectName || subjectShort(subjectId);

  let leadHtml = '';
  if (isSubjectPage) {
    if (subLeader) {
      leadHtml = `
        <span class="beaconCrownBadge isSubject">${svgIcon('compass', false, 'ic-xs')}<span>${esc(subLabel)}领航</span></span>
        <span class="beaconLeaderName">${esc(subLeader.displayName)}</span>
        <span class="beaconTimeChip">${esc(fmtHoursMin(subLeader.subjectEffectiveSec))}</span>
        ${beacon ? `<span class="beaconSubChip">全站榜首 ${esc(beacon.displayName)} · ${esc(fmtHoursMin(beacon.effectiveSec))}</span>` : ''}
      `;
    } else if (beacon) {
      leadHtml = `
        <span class="beaconCrownBadge isSubject">${svgIcon('compass', false, 'ic-xs')}<span>${esc(subLabel)}领航待定</span></span>
        <span class="beaconSubChip">全站灯塔 ${esc(beacon.displayName)} · ${esc(fmtHoursMin(beacon.effectiveSec))}</span>
      `;
    } else {
      leadHtml = `
        <span class="beaconCrownBadge isSubject">${svgIcon('compass', false, 'ic-xs')}<span>${esc(subLabel)}今日领航</span></span>
        <span class="beaconLeaderName">虚位以待</span>
        <span class="beaconSubChip">专注刷题即可率先登顶本科领航，解锁「示波器绿磷」皮肤</span>
      `;
    }
  } else if (beacon) {
    const bSub = subjectShort(beacon.subjectId);
    const bTitle = getTitleMeta(beacon.titleId);
    leadHtml = `
      <span class="beaconCrownBadge">${svgIcon('crown', false, 'ic-xs')}<span>${beacon.isSelf ? '你正领跑今日灯塔' : '今日自习灯塔'}</span></span>
      <span class="beaconLeaderName">${esc(beacon.displayName)}</span>
      ${bTitle && !beacon.isSelf ? `<span class="subtleTag">${titleIconSvg(bTitle.id, 'ic-xs')}<span>${esc(bTitle.name)}</span></span>` : ''}
      <span class="beaconTimeChip">${esc(fmtHoursMin(beacon.effectiveSec))}</span>
      ${bSub ? `<span class="beaconSubChip">主攻 ${esc(bSub)}</span>` : ''}
    `;
  } else {
    leadHtml = `
      <span class="beaconCrownBadge">${svgIcon('crown', false, 'ic-xs')}<span>今日自习灯塔</span></span>
      <span class="beaconLeaderName">虚位以待</span>
      <span class="beaconSubChip">开始有效专注即可点亮今日榜首，收藏「鎏金书斋」限定皮肤</span>
    `;
  }

  const poolPct = Math.max(0, Math.min(100, Number(pool?.pct) || 0));
  const poolHours = pool ? ((Number(pool.totalEffectiveSec) || 0) / 3600).toFixed(1) : '0.0';
  const targetHours = pool ? Math.max(1, Math.round((Number(pool.targetEffectiveSec) || 360000) / 3600)) : 100;

  hostEl.hidden = false;
  hostEl.innerHTML = `
    <div class="beaconStrip ${isSubjectPage ? 'isCompactSubject' : ''}">
      <button type="button" class="beaconMainBtn" data-beacon-open="board" title="查看今日灯塔榜、身份展示设置与共学能量池">
        ${leadHtml}
      </button>
      <div class="beaconActions">
        <button type="button" class="beaconPoolPill" data-beacon-open="board" title="全站共学能量池：当日贡献满 15 分钟即可共享里程碑奖励">
          ${svgIcon('orbit', false, 'ic-xs')}
          <span>共学池 ${esc(poolHours)}/${targetHours}h</span>
          <span class="beaconPoolMiniBar"><i style="width:${poolPct}%"></i></span>
        </button>
        <button type="button" class="beaconCheerBtn" data-beacon-cheer="1" title="向正在自习的同窗送出一束无打扰加油微光">
          ${svgIcon('sparkles', false, 'ic-xs')}
          <span>送微光</span>
        </button>
        <button type="button" class="beaconPoolPill" data-beacon-wardrobe="1" title="更换限定皮肤与佩戴称号">
          ${activeTitle ? titleIconSvg(activeTitle.id, 'ic-xs') : svgIcon('palette', false, 'ic-xs')}
          <span>${activeTitle ? '装扮' : '皮肤与称号'}</span>
          ${me?.isCrown ? svgIcon('crown', false, 'ic-xs') : ''}
        </button>
      </div>
    </div>
  `;

  hostEl.querySelectorAll('[data-beacon-open]').forEach((btn) => {
    btn.addEventListener('click', () => onOpenModal?.(btn.dataset.beaconOpen || 'board'));
  });
  hostEl.querySelector('[data-beacon-cheer]')?.addEventListener('click', () => onSendCheer?.('spark'));
  hostEl.querySelector('[data-beacon-wardrobe]')?.addEventListener('click', () => onOpenWardrobe?.());
}

/**
 * Retained compatibility helper for per-subject beacon bar rendering.
 */
export function renderSubjectBeaconBar(
  containerEl,
  { subjectId, subjectName, snapshot = null, onOpenModal, onSendCheer } = {}
) {
  if (!containerEl) return;
  const subLeader = snapshot?.subjectLeader && snapshot.subjectLeader.subjectId === subjectId ? snapshot.subjectLeader : null;
  const pool = snapshot?.pool || null;
  containerEl.innerHTML = `
    <div class="subjectBeaconBar">
      <div class="lbRowLeft">
        <span class="pill blue">${svgIcon('compass', false, 'ic-xs')}<span>${esc(subjectName)} · 今日领航</span></span>
        ${
          subLeader
            ? `<span><b>${esc(subLeader.displayName)}</b> 已专注 <b>${esc(fmtHoursMin(subLeader.subjectEffectiveSec))}</b>${
                subLeader.isSelf ? '（已解锁单科领航荣誉）' : ''
              }</span>`
            : `<span class="muted">今日尚未产生本科领航员，专注刷题即可率先登顶并解锁「示波器绿磷」皮肤</span>`
        }
      </div>
      <div class="lbRowRight">
        ${pool?.participantsCount ? `<small class="muted">全站 ${pool.participantsCount} 人同窗共学</small>` : ''}
        <button type="button" class="miniBtn" data-sub-cheer="1">${svgIcon('sparkles', false, 'ic-xs')}<span>送微光</span></button>
        <button type="button" class="miniBtn" data-sub-board="1">灯塔榜</button>
      </div>
    </div>
  `;
  containerEl.querySelector('[data-sub-cheer]')?.addEventListener('click', () => onSendCheer?.('spark'));
  containerEl.querySelector('[data-sub-board]')?.addEventListener('click', () => onOpenModal?.('subject_board'));
}

/**
 * Show gentle 4.8s ambient cheer toast when receiving a peer's cheer via WebSocket.
 */
export function showAmbientCheerToast(evt, { onCheerBack } = {}) {
  if (typeof document === 'undefined' || !evt) return;
  document.getElementById('fehCheerToast')?.remove();
  const kindMeta = CHEER_KINDS.find((k) => k.id === evt.kind) || CHEER_KINDS[0];
  const subName = subjectShort(evt.subject_id);
  const el = document.createElement('div');
  el.id = 'fehCheerToast';
  el.className = 'cheerToast';
  el.setAttribute('role', 'status');
  el.innerHTML = `
    <span class="cheerToastIcon">${cheerIconSvg(kindMeta.id, 'ic-sm')}</span>
    <div class="cheerToastBody">
      <div class="cheerToastSender">${esc(evt.sender_name || '一位自习室同学')}${
        subName ? ` <small class="muted">· ${esc(subName)}</small>` : ''
      }</div>
      <div class="cheerToastMsg">${esc(kindMeta.toast)}</div>
    </div>
    <button type="button" class="miniBtn cheerBackBtn" data-cheer-back="1">${svgIcon('hands', false, 'ic-xs')}<span>回敬</span></button>
  `;
  el.querySelector('[data-cheer-back]')?.addEventListener('click', () => {
    el.remove();
    onCheerBack?.('clap');
  });
  document.body.append(el);
  setTimeout(() => el.remove(), 4800);
}

/**
 * Full Motivation Hub Modal (Leaderboard + Compliant Nickname/Anon Settings + Ambient Cheers)
 */
export function openMotivationModal({
  initialTab = 'board',
  snapshot = null,
  subjectId = '',
  onOpenWardrobe,
  onNotify,
  onSnapshotUpdated
} = {}) {
  document.getElementById('motivationModalDialog')?.remove();
  const dlg = document.createElement('dialog');
  dlg.id = 'motivationModalDialog';
  dlg.className = 'motivationDialog';

  let activeTab = initialTab === 'subject_board' ? 'board' : initialTab;
  let boardScope = initialTab === 'subject_board' ? 'subject' : 'global'; // 'global' | 'subject' | 'yesterday' | '7d'
  let selectedSubjectId = subjectId || SUBJECTS[0]?.id || '';
  let currentSnap = snapshot;
  const historyCache = { yesterday: null, '7d': null };
  let busy = false;
  let refreshingBoard = false;
  let cheerTimer = null;

  async function loadHistoryBoard(range, { silent = false } = {}) {
    if (refreshingBoard) return;
    refreshingBoard = true;
    if (!silent) draw();
    try {
      const res = await fetchMotivationHistory({ range });
      if (res.ok && res.data?.ok) {
        historyCache[range] = res.data;
      }
    } finally {
      refreshingBoard = false;
      if (dlg.open) draw();
    }
  }

  async function syncAndRefreshBoard({ targetSubjectId = selectedSubjectId, silent = true } = {}) {
    if (refreshingBoard) return;
    refreshingBoard = true;
    if (!silent) draw();
    try {
      const flushRes = await syncVerifiedStudyDelta({ subjectId: targetSubjectId || subjectId || '' });
      if (flushRes?.ok && !flushRes.skipped && flushRes.data?.ok) {
        if (targetSubjectId && flushRes.data.subjectLeader?.subjectId !== targetSubjectId) {
          const snapRes = await fetchMotivationSnapshot({ subjectId: targetSubjectId });
          if (snapRes.ok && snapRes.data) currentSnap = snapRes.data;
          else currentSnap = flushRes.data;
        } else {
          currentSnap = flushRes.data;
        }
      } else {
        const snapRes = await fetchMotivationSnapshot({ subjectId: targetSubjectId || subjectId || '' });
        if (snapRes.ok && snapRes.data) {
          currentSnap = snapRes.data;
        }
      }
      if (currentSnap && dlg.open) {
        onSnapshotUpdated?.(currentSnap);
      }
    } finally {
      refreshingBoard = false;
      if (dlg.open) draw();
    }
  }

  function renderLeaderboardRowHtml(row, { isSubjectTrack = false, isWeeklyTrack = false } = {}) {
    const rowTitle = getTitleMeta(row.titleId);
    const secVal = isSubjectTrack ? row.subjectEffectiveSec : row.effectiveSec;
    const rankCls =
      row.rank === 1 ? 'isTop1' : row.rank === 2 ? 'isTop2' : row.rank === 3 ? 'isTop3' : '';
    const subLineParts = [];
    if (isWeeklyTrack) {
      subLineParts.push(`近 7 日出勤 ${row.activeDays || 1}/7 天`);
    } else if (!isSubjectTrack) {
      subLineParts.push(row.subjectId ? `主攻 ${subjectShort(row.subjectId)}` : '综合复习');
    } else if (Number(row.effectiveSec || 0) > Number(secVal || 0)) {
      subLineParts.push(`全科累计 ${fmtHoursMin(row.effectiveSec)}`);
    }
    if (row.mottoText) subLineParts.push(`“${row.mottoText}”`);

    return `
      <div class="lbRow ${rankCls} ${row.isSelf ? 'isSelf' : ''}">
        <div class="lbRowLeft">
          <span class="lbRankNum">${row.rank === 1 ? svgIcon('crown', false, 'ic-xs') : row.rank}</span>
          <div class="lbRowInfo">
            <div class="lbRowNameLine">
              <b>${esc(row.displayName)}</b>
              ${row.isSelf ? '<span class="pill ok">我</span>' : ''}
              ${
                rowTitle
                  ? `<span class="pill ${row.rank === 1 ? 'gold' : 'blue'} lbTitleChip">${titleIconSvg(rowTitle.id, 'ic-xs')}<span>${esc(
                      rowTitle.name
                    )}</span></span>`
                  : ''
              }
              ${row.isActiveNow ? '<span class="liveDot ready" title="近 5 分钟正在自习中"></span>' : ''}
            </div>
            <div class="lbRowSub">${subLineParts.map((p) => esc(p)).join(' · ') || '沉心专注中'}</div>
          </div>
        </div>
        <div class="lbRowRight">
          <div class="lbTimeCol">
            <div class="lbTimeVal">${esc(fmtHoursMin(secVal))}</div>
            <small class="muted">${row.answeredCount} 题${row.conqueredCount ? ` · 攻克 ${row.conqueredCount}` : ''}</small>
          </div>
          ${
            (!row.isAnon || row.isCustomMotto) && !row.isSelf && row.publicRef
              ? `<button type="button" class="miniBtn lbReportBtn" data-report-ref="${esc(row.publicRef)}" data-report-name="${esc(
                  row.displayName
                )}" data-report-motto="${esc(row.isCustomMotto ? row.mottoText || '' : '')}" title="举报违规昵称或宣言">${svgIcon('flag', false, 'ic-xs')}</button>`
              : ''
          }
        </div>
      </div>
    `;
  }

  function draw() {
    const cos = loadCosmeticsState();
    const me = currentSnap?.me || null;
    const prof = me?.profile || {
      displayMode: cos.displayMode,
      anonAlias: cos.anonAlias || PRESET_ANON_ALIASES[0],
      nickname: cos.nickname || '',
      displayName: cos.displayMode === 'nickname' && cos.nickname ? cos.nickname : cos.anonAlias || '匿名自习同学',
      mottoMode: cos.mottoMode || 'preset',
      mottoId: cos.mottoId || 'steady',
      customMotto: cos.customMotto || '',
      nicknameBanned: false,
      remainingNicknameChanges: 2,
      remainingMottoChanges: 3,
      crownCount: 0,
      cheersSent: cos.localCheersSent || 0
    };
    const beacon = currentSnap?.beacon || null;
    const topList = currentSnap?.topList || [];
    const subjectTopList =
      currentSnap?.subjectTopList &&
      (!currentSnap.subjectTopList.length || currentSnap.subjectTopList[0]?.subjectId === selectedSubjectId)
        ? currentSnap.subjectTopList
        : [];
    const pool = {
      totalEffectiveSec: Math.max(0, Number(currentSnap?.pool?.totalEffectiveSec) || 0),
      targetEffectiveSec: Math.max(3600, Number(currentSnap?.pool?.targetEffectiveSec) || 360000),
      totalConquered: Math.max(0, Number(currentSnap?.pool?.totalConquered) || 0),
      participantsCount: Math.max(0, Number(currentSnap?.pool?.participantsCount) || 0),
      pct: Math.max(0, Math.min(100, Number(currentSnap?.pool?.pct) || 0)),
      milestoneReached: Boolean(currentSnap?.pool?.milestoneReached)
    };
    const subLeader =
      currentSnap?.subjectLeader?.subjectId === selectedSubjectId ? currentSnap.subjectLeader : subjectTopList[0] || null;
    const isSubjectView = boardScope === 'subject';
    const isYesterdayView = boardScope === 'yesterday';
    const isWeeklyView = boardScope === '7d';
    const histData = isYesterdayView ? historyCache.yesterday : isWeeklyView ? historyCache['7d'] : null;
    const activeRows = isSubjectView
      ? subjectTopList
      : isYesterdayView || isWeeklyView
        ? histData?.list || []
        : topList;
    const curSubShort = subjectShort(selectedSubjectId) || '单科';

    let tabHtml = '';
    if (activeTab === 'board') {
      const mySelfCardHtml = isWeeklyView
        ? histData?.me
          ? `<div class="lbRow isSelf isSpaced">
               <div class="lbRowInfo">
                 <b>我的近 7 日稳态进度：${esc(prof.displayName)}</b>
                 <div class="lbRowSub">${
                   histData.me.rank
                     ? histData.me.rank === 1
                       ? `近 7 日稳居第 1 名 · 出勤 ${histData.me.activeDays}/7 天`
                       : `近 7 日第 ${histData.me.rank} / ${histData.me.totalRanked} 名 · 出勤 ${histData.me.activeDays}/7 天 · 距上一名还差 ${esc(
                           formatDurationCompact(Math.max(1, Number(histData.me.gapToPrevSec || 1)))
                         )}`
                     : histData.me.effectiveSec > 0
                       ? `近 7 日已出勤 ${histData.me.activeDays}/7 天 · 稳扎稳打，保持每日节奏`
                       : '近 7 日暂无云端专注记录，开启今日学习即可计入稳态榜'
                 }</div>
               </div>
               <div class="lbTimeCol">
                 <div class="lbTimeVal">${esc(fmtHoursMin(histData.me.effectiveSec))}</div>
                 <small class="muted">${histData.me.answeredCount} 题 · ${histData.me.activeDays || 0} 天</small>
               </div>
             </div>`
          : ''
        : isYesterdayView
          ? histData?.me
            ? `<div class="lbRow isSelf isSpaced">
                 <div class="lbRowInfo">
                   <b>我昨日（${esc(histData.dayKey || '昨日')}）的成绩：${esc(prof.displayName)}</b>
                   <div class="lbRowSub">${
                     histData.me.rank
                       ? `昨日全站第 ${histData.me.rank} / ${Math.max(histData.me.rank, Number(histData.me.totalRanked || 0))} 名`
                       : '昨日未上榜，今天稳住节奏继续冲刺！'
                   }</div>
                 </div>
                 <div class="lbTimeCol">
                   <div class="lbTimeVal">${esc(fmtHoursMin(histData.me.effectiveSec))}</div>
                   <small class="muted">${histData.me.answeredCount} 题</small>
                 </div>
               </div>`
            : ''
          : me
            ? isSubjectView
              ? `<div class="lbRow isSelf isSpaced">
                   <div class="lbRowInfo">
                     <b>我在「${esc(curSubShort)}」的今日进度：${esc(prof.displayName)}</b>
                     <div class="lbRowSub">${
                       me.subjectRank
                         ? me.subjectRank === 1
                           ? me.isSubjectLeader
                             ? `当前领跑本科目第 1 名，已点亮「单科领航员」称号与「示波器绿磷」皮肤解锁资格`
                             : `当前暂居本科目第 1 名（再专注满 1 分钟即可正式点亮单科领航荣誉）`
                           : `当前本科第 ${me.subjectRank} / ${Math.max(me.subjectRank, Number(me.subjectTotalRanked || subjectTopList.length))} 名 · 距上一名还差 ${esc(
                               formatDurationCompact(Math.max(1, Number(me.subjectGapToPrevSec || 1)))
                             )}`
                         : `在「${esc(curSubShort)}」完成刷题或开启番茄钟即可登上本科领航榜`
                     }</div>
                   </div>
                   <div class="lbTimeCol">
                     <div class="lbTimeVal">${esc(fmtHoursMin(me.subjectEffectiveSec || 0))}</div>
                     <small class="muted">全科 ${esc(fmtHoursMin(me.effectiveSec || 0))}</small>
                   </div>
                 </div>`
              : `<div class="lbRow isSelf isSpaced">
                   <div class="lbRowInfo">
                     <b>我的今日进度：${esc(prof.displayName)}</b>
                     <div class="lbRowSub">${
                       me.rank
                         ? me.isCrown
                           ? '你正是当前全站第 1 名，已解锁「鎏金书斋」限定皮肤与灯塔称号'
                           : `当前全站第 ${me.rank} / ${Math.max(me.rank, Number(me.totalRanked || topList.length))} 名 · 距上一名仅差 ${esc(
                               formatDurationCompact(Math.max(1, Number(me.gapToPrevSec || 1)))
                             )}`
                         : '完成任意有效作答或开启番茄专注即可实时登上今日灯塔榜'
                     }</div>
                   </div>
                   <div class="lbTimeCol">
                     <div class="lbTimeVal">${esc(fmtHoursMin(me.effectiveSec))}</div>
                     <small class="muted">${me.answeredCount} 题${me.conqueredCount ? ` · 攻克 ${me.conqueredCount}` : ''}</small>
                   </div>
                 </div>`
            : '';

      tabHtml = `
        <div class="crownSpotlightCard">
          <div class="crownSpotlightTop">
            <span class="beaconCrownBadge">${svgIcon('crown', false, 'ic-xs')}<span>今日有效专注榜首 · 防挂机认证</span></span>
            ${
              beacon && (!beacon.isAnon || beacon.isCustomMotto) && !beacon.isSelf
                ? `<button type="button" class="miniBtn lbReportBtn" data-report-ref="${esc(beacon.publicRef)}" data-report-name="${esc(
                    beacon.displayName
                  )}" data-report-motto="${esc(beacon.isCustomMotto ? beacon.mottoText || '' : '')}">${svgIcon('flag', false, 'ic-xs')}<span>举报违规昵称/宣言</span></button>`
                : ''
            }
          </div>
          ${
            beacon
              ? `<div class="crownSpotlightBody">
                   <div>
                     <div class="crownLeaderIdentity">
                       <h3 class="crownLeaderName">${esc(beacon.displayName)}</h3>
                       <span class="pill ${beacon.isAnon ? '' : 'blue'}">${beacon.isAnon ? '安全匿名' : '认证昵称'}</span>
                       ${
                         getTitleMeta(beacon.titleId)
                           ? `<span class="pill gold">${titleIconSvg(beacon.titleId, 'ic-xs')}<span>${esc(
                               getTitleMeta(beacon.titleId).name
                             )}</span></span>`
                           : ''
                       }
                     </div>
                     <p class="crownLeaderMotto">
                       ${beacon.mottoText ? `“${esc(beacon.mottoText)}”` : '正在沉心复习中'}
                       ${beacon.subjectId ? ` · 主攻 ${esc(subjectShort(beacon.subjectId))}` : ''}
                     </p>
                   </div>
                   <div class="crownMetricCol">
                     <div class="crownMetricVal">${esc(fmtHoursMin(beacon.effectiveSec))}</div>
                     <small class="muted">有效作答 ${beacon.answeredCount} 题 · 攻克错题 ${beacon.conqueredCount} 道</small>
                   </div>
                 </div>`
              : `<p class="crownEmptyLead">今日尚未产生榜首。开启番茄钟或专注刷题累计真实有效时长，即可点亮今日自习灯塔，永久收藏「鎏金书斋」皮肤与灯塔称号。</p>`
          }
        </div>

        <div class="poolProgressCard">
          <div class="poolHeadRow">
            <span class="poolTitle">${svgIcon('orbit', false, 'ic-sm')}<span>全站共学能量池</span></span>
            <span class="pill ${pool.milestoneReached ? 'ok' : 'blue'}">${
              pool.milestoneReached ? `${svgIcon('check', false, 'ic-xs')}<span>今日协作目标已达成</span>` : `已完成 ${pool.pct}%`
            }</span>
          </div>
          <div class="poolTrack"><div class="poolFill" style="width:${pool.pct}%"></div></div>
          <div class="poolMetaRow">
            <span>全站同窗已共同专注 <b>${(pool.totalEffectiveSec / 3600).toFixed(1)}</b> / ${Math.round(
        pool.targetEffectiveSec / 3600
      )} 小时 · 攻克错题 <b>${pool.totalConquered}</b> 道（${pool.participantsCount} 人参与）</span>
            <span>当日贡献 ≥ 15 分钟即可共享「极光星台」皮肤解锁</span>
          </div>
        </div>

        <div class="lbTrackBar">
          <div class="lbTrackTabs" role="tablist" aria-label="排行榜赛道切换">
            <button type="button" class="miniBtn ${boardScope === 'global' ? 'on' : ''}" data-lb-scope="global">🏆 今日总榜</button>
            <button type="button" class="miniBtn ${boardScope === 'subject' ? 'on' : ''}" data-lb-scope="subject">🧭 单科领航</button>
            <button type="button" class="miniBtn ${boardScope === 'yesterday' ? 'on' : ''}" data-lb-scope="yesterday">📅 昨日回顾</button>
            <button type="button" class="miniBtn ${boardScope === '7d' ? 'on' : ''}" data-lb-scope="7d">🗓️ 7日稳态榜</button>
          </div>
          <div class="lbTrackControls">
            ${
              isSubjectView
                ? `<select id="lbSubjectSelect" class="lbSubSelect" aria-label="选择单科榜单课程">
                    ${SUBJECTS.map(
                      (s) =>
                        `<option value="${esc(s.id)}" ${s.id === selectedSubjectId ? 'selected' : ''}>${esc(
                          s.shortName || s.name
                        )}</option>`
                    ).join('')}
                  </select>`
                : ''
            }
            <button type="button" class="miniBtn" id="lbRefreshNowBtn" ${refreshingBoard ? 'disabled' : ''}>${
              refreshingBoard ? '同步中…' : '↻ 刷新'
            }</button>
          </div>
        </div>

        ${mySelfCardHtml}

        ${
          boardScope === 'global' && subLeader && subjectId
            ? `<div class="lbRow isSpaced">
                 <div class="lbRowLeft">
                   <span class="pill blue">${svgIcon('compass', false, 'ic-xs')}<span>当前科领航 · ${esc(subjectShort(subLeader.subjectId))}</span></span>
                   <b>${esc(subLeader.displayName)}</b>
                 </div>
                 <div class="lbRowRight">
                   <b class="lbTimeVal">${esc(fmtHoursMin(subLeader.subjectEffectiveSec))}</b>
                   <button type="button" class="miniBtn" data-lb-scope="subject">查看本科榜</button>
                 </div>
               </div>`
            : ''
        }

        <div class="lbSectionHead">
          <h3>${
            isSubjectView
              ? `${esc(curSubShort)} · 今日单科领航 Top 10`
              : isYesterdayView
                ? `昨日灯塔回顾（${esc(histData?.dayKey || '昨日')}）`
                : isWeeklyView
                  ? `近 7 日稳态专注榜 Top 15${histData?.startKey ? `（${esc(histData.startKey.slice(5))}~${esc(histData.endKey.slice(5))}）` : ''}`
                  : '今日有效专注 Top 15（全站总榜）'
          }</h3>
          <small class="muted">${
            isWeeklyView
              ? `近 7 日全站共学 ${((Number(histData?.pool?.totalEffectiveSec || 0)) / 3600).toFixed(1)}h · ${Number(histData?.pool?.participantsCount || 0)} 人参与，细水长流胜过突击熬夜`
              : isYesterdayView
                ? `昨日全站共学 ${((Number(histData?.pool?.totalEffectiveSec || 0)) / 3600).toFixed(1)}h · ${Number(histData?.pool?.participantsCount || 0)} 人参与`
                : '仅计真实专注与有效作答，切后台与挂机不计分，单日上限 14h'
          }</small>
        </div>
        ${
          activeRows.length
            ? `<div class="lbList lbScrollBox">${activeRows
                .map((row) =>
                  renderLeaderboardRowHtml(row, {
                    isSubjectTrack: isSubjectView,
                    isWeeklyTrack: isWeeklyView
                  })
                )
                .join('')}</div>`
            : refreshingBoard && (isYesterdayView || isWeeklyView)
              ? `<div class="motEmptyState"><p class="motEmptyTitle">正在加载历史榜单数据…</p></div>`
              : `<div class="motEmptyState">
                   <div class="motEmptyIcon">${svgIcon('lamp', false, 'ic-lg')}</div>
                   <p class="motEmptyTitle">${
                     isSubjectView
                       ? `「${esc(curSubShort)}」领航席位虚位以待`
                       : isYesterdayView
                         ? '昨日暂无公开上榜记录'
                         : isWeeklyView
                           ? '近 7 日暂无上榜记录'
                           : '自习室灯塔虚位以待'
                   }</p>
                   <p class="motEmptyDesc">${
                     isSubjectView
                       ? `今天还没有同学在「${esc(curSubShort)}」留下专注记录。完成刷题或番茄专注满 1 分钟即可率先成为本科领航员，解锁「示波器绿磷」皮肤。`
                       : isYesterdayView || isWeeklyView
                         ? '新周期刚刚开启，保持每天稳健复习，就能在 7 日稳态榜留下自己的足迹。'
                         : '开始一轮番茄专注或完成今日题库任务，成为今日第一位点亮全站灯塔的同学。'
                   }</p>
                   <button type="button" class="primary" id="motEmptyStartBtn">${svgIcon('play', false, 'ic-sm')}<span>立即回到自习室开始专注</span></button>
                 </div>`
        }
      `;
    } else if (activeTab === 'profile') {
      const isCustomMottoActive = prof.mottoMode === 'custom' && !prof.nicknameBanned;
      tabHtml = `
        <form id="motProfileForm" class="motPanel">
          <h3 class="motPanelTitle">榜单展示身份与灯塔宣言</h3>
          <p class="motPanelDesc">登上今日灯塔或专注榜单时，可随时切换安全匿名代号 / 合规自定义昵称，以及预设 / 自定义灯塔宣言，不泄露任何个人隐私。</p>

          <div class="motRuleCallout">
            ${svgIcon('shield', false, 'ic-sm')}
            <span>为维护安静纯粹的自习氛围，前端与服务端会实时拦截不文明用语、广告引流、微信号/QQ/网址、代考信息及冒充管理员词汇。</span>
          </div>

          ${
            prof.nicknameBanned
              ? `<div class="warn">当前设备因违规记录已被限制自定义昵称与宣言，已自动切换为安全匿名代号与精选预设宣言。</div>`
              : ''
          }

          <div class="motRadioGroup">
            <label class="motRadioCard">
              <input type="radio" name="display_mode" value="anon" ${prof.displayMode !== 'nickname' ? 'checked' : ''}>
              <span class="motRadioMeta">
                <strong>保持匿名代号</strong>
                <small>使用精选学术趣味代号，安心专注</small>
              </span>
            </label>
            <label class="motRadioCard">
              <input type="radio" name="display_mode" value="nickname" ${
                prof.displayMode === 'nickname' && !prof.nicknameBanned ? 'checked' : ''
              } ${prof.nicknameBanned ? 'disabled' : ''}>
              <span class="motRadioMeta">
                <strong>展示自定义昵称</strong>
                <small>今日剩余可修改 ${prof.remainingNicknameChanges ?? 2} 次</small>
              </span>
            </label>
          </div>

          <div class="motFormStack">
            <label class="motField">
              <span class="motFieldHead">
                <span class="motFieldLabel">安全匿名代号</span>
                <span class="motFieldMeta">匿名模式下在榜单展示</span>
              </span>
              <select name="anon_alias" id="motAnonSelect">
                ${PRESET_ANON_ALIASES.map(
                  (a) => `<option value="${esc(a)}" ${prof.anonAlias?.startsWith(a) ? 'selected' : ''}>${esc(a)}</option>`
                ).join('')}
              </select>
            </label>

            <label class="motField">
              <span class="motFieldHead">
                <span class="motFieldLabel">自定义昵称</span>
                <span class="motFieldMeta">2–12 字，仅中英文、数字或 ·_-</span>
              </span>
              <input type="text" name="nickname" id="motNickInput" maxlength="12" value="${esc(
                prof.nickname || ''
              )}" placeholder="例如：概率论稳赢、模电小能手" ${prof.nicknameBanned ? 'disabled' : ''}>
              <span id="motNickHint" class="motFieldHint">自动校验合规性并拦截联系方式与违规词</span>
            </label>
          </div>

          <h4 class="motFieldLabel" style="margin:6px 0 10px">灯塔宣言展示方式</h4>
          <div class="motRadioGroup">
            <label class="motRadioCard">
              <input type="radio" name="motto_mode" value="preset" ${!isCustomMottoActive ? 'checked' : ''}>
              <span class="motRadioMeta">
                <strong>使用精选预设宣言</strong>
                <small>从 10 条精选自习语录中挑选</small>
              </span>
            </label>
            <label class="motRadioCard">
              <input type="radio" name="motto_mode" value="custom" ${isCustomMottoActive ? 'checked' : ''} ${
                prof.nicknameBanned ? 'disabled' : ''
              }>
              <span class="motRadioMeta">
                <strong>展示自定义灯塔宣言</strong>
                <small>今日剩余可修改 ${prof.remainingMottoChanges ?? 3} 次</small>
              </span>
            </label>
          </div>

          <div class="motFormStack">
            <label class="motField">
              <span class="motFieldHead">
                <span class="motFieldLabel">精选预设宣言</span>
                <span class="motFieldMeta">预设模式下在榜首与战报卡展示</span>
              </span>
              <select name="motto_id" id="motMottoSelect">
                ${PRESET_MOTTOS.map(
                  (m) => `<option value="${esc(m.id)}" ${prof.mottoId === m.id ? 'selected' : ''}>${esc(m.text)}</option>`
                ).join('')}
              </select>
            </label>

            <label class="motField">
              <span class="motFieldHead">
                <span class="motFieldLabel">自定义灯塔宣言</span>
                <span class="motFieldMeta">2–24 字，支持中英文、数字与常用标点</span>
              </span>
              <input type="text" name="custom_motto" id="motCustomMottoInput" maxlength="24" value="${esc(
                prof.customMotto || ''
              )}" placeholder="例如：稳住节奏，期末高分上岸！" ${prof.nicknameBanned ? 'disabled' : ''}>
              <span id="motMottoHint" class="motFieldHint">自动校验合规性并拦截联系方式与违规词</span>
            </label>
          </div>

          <div class="motFormFoot">
            <button type="button" class="secondaryBtn" id="motGoWardrobeBtn">${svgIcon('palette', false, 'ic-sm')}<span>前往皮肤与称号衣柜</span></button>
            <button type="submit" class="primary" id="motSaveProfileBtn" ${busy ? 'disabled' : ''}>${
              busy ? '校验保存中…' : '保存展示设置'
            }</button>
          </div>
        </form>
      `;
    } else {
      const cooldownRem = getCheerCooldownRemainingSec();
      const totalCheersSent = Math.max(Number(prof.cheersSent || 0), Number(cos.localCheersSent || 0));
      tabHtml = `
        <div class="motPanel">
          <h3 class="motPanelTitle">同频自习微光 · 无声击掌鼓励</h3>
          <p class="motPanelDesc">
            纯预设鼓励、零自由文本干扰，向正在复习的同科或全站伙伴送出一束安静的加油微光（每 3 分钟可送一次）。累计送出 3 次即可解锁「自习室暖灯」称号。
          </p>
          ${
            cooldownRem > 0
              ? `<div class="cheerCooldownBanner" id="motCheerCooldownBanner">${svgIcon('sparkles', false, 'ic-xs')}<span id="motCheerCooldownText">微光正在传递中 · 还有 ${cooldownRem} 秒可再次送出鼓励</span></div>`
              : ''
          }
          <div class="cheerKindGrid">
            ${CHEER_KINDS.map(
              (ck) => `
              <button type="button" class="cheerKindBtn" data-send-cheer-kind="${esc(ck.id)}" ${cooldownRem > 0 ? 'disabled' : ''}>
                <span class="cheerKindHead">${cheerIconSvg(ck.id, 'ic-sm')}<span>${esc(ck.label)}</span></span>
                <span class="cheerKindDesc">${esc(ck.toast)}</span>
              </button>`
            ).join('')}
          </div>
          <div class="cheerStatsFoot">
            <span>累计送出微光：<b>${totalCheersSent}</b> 次</span>
            <span>当前范围：${subjectId ? esc(subjectShort(subjectId)) : '全站自习室'}</span>
          </div>
        </div>
      `;
    }

    dlg.innerHTML = `
      <div class="motDlgHead">
        <h2 class="motDlgTitle">
          <span class="motDlgTitleIcon">${svgIcon('crown', false, 'ic-sm')}</span>
          <span>自习灯塔与共学广场</span>
        </h2>
        <button type="button" class="iconBtn" id="motCloseBtn" aria-label="关闭">${svgIcon('close')}</button>
      </div>

      <div class="motNavRow">
        <div class="motSegTrack" role="tablist" aria-label="自习灯塔导航">
          <button type="button" role="tab" aria-selected="${activeTab === 'board'}" class="motSegBtn ${activeTab === 'board' ? 'isActive' : ''}" data-mot-tab="board">${svgIcon('trophy', false, 'ic-xs')}<span>今日灯塔榜</span></button>
          <button type="button" role="tab" aria-selected="${activeTab === 'profile'}" class="motSegBtn ${activeTab === 'profile' ? 'isActive' : ''}" data-mot-tab="profile">${svgIcon('badge', false, 'ic-xs')}<span>昵称与宣言</span></button>
          <button type="button" role="tab" aria-selected="${activeTab === 'cheer'}" class="motSegBtn ${activeTab === 'cheer' ? 'isActive' : ''}" data-mot-tab="cheer">${svgIcon('sparkles', false, 'ic-xs')}<span>同频送微光</span></button>
        </div>
        <button type="button" class="miniBtn motWardrobeLink" id="motHeaderWardrobeBtn">${svgIcon('palette', false, 'ic-xs')}<span>皮肤与称号衣柜</span>${svgIcon('next', false, 'ic-xs')}</button>
      </div>

      ${tabHtml}
    `;

    dlg.querySelector('#motCloseBtn')?.addEventListener('click', () => dlg.close());
    dlg.querySelector('#motEmptyStartBtn')?.addEventListener('click', () => dlg.close());
    dlg.querySelectorAll('[data-mot-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        activeTab = b.dataset.motTab;
        draw();
      });
    });

    dlg.querySelectorAll('[data-lb-scope]').forEach((b) => {
      b.addEventListener('click', () => {
        const nextScope = ['global', 'subject', 'yesterday', '7d'].includes(b.dataset.lbScope)
          ? b.dataset.lbScope
          : 'global';
        boardScope = nextScope;
        if (nextScope === 'subject' && selectedSubjectId) {
          const alreadyLoaded =
            currentSnap?.subjectTopList?.[0]?.subjectId === selectedSubjectId ||
            currentSnap?.subjectLeader?.subjectId === selectedSubjectId;
          draw();
          if (!alreadyLoaded) {
            syncAndRefreshBoard({ targetSubjectId: selectedSubjectId, silent: false });
          }
        } else if (nextScope === 'yesterday' || nextScope === '7d') {
          draw();
          if (!historyCache[nextScope]) {
            loadHistoryBoard(nextScope, { silent: false });
          }
        } else {
          draw();
        }
      });
    });

    dlg.querySelector('#lbSubjectSelect')?.addEventListener('change', (e) => {
      selectedSubjectId = e.target.value;
      syncAndRefreshBoard({ targetSubjectId: selectedSubjectId, silent: false });
    });

    dlg.querySelector('#lbRefreshNowBtn')?.addEventListener('click', () => {
      if (boardScope === 'yesterday' || boardScope === '7d') {
        loadHistoryBoard(boardScope, { silent: false });
      } else {
        syncAndRefreshBoard({ targetSubjectId: boardScope === 'subject' ? selectedSubjectId : subjectId, silent: false });
      }
    });

    const goWardrobe = () => {
      dlg.close();
      onOpenWardrobe?.();
    };
    dlg.querySelector('#motHeaderWardrobeBtn')?.addEventListener('click', goWardrobe);
    dlg.querySelector('#motGoWardrobeBtn')?.addEventListener('click', goWardrobe);

    // Live nickname compliance feedback
    const nickInp = dlg.querySelector('#motNickInput');
    const nickHint = dlg.querySelector('#motNickHint');
    nickInp?.addEventListener('input', () => {
      const val = nickInp.value.trim();
      nickHint.classList.remove('isOk', 'isErr');
      if (!val) {
        nickHint.textContent = '自动校验合规性并拦截联系方式与违规词';
        return;
      }
      const chk = validateNicknameLocal(val);
      if (chk.ok) {
        nickHint.textContent = `昵称合规：${chk.nickname}`;
        nickHint.classList.add('isOk');
      } else {
        nickHint.textContent = chk.error;
        nickHint.classList.add('isErr');
      }
    });

    // Live custom motto compliance feedback
    const mottoInp = dlg.querySelector('#motCustomMottoInput');
    const mottoHint = dlg.querySelector('#motMottoHint');
    mottoInp?.addEventListener('input', () => {
      const val = mottoInp.value.trim();
      mottoHint.classList.remove('isOk', 'isErr');
      if (!val) {
        mottoHint.textContent = '自动校验合规性并拦截联系方式与违规词';
        return;
      }
      const chk = validateMottoLocal(val);
      if (chk.ok) {
        mottoHint.textContent = `宣言合规：${chk.motto}`;
        mottoHint.classList.add('isOk');
      } else {
        mottoHint.textContent = chk.error;
        mottoHint.classList.add('isErr');
      }
    });

    dlg.querySelector('#motProfileForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (busy) return;
      const fd = new FormData(e.currentTarget);
      const displayMode = String(fd.get('display_mode') || 'anon');
      const anonAlias = String(fd.get('anon_alias') || '');
      const nickname = String(fd.get('nickname') || '').trim();
      const mottoMode = String(fd.get('motto_mode') || 'preset');
      const mottoId = String(fd.get('motto_id') || 'steady');
      const customMotto = String(fd.get('custom_motto') || '').trim();

      if (displayMode === 'nickname' || nickname) {
        const chk = validateNicknameLocal(nickname);
        if (!chk.ok) {
          if (nickHint) {
            nickHint.textContent = chk.error;
            nickHint.classList.remove('isOk');
            nickHint.classList.add('isErr');
          }
          onNotify?.(chk.error);
          return;
        }
      }

      if (mottoMode === 'custom' || customMotto) {
        const mChk = validateMottoLocal(customMotto);
        if (!mChk.ok) {
          if (mottoHint) {
            mottoHint.textContent = mChk.error;
            mottoHint.classList.remove('isOk');
            mottoHint.classList.add('isErr');
          }
          onNotify?.(mChk.error);
          return;
        }
      }

      busy = true;
      const saveBtn = dlg.querySelector('#motSaveProfileBtn');
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = '校验保存中…';
      }
      const res = await updateMotivationProfile(
        {
          display_mode: displayMode,
          anon_alias: anonAlias,
          nickname,
          motto_mode: mottoMode,
          motto_id: mottoId,
          custom_motto: customMotto
        },
        { subjectId: boardScope === 'subject' ? selectedSubjectId : subjectId }
      );
      busy = false;
      if (!res.ok) {
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.textContent = '保存展示设置';
        }
        const errMsg = res.error || '保存失败';
        const targetHint = errMsg.includes('宣言') ? dlg.querySelector('#motMottoHint') : dlg.querySelector('#motNickHint');
        if (targetHint) {
          targetHint.textContent = errMsg;
          targetHint.classList.remove('isOk');
          targetHint.classList.add('isErr');
        }
        onNotify?.(errMsg);
        return;
      }
      if (res.data) {
        currentSnap = res.data;
        onSnapshotUpdated?.(res.data);
      }
      onNotify?.(
        mottoMode === 'custom'
          ? '已保存展示设置与自定义灯塔宣言'
          : displayMode === 'nickname'
            ? '已保存并启用自定义昵称'
            : '已保存展示设置'
      );
      activeTab = 'board';
      draw();
    });

    dlg.querySelectorAll('[data-send-cheer-kind]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const kind = btn.dataset.sendCheerKind || 'spark';
        btn.disabled = true;
        const res = await sendStudyCheer({ subjectId, kind });
        if (!res.ok) {
          draw();
          onNotify?.(res.error || '发送失败');
          return;
        }
        onNotify?.('已向正在自习的伙伴送出一束加油微光');
        draw();
        startCheerCountdownTicker();
        fetchMotivationSnapshot({ subjectId: boardScope === 'subject' ? selectedSubjectId : subjectId }).then((r) => {
          if (r.ok && r.data && dlg.open) {
            currentSnap = r.data;
            onSnapshotUpdated?.(r.data);
            draw();
          }
        });
      });
    });

    dlg.querySelectorAll('[data-report-ref]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const ref = btn.dataset.reportRef;
        const name = btn.dataset.reportName || '';
        const motto = btn.dataset.reportMotto || '';
        const targetDesc = motto ? `昵称「${name}」/ 宣言「${motto}」` : `榜单昵称「${name}」`;
        const res = await reportLeaderboardNickname({
          publicRef: ref,
          reason: `用户举报${targetDesc}疑似违规`
        });
        onNotify?.(res.ok ? '已提交管理员核查，感谢维护自习室环境' : res.error || '举报失败');
        if (res.ok) btn.disabled = true;
      });
    });
  }

  function startCheerCountdownTicker() {
    if (cheerTimer) clearInterval(cheerTimer);
    if (getCheerCooldownRemainingSec() <= 0) return;
    cheerTimer = setInterval(() => {
      if (!dlg.open) {
        clearInterval(cheerTimer);
        cheerTimer = null;
        return;
      }
      const rem = getCheerCooldownRemainingSec();
      if (rem <= 0) {
        clearInterval(cheerTimer);
        cheerTimer = null;
        if (activeTab === 'cheer') draw();
        return;
      }
      const txtEl = dlg.querySelector('#motCheerCooldownText');
      if (txtEl) {
        txtEl.textContent = `微光正在传递中 · 还有 ${rem} 秒可再次送出鼓励`;
      }
    }, 1000);
  }

  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
  dlg.addEventListener('close', () => {
    if (cheerTimer) {
      clearInterval(cheerTimer);
      cheerTimer = null;
    }
    dlg.remove();
  });

  draw();
  startCheerCountdownTicker();
  document.body.append(dlg);
  dlg.showModal();

  // Flush any pending local study deltas & refresh live snapshot immediately on modal open
  syncAndRefreshBoard({
    targetSubjectId: boardScope === 'subject' ? selectedSubjectId : subjectId,
    silent: true
  });
}
