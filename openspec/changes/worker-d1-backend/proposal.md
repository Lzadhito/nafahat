# Proposal

## Why

The app still runs only on in-memory dummy data, and its planned backend, Supabase, cannot be used: the owner's free project slots are already taken. The Cloudflare account already hosts the site and offers a free tier with hard limits (requests are refused, never billed), so one Worker with a D1 database can serve the static site, the API, the reminders and the data on one account with no card. Doing this now, before any real data or links exist, avoids migrating twice.

## What Changes

- Replace the planned Supabase backend with a single Cloudflare Worker plus a D1 database. Audio is stored as BLOBs in D1; R2 is not used (it needs a payment method and bills past its quota).
- The Worker becomes the **only** path to the data (the database cannot be reached from a browser). Every request carries the personal-link token; the Worker looks up the person by token hash and derives the caller's identity from it. The caller's identity is never taken from the request body or query. The existing visibility rule (`bolehDengar`) runs in the Worker before any audio or correction is returned.
- The browser talks to the Worker through an HTTP client that exposes the same repo interface as `src/lib/repo-lokal.js`. A D1 implementation of that interface runs in the Worker and must pass the same repo tests as the local one.
- The site moves from Netlify to the same Worker (static assets plus `/api/*`), so the app and API share one origin. The Netlify site is retired.
- Scheduled work moves to Cron Triggers on the Worker: the 5-minute push reminder run and a daily cleanup of old recordings. GitHub Actions is no longer used. Push is sent with a Web Crypto based library, because the `web-push` package depends on Node crypto and does not run in Workers.
- Qur'an text, morphology and word meanings (`data/quran/`) are not copied into D1: they stay read-only static files served with the site (Qur'an data is public and GPLv3). D1 stores only what people create: the ustadz's checked verses and meaning edits, the week's pattern and verse choices, quiz results, weekly recitations with their corrections, and the class schedule.
- **BREAKING**: the "anonymous Supabase session" decision in `STATUS.md` is dropped; the token is the credential on every request. `supabase/rls.sql` is superseded by a D1 schema.
- **BREAKING**: `app-delivery` currently says the build has "no server code"; the Worker is now server code.
- **BREAKING**: `access-control` currently says the refusal happens "in the database" even when a client queries it directly. A client can no longer reach the database at all; the refusal moves to the Worker as its single gateway.

## Decision Record: Supabase is not used, its data still needs rework

The owner decided not to use Supabase. This is recorded here as the decision of this change; it is not a dependency of the earlier phases. The material written for Supabase stays in the repo for now but is **superseded and must be reworked, not carried over as is**:

- `supabase/rls.sql` (draft schema and RLS): replaced by a D1 schema; RLS has no SQLite equivalent and its rules move into the Worker.
- The data model itself (tables, token handling, settings, audio storage, quiz and recitation tables) is redesigned for D1 and is not assumed to match the Supabase draft.
- `seed-produksi` (roster, hashed tokens, settings seed with the class schedule): its goals hold but its Supabase-specific parts (service key, `auth.uid()`, `rls.sql`) must be rewritten for D1.
- `src/lib/seed.js` dummy data: still used for dev and tests, but its tokens and shape must be adapted to hashed tokens and the D1 loader.
- `STATUS.md` and `README.md` still say Supabase; they are updated when this change is applied.

## Capabilities

### New Capabilities

None. The behavior sits inside the two existing capabilities below.

### Modified Capabilities

- `access-control`: the enforcement point changes from the database to the server as the only route to the data, and identity must come from the token, not from the client.
- `app-delivery`: delivery becomes static files plus a Worker serving `/api/*` on the same origin; the "no server code" statements are reworded accordingly. The rest (client-rendered pages, deep links, installable, no secrets or textbook material in the repo or build) stays.

## Impact

- New: Worker entry and D1 repo implementation, D1 schema and migrations, HTTP repo client, Cron handlers, Web Crypto push sender. `wrangler.jsonc` gains the D1 binding, cron triggers and secrets (VAPID keys).
- Changed: `src/repo.js` (use the HTTP client), `server/pengingat.js` (sender swapped, scheduler logic with its daily and weekly reminders kept), `package.json` (drop `web-push`, add a Workers-compatible push library).
- Superseded: `supabase/` and the Supabase parts of `STATUS.md`, `README.md` and `supabase/README.md`; `netlify.toml` and the Netlify deployment.
- Depends on and overlaps with the in-flight change `seed-produksi`, which is written for Supabase (service key, `rls.sql`, `auth.uid()`). Its goals (real roster, hashed tokens shown once, no textbook text in `dist/`) still hold, but its design and tasks must be retargeted to D1 before it is applied. Its `personal-links` delta (hashed tokens) is not repeated here.
- Free-tier limits that shape the design (Workers Free, D1 Free): 50 D1 queries per request, 10 ms CPU, 2 MB per row (about 4 minutes of audio at 64 kbps), 500 MB per database, 5 cron triggers per account. Parsing Qur'an surah files in the Worker counts against the CPU limit (see design.md).
- Out of scope: new product features, changing visibility rules, moving audio to R2, the 2-week real-use test, and the Phase 0 phone test.

## Open Questions (product decisions, not decided here)

1. Weekly recitations and voice corrections are capped at about 90 seconds (about 0.7 MB at 64 kbps, well under one D1 row). Is that cap final, or do long verses need more? Longer audio would need splitting across rows or R2.
2. After 30 days the audio is deleted. Are the recitation rows (week, verse, owner) and the corrections' text kept as a history for the ustadz? This proposal assumes yes; the board does not depend on them, since it comes from quiz results.
3. Should the existing Netlify site, which may still serve textbook text from an earlier build, be deleted once the Worker is live? This is a manual step in the Netlify dashboard.
