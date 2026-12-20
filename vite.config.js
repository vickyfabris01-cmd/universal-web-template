import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const resolve = (p) => fileURLToPath(new URL(p, import.meta.url));
const coreManifest = JSON.parse(readFileSync(resolve('./core/core.json'), 'utf8'));
const builtAt = new Date().toISOString();

/** Emits /health.json at build time so hosts and monitors have a health-check URL. */
function healthCheckPlugin() {
  return {
    name: 'uwf-health-check',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'health.json',
        source: JSON.stringify({ status: 'ok', core: coreManifest.version, builtAt }, null, 2),
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), healthCheckPlugin()],
  define: {
    __CORE_VERSION__: JSON.stringify(coreManifest.version),
    __BUILD_TIME__: JSON.stringify(builtAt),
  },
  resolve: {
    alias: {
      '@core': resolve('./core'),
      '@modules': resolve('./modules'),
      '@adapters': resolve('./adapters'),
    },
  },
  build: {
    sourcemap: true,
    target: 'es2022',
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        // Libraries change rarely, so browsers can keep them cached across app releases.
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          supabase: ['@supabase/supabase-js'],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: false,
    setupFiles: ['./tests/setup.js'],
    include: [
      'tests/**/*.test.{js,jsx}',
      'core/**/*.test.{js,jsx}',
      'modules/**/*.test.{js,jsx}',
      'adapters/**/*.test.{js,jsx}',
    ],
    exclude: ['node_modules', 'dist', 'tests/e2e/**'],
    css: false,
  },
});
