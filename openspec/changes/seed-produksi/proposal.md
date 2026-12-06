# Proposal

## Why

The app runs only on in-memory dummy data (`src/lib/seed.js`). Before the real class (7 participants, 1 ustadz) can use it on Supabase, the production database needs the real roster and settings, loaded safely: no dummy tokens, no raw tokens at rest, and no textbook text committed or bundled.

## What Changes

- Seed the real roster of 8 people into the production `orang` table: 7 participants (1 akhwat, 6 ikhwan) and 1 ustadz.
  - One ikhwan participant also holds the admin role (the project owner). The ustadz is not an admin and not a participant, and has no gender.
  - All are in Asia/Jakarta (WIB) except one ikhwan participant in Asia/Seoul (KST, UTC+9).
  - Every participant gets reminder time 18:00 in their own zone (they can change it later); the ustadz gets none.
  - The roster (real names, gender, zone) lives in a git-ignored private file, not in the repo: the repo is public and open source, and only invented names may be tracked. The seed script reads that file.
- Generate one random personal-link token per person at seed time. Store only its hash; print the raw links once to the terminal for the admin to share. Raw tokens never go to git or logs.
- Seed the class schedule setting `kelas` (Tuesday 05:15 Asia/Jakarta, which starts each class week) through the defaults of the single-row settings table. Add that table to the Supabase schema draft.
- The Qur'an text, morphology and word meanings live in the repository (`data/quran/`) and are not seeded. No verse is checked at the start: the ustadz checks verses and picks the week's pattern before the first quiz can be made.
- The seed script refuses to run without explicit production environment variables, and never reads `src/lib/seed.js` dummy data.
- Explicitly not seeded: quiz results, weekly recitations, corrections, checked verses and meaning edits, the week's pattern and verse choices, push subscriptions, reminder log. They come from use.

## Capabilities

### New Capabilities
- `production-seed`: what the initial production database contains (roster, per-person zone and reminder time, class schedule setting), how it is loaded safely, and what is deliberately left empty.

### Modified Capabilities
- `personal-links`: tokens are stored only as hashes; the raw link is shown once when issued (at seed time or when the admin adds or reissues a link).

The earlier build-time auto-load of textbook text was removed together with the dialogue features by `quran-understanding`; nothing in this change needs it.

## Impact

- New: production seed script under `scripts/` (needs the Supabase service key from `.env`, ignored by git).
- Changed: `supabase/rls.sql` (settings table with the class schedule; `orang.token_hash` becomes required).
- Depends on the "install Supabase" work: anonymous sessions and the token-to-`auth.uid()` mapping, and the audio bucket rules are not designed here.
- Out of scope: the Supabase repo implementation, the audio bucket, the 30-day recording cleanup, VAPID keys and the push scheduler.
