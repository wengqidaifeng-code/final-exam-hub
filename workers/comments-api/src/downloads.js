/**
 * Direct Native Client Download Proxy for Final Exam Hub
 *
 * Allows students to download Windows (.exe), macOS (.dmg), and Android (.apk)
 * installers directly through our own domain (api.20268686.xyz) with Cloudflare
 * edge streaming, avoiding slow/blocked GitHub Releases access in campus networks.
 */

const GITHUB_REPO = 'wengqidaifeng-code/final-exam-hub';
const RELEASES_PAGE = `https://github.com/${GITHUB_REPO}/releases`;
const RELEASE_CACHE_TTL_MS = 5 * 60 * 1000;

let releaseCache = { fetchedAt: 0, data: null };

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

async function fetchLatestRelease(env, { force = false } = {}) {
  const now = Date.now();
  if (!force && releaseCache.data && now - releaseCache.fetchedAt < RELEASE_CACHE_TTL_MS) {
    return releaseCache.data;
  }

  const headers = {
    'User-Agent': 'FinalExamHub-DownloadProxy/1.0',
    Accept: 'application/vnd.github+json'
  };
  if (env?.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`;
  }

  const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, { headers });
  if (res.status === 404) {
    const empty = { available: false, version: null, publishedAt: null, releaseUrl: RELEASES_PAGE, assets: {} };
    releaseCache = { fetchedAt: now, data: empty };
    return empty;
  }
  if (!res.ok) {
    if (releaseCache.data) return releaseCache.data;
    throw new Error(`GitHub release lookup failed (${res.status})`);
  }

  const json = await res.json();
  const matched = pickPlatformAssets(json.assets);
  const parsed = {
    available: Boolean(matched.windows || matched.macos || matched.android),
    version: String(json.tag_name || json.name || ''),
    publishedAt: json.published_at || null,
    releaseUrl: json.html_url || RELEASES_PAGE,
    assets: matched
  };
  releaseCache = { fetchedAt: now, data: parsed };
  return parsed;
}

export async function handleDownloadRoutes(request, env, url, path, { jsonResponse, corsHeaders }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;

  // 1. Metadata endpoint: GET /downloads/latest
  if (path === '/downloads/latest') {
    try {
      const force = url.searchParams.get('force') === '1';
      const rel = await fetchLatestRelease(env, { force });
      const downloads = {};
      for (const plat of ['windows', 'macos', 'android']) {
        const asset = rel.assets?.[plat];
        if (asset) {
          downloads[plat] = {
            name: asset.name,
            size: Number(asset.size || 0),
            url: `${url.origin}/downloads/file/${plat}`,
            fallbackUrl: asset.browser_download_url
          };
        }
      }
      return jsonResponse(
        request,
        {
          available: rel.available,
          version: rel.version,
          publishedAt: rel.publishedAt,
          releaseUrl: rel.releaseUrl || RELEASES_PAGE,
          downloads
        },
        200,
        { 'Cache-Control': 'public, max-age=180' }
      );
    } catch {
      return jsonResponse(
        request,
        {
          available: false,
          version: null,
          releaseUrl: RELEASES_PAGE,
          downloads: {}
        },
        200
      );
    }
  }

  // 2. Direct binary streaming endpoint: GET /downloads/file/:platform
  const fileMatch = path.match(/^\/downloads\/file\/(windows|macos|android)$/);
  if (fileMatch) {
    const platform = fileMatch[1];
    try {
      const rel = await fetchLatestRelease(env);
      const asset = rel.assets?.[platform];
      if (!asset?.browser_download_url) {
        return jsonResponse(
          request,
          { error: `暂无可用的 ${platform} 安装包，请稍后重试或访问发布页`, releaseUrl: rel.releaseUrl || RELEASES_PAGE },
          404
        );
      }

      const upstream = await fetch(asset.browser_download_url, {
        method: request.method,
        redirect: 'follow',
        headers: { 'User-Agent': 'FinalExamHub-DownloadProxy/1.0' }
      });
      if (!upstream.ok) {
        return jsonResponse(request, { error: '安装包拉取失败，请稍后重试' }, 502);
      }

      const safeName = sanitizeFilename(asset.name);
      const contentType =
        platform === 'android'
          ? 'application/vnd.android.package-archive'
          : 'application/octet-stream';

      const outHeaders = new Headers(corsHeaders(request));
      outHeaders.set('Content-Type', contentType);
      outHeaders.set('Content-Disposition', `attachment; filename="${safeName}"`);
      outHeaders.set('Cache-Control', 'public, max-age=3600');
      const len = upstream.headers.get('content-length') || (asset.size ? String(asset.size) : '');
      if (len) outHeaders.set('Content-Length', len);

      return new Response(request.method === 'HEAD' ? null : upstream.body, {
        status: 200,
        headers: outHeaders
      });
    } catch {
      return jsonResponse(request, { error: '下载服务暂时繁忙，请稍后重试' }, 502);
    }
  }

  return null;
}
