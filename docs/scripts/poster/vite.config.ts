import { defineConfig } from 'vite'

export default defineConfig({
  // Run as `vite scripts/poster`, so this folder is the root. The scene uses the app's model and cover
  server: { fs: { allow: ['../../..'] } },
  resolve: { dedupe: ['three'] }
})
