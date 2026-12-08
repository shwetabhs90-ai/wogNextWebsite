import { plumb } from '@unlocalhosted/react-plumber/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [plumb(), react()],
  // Answer on the local network too, so the site can be tried on a phone (port 5481).
  server: { host: true, port: 5481 },
})
