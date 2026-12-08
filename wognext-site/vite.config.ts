import { plumb } from '@unlocalhosted/react-plumber/vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [plumb(), react()],
  // Answer on the local network too, so the site can be tried on a phone (port 5481).
  server: { host: true, port: 5481 },
  // Two pages: the site, and the page an unknown address gets (404.html, no script)
  build: {
    rollupOptions: { input: { main: resolve(__dirname, 'index.html'), notfound: resolve(__dirname, '404.html') } },
  },
})
