/**
 * Dual-Domain Migration Announcement & One-Click Data Transfer Core
 *
 * Keeps both the legacy GitHub Pages URL (`wengqidaifeng-code.github.io/final-exam-hub/`)
 * and the new Cloudflare custom domain (`20268686.xyz`) running side by side while
 * guiding students to notice the migration and transfer localStorage records losslessly.
 */
import { SUBJECTS } from '../subjects/registry.js';
import { safeGetItem, safeSetItem, safeParseJson } from './dataMigration.js';
import { loadUserProfile, hasUserProfile } from './userProfile.js';
import { hasCloudApi } from './cloudApi.js';
import {
  loadSyncConfig,
  syncVaultNow,
  createQuickRelay,
  normalizeSyncPassphrase
} from './cloudSync.js';

export const NEW_DOMAIN_HOST = '20268686.xyz';
export const NEW_DOMAIN_URL = 'https://20268686.xyz/';
export const LEGACY_DOMAIN_HOST = 'wengqidaifeng-code.github.io';
export const LEGACY_DOMAIN_URL = 'https://wengqidaifeng-code.github.io/final-exam-hub/';
export const DOMAIN_NOTICE_VERSION = '2026-12-29-domain-v1';

export const DOMAIN_MODAL_ACK_KEY = 'feh-domain-notice-modal-ack-v1';
export const DOMAIN_BANNER_STATE_KEY = 'feh-domain-notice-banner-v1';

export const SHARE_ANNOUNCEMENT_TEXT = [
  '📢 【期末自习室 · 域名升级公告】',
  `全新主域名已上线（国内直连更快更稳）：${NEW_DOMAIN_URL}`,
  `原旧地址仍保留可用：${LEGACY_DOMAIN_URL}`,
  '之前在旧地址刷过题或加过私密学习群的同学，打开旧地址点击「一键迁移记录到新域名」，即可把各科进度、错题本、考试计划和学习群（含群主身份）完整带到新站！'
].join('\n');

function extractPreviewModeOverride(loc) {
  if (!loc) return '';
  try {
    const searchParams = new URLSearchParams(String(loc.search || ''));
    const fromSearch = String(searchParams.get('notice_env') || '').trim().toLowerCase();
    if (fromSearch === 'legacy' || fromSearch === 'new') return fromSearch;

    const hash = String(loc.hash || '');
    const qIdx = hash.indexOf('?');
    if (qIdx >= 0) {
      const hashParams = new URLSearchParams(hash.slice(qIdx + 1));
      const fromHash = String(hashParams.get('notice_env') || '').trim().toLowerCase();
      if (fromHash === 'legacy' || fromHash === 'new') return fromHash;
    }
  } catch {
    // ignore malformed URLs
  }
  return '';
}

/**
 * Classify current origin into `'legacy' | 'new' | 'local' | 'other'`.
 * Supports `?notice_env=legacy|new` override for deterministic local QA & E2E checks.
 */
export function detectDomainMode(loc = typeof globalThis !== 'undefined' ? globalThis.location : null) {
  const override = extractPreviewModeOverride(loc);
  if (override) return override;

  const host = String(loc?.hostname || '').trim().toLowerCase();
  if (!host) return 'other';
  if (host === LEGACY_DOMAIN_HOST) return 'legacy';
  if (host === NEW_DOMAIN_HOST || host === `www.${NEW_DOMAIN_HOST}`) return 'new';
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1') return 'local';
  return 'other';
}

export function buildMigrationTargetUrl({ key = '', relay = '', from = 'legacy' } = {}) {
  const params = new URLSearchParams();
  const cleanRelay = String(relay || '').replace(/\D/g, '').slice(0, 6);
  const cleanKey = key ? normalizeSyncPassphrase(key) : '';

  if (cleanRelay.length === 6) {
    params.set('relay', cleanRelay);
  } else if (cleanKey) {
    params.set('key', cleanKey);
  }
  if (from) params.set('from', String(from));

  const qs = params.toString();
  if (!cleanRelay && !cleanKey) {
    return qs ? `${NEW_DOMAIN_URL}#/sync?${qs}` : NEW_DOMAIN_URL;
  }
  return `${NEW_DOMAIN_URL}#/sync?${qs}`;
}

function readAckState(key) {
  const parsed = safeParseJson(safeGetItem(key), null);
  return parsed && typeof parsed === 'object' ? parsed : {};
}

function writeAckState(key, patch) {
  const prev = readAckState(key);
  return safeSetItem(key, { ...prev, ...patch });
}

export function hasAckedNoticeModal(mode) {
  if (mode !== 'legacy' && mode !== 'new') return true;
  const st = readAckState(DOMAIN_MODAL_ACK_KEY);
  return st[mode] === DOMAIN_NOTICE_VERSION;
}

export function markNoticeModalAcked(mode) {
  if (mode !== 'legacy' && mode !== 'new') return false;
  return writeAckState(DOMAIN_MODAL_ACK_KEY, { [mode]: DOMAIN_NOTICE_VERSION });
}

export function getBannerDisplayState(mode) {
  if (mode !== 'legacy' && mode !== 'new') return 'hidden';
  const st = readAckState(DOMAIN_BANNER_STATE_KEY);
  if (mode === 'legacy') {
    return st.legacyCollapsed === DOMAIN_NOTICE_VERSION ? 'collapsed' : 'expanded';
  }
  return st.newDismissed === DOMAIN_NOTICE_VERSION ? 'hidden' : 'expanded';
}

export function setLegacyBannerCollapsed(collapsed) {
  return writeAckState(DOMAIN_BANNER_STATE_KEY, {
    legacyCollapsed: collapsed ? DOMAIN_NOTICE_VERSION : ''
  });
}

export function dismissNewDomainBanner() {
  return writeAckState(DOMAIN_BANNER_STATE_KEY, {
    newDismissed: DOMAIN_NOTICE_VERSION
  });
}

export function shouldAutoOpenNoticeModal({ mode, routeView = 'portal', hasIncomingSyncParam = false } = {}) {
  if (mode !== 'legacy' && mode !== 'new') return false;
  if (routeView === 'admin' || routeView === 'sync' || hasIncomingSyncParam) return false;
  return !hasAckedNoticeModal(mode);
}

export function shouldShowNoticeBanner({ mode, routeView = 'portal' } = {}) {
  if (mode !== 'legacy' && mode !== 'new') return false;
  if (routeView === 'admin') return false;
  return getBannerDisplayState(mode) !== 'hidden';
}

export function getLocalMigrationDataSummary() {
  let answeredQuestions = 0;
  let extraItems = 0;
  let joinedGroups = 0;
  let hasExamDates = false;
  let hasStudyEvents = false;
  let hasProfile = false;

  try {
    for (const s of SUBJECTS) {
      const db = safeParseJson(safeGetItem(s.storageKey), null);
      if (!db || typeof db !== 'object') continue;
      if (db.stats && typeof db.stats === 'object') {
        for (const st of Object.values(db.stats)) {
          if (st && Number(st.tries || 0) > 0) answeredQuestions += 1;
        }
      }
      if (Array.isArray(db.star) && db.star.length > 0) extraItems += db.star.length;
      if (db.notes && typeof db.notes === 'object') extraItems += Object.keys(db.notes).length;
      if (Array.isArray(db.history) && db.history.length > 0) extraItems += db.history.length;
    }

    const groups = safeParseJson(safeGetItem('feh-study-groups-v1'), null);
    if (Array.isArray(groups)) {
      joinedGroups = groups.filter((g) => g && g.roomId && g.memberToken).length;
    }

    const hubMeta = safeParseJson(safeGetItem('feh-hub-meta-v1'), null);
    if (hubMeta?.examDates && typeof hubMeta.examDates === 'object') {
      hasExamDates = Object.values(hubMeta.examDates).some((v) => Boolean(String(v || '').trim()));
    }

    const events = safeParseJson(safeGetItem('feh-study-events-v3'), null);
    if (Array.isArray(events) && events.length > 0) {
      hasStudyEvents = true;
    }

    hasProfile = hasUserProfile(loadUserProfile());
  } catch {
    // ignore storage read errors
  }

  const hasAnyData =
    answeredQuestions > 0 || extraItems > 0 || joinedGroups > 0 || hasExamDates || hasStudyEvents || hasProfile;

  const summaryParts = [];
  if (answeredQuestions > 0) summaryParts.push(`${answeredQuestions} 道刷题记录`);
  if (joinedGroups > 0) summaryParts.push(`${joinedGroups} 个私密学习群`);
  if (extraItems > 0 && answeredQuestions === 0) summaryParts.push(`${extraItems} 条收藏/笔记/模考记录`);
  if (hasProfile || hasExamDates) summaryParts.push('个人身份与考试日期');

  return {
    answeredQuestions,
    extraItems,
    joinedGroups,
    hasExamDates,
    hasStudyEvents,
    hasProfile,
    hasAnyData,
    summaryParts
  };
}

/**
 * Prepare a one-click migration package from the legacy GitHub Pages origin to 20268686.xyz.
 *
 * Strategy:
 * 1. If Cloud Auto-Sync is already bound: push latest local state to vault first, then return
 *    `https://20268686.xyz/#/sync?key=<passphrase>&from=legacy`.
 * 2. If there are no local records at all: return direct `https://20268686.xyz/` link.
 * 3. Otherwise pack all local records (subjects, plans, identity, study groups & owner tokens)
 *    into a 10-minute 6-digit relay (2 uses so switching browsers/apps is forgiving) and return
 *    `https://20268686.xyz/#/sync?relay=<code>&from=legacy`.
 * 4. If cloud API is unavailable/offline: return graceful fallback so UI guides offline code/JSON export.
 */
export async function prepareLegacyMigration({
  syncVaultFn = syncVaultNow,
  createRelayFn = createQuickRelay,
  loadConfigFn = loadSyncConfig,
  hasApiFn = hasCloudApi,
  getSummaryFn = getLocalMigrationDataSummary
} = {}) {
  const summary = getSummaryFn();
  const cfg = loadConfigFn();
  const apiReady = Boolean(hasApiFn());

  if (cfg?.enabled && cfg?.passphrase) {
    const cleanKey = normalizeSyncPassphrase(cfg.passphrase);
    const url = buildMigrationTargetUrl({ key: cleanKey, from: 'legacy' });
    if (!apiReady) {
      return {
        ok: false,
        fallbackOffline: true,
        method: 'vault',
        passphrase: cleanKey,
        url,
        summary,
        error: '当前未连接云端同步服务，可先离线导出备份，或记住口令后到新域名绑定'
      };
    }
    const syncRes = await syncVaultFn({ silent: false });
    if (!syncRes?.ok) {
      return {
        ok: false,
        fallbackOffline: true,
        method: 'vault',
        passphrase: cleanKey,
        url,
        summary,
        error: syncRes?.error || '推送最新记录到云端失败，请检查网络或改用离线备份'
      };
    }
    return {
      ok: true,
      method: 'vault',
      passphrase: cleanKey,
      revision: Number(syncRes.revision || cfg.revision || 1),
      url,
      summary
    };
  }

  if (!summary.hasAnyData) {
    return {
      ok: true,
      method: 'direct',
      url: NEW_DOMAIN_URL,
      summary
    };
  }

  if (!apiReady) {
    return {
      ok: false,
      fallbackOffline: true,
      method: 'offline',
      url: buildMigrationTargetUrl({ from: 'legacy' }),
      summary,
      error: '当前处于离线或未连接云端同步服务，请使用「进度码 / JSON 文件」离线迁移'
    };
  }

  const relayRes = await createRelayFn({ scope: null, maxUses: 2 });
  if (!relayRes?.ok || !relayRes?.code) {
    return {
      ok: false,
      fallbackOffline: true,
      method: 'relay',
      url: buildMigrationTargetUrl({ from: 'legacy' }),
      summary,
      error: relayRes?.error || '打包迁移短码失败，请改用「进度码 / JSON 文件」离线迁移'
    };
  }

  return {
    ok: true,
    method: 'relay',
    code: relayRes.code,
    formattedCode: relayRes.formattedCode || relayRes.code,
    expiresAt: relayRes.expiresAt || Date.now() + 600_000,
    ttlSec: relayRes.ttlSec || 600,
    url: buildMigrationTargetUrl({ relay: relayRes.code, from: 'legacy' }),
    summary
  };
}
