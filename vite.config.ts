import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { globSync, readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'biltag-content',
      generateBundle() {
        for (const fileName of globSync('content/**/*.json')) {
          this.emitFile({
            type: 'asset',
            fileName: fileName.replaceAll('\\', '/'),
            source: readFileSync(fileName),
          })
        }
      },
    },
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'BilTAG',
        short_name: 'BilTAG',
        display: 'standalone',
        start_url: '/',
        theme_color: '#0b101b',
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,webp,jpg,svg}', 'content/**/*.json'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallbackDenylist: [/^\/__/],
        runtimeCaching: [
          {
            urlPattern: /\.glb(?:\?.*)?$/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'biltag-models',
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 240 },
            },
          },
        ],
      },
    }),
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
})
