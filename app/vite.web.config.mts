import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import { defineConfig, Plugin } from 'vite'

// The Electron renderer already owns index.html, so the web page has its own
// source file and takes the index.html name only in the build output.
const serveAsIndex: Plugin = {
  name: 'web-html-as-index',
  enforce: 'post',
  generateBundle(_options, bundle) {
    bundle['web.html'].fileName = 'index.html'
  },
}

/** Browser build: the same renderer with the simulated controller. */
export default defineConfig({
  root: resolve('src/renderer'),
  base: './', // works from any sub-path, such as /lotech/simulator/
  resolve: { alias: { '@renderer': resolve('src/renderer/src') } },
  plugins: [react(), tailwindcss(), serveAsIndex],
  server: { open: '/web.html' },
  build: {
    outDir: resolve('dist-web'),
    emptyOutDir: true,
    chunkSizeWarningLimit: 2000,
    rollupOptions: { input: resolve('src/renderer/web.html') },
  },
})
