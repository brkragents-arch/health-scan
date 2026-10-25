import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    host: true, // Listen on all network addresses (0.0.0.0 / localhost / 127.0.0.1)
    port: 3000,
    strictPort: true
  }
})
