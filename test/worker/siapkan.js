import { applyD1Migrations, env } from 'cloudflare:test'
await applyD1Migrations(env.UTAMA, env.MIGRASI_UTAMA)
await applyD1Migrations(env.AUDIO, env.MIGRASI_AUDIO)
