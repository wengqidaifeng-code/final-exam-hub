/**
 * IndexedDB Local Mirror Backup & Self-Healing Recovery
 *
 * Defends against localStorage eviction (e.g., iOS Safari ITP, WebView quota resets,
 * or accidental storage corruption) by continuously mirroring core learning state into
 * IndexedDB and automatically healing missing/corrupted localStorage keys on boot.
 */
import { SUBJECTS } from '../subjects/registry.js';

export const IDB_BACKUP_DB_NAME = 'final-exam-hub-idb-mirror-v1';
export const IDB_BACKUP_STORE_NAME = 'kv';
const IDB_BACKUP_VERSION = 1;

const SUBJECT_STORAGE_KEYS = new Set(SUBJECTS.map((s) => s.storageKey));

const EXACT_MIRROR_KEYS = new Set([
  'feh-hub-meta-v1',
  'feh-user-profile-v1',
  'feh-last-college-v1',
  'feh-study-events-v3',
  'feh-daily-summaries-v3',
  'feh-planner-config-v3',
  'feh-daily-plan-v3',
  'feh-achievements-v3',
  'feh-discipline-v3',
  'feh-motivation-cosmetics-v1',
  'feh-coach-state-v5',
  'feh-study-groups-v1',
  'feh-study-groups-left-v1',
  'feh-comment-nickname',
  'feh-cloud-sync-v1',
  'feh-read-font-size-v1',
  'feh-active-session-v1',
  'feh-stashed-sessions-v1'
]);

const MIRROR_PREFIXES = [
  'feh-subject-',
  'feh-daily-plan-v3:',
  'feh-comments-v1:',
  'feh-wiki-draft-v1:'
];

const EXCLUDED_PREFIXES = [
  'feh-group-cache-',
  'feh-comments-cache-',
  'feh-comments-counts-',
  'feh-offline-sync-meta-',
  'feh-presence-',
  'feh-corrupted-backup-',
  'feh-sync-nudge-',
  'feh-motivation-reported-'
];

export function isMirrorWorthyKey(key) {
  if (!key || typeof key !== 'string') return false;
  for (const prefix of EXCLUDED_PREFIXES) {
    if (key.startsWith(prefix)) return false;
  }
  if (SUBJECT_STORAGE_KEYS.has(key) || EXACT_MIRROR_KEYS.has(key)) return true;
  for (const prefix of MIRROR_PREFIXES) {
    if (key.startsWith(prefix)) return true;
  }
  return false;
}

function getIdbFactory(override = null) {
  if (override) return override;
  try {
    return typeof globalThis !== 'undefined' ? globalThis.indexedDB || null : null;
  } catch {
    return null;
  }
}

function getStorage(override = null) {
  if (override) return override;
  try {
    return typeof globalThis !== 'undefined' ? globalThis.localStorage || null : null;
  } catch {
    return null;
  }
}

function openMirrorDb(idbFactory = null) {
  const factory = getIdbFactory(idbFactory);
  if (!factory || typeof factory.open !== 'function') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = factory.open(IDB_BACKUP_DB_NAME, IDB_BACKUP_VERSION);
      req.onupgradeneeded = () => {
        try {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_BACKUP_STORE_NAME)) {
            db.createObjectStore(IDB_BACKUP_STORE_NAME, { keyPath: 'key' });
          }
        } catch {
          // ignore upgrade errors
        }
      };
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function isPlainStringValueKey(key) {
  return key === 'feh-last-college-v1' || key === 'feh-comment-nickname' || key === 'feh-read-font-size-v1';
}

function isCorruptedJsonValue(key, raw) {
  if (raw == null || raw === '') return true;
  if (isPlainStringValueKey(key)) return false;
  try {
    JSON.parse(raw);
    return false;
  } catch {
    return true;
  }
}

export async function mirrorEntriesToIdb(entries = [], { idbFactory = null } = {}) {
  const valid = entries.filter((e) => e && isMirrorWorthyKey(e.key));
  if (!valid.length) return { ok: true, written: 0, deleted: 0 };

  const db = await openMirrorDb(idbFactory);
  if (!db) return { ok: false, written: 0, deleted: 0 };

  return new Promise((resolve) => {
    let written = 0;
    let deleted = 0;
    try {
      const tx = db.transaction(IDB_BACKUP_STORE_NAME, 'readwrite');
      const store = tx.objectStore(IDB_BACKUP_STORE_NAME);
      const now = Date.now();
      for (const item of valid) {
        if (item.removed || item.value == null) {
          store.delete(item.key);
          deleted += 1;
        } else {
          store.put({ key: item.key, value: String(item.value), updatedAt: now });
          written += 1;
        }
      }
      tx.oncomplete = () => {
        try {
          db.close();
        } catch {
          // ignore
        }
        resolve({ ok: true, written, deleted });
      };
      tx.onerror = () => {
        try {
          db.close();
        } catch {
          // ignore
        }
        resolve({ ok: false, written: 0, deleted: 0 });
      };
      tx.onabort = () => {
        try {
          db.close();
        } catch {
          // ignore
        }
        resolve({ ok: false, written: 0, deleted: 0 });
      };
    } catch {
      try {
        db.close();
      } catch {
        // ignore
      }
      resolve({ ok: false, written: 0, deleted: 0 });
    }
  });
}

export async function mirrorAllLocalStorageToIdb({ idbFactory = null, storage = null } = {}) {
  const ls = getStorage(storage);
  if (!ls) return { ok: false, written: 0, deleted: 0 };

  const entries = [];
  try {
    for (let i = 0; i < ls.length; i++) {
      const key = ls.key(i);
      if (!isMirrorWorthyKey(key)) continue;
      const value = ls.getItem(key);
      if (value != null && !isCorruptedJsonValue(key, value)) {
        entries.push({ key, value });
      }
    }
  } catch {
    return { ok: false, written: 0, deleted: 0 };
  }
  return mirrorEntriesToIdb(entries, { idbFactory });
}

export async function readAllIdbMirrorEntries({ idbFactory = null } = {}) {
  const db = await openMirrorDb(idbFactory);
  if (!db) return [];

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_BACKUP_STORE_NAME, 'readonly');
      const store = tx.objectStore(IDB_BACKUP_STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = Array.isArray(req.result) ? req.result : [];
        try {
          db.close();
        } catch {
          // ignore
        }
        resolve(list);
      };
      req.onerror = () => {
        try {
          db.close();
        } catch {
          // ignore
        }
        resolve([]);
      };
    } catch {
      try {
        db.close();
      } catch {
        // ignore
      }
      resolve([]);
    }
  });
}

/**
 * Restore any missing or corrupted core keys from the IndexedDB mirror into localStorage.
 * Never overwrites valid existing localStorage keys.
 */
export async function restoreFromIdbMirrorIfNeeded({ idbFactory = null, storage = null } = {}) {
  const ls = getStorage(storage);
  if (!ls) return { restored: false, count: 0, keys: [] };

  const records = await readAllIdbMirrorEntries({ idbFactory });
  if (!records.length) return { restored: false, count: 0, keys: [] };

  const restoredKeys = [];
  for (const rec of records) {
    if (!rec || !isMirrorWorthyKey(rec.key) || typeof rec.value !== 'string') continue;
    if (isCorruptedJsonValue(rec.key, rec.value)) continue;

    let current = null;
    try {
      current = ls.getItem(rec.key);
    } catch {
      current = null;
    }

    // Only heal missing or corrupted entries; preserve intact localStorage values
    if (current == null || current === '' || isCorruptedJsonValue(rec.key, current)) {
      try {
        ls.setItem(rec.key, rec.value);
        restoredKeys.push(rec.key);
      } catch {
        // Stop on quota exceeded
        break;
      }
    }
  }

  return {
    restored: restoredKeys.length > 0,
    count: restoredKeys.length,
    keys: restoredKeys
  };
}

/**
 * Start continuous background IndexedDB mirroring + startup self-healing recovery.
 */
export function startAutoIdbMirror({ onRestored = null, debounceMs = 400 } = {}) {
  if (typeof window === 'undefined') {
    return { flushNow: () => Promise.resolve(), stop: () => {} };
  }

  const pending = new Map(); // key -> { removed: boolean }
  let timer = null;
  let stopped = false;

  const flushNow = async () => {
    clearTimeout(timer);
    timer = null;
    if (pending.size === 0) return;
    const ls = getStorage();
    const batch = [];
    for (const [key, meta] of pending.entries()) {
      if (meta.removed) {
        batch.push({ key, removed: true });
      } else {
        const val = ls ? ls.getItem(key) : null;
        if (val == null) batch.push({ key, removed: true });
        else if (!isCorruptedJsonValue(key, val)) batch.push({ key, value: val });
      }
    }
    pending.clear();
    if (batch.length) {
      await mirrorEntriesToIdb(batch);
    }
  };

  const onStorageMutated = (ev) => {
    if (stopped) return;
    const key = ev?.detail?.key || '';
    if (!isMirrorWorthyKey(key)) return;
    pending.set(key, { removed: Boolean(ev?.detail?.removed) });
    clearTimeout(timer);
    timer = setTimeout(() => {
      flushNow();
    }, debounceMs);
  };

  const onExit = () => {
    if (pending.size > 0) flushNow();
  };

  const onVis = () => {
    if (document.visibilityState === 'hidden' && pending.size > 0) {
      flushNow();
    }
  };

  window.addEventListener('feh-storage-mutated', onStorageMutated);
  window.addEventListener('pagehide', onExit);
  document.addEventListener('visibilitychange', onVis);

  // Boot flow: first attempt self-healing recovery, then ensure full baseline mirror
  restoreFromIdbMirrorIfNeeded()
    .then((res) => {
      if (stopped) return;
      if (res.restored && typeof onRestored === 'function') {
        onRestored(res);
      }
      return mirrorAllLocalStorageToIdb();
    })
    .catch(() => {});

  return {
    flushNow,
    stop() {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener('feh-storage-mutated', onStorageMutated);
      window.removeEventListener('pagehide', onExit);
      document.removeEventListener('visibilitychange', onVis);
    }
  };
}
