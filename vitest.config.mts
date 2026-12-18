import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

/**
 * Mirrors the `@/*` path alias from tsconfig.json.
 *
 * Without this, runtime imports through the alias fail. It went unnoticed at
 * first because the earlier tests only used `@/` for type-only imports, which
 * TypeScript erases before Vitest ever resolves them.
 */
export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('.', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['**/*.test.ts'],
    exclude: ['node_modules/**', '.next/**'],
  },
})
