import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

function collectDirDigest(dirPath, hash) {
  if (!fs.existsSync(dirPath)) return;
  const entries = fs.readdirSync(dirPath, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      collectDirDigest(full, hash);
    } else if (entry.isFile()) {
      const stat = fs.statSync(full);
      hash.update(`${entry.name}:${stat.size}:${Math.floor(stat.mtimeMs)}\n`);
    }
  }
}

export function offlineManifestPlugin() {
  return {
    name: 'offline-manifest',
    generateBundle(_, bundle) {
      const assets = Object.keys(bundle)
        .filter((fileName) => !fileName.endsWith('.map') && fileName !== 'offline-manifest.json')
        .map((fileName) => `./${fileName}`)
        .sort();
      const hash = createHash('sha256');
      hash.update(assets.join('\n'));
      try {
        collectDirDigest(path.resolve('public/data'), hash);
        collectDirDigest(path.resolve('public/images'), hash);
      } catch {
        // Ignore if running in an isolated unit test without public/
      }
      const version = hash.digest('hex').slice(0, 12);
      this.emitFile({
        type: 'asset',
        fileName: 'offline-manifest.json',
        source: JSON.stringify({ version, assets }, null, 2)
      });
    }
  };
}

export default defineConfig({
  base: './',
  plugins: [offlineManifestPlugin()],
  build: {
    outDir: 'dist',
    assetsInlineLimit: 4096,
    rollupOptions: {
      output: {
        manualChunks: {
          katex: ['katex']
        }
      }
    }
  }
});
