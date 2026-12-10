import { defineConfig } from 'vite';

// a single-page shop: every path serves index.html, the router takes it from there
export default defineConfig({
  appType: 'spa',
  build: { chunkSizeWarningLimit: 900 },
});
