import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
  server: {
    port: 6482,
    proxy: {
      '/api': {
        target: process.env['API_PROXY_TARGET'] ?? 'http://localhost:7133',
        changeOrigin: true,
      },
    },
  },
  preview: {
    port: 6482,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
