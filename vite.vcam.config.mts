import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const page = fileURLToPath(new URL('./src/director3d/vcam/page', import.meta.url))

export default defineConfig({
  root: page,
  base: './',
  plugins: [vue()],
  resolve: {
    alias: [
      { find: '@/director3d/host/i18n', replacement: `${page}/i18n.ts` },
      { find: /^@\//, replacement: `${fileURLToPath(new URL('./src', import.meta.url))}/` },
    ],
  },
  build: {
    outDir: fileURLToPath(new URL('./js/vcam', import.meta.url)),
    emptyOutDir: true,
    target: 'es2022',
    rollupOptions: {
      output: {
        entryFileNames: 'assets/[name]-[hash].mjs',
        chunkFileNames: 'assets/[name]-[hash].mjs',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
})
