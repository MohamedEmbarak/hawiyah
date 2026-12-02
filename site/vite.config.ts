import { defineConfig } from 'vite';

// The guide is served from the site root locally and from /hawiyah/ on
// GitHub Pages: HAWIYAH_BASE_PATH=/hawiyah/ npm run build.
declare const process: { env: Record<string, string | undefined> };
const base = process.env.HAWIYAH_BASE_PATH ?? '/';

export default defineConfig({
  base,
  build: {
    target: 'es2022',
    // The runtime/ folder is prebuilt by scripts/build-runtime.mjs and copied as is.
    assetsInlineLimit: 0,
  },
  worker: {
    format: 'es',
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  preview: {
    port: 4173,
  },
});
