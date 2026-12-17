import { defineConfig } from 'vitest/config'
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin'

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'unit', include: ['test/unit/**/*.test.js'], environment: 'node' } },
      {
        plugins: [
          cloudflareTest(async () => ({
            main: './worker/index.js',
            miniflare: {
              compatibilityDate: '2026-12-01',
              d1Databases: ['UTAMA', 'AUDIO'],
              bindings: {
                MIGRASI_UTAMA: await readD1Migrations('worker/migrasi-utama'),
                MIGRASI_AUDIO: await readD1Migrations('worker/migrasi-audio'),
              },
            },
          })),
        ],
        test: { name: 'worker', testTimeout: 30000, include: ['test/worker/**/*.test.js'], setupFiles: ['test/worker/siapkan.js'] },
      },
    ],
  },
})
