import { gzipSync } from 'node:zlib'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { globSync, readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
import { mentorApi } from './server/mentorApi.ts'
import { ttsApi } from './server/ttsApi.ts'
import { boardApi } from './server/boardApi.ts'

export default defineConfig({
  build: {
    manifest: true,
    rolldownOptions: {
      // The 3D index only re-exports modules. Pure data imports should not initialize WebGL.
      treeshake: { moduleSideEffects: (id) => !id.endsWith('/src/three/index.ts') },
      output: {
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/ },
            {
              name: 'r3f',
              test: /node_modules[\\/](?:@react-three|three-stdlib|suspend-react|troika-|maath|camera-controls)[\\/]/,
            },
          ],
        },
      },
    },
  },
  plugins: [
    {
      name: 'biltag-js-budget',
      apply: 'build',
      generateBundle(_, bundle) {
        // Count static dependencies once, including those of the lazy landing page.
        const chunks = Object.values(bundle).filter((file) => file.type === 'chunk')
        const entry = chunks.find(
          (chunk) => chunk.isEntry && chunk.facadeModuleId?.endsWith('/index.html'),
        )
        const login = chunks.find((chunk) => chunk.facadeModuleId?.endsWith('/pages/landing/LandingPage.tsx'))
        if (!entry || !login) return this.warn('Giriş paketi ölçülemedi.')
        const seen = new Set<string>()
        function size(file: string): number {
          const chunk = bundle[file]
          if (!chunk || chunk.type !== 'chunk' || seen.has(file)) return 0
          seen.add(file)
          return gzipSync(chunk.code).length + chunk.imports.reduce((sum, dep) => sum + size(dep), 0)
        }
        const shell = size(entry.fileName)
        const first = shell + size(login.fileName)
        for (const [label, bytes, budget] of [
          ['Uygulama', shell, 350],
          ['Giriş toplamı', first, 820],
        ] as const) {
          const message = label + ' gzip JS: ' + Math.ceil(bytes / 1024) + ' / ' + budget + ' KiB'
          if (bytes > budget * 1024) this.warn(message)
          else this.info(message)
        }
      },
    },
    react(),
    mentorApi(),
    ttsApi(), boardApi(),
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
        name: 'EduLife',
        short_name: 'EduLife',
        icons: [{ src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' }],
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
            urlPattern: /\/audio\/voice\/.*\.mp3$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'biltag-voice',
              cacheableResponse: { statuses: [200] },
              rangeRequests: true,
              expiration: { maxEntries: 600 },
            },
          },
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
