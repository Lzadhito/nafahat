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
                // sha256("token-dito"), sha256("token-ustadz"), sha256("token-lain")
                TOKEN_UJI: JSON.stringify(Object.fromEntries(await Promise.all([
                  ['token-dito', { nama: 'dito', peran: 'peserta' }],
                  ['token-ustadz', { nama: 'ustadz', peran: 'ustadz' }],
                  ['token-lain', { nama: 'lain', peran: 'peserta' }],
                ].map(async ([t, o]) => [Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))).toString('hex'), o])))),
              },
            },
          })),
        ],
        test: { name: 'worker', include: ['test/worker/**/*.test.js'], setupFiles: ['test/worker/siapkan.js'] },
      },
    ],
  },
})
