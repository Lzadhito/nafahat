# Tasks

## 1. Schema

- [x] 1.1 In `supabase/rls.sql`, make `orang.token_hash` required and unique, and add the single-row `pengaturan` table (`ukuran_potongan` default 8) with RLS: class members read, admin updates. Verify by applying the file to a scratch Supabase project (or local Postgres) without errors.
- [x] 1.2 Verify the policies: a non-admin cannot update `pengaturan`, and an unauthenticated client reads neither `orang` nor `pengaturan`. Run as SQL checks against the scratch database.

## 2. Seed script

- [x] 2.1 Add `scripts/seed-produksi.js`: read the private roster file, validate it (8 people, one admin who is also a participant, one ustadz only with no gender and no reminder time, valid IANA zones, gender only for participants), and stop before any write on error. Verify with a unit test using an invented roster, covering each rejection case.
- [x] 2.2 Generate a 128-bit random token per person, store only its SHA-256 hash, insert people and the `pengaturan` row (slice size 8) in one transaction, and print each raw link once. Verify against the scratch database: 8 rows, no raw token stored, hashes match the printed tokens.
- [x] 2.3 Add the guard: require explicit production env vars, refuse when `orang` is non-empty, never import `src/lib/seed.js`. Verify by running the script with missing env, with a non-empty table, and with a missing roster file; each must stop and change nothing.
- [x] 2.4 Add `output/roster.json` (or the chosen path) to the documented setup and confirm it is git-ignored with `git check-ignore`. Document the run steps (migration plan order) in `supabase/README.md` and verify the documented commands work as written on the scratch database.

## 3. Keep textbook text out of the bundle

- [x] 3.1 Stop `src/repo.js` from auto-loading `output/hiwar-aby2a.json` in production builds. Verify with `npm run build` on a machine that has the file, then search `dist/` for Arabic dialogue text from it (for example a few distinctive lines) and find none.
- [x] 3.2 Confirm the admin's "Muat pustaka hiwar" still loads the file and leaves existing dialogues untouched, and that new dialogues start as `belum diperiksa`. Verify with the existing repo tests (`npm test`).

## 4. Production run

- [ ] 4.1 Create the private roster file and production env vars, apply the schema to the production project, run the seed, and save the 8 printed links. Verify with a SQL count (8 people, 1 admin, 1 ustadz, 1 akhwat, one Asia/Seoul zone, `pengaturan` = 8) and by checking that no raw token appears in the table or in shell history files.
- [ ] 4.2 Load the ABY library once via Atur as the admin, then confirm a non-member request to the dialogues table returns nothing. Verify in the app and with an unauthenticated query.

## Workflow follow-up

- The token-to-session mapping, `jadwal` table, audio bucket and 30-day cleanup are handled by the "install Supabase" work, not here.
- Archive the change after production seeding is verified.
