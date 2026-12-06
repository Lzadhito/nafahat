# Design

## Context

Today `src/repo.js` builds an in-memory repo from `src/lib/seed.js` (invented names, plaintext tokens such as `tok-ust`). Qur'an data is read from `data/quran/` inside the repository. `supabase/rls.sql` is an unexecuted draft with `orang`, `pengaturan`, `setoran`, `koreksi`; `token_hash` is required in it, and the settings table holds the class schedule. The token-to-`auth.uid()` mapping (anonymous Supabase sessions) is decided in principle but not designed, and `worker-d1-backend` moves the whole backend to D1. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- One repeatable, safe way to put the real roster and class settings into the production database.
- Real names and tokens never touch git or logs.

**Non-Goals:**
- Designing the token-to-session mapping, the audio storage, the 30-day cleanup, VAPID keys, or the push scheduler. They belong to the backend work; this change only needs `orang.token_hash` and the settings table.
- Seeding usage data or Qur'an data.

## Decisions

**1. Seed is a Node script in `scripts/`, run once by the owner with the database credentials.**
Credentials come from `.env` (already git-ignored) and are never used by the browser. Alternative: SQL file via the dashboard. Rejected: tokens must be generated and hashed, which SQL alone does awkwardly, and the raw links must be printed once.

**2. Roster lives in a private, git-ignored file (e.g. `output/roster.json`, under the already-ignored `output/`).**
The repo is public and open source; only invented names may be tracked (STATUS.md). The script validates the file (8 people, exactly one admin, one ustadz only, valid IANA zones, gender present for participants only) before writing anything. Alternative: commit the roster. Rejected for privacy. Alternative: environment variable. Rejected: awkward for 8 records.

**3. Tokens: 128-bit random, stored as SHA-256 hash.**
Tokens are high-entropy, so an unsalted fast hash is sufficient and lets the server look a token up by hash. Raw links are printed once to the terminal. A lost link is reissued by the admin (`buatUlangToken` equivalent), not recovered. Alternative: bcrypt/argon2. Rejected: pointless for high-entropy tokens and prevents indexed lookup.

**4. Settings: a single-row `pengaturan` table holding the class schedule (`kelas_hari`, `kelas_jam`, `kelas_zona`, default Tuesday 05:15 Asia/Jakarta).**
The seed inserts the row with its defaults, so the schedule exists from day one. Readable by class members, writable by admin only. Alternative: key-value table. Rejected: one setting today; add columns when needed.

**5. Reminder time default 18:00 local.**
The seed gives every participant `18:00`, interpreted in their own zone. A participant can change it later in the app.

**6. Guard: all-or-nothing, run-once.**
The script requires explicit production env vars, refuses if `orang` is non-empty, and inserts in one transaction. It never imports `src/lib/seed.js`. This prevents both dummy data and double seeding (which would orphan issued links).

**7. Nothing from the lessons is seeded.**
The Qur'an data ships with the code (`data/quran/`, GPLv3 with attribution). Checked verses, meaning edits and the week's choices are usage data created by the ustadz. A build-output scan must still show no PDFs, audio or textbook text in `dist/`.

## Risks / Trade-offs

- Seed depends on tables that do not exist yet (`pengaturan`, required `token_hash`) → apply the updated schema to the project first, in the same change.
- Printed links can scroll away or be pasted into chat → admin can reissue any link; the script prints them once and suggests saving to a password manager.
- The UTC+9 offset means the Seoul participant's day changes 2 hours earlier → already handled by per-person local dates; seed only stores the zone.
- Token mapping design is still open → the hash column is stable either way; the mapping can change without reseeding.

## Migration Plan

1. Update and apply the schema (settings table with the class schedule, required `token_hash`) to the production database.
2. Create the private roster file; set production env vars in `.env`.
3. Run the seed; save the 8 printed links; share each link privately.
4. Admin signs in and checks the class schedule in Atur.
5. Ustadz checks the first verses and picks the week's pattern; the quiz becomes available.

Rollback: before anyone has used the app, truncate `orang` and `pengaturan` and re-run the seed (all links change). After use, do not reseed; reissue links individually instead.
