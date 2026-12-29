import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
//
// SAME-ORIGIN DEV SETUP: the browser only ever talks to http://localhost:5173.
// Vite forwards these paths to the ASP.NET backend behind the scenes. Because
// the browser sees one origin, the backend's auth cookies can be
// SameSite=Strict and no CORS is needed.
const backend = {
  target: 'https://localhost:7036',
  changeOrigin: true,
  secure: false,          // accept the dev self-signed cert
}

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': backend,
      '/ImageUploads': backend,   // uploaded pictures are served by the backend
    },
  },
})
