/**
 * Direct Native Client Download Proxy for Final Exam Hub
 *
 * Allows students to download Windows (.exe), macOS (.dmg), and Android (.apk)
 * installers directly through our own domain (api.20268686.xyz) with Cloudflare
 * edge streaming, avoiding slow/blocked GitHub Releases access in campus networks.
 */

const GITHUB_REPO = 'wengqidaifeng-code/final-exam-hub';
const RELEASES_PAGE = `https://github.com/${GITHUB_REPO}/releases`;
const RELEASE_CACHE_TTL_MS = 10 * 60 * 1000;
const RELEASE_STALE_MAX_MS = 24 * 60 * 60 * 1000;
const FORCE_REFRESH_COOLDOWN_MS = 30 * 1000;
const EDGE_CACHE_KEY_PREFIX = 'https://cache.20268686.xyz/_internal/github-release-latest-v2';
const UPSTREAM_FETCH_TIMEOUT_MS = 15000;

let releaseCache = { fetchedAt: 0, data: null };
let lastForceRefreshAt = 0;

export function pickPlatformAssets(assets = []) {
  const list = Array.isArray(assets) ? assets : [];
  const pick = (patterns) => {
    for (const re of patterns) {
      const hit = list.find((a) => typeof a?.name === 'string' && re.test(a.name) && a?.browser_download_url);
      if (hit) return hit;
    }
    return null;
  };

  return {
    windows: pick([/x64.*setup\.exe$/i, /setup\.exe$/i, /\.exe$/i, /\.msi$/i]),
    macos: pick([/universal.*\.dmg$/i, /(aarch64|arm64).*\.dmg$/i, /\.dmg$/i]),
    android: pick([/\.apk$/i])
  };
}

function sanitizeFilename(name) {
  return String(name || 'Final-Exam-Hub-installer')
    .replace(/[^\w.\-\u4e00-\u9fa5]/g, '_')
    .slice(0, 120);
}

function isUsableRelease(data) {
  return Boolean(data && typeof data === 'object' && data.assets && typeof data.assets === 'object');
}

async function fetchWithTimeout(input, init = {}, timeoutMs = UPSTREAM_FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function readEdgeCachedRelease() {
  try {
    const cache = typeof caches !== 'undefined' ? caches.default : null;
    if (!cache) return null;
    const hit = await cache.match(EDGE_CACHE_KEY_PREFIX);
    if (!hit) return null;
    const payload = await hit.json();
    if (!payload || !isUsableRelease(payload.data)) return null;
    return { fetchedAt: Number(payload.fetchedAt || 0), data: payload.data };
  } catch {
    return null;
  }
}

async function writeEdgeCachedRelease(data, fetchedAt) {
  try {
    const cache = typeof caches !== 'undefined' ? caches.default : null;
    if (!cache) return;
    const resp = new Response(JSON.stringify({ fetchedAt, data }), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': `public, max-age=${Math.floor(RELEASE_STALE_MAX_MS / 1000)}`
      }
    });
    await cache.put(EDGE_CACHE_KEY_PREFIX, resp);
  } catch {
    // ignore edge cache errors in non-Workers test environments
  }
}

/**
 * Parse asset download URLs from GitHub's non-API `expanded_assets` HTML fragment.
 * This endpoint is not subject to the 60 req/hr unauthenticated GitHub REST API rate limit.
 */
export function parseExpandedAssetsHtml(html, repo = GITHUB_REPO) {
  if (typeof html !== 'string' || !html) return [];
  const escapedRepo = repo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`href="(/${escapedRepo}/releases/download/[^"]+)"`, 'gi');
  const seen = new Set();
  const assets = [];
  let m;
  while ((m = re.exec(html)) !== null) {
    const relPath = m[1];
    if (seen.has(relPath)) continue;
    seen.add(relPath);
    const name = decodeURIComponent(relPath.split('/').pop() || '');
    if (!name) continue;
    assets.push({
      name,
      size: 0,
      browser_download_url: `https://github.com${relPath}`
    });
  }
  return assets;
}

async function fetchLatestReleaseViaWebFallback() {
  const latestPage = await fetchWithTimeout(`https://github.com/${GITHUB_REPO}/releases/latest`, {
    method: 'HEAD',
    redirect: 'manual',
    headers: { 'User-Agent': 'FinalExamHub-DownloadProxy/1.2' }
  });

  const location = latestPage.headers.get('location') || '';
  const tagMatch = location.match(/\/releases\/tag\/([^/?#]+)/);
  if (!tagMatch) {
    const err = new Error(`GitHub web fallback could not resolve latest tag (status=${latestPage.status})`);
    err.status = latestPage.status;
    throw err;
  }
  const tag = decodeURIComponent(tagMatch[1]);

  const assetsRes = await fetchWithTimeout(
    `https://github.com/${GITHUB_REPO}/releases/expanded_assets/${encodeURIComponent(tag)}`,
    {
      headers: {
        'User-Agent': 'FinalExamHub-DownloadProxy/1.2',
        Accept: 'text/html'
      }
    }
  );
  if (!assetsRes.ok) {
    const err = new Error(`GitHub expanded_assets failed (${assetsRes.status})`);
    err.status = assetsRes.status;
    throw err;
  }

  const html = await assetsRes.text();
  const matched = pickPlatformAssets(parseExpandedAssetsHtml(html));
  return {
    available: Boolean(matched.windows || matched.macos || matched.android),
    version: tag,
    publishedAt: null,
    releaseUrl: `https://github.com/${GITHUB_REPO}/releases/tag/${encodeURIComponent(tag)}`,
    assets: matched
  };
}

async function fetchLatestRelease(env, { force = false } = {}) {
  const now = Date.now();
  const canForce = force && now - lastForceRefreshAt >= FORCE_REFRESH_COOLDOWN_MS;
  if (!canForce && isUsableRelease(releaseCache.data) && now - releaseCache.fetchedAt < RELEASE_CACHE_TTL_MS) {
    return releaseCache.data;
  }

  let edgeCached = null;
  if (!canForce) {
    edgeCached = await readEdgeCachedRelease();
    if (edgeCached && now - edgeCached.fetchedAt < RELEASE_CACHE_TTL_MS) {
      releaseCache = edgeCached;
      return edgeCached.data;
    }
  } else {
    lastForceRefreshAt = now;
  }

  const headers = {
    'User-Agent': 'FinalExamHub-DownloadProxy/1.2',
    Accept: 'application/vnd.github+json'
  };
  if (env?.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`;
  }

  let parsed = null;
  let apiError = null;
  try {
    const res = await fetchWithTimeout(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, { headers });
    if (res.status === 404) {
      parsed = { available: false, version: null, publishedAt: null, releaseUrl: RELEASES_PAGE, assets: {} };
    } else if (res.ok) {
      const json = await res.json();
      const matched = pickPlatformAssets(json.assets);
      parsed = {
        available: Boolean(matched.windows || matched.macos || matched.android),
        version: String(json.tag_name || json.name || ''),
        publishedAt: json.published_at || null,
        releaseUrl: json.html_url || RELEASES_PAGE,
        assets: matched
      };
    } else {
      apiError = new Error(`GitHub release lookup failed (${res.status})`);
      apiError.status = res.status;
      apiError.rateLimited = res.status === 403 || res.status === 429;
    }
  } catch (err) {
    apiError = err;
  }

  // Fallback to GitHub web redirect + expanded_assets HTML when REST API is rate-limited (403/429) or unreachable
  if (!parsed) {
    try {
      parsed = await fetchLatestReleaseViaWebFallback();
    } catch (webErr) {
      // Fall back to stale in-memory or edge cache before failing
      if (isUsableRelease(releaseCache.data)) return releaseCache.data;
      if (edgeCached?.data && now - edgeCached.fetchedAt < RELEASE_STALE_MAX_MS) {
        releaseCache = edgeCached;
        return edgeCached.data;
      }
      if (canForce) {
        const staleEdge = await readEdgeCachedRelease();
        if (staleEdge?.data && now - staleEdge.fetchedAt < RELEASE_STALE_MAX_MS) {
          releaseCache = staleEdge;
          return staleEdge.data;
        }
      }
      throw apiError || webErr;
    }
  }

  releaseCache = { fetchedAt: now, data: parsed };
  await writeEdgeCachedRelease(parsed, now);
  return parsed;
}

export function resetDownloadCacheForTest() {
  releaseCache = { fetchedAt: 0, data: null };
  lastForceRefreshAt = 0;
}

export async function handleDownloadRoutes(request, env, url, path, { jsonResponse, corsHeaders }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;

  // 1. Metadata endpoint: GET /downloads/latest
  if (path === '/downloads/latest') {
    try {
      const force = url.searchParams.get('force') === '1';
      const rel = await fetchLatestRelease(env, { force });
      const verParam = rel.version ? `?v=${encodeURIComponent(rel.version)}` : '';
      const downloads = {};
      for (const plat of ['windows', 'macos', 'android']) {
        const asset = rel.assets?.[plat];
        if (asset) {
          downloads[plat] = {
            name: asset.name,
            size: Number(asset.size || 0),
            url: `${url.origin}/downloads/file/${plat}${verParam}`,
            fallbackUrl: asset.browser_download_url
          };
        }
      }
      return jsonResponse(
        request,
        {
          available: rel.available,
          status: rel.available ? 'ok' : 'empty',
          version: rel.version,
          publishedAt: rel.publishedAt,
          releaseUrl: rel.releaseUrl || RELEASES_PAGE,
          downloads
        },
        200,
        { 'Cache-Control': force ? 'no-store' : 'public, max-age=180' }
      );
    } catch (err) {
      return jsonResponse(
        request,
        {
          available: false,
          status: 'error',
          rateLimited: Boolean(err?.rateLimited),
          error: err?.rateLimited
            ? '版本检测请求过于频繁，请稍后重试或直接前往发布页下载'
            : '暂时无法获取最新版本信息，请稍后重试',
          version: null,
          releaseUrl: RELEASES_PAGE,
          downloads: {}
        },
        200,
        { 'Cache-Control': 'no-store' }
      );
    }
  }

  // 2. Direct binary streaming endpoint: GET /downloads/file/:platform
  const fileMatch = path.match(/^\/downloads\/file\/(windows|macos|android)$/);
  if (fileMatch) {
    const platform = fileMatch[1];
    let rel = null;
    try {
      rel = await fetchLatestRelease(env);
    } catch {
      if (request.method === 'GET') {
        return new Response(null, {
          status: 302,
          headers: {
            Location: RELEASES_PAGE,
            'Cache-Control': 'no-store'
          }
        });
      }
      return jsonResponse(request, { error: '下载服务暂时繁忙，请稍后重试', releaseUrl: RELEASES_PAGE }, 502);
    }

    const asset = rel.assets?.[platform];
    const releaseUrl = rel.releaseUrl || RELEASES_PAGE;
    if (!asset?.browser_download_url) {
      return jsonResponse(
        request,
        { error: `暂无可用的 ${platform} 安装包，请稍后重试或访问发布页`, releaseUrl },
        404
      );
    }

    const upstreamHeaders = { 'User-Agent': 'FinalExamHub-DownloadProxy/1.2' };
    const rangeHeader = request.headers.get('Range');
    if (rangeHeader) {
      upstreamHeaders.Range = rangeHeader;
    }

    // Stream binary through Cloudflare edge with 1 retry; if upstream still fails, fall back to direct asset redirect
    let upstream = null;
    let lastUpstreamStatus = 0;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetchWithTimeout(
          asset.browser_download_url,
          {
            method: request.method,
            redirect: 'follow',
            headers: upstreamHeaders
          },
          25000
        );
        lastUpstreamStatus = res.status;
        if (res.ok || res.status === 206) {
          upstream = res;
          break;
        }
        // Do not retry client range errors (416 Range Not Satisfiable)
        if (res.status === 416) {
          const outHeaders = new Headers(corsHeaders(request));
          const cr = res.headers.get('content-range');
          if (cr) outHeaders.set('Content-Range', cr);
          outHeaders.set('Cache-Control', 'no-store');
          return new Response(null, { status: 416, headers: outHeaders });
        }
      } catch {
        // retry once on transient network / TLS reset
      }
    }

    if (!upstream) {
      // Only redirect clean GET requests without Range header; Range resumable downloads expect 502/retryable error
      if (request.method === 'GET' && !rangeHeader) {
        return new Response(null, {
          status: 302,
          headers: {
            Location: asset.browser_download_url,
            'Cache-Control': 'no-store'
          }
        });
      }
      return jsonResponse(
        request,
        {
          error: '安装包拉取失败，请稍后重试',
          upstreamStatus: lastUpstreamStatus || undefined,
          fallbackUrl: asset.browser_download_url,
          releaseUrl
        },
        502
      );
    }

    const safeName = sanitizeFilename(asset.name);
    const contentType =
      platform === 'android'
        ? 'application/vnd.android.package-archive'
        : 'application/octet-stream';

    const requestedVer = url.searchParams.get('v') || '';
    const versioned = Boolean(requestedVer && rel.version && requestedVer === rel.version);

    const outHeaders = new Headers(corsHeaders(request));
    outHeaders.set('Content-Type', contentType);
    outHeaders.set('Content-Disposition', `attachment; filename="${safeName}"`);
    outHeaders.set('Accept-Ranges', upstream.headers.get('accept-ranges') || 'bytes');
    outHeaders.set('Cache-Control', versioned ? 'public, max-age=86400' : 'public, max-age=60');
    const len =
      upstream.headers.get('content-length') ||
      (upstream.status === 200 && asset.size ? String(asset.size) : '');
    if (len) outHeaders.set('Content-Length', len);
    const contentRange = upstream.headers.get('content-range');
    if (contentRange) outHeaders.set('Content-Range', contentRange);
    const etag = upstream.headers.get('etag');
    if (etag) outHeaders.set('ETag', etag);

    return new Response(request.method === 'HEAD' ? null : upstream.body, {
      status: upstream.status === 206 ? 206 : 200,
      headers: outHeaders
    });
  }

  // 3. Proxy updater manifests (latest.json for Tauri, android.json for Capacitor) via own domain
  const manifestMatch = path.match(/^\/downloads\/manifest\/(latest|android)\.json$/);
  if (manifestMatch) {
    const filename = `${manifestMatch[1]}.json`;
    try {
      const rel = await fetchLatestRelease(env);
      if (!rel?.version) {
        return jsonResponse(request, { error: '暂无可用更新清单' }, 404, { 'Cache-Control': 'no-store' });
      }
      const manifestUrl = `https://github.com/${GITHUB_REPO}/releases/download/${encodeURIComponent(rel.version)}/${filename}`;
      const upstream = await fetchWithTimeout(
        manifestUrl,
        {
          method: request.method,
          redirect: 'follow',
          headers: { 'User-Agent': 'FinalExamHub-DownloadProxy/1.2', Accept: 'application/json' }
        },
        15000
      );
      if (!upstream.ok) {
        return jsonResponse(request, { error: '更新清单拉取失败' }, upstream.status === 404 ? 404 : 502, {
          'Cache-Control': 'no-store'
        });
      }
      const outHeaders = new Headers(corsHeaders(request));
      outHeaders.set('Content-Type', 'application/json; charset=utf-8');
      outHeaders.set('Cache-Control', 'public, max-age=180');
      return new Response(request.method === 'HEAD' ? null : upstream.body, {
        status: 200,
        headers: outHeaders
      });
    } catch {
      return jsonResponse(request, { error: '更新清单服务暂时不可用' }, 502, { 'Cache-Control': 'no-store' });
    }
  }

  // 4. Proxy versioned updater artifacts (e.g. GET /downloads/release/v4.9.0/Final-Exam-Hub_v4.9.0_windows_x64-setup.exe)
  // Enables Tauri & Android in-app updaters to download signed binaries through Cloudflare edge.
  const releaseAssetMatch = path.match(
    /^\/downloads\/release\/(v\d+\.\d+\.\d+)\/([A-Za-z0-9._-]+\.(?:exe|dmg|apk|tar\.gz))$/
  );
  if (releaseAssetMatch) {
    const [, tag, assetName] = releaseAssetMatch;
    if (!assetName.startsWith(`Final-Exam-Hub_${tag}_`)) {
      return jsonResponse(request, { error: '无效的更新包文件名' }, 400);
    }
    const targetUrl = `https://github.com/${GITHUB_REPO}/releases/download/${encodeURIComponent(tag)}/${encodeURIComponent(assetName)}`;
    const upstreamHeaders = { 'User-Agent': 'FinalExamHub-DownloadProxy/1.2' };
    const rangeHeader = request.headers.get('Range');
    if (rangeHeader) {
      upstreamHeaders.Range = rangeHeader;
    }

    let upstream = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetchWithTimeout(
          targetUrl,
          {
            method: request.method,
            redirect: 'follow',
            headers: upstreamHeaders
          },
          25000
        );
        if (res.ok || res.status === 206) {
          upstream = res;
          break;
        }
        if (res.status === 404 || res.status === 416) {
          const outHeaders = new Headers(corsHeaders(request));
          const cr = res.headers.get('content-range');
          if (cr) outHeaders.set('Content-Range', cr);
          outHeaders.set('Cache-Control', 'no-store');
          return new Response(null, { status: res.status, headers: outHeaders });
        }
      } catch {
        // retry once
      }
    }

    if (!upstream) {
      if (request.method === 'GET' && !rangeHeader) {
        return new Response(null, {
          status: 302,
          headers: {
            Location: targetUrl,
            'Cache-Control': 'no-store'
          }
        });
      }
      return jsonResponse(request, { error: '更新包拉取失败，请稍后重试', fallbackUrl: targetUrl }, 502);
    }

    const contentType = assetName.endsWith('.apk')
      ? 'application/vnd.android.package-archive'
      : 'application/octet-stream';
    const outHeaders = new Headers(corsHeaders(request));
    outHeaders.set('Content-Type', contentType);
    outHeaders.set('Content-Disposition', `attachment; filename="${sanitizeFilename(assetName)}"`);
    outHeaders.set('Accept-Ranges', upstream.headers.get('accept-ranges') || 'bytes');
    outHeaders.set('Cache-Control', 'public, max-age=86400');
    const len = upstream.headers.get('content-length');
    if (len) outHeaders.set('Content-Length', len);
    const contentRange = upstream.headers.get('content-range');
    if (contentRange) outHeaders.set('Content-Range', contentRange);
    const etag = upstream.headers.get('etag');
    if (etag) outHeaders.set('ETag', etag);

    return new Response(request.method === 'HEAD' ? null : upstream.body, {
      status: upstream.status === 206 ? 206 : 200,
      headers: outHeaders
    });
  }

  return null;
}
