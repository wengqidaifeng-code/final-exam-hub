import { REPO_CONFIG } from '../subjects/registry.js';

/**
 * Mount a Giscus (GitHub Discussions) comment thread into `container`.
 * Supports native reactions (likes), threaded replies, and GitHub admin moderation.
 */
export function mountGiscus(container, { term, theme = 'light' }) {
  if (!container) return;
  container.innerHTML = '';

  const g = REPO_CONFIG.giscus;
  if (!g?.repo || !g?.repoId || !g?.categoryId) {
    container.innerHTML = `<p class="muted">评论区暂未绑定 GitHub Discussions。</p>`;
    return;
  }

  const script = document.createElement('script');
  script.src = 'https://giscus.app/client.js';
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.setAttribute('data-repo', g.repo);
  script.setAttribute('data-repo-id', g.repoId);
  script.setAttribute('data-category', g.category);
  script.setAttribute('data-category-id', g.categoryId);
  script.setAttribute('data-mapping', 'specific');
  script.setAttribute('data-term', term);
  script.setAttribute('data-strict', '0');
  script.setAttribute('data-reactions-enabled', '1');
  script.setAttribute('data-emit-metadata', '0');
  script.setAttribute('data-input-position', 'top');
  script.setAttribute('data-theme', theme);
  script.setAttribute('data-lang', 'zh-CN');
  script.setAttribute('data-loading', 'lazy');

  container.appendChild(script);
}
