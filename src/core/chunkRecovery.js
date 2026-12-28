/**
 * Stale-Deployment Dynamic Import & Chunk Load Recovery.
 *
 * When a static SPA deploys new hashed chunks (e.g. GitHub Pages replacing dist/assets/*),
 * already-open tabs or HTTP-cached index.html files may attempt to dynamically import a
 * deleted chunk hash (e.g. `Failed to fetch dynamically imported module: .../subjectApp-OLD.js`).
 *
 * This module:
 * 1. Detects browser/Vite chunk-load & CSS-preload errors across Chrome, Firefox, Safari & Edge.
 * 2. Performs a single guarded cache-busting reload (`?_v=<ts>#...`) that bypasses GitHub Pages'
 *    10-minute `Cache-Control: max-age=600` HTTP cache while preserving the current hash route.
 * 3. Cleans `_v` out of the address bar immediately on boot (`history.replaceState`).
 * 4. Enforces a cooldown in `sessionStorage` so genuine offline errors never cause reload loops.
 */

export const CHUNK_RELOAD_STORAGE_KEY = 'feh-chunk-reload-v1';
export const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

const CHUNK_ERROR_PATTERNS = [
  /failed to fetch dynamically imported module/i,
  /importing a module script failed/i,
  /error loading dynamically imported module/i,
  /unable to preload css/i,
  /loading (?:css )?chunk [\w-]+ failed/i,
  /chunkloaderror/i
];

export function isChunkLoadError(err) {
  if (!err) return false;
  const name = typeof err === 'object' ? String(err.name || '') : '';
  const msg = typeof err === 'string' ? err : String(err.message || err.reason?.message || err);
  const combined = `${name} ${msg}`;
  return CHUNK_ERROR_PATTERNS.some((re) => re.test(combined));
}

export function buildCacheBustUrl(href, now = Date.now()) {
  const url = new URL(String(href));
  url.searchParams.set('_v', String(now));
  return url.toString();
}

export function stripCacheBustParam(win = typeof window !== 'undefined' ? window : null) {
  if (!win?.location || !win?.history?.replaceState) return false;
  try {
    const url = new URL(win.location.href);
    if (!url.searchParams.has('_v')) return false;
    url.searchParams.delete('_v');
    const clean = `${url.pathname}${url.search}${url.hash}`;
    win.history.replaceState(win.history.state, '', clean);
    return true;
  } catch {
    return false;
  }
}

export function tryAutoReloadForChunkError(err, opts = {}) {
  if (!isChunkLoadError(err)) return false;
  const nav = opts.navigator ?? (typeof navigator !== 'undefined' ? navigator : null);
  if (nav && nav.onLine === false) return false;

  const storage = opts.sessionStorage ?? (typeof sessionStorage !== 'undefined' ? sessionStorage : null);
  const now = opts.now ?? Date.now();
  const cooldownMs = opts.cooldownMs ?? CHUNK_RELOAD_COOLDOWN_MS;

  try {
    const prev = Number(storage?.getItem(CHUNK_RELOAD_STORAGE_KEY) || 0);
    if (prev > 0 && now - prev < cooldownMs) {
      return false;
    }
    storage?.setItem(CHUNK_RELOAD_STORAGE_KEY, String(now));
  } catch {
    // Private browsing or blocked sessionStorage: do not risk an unbounded reload loop
    return false;
  }

  try {
    nav?.serviceWorker?.getRegistration?.()?.then((reg) => reg?.update?.()).catch(() => {});
  } catch {
    // ignore SW update check failures
  }

  const loc = opts.location ?? (typeof location !== 'undefined' ? location : null);
  const href = opts.href ?? loc?.href;
  const targetUrl = href ? buildCacheBustUrl(href, now) : null;

  if (typeof opts.reload === 'function') {
    opts.reload(targetUrl);
    return true;
  }
  if (targetUrl && typeof loc?.replace === 'function') {
    loc.replace(targetUrl);
    return true;
  }
  if (typeof loc?.reload === 'function') {
    loc.reload();
    return true;
  }
  return false;
}

export function forceFreshReload(opts = {}) {
  const storage = opts.sessionStorage ?? (typeof sessionStorage !== 'undefined' ? sessionStorage : null);
  try {
    storage?.removeItem(CHUNK_RELOAD_STORAGE_KEY);
  } catch {
    // ignore
  }
  const nav = opts.navigator ?? (typeof navigator !== 'undefined' ? navigator : null);
  try {
    nav?.serviceWorker?.getRegistration?.()?.then((reg) => reg?.update?.()).catch(() => {});
  } catch {
    // ignore
  }
  const loc = opts.location ?? (typeof location !== 'undefined' ? location : null);
  const href = opts.href ?? loc?.href;
  const targetUrl = href ? buildCacheBustUrl(href, opts.now ?? Date.now()) : null;
  if (typeof opts.reload === 'function') {
    opts.reload(targetUrl);
    return;
  }
  if (targetUrl && typeof loc?.replace === 'function') {
    loc.replace(targetUrl);
    return;
  }
  loc?.reload?.();
}

export async function loadLazyModule(importer, opts = {}) {
  try {
    return await importer();
  } catch (err) {
    if (tryAutoReloadForChunkError(err, opts)) {
      // Hold briefly while the browser navigates to the refreshed entry so callers do not flash error UI
      return new Promise(() => {});
    }
    throw err;
  }
}

export function installVitePreloadErrorHandler(
  win = typeof window !== 'undefined' ? window : null,
  opts = {}
) {
  if (!win?.addEventListener) return () => {};
  const handler = (ev) => {
    const err = ev?.payload || ev?.error || ev;
    if (tryAutoReloadForChunkError(err, opts)) {
      ev?.preventDefault?.();
    }
  };
  win.addEventListener('vite:preloadError', handler);
  return () => win.removeEventListener?.('vite:preloadError', handler);
}
