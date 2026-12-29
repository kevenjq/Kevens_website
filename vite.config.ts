import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import svgr from 'vite-plugin-svgr'
import cv from './cv.plugin'

/* Everything comes from this site itself: the browser refuses anything else. Only in the build, because the dev server needs inline scripts. */
const policy: Plugin = {
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content:
          "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'none'",
      },
      injectTo: 'head-prepend',
    },
  ],
}

// https://vite.dev/config/
export default defineConfig({
  appType: 'mpa', // an unknown address is a 404 here too, as on the real server
  base: './',
  plugins: [react(), tailwindcss(), svgr(), policy, cv()],
  build: {
    target: 'es2022',
    cssTarget: ['safari16', 'chrome107', 'firefox110'], // these do not know nested rules yet
    chunkSizeWarningLimit: 700, // three.js is what it is
    rollupOptions: {
      input: { index: 'index.html', original: 'original/index.html' },
      output: { manualChunks: { three: ['three'] } },
    },
  },
})
