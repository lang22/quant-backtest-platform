import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 8080,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true
        // 不要rewrite，让 /api/v1/xxx 直接代理到后端
      }
    }
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  }
})
