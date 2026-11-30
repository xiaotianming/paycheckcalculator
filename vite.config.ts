import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
const usePolling = process.env.VITE_USE_POLLING === '1'

export default defineConfig({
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
