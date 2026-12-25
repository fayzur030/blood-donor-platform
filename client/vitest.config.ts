import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@shared': fileURLToPath(
        new URL('./src/features/auth/data', import.meta.url)
      ),
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      'next/server': fileURLToPath(
        new URL('./node_modules/next/server.js', import.meta.url)
      ),
      'next/navigation': fileURLToPath(
        new URL('./node_modules/next/navigation.js', import.meta.url)
      ),
      'next/link': fileURLToPath(
        new URL('./node_modules/next/link.js', import.meta.url)
      ),
    },
  },
  test: {
    environment: 'jsdom',
    passWithNoTests: true,
    server: {
      deps: {
        inline: ['next-intl', 'use-intl'],
      },
    },
    setupFiles: './vitest.setup.ts',
  },
})
