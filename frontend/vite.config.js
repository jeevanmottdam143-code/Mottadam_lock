import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt', // the app shows an "Update available" toast and applies it when the user taps Reload
      includeAssets: ['favicon.ico', 'favicon.svg', 'apple-touch-icon.png', 'icons/*.svg'],
      manifestFilename: 'manifest.webmanifest',
      manifest: {
        name: 'Mottadams Lock',
        short_name: 'Mottadams',
        description: 'Secure Personal Digital Document Locker',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#123B75',
        background_color: '#F4F7FC',
        categories: ['productivity', 'utilities', 'business'],
        icons: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Upload document', url: '/upload', icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }] },
          { name: 'My documents', url: '/documents', icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        // Only the static app shell is cached. There are NO runtime caching rules on purpose:
        // API responses, Supabase auth/token calls, and signed document URLs are never stored by the service worker.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,webmanifest}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/s\//],
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
    }),
  ],
  server: { port: 5173, proxy: { '/api': { target: 'http://localhost:4000', changeOrigin: true } } },
  build: { chunkSizeWarningLimit: 900, rollupOptions: { output: { manualChunks: { react: ['react', 'react-dom', 'react-router-dom'], charts: ['recharts'], supabase: ['@supabase/supabase-js'] } } } },
});
