/**
 * Vitest config for the edge backend (backend/), shared domain core (shared/), and scripts (scripts/).
 *   npx vitest run --config scripts/backend-vitest.config.ts
 */
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  root: fileURLToPath(new URL('..', import.meta.url)),
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('../frontend/src', import.meta.url)),
      '@shared': fileURLToPath(new URL('../shared', import.meta.url)),
      '@backend': fileURLToPath(new URL('../backend', import.meta.url)),
    },
  },
  test: {
    include: ['backend/**/*.test.ts', 'shared/**/*.test.ts', 'scripts/**/*.test.ts'],
    environment: 'node',
    setupFiles: ['scripts/cardMeasure.setup.ts'],
    testTimeout: 30_000,
  },
})
