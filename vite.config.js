import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    // Reachable from a phone on the same network: open http://<computer-ip>:3000
    host: true
  },
  preview: {
    port: 3000,
    host: true
  },
  build: {
    // Same output folder as Create React App, so existing hosting settings keep working
    outDir: 'build'
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/setupTests.js'
  }
})
