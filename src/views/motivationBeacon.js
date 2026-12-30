/**
 * Global Study Beacon Bar, Leaderboard & Compliance Modal, Per-Subject Leader Bar & Ambient Cheer Toast.
 *
 * Covers Mechanisms 1, 2, 3, and 4 in a calm, distraction-free UI:
 * - Compact global beacon strip showing current #1 verified learner, duration & collective pool progress
 * - Rich modal for Top 5 leaderboard, personal rank/gap, anon vs moderated custom nickname, preset mottos
 * - Per-subject micro-track leader bar on subject home
 * - Zero-text ambient cheer ("送微光") floating toast
 */
import { esc } from '../core/escape.js';
import { getSubjectMeta } from '../subjects/registry.js';
import { formatDurationCompact } from '../core/dateUtils.js';
import {
  PRESET_ANON_ALIASES,
  PRESET_MOTTOS,
  CHEER_KINDS,
  getTitleMeta,
  loadCosmeticsState,
  validateNicknameLocal
} from '../core/skinsAndTitles.js';
import {
  updateMotivationProfile,
  sendStudyCheer,
  reportLeaderboardNickname,
  fetchMotivationSnapshot
} from '../core/motivationApi.js';
import { svgIcon } from '../core/uiAssets.js';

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
 * Render the compact, unobtrusive Global Beacon Strip under the header.
 */
export function renderBeaconBar(
  hostEl,
  { snapshot = null, subjectId = '', routeView = '', onOpenModal, onOpenWardrobe, onSendCheer } = {}
) {
  if (!hostEl) return;
  if (routeView === 'admin' || (snapshot && snapshot.enabled === false)) {
    hostEl.hidden = true;
    hostEl.innerHTML = '';
    return;
  }

  const beacon = snapshot?.beacon || null;
  const pool = snapshot?.pool || null;
  const subLeader = subjectId ? snapshot?.subjectLeader || null : null;
  const me = snapshot?.me || null;
  const localCos = loadCosmeticsState();
  const activeTitle = getTitleMeta(localCos.equippedTitle);

  let leadHtml = '';
  if (beacon) {
    const bSub = subjectShort(beacon.subjectId);
    const bTitle = getTitleMeta(beacon.titleId);
    leadHtml = `
      <span class="beaconCrownBadge">👑 ${beacon.isSelf ? '你正领跑今日灯塔' : '今日自习灯塔'}</span>
      <span class="beaconLeaderName">${esc(beacon.displayName)}</span>
      ${bTitle && !beacon.isSelf ? `<span class="subtleTag">${esc(bTitle.icon)} ${esc(bTitle.name)}</span>` : ''}
      <span class="beaconTimeChip">${esc(fmtHoursMin(beacon.effectiveSec))}</span>
      ${bSub ? `<span class="beaconSubChip">· ${esc(bSub)}</span>` : ''}
    `;
  } else {
    leadHtml = `
      <span class="beaconCrownBadge">👑 今日自习灯塔</span>
      <span class="beaconLeaderName">虚位以待</span>
      <span class="beaconSubChip">开始有效专注即可点亮今日榜首，解锁「鎏金书斋」限定皮肤</span>
    `;
  }

  const poolPct = Math.max(0, Math.min(100, Number(pool?.pct) || 0));
  const poolHours = pool ? ((Number(pool.totalEffectiveSec) || 0) / 3600).toFixed(1) : '0.0';
  const targetHours = pool ? Math.max(1, Math.round((Number(pool.targetEffectiveSec) || 360000) / 3600)) : 100;

  hostEl.hidden = false;
  hostEl.innerHTML = `
    <div class="beaconStrip">
      <button type="button" class="beaconMainBtn" data-beacon-open="board" title="点击查看今日光荣榜、设置昵称/匿名与共学能量池">
        ${leadHtml}
      </button>
      <div class="beaconActions">
        ${
          subLeader && subjectId
            ? `<button type="button" class="beaconPoolPill" data-beacon-open="board" title="本科今日有效专注第一名">
                 🧭 本科领航：<b>${esc(subLeader.displayName)}</b> · ${esc(fmtHoursMin(subLeader.subjectEffectiveSec))}
               </button>`
            : ''
        }
        <button type="button" class="beaconPoolPill" data-beacon-open="board" title="全站共学能量池：当日贡献满15分钟即可共享里程碑奖励">
          <span>🌌 共学池 ${esc(poolHours)}/${targetHours}h</span>
          <span class="beaconPoolMiniBar"><i style="width:${poolPct}%"></i></span>
        </button>
        <button type="button" class="beaconCheerBtn" data-beacon-cheer="1" title="向正在学习的同学送出一束无打扰加油微光">
          ✨ 送微光
        </button>
        <button type="button" class="beaconPoolPill" data-beacon-wardrobe="1" title="更换限定皮肤与佩戴称号">
          🎨 ${activeTitle ? `${esc(activeTitle.icon)} 装扮` : '皮肤与称号'}${me?.isCrown ? ' · 👑' : ''}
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
 * Render subtle per-subject micro-track leader bar inside Subject Home.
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
      <div class="row" style="gap:8px">
        <span class="pill blue">🧭 ${esc(subjectName)} · 今日领航</span>
        ${
          subLeader
            ? `<span><b>${esc(subLeader.displayName)}</b> 已专注 <b>${esc(fmtHoursMin(subLeader.subjectEffectiveSec))}</b>${
                subLeader.isSelf ? '（就是你！已解锁单科领航荣誉）' : ''
              }</span>`
            : `<span class="muted">今日尚未产生本科领航员，专注刷题即可率先登顶并解锁「示波器绿磷」皮肤</span>`
        }
      </div>
      <div class="row" style="gap:6px">
        ${pool?.participantsCount ? `<small class="muted">今日全站 ${pool.participantsCount} 人同窗共学</small>` : ''}
        <button type="button" class="miniBtn" data-sub-cheer="1">✨ 同科送微光</button>
        <button type="button" class="miniBtn" data-sub-board="1">查看灯塔榜</button>
      </div>
    </div>
  `;
  containerEl.querySelector('[data-sub-cheer]')?.addEventListener('click', () => onSendCheer?.('spark'));
  containerEl.querySelector('[data-sub-board]')?.addEventListener('click', () => onOpenModal?.('board'));
}

/**
 * Show gentle 4.5s ambient cheer toast when receiving a peer's cheer via WebSocket.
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
    <span style="font-size:20px;line-height:1">${kindMeta.icon}</span>
    <div style="flex:1;min-width:0">
      <div style="font-weight:600;font-size:13px">${esc(evt.sender_name || '一位自习室同学')}${
        subName ? ` <small class="muted">· ${esc(subName)}</small>` : ''
      }</div>
      <div class="muted" style="font-size:12.5px">${esc(kindMeta.toast)}</div>
    </div>
    <button type="button" class="miniBtn" data-cheer-back="1" style="min-height:30px;padding:0 9px;font-size:12px">回敬👏</button>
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

  let activeTab = initialTab;
  let currentSnap = snapshot;
  let busy = false;

  function draw() {
    const cos = loadCosmeticsState();
    const me = currentSnap?.me || null;
    const prof = me?.profile || {
      displayMode: cos.displayMode,
      anonAlias: cos.anonAlias || PRESET_ANON_ALIASES[0],
      nickname: cos.nickname || '',
      displayName: cos.displayMode === 'nickname' && cos.nickname ? cos.nickname : cos.anonAlias || '匿名自习同学',
      mottoId: cos.mottoId || 'steady',
      nicknameBanned: false,
      remainingNicknameChanges: 2,
      crownCount: 0,
      cheersSent: cos.localCheersSent || 0
    };
    const beacon = currentSnap?.beacon || null;
    const topList = currentSnap?.topList || [];
    const pool = {
      totalEffectiveSec: Math.max(0, Number(currentSnap?.pool?.totalEffectiveSec) || 0),
      targetEffectiveSec: Math.max(3600, Number(currentSnap?.pool?.targetEffectiveSec) || 360000),
      totalConquered: Math.max(0, Number(currentSnap?.pool?.totalConquered) || 0),
      participantsCount: Math.max(0, Number(currentSnap?.pool?.participantsCount) || 0),
      pct: Math.max(0, Math.min(100, Number(currentSnap?.pool?.pct) || 0)),
      milestoneReached: Boolean(currentSnap?.pool?.milestoneReached)
    };
    const subLeader = currentSnap?.subjectLeader || null;

    let tabHtml = '';
    if (activeTab === 'board') {
      tabHtml = `
        <div class="crownSpotlightCard">
          <div class="between" style="flex-wrap:wrap;gap:8px;margin-bottom:8px">
            <span class="beaconCrownBadge">👑 今日全站学习时长最长 · 防挂机认证</span>
            ${
              beacon && !beacon.isAnon && !beacon.isSelf
                ? `<button type="button" class="miniBtn" data-report-ref="${esc(beacon.publicRef)}" data-report-name="${esc(
                    beacon.displayName
                  )}" style="min-height:28px;font-size:12px">🚩 举报违规昵称</button>`
                : ''
            }
          </div>
          ${
            beacon
              ? `<div class="between" style="flex-wrap:wrap;gap:12px">
                   <div>
                     <div class="row" style="gap:8px">
                       <h3 style="margin:0;font-size:21px">${esc(beacon.displayName)}</h3>
                       <span class="pill ${beacon.isAnon ? '' : 'blue'}">${beacon.isAnon ? '安全匿名' : '认证昵称'}</span>
                       ${
                         getTitleMeta(beacon.titleId)
                           ? `<span class="pill gold">${esc(getTitleMeta(beacon.titleId).icon)} ${esc(
                               getTitleMeta(beacon.titleId).name
                             )}</span>`
                           : ''
                       }
                     </div>
                     <p class="muted" style="margin:6px 0 0;font-size:13.5px">
                       ${beacon.mottoText ? `“${esc(beacon.mottoText)}”` : '正在沉心复习中'}
                       ${beacon.subjectId ? ` · 主攻 ${esc(subjectShort(beacon.subjectId))}` : ''}
                     </p>
                   </div>
                   <div style="text-align:right">
                     <div style="font-size:26px;font-weight:800;color:var(--brand);line-height:1.1">${esc(
                       fmtHoursMin(beacon.effectiveSec)
                     )}</div>
                     <small class="muted">有效作答 ${beacon.answeredCount} 题 · 攻克错题 ${beacon.conqueredCount} 道</small>
                   </div>
                 </div>`
              : `<p class="muted" style="margin:4px 0 0">今日尚未有人上榜！开启番茄钟或刷题累计真实有效时长，即可成为今日第一位全站自习灯塔，解锁「鎏金书斋」皮肤与王冠称号。</p>`
          }
        </div>

        <div class="poolProgressCard">
          <div class="between" style="flex-wrap:wrap;gap:6px">
            <b>🌌 全站共学能量池（机制 3 · 协作解锁）</b>
            <span class="pill ${pool.milestoneReached ? 'ok' : 'blue'}">${
              pool.milestoneReached ? '✓ 今日目标已达成！' : `已完成 ${pool.pct}%`
            }</span>
          </div>
          <div class="poolTrack"><div class="poolFill" style="width:${pool.pct}%"></div></div>
          <div class="between muted" style="font-size:12.5px;flex-wrap:wrap;gap:6px">
            <span>全站已共同专注 <b>${(pool.totalEffectiveSec / 3600).toFixed(1)}</b> / ${Math.round(
        pool.targetEffectiveSec / 3600
      )} 小时 · 消灭错题 <b>${pool.totalConquered}</b> 道（${pool.participantsCount} 人参与）</span>
            <span>当日贡献 ≥ 15 分钟即可共享「极光星台」共学解锁资格</span>
          </div>
        </div>

        ${
          me
            ? `<div class="lbRow isSelf" style="margin-bottom:12px">
                 <div>
                   <b>我的今日状态：${esc(prof.displayName)}</b>
                   <div class="muted" style="font-size:12.5px">${
                     me.rank
                       ? me.isCrown
                         ? '👑 你正是当前全站第 1 名！已自动解锁「鎏金书斋」皮肤与灯塔称号'
                         : `当前全站第 ${me.rank} / ${me.totalRanked} 名 · 距上一名仅差 ${esc(
                             formatDurationCompact(me.gapToPrevSec)
                           )}`
                       : '今日有效专注满 1 分钟即可登上榜单'
                   }</div>
                 </div>
                 <div style="text-align:right">
                   <b style="color:var(--brand)">${esc(fmtHoursMin(me.effectiveSec))}</b>
                   <div><small class="muted">${me.answeredCount} 题</small></div>
                 </div>
               </div>`
            : ''
        }

        ${
          subLeader
            ? `<div class="lbRow" style="margin-bottom:12px">
                 <div>
                   <span class="pill blue">🧭 本科今日领航 · ${esc(subjectShort(subLeader.subjectId))}</span>
                   <b style="margin-left:6px">${esc(subLeader.displayName)}</b>
                 </div>
                 <div class="row" style="gap:8px">
                   <b>${esc(fmtHoursMin(subLeader.subjectEffectiveSec))}</b>
                   ${
                     !subLeader.isAnon && !subLeader.isSelf && subLeader.publicRef
                       ? `<button type="button" class="miniBtn" data-report-ref="${esc(subLeader.publicRef)}" data-report-name="${esc(
                           subLeader.displayName
                         )}" title="举报违规昵称" style="min-height:28px;padding:0 8px">🚩</button>`
                       : ''
                   }
                 </div>
               </div>`
            : ''
        }

        <div class="between" style="margin:10px 0 8px">
          <h3 style="margin:0;font-size:16px">今日有效专注 Top 5</h3>
          <small class="muted">仅计真实专注与刷题，切后台/休眠/挂机不计分，单日上限 14h</small>
        </div>
        <div class="lbList">
          ${
            topList.length
              ? topList
                  .map(
                    (row) => `
                  <div class="lbRow ${row.rank === 1 ? 'isTop1' : ''} ${row.isSelf ? 'isSelf' : ''}">
                    <div class="row" style="gap:10px;min-width:0">
                      <span class="lbRankNum">${row.rank === 1 ? '👑' : row.rank}</span>
                      <div style="min-width:0">
                        <div class="row" style="gap:6px">
                          <b>${esc(row.displayName)}</b>
                          ${row.isSelf ? '<span class="pill ok">我</span>' : ''}
                          ${row.isActiveNow ? '<span class="liveDot ready" title="正在自习中"></span>' : ''}
                        </div>
                        <small class="muted">${row.subjectId ? esc(subjectShort(row.subjectId)) : '综合复习'}${
                          row.mottoText ? ` · ${esc(row.mottoText)}` : ''
                        }</small>
                      </div>
                    </div>
                    <div class="row" style="gap:8px">
                      <div style="text-align:right">
                        <b style="color:var(--brand)">${esc(fmtHoursMin(row.effectiveSec))}</b>
                        <div><small class="muted">${row.answeredCount} 题</small></div>
                      </div>
                      ${
                        !row.isAnon && !row.isSelf
                          ? `<button type="button" class="miniBtn" data-report-ref="${esc(row.publicRef)}" data-report-name="${esc(
                              row.displayName
                            )}" title="举报违规昵称" style="min-height:28px;padding:0 8px">🚩</button>`
                          : ''
                      }
                    </div>
                  </div>`
                  )
                  .join('')
              : '<p class="muted" style="text-align:center;padding:18px 0">今日榜单正在等待第一位专注学习的同学…</p>'
          }
        </div>
      `;
    } else if (activeTab === 'profile') {
      tabHtml = `
        <form id="motProfileForm" class="dayDetailPanel" style="margin:0">
          <h3 style="margin:0 0 6px">榜单展示方式（匿名 / 合规自定义昵称）</h3>
          <p class="muted" style="margin:0 0 12px;font-size:13.5px">
            成为今日灯塔或登上榜单时，你可自由选择保持安全匿名代号，或展示自定义昵称。
            <b>严禁脏话辱骂、广告引流、微信号/QQ/网址、代考作弊或冒充官方/管理员词汇</b>，系统会在前端与服务端双重实时拦截。
          </p>

          ${
            prof.nicknameBanned
              ? `<div class="warn" style="margin-bottom:12px">当前设备因违规昵称已被管理员限制自定义昵称，已自动切换为安全匿名代号展示。</div>`
              : ''
          }

          <div class="row" style="gap:10px;margin-bottom:12px">
            <label class="cramCheck" style="flex:1">
              <input type="radio" name="display_mode" value="anon" ${prof.displayMode !== 'nickname' ? 'checked' : ''}>
              <span><b>保持匿名代号</b>（隐私安全）</span>
            </label>
            <label class="cramCheck" style="flex:1">
              <input type="radio" name="display_mode" value="nickname" ${
                prof.displayMode === 'nickname' && !prof.nicknameBanned ? 'checked' : ''
              } ${prof.nicknameBanned ? 'disabled' : ''}>
              <span><b>展示自定义昵称</b>（每日限改 2 次）</span>
            </label>
          </div>

          <label class="dialogField" style="margin-bottom:12px">
            <span>安全匿名代号（匿名模式下显示）</span>
            <select name="anon_alias" id="motAnonSelect">
              ${PRESET_ANON_ALIASES.map(
                (a) => `<option value="${esc(a)}" ${prof.anonAlias?.startsWith(a) ? 'selected' : ''}>${esc(a)}</option>`
              ).join('')}
            </select>
          </label>

          <label class="dialogField" style="margin-bottom:12px">
            <span>自定义昵称（2–12 字，仅中英文/数字/·_-，今日剩余修改 ${prof.remainingNicknameChanges ?? 2} 次）</span>
            <input type="text" name="nickname" id="motNickInput" maxlength="12" value="${esc(
              prof.nickname || ''
            )}" placeholder="如：概率论稳赢、模电小能手" ${prof.nicknameBanned ? 'disabled' : ''}>
            <small id="motNickHint" class="muted" style="margin-top:4px;display:block">支持中文、英文字母、数字；自动拦截违规词与联系方式</small>
          </label>

          <label class="dialogField" style="margin-bottom:14px">
            <span>灯塔宣言（从精选学习语录中选择，登上榜首时展示）</span>
            <select name="motto_id" id="motMottoSelect">
              ${PRESET_MOTTOS.map(
                (m) => `<option value="${esc(m.id)}" ${prof.mottoId === m.id ? 'selected' : ''}>${esc(m.text)}</option>`
              ).join('')}
            </select>
          </label>

          <div class="between" style="flex-wrap:wrap;gap:8px">
            <button type="button" class="secondaryBtn" id="motGoWardrobeBtn">🎨 前往皮肤与称号衣柜</button>
            <button type="submit" class="primary" id="motSaveProfileBtn" ${busy ? 'disabled' : ''}>${
              busy ? '校验保存中…' : '保存展示设置'
            }</button>
          </div>
        </form>
      `;
    } else {
      tabHtml = `
        <div class="dayDetailPanel" style="margin:0">
          <h3 style="margin:0 0 6px">✨ 同频自习微光 · 无声击掌加油</h3>
          <p class="muted" style="margin:0 0 12px;font-size:13.5px">
            纯预设鼓励、零自由文本打扰，向正在刷题的同科或全站伙伴送出一束安静的加油微光（每 3 分钟可送一次）。累计送出 3 次即可解锁「自习室暖灯」称号！
          </p>
          <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px">
            ${CHEER_KINDS.map(
              (ck) => `
              <button type="button" class="secondaryBtn" data-send-cheer-kind="${esc(
                ck.id
              )}" style="flex-direction:column;align-items:flex-start;padding:12px 14px;min-height:72px;text-align:left">
                <b>${ck.icon} ${esc(ck.label)}</b>
                <small class="muted" style="white-space:normal">${esc(ck.toast)}</small>
              </button>`
            ).join('')}
          </div>
          <div class="between muted" style="margin-top:12px;font-size:13px">
            <span>累计送出微光：<b>${prof.cheersSent || 0}</b> 次</span>
            <span>当前范围：${subjectId ? esc(subjectShort(subjectId)) : '全站自习室'}</span>
          </div>
        </div>
      `;
    }

    dlg.innerHTML = `
      <div class="between" style="margin-bottom:12px;flex-wrap:wrap;gap:8px">
        <div class="row" style="gap:8px">
          <h2 style="margin:0;font-size:20px">👑 全站自习灯塔 & 共学激励</h2>
        </div>
        <button type="button" class="iconBtn" id="motCloseBtn" aria-label="关闭">${svgIcon('close')}</button>
      </div>

      <div class="row" style="gap:8px;margin-bottom:14px;flex-wrap:wrap">
        <button type="button" class="miniBtn ${activeTab === 'board' ? 'primary' : ''}" data-mot-tab="board">🏆 今日灯塔榜</button>
        <button type="button" class="miniBtn ${activeTab === 'profile' ? 'primary' : ''}" data-mot-tab="profile">🪪 匿名与昵称设置</button>
        <button type="button" class="miniBtn ${activeTab === 'cheer' ? 'primary' : ''}" data-mot-tab="cheer">✨ 同频送微光</button>
        <button type="button" class="miniBtn" id="motHeaderWardrobeBtn" style="margin-left:auto">🎨 皮肤与称号衣柜 →</button>
      </div>

      ${tabHtml}
    `;

    dlg.querySelector('#motCloseBtn')?.addEventListener('click', () => dlg.close());
    dlg.querySelectorAll('[data-mot-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        activeTab = b.dataset.motTab;
        draw();
      });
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
      if (!val) {
        nickHint.textContent = '支持中文、英文字母、数字；自动拦截违规词与联系方式';
        nickHint.style.color = '';
        return;
      }
      const chk = validateNicknameLocal(val);
      if (chk.ok) {
        nickHint.textContent = `✓ 昵称合规：${chk.nickname}`;
        nickHint.style.color = 'var(--ok)';
      } else {
        nickHint.textContent = `✗ ${chk.error}`;
        nickHint.style.color = 'var(--bad)';
      }
    });

    dlg.querySelector('#motProfileForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (busy) return;
      const fd = new FormData(e.currentTarget);
      const displayMode = String(fd.get('display_mode') || 'anon');
      const anonAlias = String(fd.get('anon_alias') || '');
      const nickname = String(fd.get('nickname') || '').trim();
      const mottoId = String(fd.get('motto_id') || 'steady');

      if (displayMode === 'nickname') {
        const chk = validateNicknameLocal(nickname);
        if (!chk.ok) {
          onNotify?.(chk.error);
          return;
        }
      } else if (nickname) {
        const chk = validateNicknameLocal(nickname);
        if (!chk.ok) {
          onNotify?.(chk.error);
          return;
        }
      }

      busy = true;
      const saveBtn = dlg.querySelector('#motSaveProfileBtn');
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = '校验保存中…';
      }
      const res = await updateMotivationProfile({
        display_mode: displayMode,
        anon_alias: anonAlias,
        nickname,
        motto_id: mottoId
      });
      busy = false;
      if (!res.ok) {
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.textContent = '保存展示设置';
        }
        const hintEl = dlg.querySelector('#motNickHint');
        if (hintEl) {
          hintEl.textContent = `✗ ${res.error || '保存失败'}`;
          hintEl.style.color = 'var(--bad)';
        }
        onNotify?.(res.error || '保存失败');
        return;
      }
      if (res.data) {
        currentSnap = res.data;
        onSnapshotUpdated?.(res.data);
      }
      onNotify?.(displayMode === 'nickname' ? '✓ 已保存并启用自定义昵称' : '✓ 已保存匿名展示设置');
      activeTab = 'board';
      draw();
    });

    dlg.querySelectorAll('[data-send-cheer-kind]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const kind = btn.dataset.sendCheerKind || 'spark';
        btn.disabled = true;
        const res = await sendStudyCheer({ subjectId, kind });
        btn.disabled = false;
        if (!res.ok) {
          onNotify?.(res.error || '发送失败');
          return;
        }
        onNotify?.('✨ 已向正在自习的伙伴送出一束加油微光！');
        fetchMotivationSnapshot({ subjectId }).then((r) => {
          if (r.ok && r.data) {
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
        const res = await reportLeaderboardNickname({
          publicRef: ref,
          reason: `用户举报榜单昵称「${name}」疑似违规`
        });
        onNotify?.(res.ok ? '✓ 已提交管理员核查，感谢维护自习室环境' : res.error || '举报失败');
        if (res.ok) btn.disabled = true;
      });
    });
  }

  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
  dlg.addEventListener('close', () => dlg.remove());

  draw();
  document.body.append(dlg);
  dlg.showModal();

  // Refresh live snapshot in background when opening modal
  fetchMotivationSnapshot({ subjectId }).then((r) => {
    if (r.ok && r.data && dlg.open) {
      currentSnap = r.data;
      onSnapshotUpdated?.(r.data);
      draw();
    }
  });
}
