import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 400,
    rollupOptions: {
      output: {
        // 只把与 React 无耦合的数据层拆出去，避免 vendor 互相循环引用
        manualChunks: { 'data-vendor': ['zod', 'zustand', '@tanstack/react-virtual'] },
      },
    },
  },
});
