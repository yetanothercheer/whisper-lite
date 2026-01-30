import { defineConfig } from 'vitest/config'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    svelte(),
    tailwindcss(),
  ],
  define: {
    'global': 'globalThis',
  },
  worker: {
    format: 'es',
    plugins: () => [svelte()]
  },
  build: {
    target: 'esnext',
    minify: 'esbuild',
  },
  esbuild: {
    keepNames: true,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
  }
})
