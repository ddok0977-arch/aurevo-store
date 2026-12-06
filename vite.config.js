import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [tailwindcss()],
  build: {
    // Three.js is intentionally code-split into its own lazy chunk, so the
    // default 500 kB warning is expected rather than a size regression.
    chunkSizeWarningLimit: 700,
  },
})
