import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/world/',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        notes: resolve(import.meta.dirname, 'notes/index.html'),
        sketchbook: resolve(import.meta.dirname, 'sketchbook/index.html'),
        v2: resolve(import.meta.dirname, 'v2/index.html'),
        v2Sketchbook: resolve(import.meta.dirname, 'v2/sketchbook/index.html'),
      },
    },
  },
  server: {
    port: 4173,
  },
  preview: {
    port: 4173,
  },
});
