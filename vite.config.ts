import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
const usePolling = process.env.VITE_USE_POLLING === '1'
// GitHub Pages 项目站点部署在子路径下（如 /paycheckcalculator/），
// 本地开发默认使用根路径。构建时通过 VITE_BASE_PATH 注入。
const base = process.env.VITE_BASE_PATH ?? '/'

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
  server: usePolling
    ? { watch: { usePolling: true, interval: 300 } }
    : undefined,
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
})
