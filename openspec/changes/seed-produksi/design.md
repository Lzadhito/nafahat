# Design

## Context

Today `src/repo.js` builds an in-memory repo from `src/lib/seed.js` (invented names, plaintext tokens such as `tok-ust`) and, at dev/build time, auto-loads `output/hiwar-aby2a.json` through `import.meta.glob`. `supabase/rls.sql` is an unexecuted draft with `orang`, `setoran`, `koreksi`, `hiwar`; it has no settings table and no `jadwal` table, and `token_hash` is optional. The token-to-`auth.uid()` mapping (anonymous Supabase sessions) is decided in principle but not designed. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- One repeatable, safe way to put the real roster and class settings into the production Supabase project.
- Real names, tokens and textbook text never touch git or the deployed bundle.

**Non-Goals:**
- Designing the token-to-session mapping, the `jadwal` table, the audio bucket, the 30-day cleanup, VAPID keys, or the push scheduler. They belong to the "install Supabase" work; this change only needs `orang.token_hash` and the settings table.
- Seeding schedule, usage data, or the ABY library.

## Decisions

**1. Seed is a Node script in `scripts/`, run once by the owner with the Supabase service key.**
Service key comes from `.env` (already git-ignored) and is never used by the browser. Alternative: SQL file via the dashboard. Rejected: tokens must be generated and hashed, which SQL alone does awkwardly, and the raw links must be printed once.

**2. Roster lives in a private, git-ignored file (e.g. `output/roster.json`, under the already-ignored `output/`).**
The repo is public and open source; only invented names may be tracked (STATUS.md). The script validates the file (8 people, exactly one admin, one ustadz only, valid IANA zones, gender present for participants only) before writing anything. Alternative: commit the roster. Rejected for privacy. Alternative: environment variable. Rejected: awkward for 8 records.

**3. Tokens: 128-bit random, stored as SHA-256 hash.**
Tokens are high-entropy, so an unsalted fast hash is sufficient and lets the server look a token up by hash. Raw links are printed once to the terminal. A lost link is reissued by the admin (`buatUlangToken` equivalent), not recovered. Alternative: bcrypt/argon2. Rejected: pointless for high-entropy tokens and prevents indexed lookup.

**4. Settings: a single-row `pengaturan` table (`ukuran_potongan int default 8`).**
Replaces the in-memory `ukuranPotongan`. Readable by class members, writable by admin only via RLS. Alternative: key-value table. Rejected: one setting today; add columns when needed.

**5. Guard: all-or-nothing, run-once.**
The script requires explicit production env vars, refuses if `orang` is non-empty, and inserts in one transaction. It never imports `src/lib/seed.js`. This prevents both dummy data and double seeding (which would orphan issued links).

**6. ABY library via the admin's "Muat pustaka hiwar", not the seed.**
Keeps textbook text out of scripts and repo, and reuses the existing load path (does not overwrite existing dialogues). Statuses start `belum diperiksa`; 175 of 228 lines are flagged doubtful, so the ustadz must check them before scheduling.

**7. Remove the build-time auto-load from `src/repo.js` for production.**
Gate it behind the dummy/dev repo only (the Supabase repo will not use it). It currently puts textbook text into `dist/`, violating the existing `lesson-content` rule. Alternative: keep it for dev only via a mode check. Acceptable as long as production builds contain no textbook text; verified by a build-output scan.

## Risks / Trade-offs

- Seed depends on tables that do not exist yet (`pengaturan`, required `token_hash`) → apply the updated `rls.sql` to the project first, in the same change.
- Printed links can scroll away or be pasted into chat → admin can reissue any link; the script prints them once and suggests saving to a password manager.
- The UTC+9 offset means the Seoul participant's day changes 2 hours earlier → already handled by per-person local dates; seed only stores the zone.
- Token mapping design is still open → the hash column is stable either way; the mapping can change without reseeding.

## Migration Plan

1. Update and apply `supabase/rls.sql` (settings table, required `token_hash`) to the production project.
2. Create the private roster file; set production env vars in `.env`.
3. Run the seed; save the 8 printed links; share each link privately.
4. Admin signs in, loads the ABY library in Atur.
5. Ustadz checks the dialogues and creates the first schedule.

Rollback: before anyone has used the app, truncate `orang` and `pengaturan` and re-run the seed (all links change). After use, do not reseed; reissue links individually instead.
