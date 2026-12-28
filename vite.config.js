import { defineConfig } from 'vite';

export function offlineManifestPlugin() {
  return {
    name: 'offline-manifest',
    generateBundle(_, bundle) {
      const assets = Object.keys(bundle)
        .filter((fileName) => !fileName.endsWith('.map') && fileName !== 'offline-manifest.json')
        .map((fileName) => `./${fileName}`)
        .sort();
      this.emitFile({
        type: 'asset',
        fileName: 'offline-manifest.json',
        source: JSON.stringify({ assets }, null, 2)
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
