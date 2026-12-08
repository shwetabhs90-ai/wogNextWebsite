import { plumb } from '@unlocalhosted/react-plumber/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [plumb(), react()],
})
