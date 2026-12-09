import { defineConfig } from 'vite'

export default defineConfig({
  root: __dirname,
  // The scene uses the app's model and cover
  server: { fs: { allow: ['../../..'] } },
  resolve: { dedupe: ['three'] }
})
