import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    // Keeps a copy of the app on the phone, so it opens without signal.
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      manifest: {
        name: 'First Frets',
        short_name: 'First Frets',
        description: 'Learn acoustic guitar notes and chords, with an app that listens as you play',
        display: 'standalone',
        theme_color: '#f4b942',
        background_color: '#f4b942',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
        ]
      },
      workbox: { globPatterns: ['**/*.{js,css,html,png,svg,woff2}'] }
    })
  ],
  server: { port: 3001, host: true },
  preview: { port: 3001, host: true },
  build: { outDir: 'build' },
  test: { environment: 'jsdom', globals: true, setupFiles: './src/setupTests.js' }
})
