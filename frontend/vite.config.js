import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => ({
  plugins: [react()],

  // In production the React app talks directly to the Render backend URL.
  // In development the Vite dev-server proxies /api to localhost:5000
  // so you never need to touch CORS during local development.
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
}))
