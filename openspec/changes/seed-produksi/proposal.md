# Proposal

## Why

The app runs only on in-memory dummy data (`src/lib/seed.js`). Before the real class (7 participants, 1 ustadz) can use it on Supabase, the production database needs the real roster and settings, loaded safely: no dummy tokens, no raw tokens at rest, and no textbook text committed or bundled.

## What Changes

- Seed the real roster of 8 people into the production `orang` table: 7 participants (1 akhwat, 6 ikhwan) and 1 ustadz.
  - One ikhwan participant also holds the admin role (the project owner). The ustadz is not an admin and not a participant, and has no gender.
  - All are in Asia/Jakarta (WIB) except one ikhwan participant in Asia/Seoul (KST, UTC+9).
  - Every participant gets reminder time 05:00 in their own zone; the ustadz gets none.
  - The roster (real names, gender, zone) lives in a git-ignored private file, not in the repo: the repo is public and open source, and only invented names may be tracked. The seed script reads that file.
- Generate one random personal-link token per person at seed time. Store only its hash; print the raw links once to the terminal for the admin to share. Raw tokens never go to git or logs.
- Seed the daily slice size setting (8 lines = 4 pairs). Add the settings table to the Supabase schema draft.
- The ABY 2A hiwar library is NOT seeded by the script. The admin loads it once with "Muat pustaka hiwar" in the Atur screen. Every hiwar starts as `belum diperiksa`.
- Turn off the build-time auto-load of `output/hiwar-aby2a.json` in `src/repo.js` for production builds, so textbook text no longer ends up in `dist/`.
- The seed script refuses to run without explicit production environment variables, and never reads `src/lib/seed.js` dummy data.
- Explicitly not seeded: submissions, corrections, model recordings, schedule, push subscriptions, reminder log. They come from use; the ustadz creates the schedule.

## Capabilities

### New Capabilities
- `production-seed`: what the initial production database contains (roster, per-person zone and reminder time, slice size setting), how it is loaded safely, and what is deliberately left empty.

### Modified Capabilities
- `personal-links`: tokens are stored only as hashes; the raw link is shown once when issued (at seed time or when the admin adds or reissues a link).

`lesson-content` already forbids textbook text in build output; the build-time auto-load is a violation of it, so it is fixed without a spec change.

## Impact

- New: production seed script under `scripts/` (needs the Supabase service key from `.env`, ignored by git).
- Changed: `supabase/rls.sql` (settings table; `orang.token_hash` becomes required), `src/repo.js` (no auto-load of the ABY file in production builds).
- Depends on the "install Supabase" work: anonymous sessions and the token-to-`auth.uid()` mapping, the `jadwal` table, and the audio bucket rules are not designed here.
- Out of scope: schedule creation, the Supabase repo implementation, the audio bucket, the 30-day recording cleanup, VAPID keys and the push scheduler.
