import { defineConfig } from 'vite'
import { configDefaults } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    // Caches the app on the phone so it opens without signal. A new deploy is picked up
    // automatically: it downloads in the background and is used from the next launch.
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      manifest: false, // public/manifest.json is used as-is
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,ico,svg,json}'],
        globIgnores: ['**/oldlogo*.png', '**/s.png'], // unused images
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-css' }
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] }
            }
          }
        ]
      }
    })
  ],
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
    // guitar/ is a separate app with its own tests
    exclude: [...configDefaults.exclude, 'guitar/**'],
    setupFiles: './src/setupTests.js'
  }
})
