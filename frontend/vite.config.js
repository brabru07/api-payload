import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/orquest-api': {
        target: 'https://api-test.orquest.es',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/orquest-api/, ''),
      },
      '/importer-api': {
        target: 'https://importer.orquest.es',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/importer-api/, ''),
      }
    }
  }
})
