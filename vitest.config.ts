import { cloudflareTest } from '@cloudflare/vitest-pool-workers'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: './wrangler.toml' },
      miniflare: {
        bindings: { AUTH_TOKEN: 'test-token' },
      },
    }),
  ],
  test: {
    setupFiles: ['./test/setup.ts'],
  },
})
