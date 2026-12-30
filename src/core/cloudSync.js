/**
 * Cloud Multi-Device Sync Engine (Scheme 1 + Scheme 2):
 *
 * 1. Long-term Cloud Sync Vault (Passphrase + End-to-End AES-256-GCM encryption + Auto-sync)
 *    - Passphrase format: FEH-XXXX-XXXX-XXXX (60-bit entropy, easy to read/type)
 *    - Server only receives SHA-256 vault_id and AES-GCM ciphertext (never sees plaintext progress or key)
 *    - Optimistic concurrency with automatic 409 conflict pull -> timestamp merge -> push
 *
 * 2. One-Time 6-Digit Relay Code + QR Code (10-min TTL, burn-after-read)
 *    - Fast one-shot transfer from PC <-> Phone without binding a permanent vault
 */
import { getApiBase, hasCloudApi } from './cloudApi.js';
import { safeGetItem, safeSetItem, safeRemoveItem, safeParseJson } from './dataMigration.js';
import { SUBJECTS } from '../subjects/registry.js';
import {
  buildTransferBundle,
  encodeProgressCode,
  decodeProgressCode,
  normalizeIncomingPayload,
  previewAndMergeBundle,
  commitMergedBundle
} from './storage.js';

export const CLOUD_SYNC_CONFIG_KEY = 'feh-cloud-sync-v1';
export const PBKDF2_ITERATIONS = 100_000;
const PASSPHRASE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const utf8Enc = new TextEncoder();
const utf8Dec = new TextDecoder();
const derivedSecretsCache = new Map();

function bytesToBase64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(s);
}

function base64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function sha256Bytes(str) {
  const buf = await crypto.subtle.digest('SHA-256', utf8Enc.encode(str));
  return new Uint8Array(buf);
}

async function sha256Hex(str) {
  const bytes = await sha256Bytes(str);
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function generateSyncPassphrase() {
  const arr = new Uint8Array(12);
  crypto.getRandomValues(arr);
  const chars = [...arr].map((b) => PASSPHRASE_ALPHABET[b % PASSPHRASE_ALPHABET.length]).join('');
  return `FEH-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
}

export function normalizeSyncPassphrase(raw) {
  const cleaned = String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (cleaned.length < 8) return '';
  if (cleaned.startsWith('FEH') && cleaned.length === 15) {
    const body = cleaned.slice(3);
    return `FEH-${body.slice(0, 4)}-${body.slice(4, 8)}-${body.slice(8, 12)}`;
  }
  return cleaned;
}

export function formatRelayCode(code) {
  const digits = String(code || '').replace(/\D/g, '').slice(0, 6);
  if (digits.length !== 6) return digits;
  return `${digits.slice(0, 3)} ${digits.slice(3)}`;
}

async function computeBundleDigest(bundle) {
  const { exportedAt: _ignored, ...stable } = bundle || {};
  return sha256Hex(JSON.stringify(stable));
}

export async function deriveVaultSecrets(passphrase) {
  const normalized = normalizeSyncPassphrase(passphrase);
  if (!normalized) throw new Error('同步口令至少需要 8 位字母或数字');
  const cached = derivedSecretsCache.get(normalized);
  if (cached) return cached;

  const vaultId = await sha256Hex(`feh-vault-id:v1:${normalized}`);
  const rawKey = await sha256Bytes(`feh-vault-key:v1:${normalized}`);
  const aesKey = await crypto.subtle.importKey('raw', rawKey, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);

  // Hardened v2 key derived via 100,000-iteration PBKDF2-HMAC-SHA256 (defends user-chosen passphrases)
  const baseKey = await crypto.subtle.importKey('raw', utf8Enc.encode(normalized), 'PBKDF2', false, ['deriveKey']);
  const salt = utf8Enc.encode(`feh-vault-pbkdf2:v2:${vaultId}`);
  const aesKeyV2 = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );

  const entry = { normalized, vaultId, aesKey, aesKeyV2 };
  if (derivedSecretsCache.size >= 16) {
    const oldest = derivedSecretsCache.keys().next().value;
    derivedSecretsCache.delete(oldest);
  }
  derivedSecretsCache.set(normalized, entry);
  return entry;
}

export async function encryptBundlePayload(bundle, passphrase) {
  const { aesKeyV2 } = await deriveVaultSecrets(passphrase);
  const compressedCode = await encodeProgressCode(bundle);
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const cipherBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKeyV2,
    utf8Enc.encode(compressedCode)
  );
  // Uses `ENC1.v2.<iv>.<cipher>` envelope so pre-existing Worker deployments (`/^ENC1\./`) accept it seamlessly
  return `ENC1.v2.${bytesToBase64(iv)}.${bytesToBase64(new Uint8Array(cipherBuf))}`;
}

export async function decryptBundlePayload(payload, passphrase) {
  const s = String(payload || '').trim();
  if (!s) throw new Error('云端同步数据为空');
  if (s.startsWith('FEZ.') || s.startsWith('FE1.')) {
    return decodeProgressCode(s);
  }
  if (!s.startsWith('ENC1.') && !s.startsWith('ENC2.')) {
    throw new Error('无法识别的云端同步数据格式');
  }
  const parts = s.split('.');
  const isV2 =
    (s.startsWith('ENC1.') && parts.length === 4 && parts[1] === 'v2') ||
    (s.startsWith('ENC2.') && parts.length === 3);
  const isLegacyV1 = s.startsWith('ENC1.') && parts.length === 3;
  if (!isV2 && !isLegacyV1) throw new Error('加密同步数据已损坏');

  const { aesKey, aesKeyV2 } = await deriveVaultSecrets(passphrase);
  try {
    const ivB64 = isV2 && s.startsWith('ENC1.') ? parts[2] : parts[1];
    const cipherB64 = isV2 && s.startsWith('ENC1.') ? parts[3] : parts[2];
    const iv = base64ToBytes(ivB64);
    const cipher = base64ToBytes(cipherB64);
    const plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      isV2 ? aesKeyV2 : aesKey,
      cipher
    );
    const plainCode = utf8Dec.decode(plainBuf);
    return decodeProgressCode(plainCode);
  } catch {
    throw new Error('解密失败：同步口令不匹配或云端数据已损坏');
  }
}

export function loadSyncConfig() {
  const raw = safeParseJson(safeGetItem(CLOUD_SYNC_CONFIG_KEY), null);
  if (!raw || typeof raw !== 'object' || !raw.passphrase) {
    return { enabled: false, passphrase: '', revision: 0, lastSyncAt: 0, lastError: null, lastDigest: '', dirty: false };
  }
  return {
    enabled: Boolean(raw.enabled),
    passphrase: String(raw.passphrase || ''),
    revision: Number(raw.revision || 0),
    lastSyncAt: Number(raw.lastSyncAt || 0),
    lastError: raw.lastError ? String(raw.lastError) : null,
    lastDigest: raw.lastDigest ? String(raw.lastDigest) : '',
    dirty: Boolean(raw.dirty)
  };
}

export function saveSyncConfig(cfg) {
  return safeSetItem(CLOUD_SYNC_CONFIG_KEY, {
    enabled: Boolean(cfg.enabled),
    passphrase: String(cfg.passphrase || ''),
    revision: Number(cfg.revision || 0),
    lastSyncAt: Number(cfg.lastSyncAt || 0),
    lastError: cfg.lastError ? String(cfg.lastError) : null,
    lastDigest: cfg.lastDigest ? String(cfg.lastDigest) : '',
    dirty: Boolean(cfg.dirty)
  });
}

export function clearSyncConfig() {
  return safeRemoveItem(CLOUD_SYNC_CONFIG_KEY);
}

export function isCloudSyncEnabled() {
  const cfg = loadSyncConfig();
  return Boolean(cfg.enabled && cfg.passphrase && hasCloudApi());
}

export function markCloudSyncDirty() {
  const cfg = loadSyncConfig();
  if (!cfg.enabled || !cfg.passphrase) return false;
  if (!cfg.dirty) {
    saveSyncConfig({ ...cfg, dirty: true });
  }
  return true;
}

export function getLocalBackupProgressSummary() {
  let answeredQuestions = 0;
  let joinedGroups = 0;
  try {
    for (const s of SUBJECTS) {
      const db = safeParseJson(safeGetItem(s.storageKey), null);
      if (db && db.stats && typeof db.stats === 'object') {
        for (const st of Object.values(db.stats)) {
          if (st && Number(st.tries || 0) > 0) answeredQuestions += 1;
        }
      }
    }
    const groups = safeParseJson(safeGetItem('feh-study-groups-v1'), null);
    if (Array.isArray(groups)) {
      joinedGroups = groups.filter((g) => g && g.roomId && g.memberToken).length;
    }
  } catch {
    // ignore
  }
  return {
    answeredQuestions,
    joinedGroups,
    hasMeaningfulProgress: answeredQuestions >= 3 || joinedGroups >= 1
  };
}

let storagePersistAttempted = false;
export async function requestPersistentStorage() {
  if (storagePersistAttempted) return false;
  storagePersistAttempted = true;
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.persist === 'function') {
      const persisted = await navigator.storage.persisted?.().catch(() => false);
      if (persisted) return true;
      return Boolean(await navigator.storage.persist());
    }
  } catch {
    // ignore unsupported environments
  }
  return false;
}

export function buildSyncShareUrl({ key = '', relay = '' } = {}) {
  const base =
    typeof location !== 'undefined' && location.origin && location.origin !== 'null'
      ? `${location.origin}${location.pathname}`
      : 'https://20268686.xyz/';
  if (relay) return `${base}#/sync?relay=${encodeURIComponent(String(relay).replace(/\D/g, ''))}`;
  if (key) return `${base}#/sync?key=${encodeURIComponent(normalizeSyncPassphrase(key))}`;
  return `${base}#/sync`;
}

async function syncApiPost(path, body, { keepalive = false, timeoutMs = 12_000 } = {}) {
  const base = getApiBase();
  if (!base) {
    return { ok: false, status: 0, error: '当前未配置云端同步服务地址' };
  }
  const controller = !keepalive && timeoutMs > 0 && typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetch(`${base}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      keepalive: Boolean(keepalive),
      signal: controller ? controller.signal : undefined
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, status: res.status, error: data.error || `同步请求失败（HTTP ${res.status}）`, data };
    }
    return { ok: true, status: res.status, data };
  } catch (err) {
    if (err?.name === 'AbortError') {
      return { ok: false, status: 0, timeout: true, error: '云端同步连接超时，稍后将自动重试' };
    }
    return { ok: false, status: 0, error: '无法连接云端同步服务（可能处于离线状态）' };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function mergeRemoteBundleIntoLocal(rawBundle) {
  const bundle = normalizeIncomingPayload(rawBundle, 'maogai');
  const { changes, mergedMap, mergedV3, eventsChanged } = previewAndMergeBundle(bundle);
  const changedSubjects = changes.filter((c) => c.changed);
  const hasDiff = changedSubjects.length > 0 || eventsChanged;
  if (!hasDiff) {
    return { ok: true, merged: false, changedSubjects: [], eventsChanged: false };
  }
  const commitRes = commitMergedBundle(bundle, mergedMap, mergedV3);
  if (!commitRes.ok) {
    return { ok: false, error: commitRes.error || '本地存储写入失败', merged: false };
  }
  return { ok: true, merged: true, changedSubjects, eventsChanged };
}

let inFlightSync = null;
const syncListeners = new Set();

export function getSyncStatusSnapshot() {
  const cfg = loadSyncConfig();
  return {
    hasCloudApi: hasCloudApi(),
    enabled: Boolean(cfg.enabled && cfg.passphrase),
    syncing: Boolean(inFlightSync),
    dirty: Boolean(cfg.dirty),
    revision: cfg.revision,
    lastSyncAt: cfg.lastSyncAt,
    lastError: cfg.lastError
  };
}

export function onSyncStateChange(fn) {
  if (typeof fn !== 'function') return () => {};
  syncListeners.add(fn);
  return () => syncListeners.delete(fn);
}

function emitSyncState(state) {
  for (const fn of syncListeners) {
    try {
      fn(state);
    } catch {
      // ignore listener errors
    }
  }
}

/**
 * Bidirectional encrypted cloud sync:
 * Conditional pull (using known_revision to skip unchanged ciphertext downloads) ->
 * decrypt & merge -> encrypt local -> push (with 409 conflict auto-retry).
 */
export async function syncVaultNow({ passphrase = null, silent = false, forcePull = false, keepalive = false } = {}) {
  if (inFlightSync) return inFlightSync;
  const run = (async () => {
    const cfg = loadSyncConfig();
    const activeKey = normalizeSyncPassphrase(passphrase || cfg.passphrase);
    if (!activeKey) {
      return { ok: false, error: '尚未设置同步口令' };
    }
    if (!hasCloudApi()) {
      return { ok: false, error: '当前未配置云端同步服务地址' };
    }
    emitSyncState({ syncing: true, silent });

    try {
      const { vaultId } = await deriveVaultSecrets(activeKey);
      const canSkipUnchanged = Boolean(
        !forcePull && cfg.enabled && cfg.passphrase === activeKey && cfg.revision > 0
      );
      const pullBody = canSkipUnchanged
        ? { vault_id: vaultId, known_revision: cfg.revision }
        : { vault_id: vaultId };

      const pullRes = await syncApiPost('/sync/vault/pull', pullBody, { keepalive });
      if (!pullRes.ok) {
        if (cfg.enabled && cfg.passphrase === activeKey) {
          saveSyncConfig({ ...cfg, lastError: pullRes.error });
        }
        emitSyncState({ syncing: false, ok: false, error: pullRes.error, silent });
        return { ok: false, error: pullRes.error };
      }

      let remoteRev = Number(pullRes.data?.revision || 0);
      const unchangedPull = Boolean(pullRes.data?.unchanged);
      let mergedFromRemote = false;
      let changedSubjects = [];

      if (pullRes.data?.exists && !unchangedPull && pullRes.data?.payload) {
        const remoteBundle = await decryptBundlePayload(pullRes.data.payload, activeKey);
        const mergeRes = mergeRemoteBundleIntoLocal(remoteBundle);
        if (!mergeRes.ok) {
          emitSyncState({ syncing: false, ok: false, error: mergeRes.error, silent });
          return { ok: false, error: mergeRes.error };
        }
        mergedFromRemote = mergeRes.merged;
        changedSubjects = mergeRes.changedSubjects || [];
      }

      const initialLocalBundle = buildTransferBundle(null);
      const initialDigest = await computeBundleDigest(initialLocalBundle);

      // Skip redundant cloud write if remote exists, nothing changed locally, and revision matches
      if (
        pullRes.data?.exists &&
        !mergedFromRemote &&
        cfg.enabled &&
        cfg.passphrase === activeKey &&
        cfg.lastDigest &&
        cfg.lastDigest === initialDigest &&
        cfg.revision === remoteRev
      ) {
        const now = Date.now();
        saveSyncConfig({
          enabled: true,
          passphrase: activeKey,
          revision: remoteRev,
          lastSyncAt: now,
          lastError: null,
          lastDigest: initialDigest,
          dirty: false
        });
        const result = {
          ok: true,
          passphrase: activeKey,
          revision: remoteRev,
          updatedAt: now,
          mergedFromRemote: false,
          changedSubjects: [],
          skippedPush: true,
          unchangedPull
        };
        emitSyncState({ syncing: false, ...result, dirty: false, silent });
        return result;
      }

      // Push merged local bundle back to cloud
      let pushRes = null;
      let finalDigest = initialDigest;
      for (let attempt = 0; attempt < 2; attempt++) {
        const localBundle = attempt === 0 ? initialLocalBundle : buildTransferBundle(null);
        finalDigest = attempt === 0 ? initialDigest : await computeBundleDigest(localBundle);
        const encrypted = await encryptBundlePayload(localBundle, activeKey);
        pushRes = await syncApiPost(
          '/sync/vault/push',
          {
            vault_id: vaultId,
            payload: encrypted,
            base_revision: remoteRev
          },
          { keepalive }
        );
        if (pushRes.ok) break;
        if (pushRes.status === 409 && pushRes.data?.conflict && pushRes.data?.payload) {
          remoteRev = Number(pushRes.data.revision || remoteRev);
          const conflictBundle = await decryptBundlePayload(pushRes.data.payload, activeKey);
          const retryMerge = mergeRemoteBundleIntoLocal(conflictBundle);
          if (!retryMerge.ok) {
            emitSyncState({ syncing: false, ok: false, error: retryMerge.error, silent });
            return { ok: false, error: retryMerge.error };
          }
          if (retryMerge.merged) mergedFromRemote = true;
          continue;
        }
        break;
      }

      if (!pushRes?.ok) {
        const err = pushRes?.error || '云端上传失败';
        if (cfg.enabled && cfg.passphrase === activeKey) {
          saveSyncConfig({ ...cfg, lastError: err, dirty: true });
        }
        emitSyncState({ syncing: false, ok: false, error: err, dirty: true, silent });
        return { ok: false, error: err };
      }

      const nextRev = Number(pushRes.data?.revision || remoteRev + 1);
      const now = Number(pushRes.data?.updated_at || Date.now());
      saveSyncConfig({
        enabled: true,
        passphrase: activeKey,
        revision: nextRev,
        lastSyncAt: now,
        lastError: null,
        lastDigest: finalDigest,
        dirty: false
      });
      const result = {
        ok: true,
        passphrase: activeKey,
        revision: nextRev,
        updatedAt: now,
        mergedFromRemote,
        changedSubjects,
        unchangedPull
      };
      emitSyncState({ syncing: false, ...result, dirty: false, silent });
      return result;
    } catch (err) {
      const msg = err?.message || '云同步异常';
      if (cfg.enabled && cfg.passphrase === activeKey) {
        saveSyncConfig({ ...cfg, lastError: msg });
      }
      emitSyncState({ syncing: false, ok: false, error: msg, silent });
      return { ok: false, error: msg };
    }
  })();

  inFlightSync = run;
  try {
    return await run;
  } finally {
    if (inFlightSync === run) inFlightSync = null;
  }
}

export async function bindSyncPassphrase(passphrase) {
  const normalized = normalizeSyncPassphrase(passphrase);
  if (!normalized) {
    return { ok: false, error: '同步口令至少需要 8 位字母或数字（例如 FEH-XXXX-XXXX-XXXX）' };
  }
  return syncVaultNow({ passphrase: normalized, silent: false });
}

export async function unbindSyncPassphrase({ deleteCloud = false } = {}) {
  const cfg = loadSyncConfig();
  if (deleteCloud && cfg.passphrase && hasCloudApi()) {
    try {
      const { vaultId } = await deriveVaultSecrets(cfg.passphrase);
      await syncApiPost('/sync/vault/delete', { vault_id: vaultId });
    } catch {
      // still clear local binding even if cloud delete fails
    }
  }
  clearSyncConfig();
  emitSyncState({ syncing: false, unbound: true });
  return { ok: true };
}

// ==================== Scheme 2: One-Time 6-Digit Relay ====================
export async function createQuickRelay({ scope = null, maxUses = 1 } = {}) {
  if (!hasCloudApi()) {
    return { ok: false, error: '当前未配置云端同步服务地址' };
  }
  try {
    const bundle = buildTransferBundle(scope);
    const compressed = await encodeProgressCode(bundle);
    const res = await syncApiPost('/sync/relay', { payload: compressed, max_uses: maxUses });
    if (!res.ok) return { ok: false, error: res.error };
    const code = String(res.data?.code || '');
    return {
      ok: true,
      code,
      formattedCode: formatRelayCode(code),
      expiresAt: Number(res.data?.expires_at || Date.now() + 600_000),
      ttlSec: Number(res.data?.ttl_sec || 600),
      shareUrl: buildSyncShareUrl({ relay: code })
    };
  } catch (err) {
    return { ok: false, error: err?.message || '生成同步短码失败' };
  }
}

export async function claimQuickRelay(rawCode) {
  if (!hasCloudApi()) {
    return { ok: false, error: '当前未配置云端同步服务地址' };
  }
  const code = String(rawCode || '').replace(/\D/g, '');
  if (code.length !== 6) {
    return { ok: false, error: '请输入完整的 6 位数字同步短码' };
  }
  const res = await syncApiPost('/sync/relay/claim', { code });
  if (!res.ok) return { ok: false, error: res.error };
  try {
    const bundle = await decodeProgressCode(res.data?.payload || '');
    return {
      ok: true,
      bundle,
      createdAt: Number(res.data?.created_at || 0),
      remainingUses: Number(res.data?.remaining_uses || 0)
    };
  } catch (err) {
    return { ok: false, error: err?.message || '同步数据解析失败' };
  }
}

// ==================== Background Auto-Sync Controller ====================
const IGNORED_SYNC_MUTATION_PREFIXES = [
  'feh-presence-',
  'feh-group-cache-',
  'feh-comments-cache-',
  'feh-comments-counts-',
  'feh-comments-v1:',
  'feh-wiki-draft-',
  'feh-read-font-size-',
  'feh-sync-nudge-',
  'feh-domain-notice-',
  'feh-offline-sync-meta-',
  'feh-motivation-reported-'
];

function isSyncRelevantStorageKey(key) {
  if (!key || key === CLOUD_SYNC_CONFIG_KEY) return false;
  for (const prefix of IGNORED_SYNC_MUTATION_PREFIXES) {
    if (key.startsWith(prefix)) return false;
  }
  return true;
}

export function startAutoCloudSync({ onRemoteMerged, debounceMs = 2500, minResumeGapMs = 8000 } = {}) {
  if (typeof window === 'undefined') return { triggerSoon: () => {}, syncNow: () => Promise.resolve(), stop: () => {} };
  let debounceTimer = null;
  let prebuildTimer = null;
  let lastAutoRun = 0;
  let pendingMutation = false;
  // Pre-encrypted keepalive payload prepared asynchronously so synchronous pagehide can fire immediately
  let preparedExitPush = null; // { bodyStr, baseRevision, digest, preparedAt }

  const prebuildExitSnapshot = async () => {
    if (!isCloudSyncEnabled() || inFlightSync) return;
    const cfg = loadSyncConfig();
    if (!cfg.enabled || !cfg.passphrase) return;
    try {
      const { vaultId } = await deriveVaultSecrets(cfg.passphrase);
      const bundle = buildTransferBundle(null);
      const digest = await computeBundleDigest(bundle);
      if (digest === cfg.lastDigest && !cfg.dirty) {
        preparedExitPush = null;
        return;
      }
      const encrypted = await encryptBundlePayload(bundle, cfg.passphrase);
      const bodyStr = JSON.stringify({
        vault_id: vaultId,
        payload: encrypted,
        base_revision: cfg.revision
      });
      // Browser fetch keepalive has a ~64 KB body cap; only cache for sync-on-exit when within budget
      if (bodyStr.length <= 60 * 1024) {
        preparedExitPush = { bodyStr, baseRevision: cfg.revision, digest, preparedAt: Date.now() };
      } else {
        preparedExitPush = null;
      }
    } catch {
      preparedExitPush = null;
    }
  };

  const runSilentSync = async ({ keepalive = false } = {}) => {
    if (!isCloudSyncEnabled()) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    clearTimeout(debounceTimer);
    debounceTimer = null;
    pendingMutation = false;
    preparedExitPush = null;
    lastAutoRun = Date.now();
    const res = await syncVaultNow({ silent: true, keepalive });
    if (res.ok && res.mergedFromRemote && typeof onRemoteMerged === 'function') {
      onRemoteMerged(res);
    }
  };

  const triggerSoon = () => {
    if (!isCloudSyncEnabled()) return;
    pendingMutation = true;
    markCloudSyncDirty();
    emitSyncState({ syncing: false, dirty: true, silent: true });

    clearTimeout(prebuildTimer);
    prebuildTimer = setTimeout(() => {
      prebuildExitSnapshot();
    }, 350);

    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      runSilentSync();
    }, debounceMs);
  };

  const flushOnExit = () => {
    if (!isCloudSyncEnabled()) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const cfg = loadSyncConfig();
    if (!pendingMutation && !cfg.dirty && !debounceTimer) return;

    clearTimeout(debounceTimer);
    debounceTimer = null;
    clearTimeout(prebuildTimer);
    prebuildTimer = null;

    const base = getApiBase();
    if (preparedExitPush && base && Date.now() - preparedExitPush.preparedAt < 60_000) {
      const snap = preparedExitPush;
      preparedExitPush = null;
      pendingMutation = false;
      try {
        fetch(`${base}/sync/vault/push`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: snap.bodyStr,
          keepalive: true
        }).catch(() => {});
        return;
      } catch {
        // Fall through to normal async keepalive sync
      }
    }

    runSilentSync({ keepalive: true });
  };

  const onStorageMutated = (ev) => {
    if (inFlightSync) return;
    const key = ev?.detail?.key || '';
    if (!isSyncRelevantStorageKey(key)) return;
    triggerSoon();
  };

  const onVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      flushOnExit();
      return;
    }
    if (document.visibilityState === 'visible') {
      const cfg = loadSyncConfig();
      if (cfg.dirty || pendingMutation || Date.now() - lastAutoRun > minResumeGapMs) {
        runSilentSync();
      }
    }
  };

  const onPageHide = () => {
    flushOnExit();
  };

  const onOnline = () => {
    if (isCloudSyncEnabled()) {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => runSilentSync(), 800);
    }
  };

  window.addEventListener('feh-storage-mutated', onStorageMutated);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('pagehide', onPageHide);
  window.addEventListener('online', onOnline);

  // Initial pull on startup (also drains any dirty mutations left from an abrupt close)
  const bootTimer = setTimeout(() => {
    if (isCloudSyncEnabled()) runSilentSync();
  }, 1000);

  return {
    triggerSoon,
    syncNow: () => runSilentSync(),
    stop() {
      clearTimeout(bootTimer);
      clearTimeout(debounceTimer);
      clearTimeout(prebuildTimer);
      window.removeEventListener('feh-storage-mutated', onStorageMutated);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('online', onOnline);
    }
  };
}
