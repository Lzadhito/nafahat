# Design

## Context

Today the app is a Vite + React SPA that builds a single in-memory repo in `src/repo.js` (`buatRepo` from `src/lib/repo-lokal.js`, about 35 async methods) and calls it directly from the screens. Every method takes the acting person's id as its first argument (`bacaKuis(lihatId)`, `periksaAyat(ustadzId, ...)`). That is safe only because nothing is remote. Pure rules live in `src/lib/akses.js`, `pekan.js`, `kuis.js`, `tata-bahasa.js`, `arab.js` and run unchanged in a Worker. Qur'an data is `data/quran/surah/NNN.json` (one file per surah) plus the pattern index `data/quran/pola/*.json`, loaded lazily by `src/lib/quran.js` through `import.meta.glob`. Audio is a `blob:` URL string held in memory. Reminders are `server/pengingat.js` (scheduler logic with a daily and a weekly kind, plus a Node-only sender using `web-push`). Hosting is Cloudflare static assets (`wrangler.jsonc`) and a separate Netlify site. See proposal.md for why Supabase is dropped.

Free-plan limits that shape everything (Workers Free, D1 Free): 10 ms CPU per request or cron run (waiting on D1 or `fetch` is not counted), 50 D1 queries and 50 subrequests per invocation, 2 MB per D1 row, 500 MB per database, 5 cron triggers per account, 100k requests per day.

## Goals / Non-Goals

**Goals:**
- One Worker serves the static site, the data interface and the cron jobs on one origin, at no cost and with hard (refusing, never billing) limits.
- Screens, repo interface and Indonesian texts stay as they are. The browser swaps one repo implementation for another.
- The access rules are enforced by code that cannot be bypassed from a client, and are covered by the same tests as the local repo.

**Non-Goals:**
- Changing any visibility rule, product flow or screen.
- R2, Durable Objects, Queues, or any paid feature.
- Designing the production seed (owned by `seed-produksi`, to be retargeted).

## Decisions

**1. One Worker with static assets, `/api/*` runs the Worker first.**
`wrangler.jsonc` gets `main`, `assets.run_worker_first: ["/api/*"]`, a D1 binding and two crons. Everything else is still served as static files with the single-page fallback, so unknown paths return the entry page but `/api/...` never does (spec: Data interface path). Alternative: keep the site on Netlify and call the Worker cross-origin. Rejected: CORS, two deployments, and the personal link would point at a different host from the API.

**2. The Worker keeps the repo interface and exposes it as a method table, not as arbitrary RPC.**
`POST /api/<method>` with a JSON array of arguments. An explicit table lists each exposed method and whether its first argument is the acting person. For those methods the Worker **discards what the client sent as first argument and substitutes the person found from the token**. Methods not in the table (including `pengingatSiap`, `catatPengingat`, which are scheduler-only) return 404. The table is a plain object lookup guarded with `Object.hasOwn`, so names like `constructor` or `__proto__` cannot be dispatched.
Alternative: hand-written REST routes per method. Rejected: about 35 routes and a second set of names for no gain at 8 users. Alternative: send `lihatId` and verify it equals the token's owner. Rejected: substituting is simpler and cannot be forgotten in one method.

**3. Credential is the personal-link token in an `Authorization: Bearer` header.**
Tokens are 128-bit random hex generated in the Worker. D1 stores only `sha256(token)` (`token_hash`, unique index); every request does one lookup by hash. The lookup row (id, roles, gender, zone, reminder time) is passed to the per-request repo, so most methods need no second query for the caller. Only `POST /api/masuk` is reachable with a token for an unknown caller; it returns the person or the same 401 as everywhere else. A bearer header rather than a cookie means there is no ambient credential and so no CSRF; no CORS headers are sent, so other origins cannot read responses. Today `src/App.jsx` reads the token only from `?t=` and does not store it, although `personal-links` already requires the session to be remembered; the HTTP client therefore also stores the token in `localStorage` after a successful `masuk` and falls back to it when the address has none. The token is never logged: no `console.log` of requests, and Worker observability stays off or is checked for header capture.
Alternative: signed session cookie after the first link visit. Rejected: needs a signing secret and expiry handling for no benefit at this scale, and the iPhone home-screen app has separate storage anyway (already specified in `reminders`).

**4. D1 repo mirrors `repo-lokal.js` method for method; tables replace the in-memory collections.**
Tables:
- `orang` (with `token_hash`, `jam`)
- `pengaturan` (single row: `kelas_hari`, `kelas_jam`, `kelas_zona`)
- `ayat_diperiksa` (`surah`, `ayat`, `arti` JSON of the ustadz's meaning edits by word number, `oleh`, `waktu`; primary key `(surah, ayat)`)
- `pekan` (`awal` ISO week key as primary key, `pola`, `ayat` JSON, `bacaan` JSON)
- `kuis` (`pemilik`, `tanggal`, `jawaban` JSON, `benar`, `waktu`; `unique(pemilik, tanggal)`)
- `rekaman` (`id`, `pemilik`, `pekan`, `surah`, `ayat`, `audio_id`, `waktu`; `unique(pemilik, pekan)`)
- `koreksi` (`id`, `rekaman_id`, `isi`, `audio_id`, `waktu`)
- `audio`
- `langganan` (`orang_id`, `endpoint`, JSON)
- `pengingat_terkirim` (`orang_id`, `jenis`, `tanggal`)

Schema lives in `migrations/` and is applied with `wrangler d1 migrations apply`. Rules that must not be raced use constraints rather than check-then-write: one quiz result per person per local day and one recitation per person per class week are unique indexes (the first insert wins and a retry returns the stored row), and a recitation with its audio is one `batch` (atomic). The "checked verses only" rule for week choices is enforced in the repo before writing. `bolehDengar` from `akses.js` decides audio and correction access and `bolehLihatKuis` decides quiz results, exactly as in the local repo. Refusals use the existing `Ditolak` (403) with one message for "missing" and "not allowed".
Alternative: SQL-only enforcement with views or triggers, mimicking RLS. Rejected: SQLite has no RLS, and the gateway is the only entry anyway.

**5. Qur'an data stays in static files; the Worker reads it through the assets binding.**
Surah files are read-only and public, so they are not loaded into D1 (14 MB would consume the free database for no benefit, and D1 limits row size). The D1 repo receives a surah loader like the local repo does, backed by `env.ASSETS.fetch('/data/quran/surah/NNN.json')`, and a pattern loader for `data/quran/pola/*.json`; the browser keeps its `import.meta.glob` loaders for the screens that show verses. The browser never sends verse text to the Worker, so the Worker never trusts client data for quiz answers: `selesaiKuis` recomputes the day's quiz and scores the submitted choices itself.
Risk: parsing a large surah file (Al-Baqarah) may cost several milliseconds of CPU, and a quiz uses several checked verses. Mitigation in the plan: measure first (task 5.4); if too slow, store a compact per-verse copy of each checked verse in `ayat_diperiksa` at the moment the ustadz checks it, so quiz generation reads only D1. The choice does not change the repo interface.

**6. Audio lives in its own table and is moved over HTTP as binary.**
`audio(id, mime, bytes BLOB, dibuat)`, referenced from `rekaman` and from `koreksi` (voice correction). Keeping bytes out of `rekaman` keeps listing and queue queries light, and lets cleanup delete audio without touching the rows. Upload is a binary `PUT`/`POST` body, not base64 JSON. The Worker rejects anything over about 1.9 MB with an Indonesian message; the client stops recording at about 90 seconds, which is about 0.7 MB at 64 kbps, so the byte cap is only a safety limit. Playback: `<audio src>` cannot send a header, so the HTTP client fetches `GET /api/audio/<id>` with the token and returns a `blob:` URL, which is the shape the screens already receive. It does this eagerly for the single recording a screen opens and for the ustadz's weekly queue (at most 7 recordings, a few MB). This keeps every screen unchanged; lazy loading per recording is the alternative if the queue ever gets heavy.

**7. Shared tests run against both repos.**
`repo.test.js`, `fitur.test.js`, `kuis.test.js` and `rekaman.test.js` are turned into a contract suite parameterised by repo factory: local repo as today, D1 repo on a local D1 from Miniflare (`new Miniflare({ d1Databases })`, usable from plain Vitest). A helper loads the `dummy` data into D1, hashing its tokens. Extra Worker tests cover what only exists there: token handling and identity substitution, the method allowlist, the audio size cap, same refusal for missing and forbidden audio, and a **query counter** around the D1 binding asserting each exposed method stays well below 50 queries. Whether Vitest 5 works with `@cloudflare/vitest-pool-workers` is unverified; plain Miniflare avoids needing it.

**8. Cron Triggers replace GitHub Actions: `*/5 * * * *` and one daily run.**
`scheduled(event)` dispatches on `event.cron`. The 5-minute run calls the existing `jalankanPengingat(repo, kirim)`, which sends the daily and the weekly reminder as separate kinds. Its logic is already late-tolerant (it still sends up to 120 minutes after the set time), so the run can safely process at most N people per invocation if CPU turns out to be tight. The daily run (UTC, early morning WIB) deletes `audio` older than 30 days. `rekaman` and `koreksi` rows stay; playback of an expired recording returns no audio. This assumes the answer to open question 2 in proposal.md.

**9. Push sender uses Web Crypto, not `web-push`.**
`web-push` needs Node crypto and does not run in Workers. Use `@mmmike/web-push` (MIT, zero dependencies, built on `fetch` and Web Crypto, aimed at Workers). Its maturity is not verified here; the fallback is about 100 lines of RFC 8291/8292 on `crypto.subtle`. `server/pengingat.js` is reduced to the pure scheduler logic (no `node:` imports, no CLI block, no top-level await) so the Worker can bundle it. VAPID keys: public key stays in `src/vapid-publik.js`; private key and subject become Worker secrets (`wrangler secret put`), and `.dev.vars` is git-ignored. `scripts/buat-kunci.js` switches to the library's key generator.

**10. Dev and build selection.**
`npm run dev` keeps the in-memory dummy repo (fast, no Worker). A second mode runs `wrangler dev` with local D1 and has Vite proxy `/api` to it. `src/repo.js` picks the repo from a build-time constant, and production builds use only the HTTP client, so the dummy tokens (`tok-...`) and dummy data never reach `dist/`. A build-output scan must show no PDFs, audio or textbook text in `dist/`.

## Risks / Trade-offs

- [Web Push encryption may exceed 10 ms CPU when several participants share one reminder time] → measure on the deployed Worker with one and with seven sends; if too close, cap sends per run and let the 5-minute cadence and the 120-minute grace spread them. Local `wrangler dev` does not enforce this limit, so it cannot show it.
- [Quiz generation parses Qur'an surah files in the Worker] → see decision 5: measure, then store compact checked verses in D1 if needed.
- [50 queries per request] → per-request memo of the caller, one query for the checked verses, multi-row inserts where needed; enforced by the query-counter test. Whether each statement inside `batch` counts as a query is not confirmed; assume it does.
- [Free daily limits are shared by everything: 5M rows read, 100k rows written per day] → 8 users are far below this; the board and queue queries must be indexed by `(pemilik, tanggal)` and `(pemilik, pekan)` rather than scanned.
- [A token in the `?t=` address lands in browser history] → unchanged from today; reissuing a link is already supported.
- [Single D1 database, no access from clients] → backups: D1 Time Travel is 7 days on Free; the roster, settings and checked verses are recreatable, audio is intentionally short-lived.
- [Dropping the database-level rule weakens defense in depth: one missing check leaks audio] → every audio read goes through one function that calls `bolehDengar`; the contract suite asserts refusal for every non-owner, non-ustadz role including the admin.
- [Moving off Netlify changes the site address] → no links have been shared yet, so nothing breaks.

## Migration Plan

1. Owner creates the D1 database (`wrangler d1 create`), puts its id in `wrangler.jsonc`, and applies migrations to local and remote.
2. Implement and test locally (contract suite on Miniflare, `wrangler dev` with the proxied app).
3. Owner generates VAPID keys and sets the Worker secrets; first deploy to `*.workers.dev` (requires owner approval; the agent does not deploy by itself).
4. Retarget `seed-produksi` (roster, hashed tokens shown once, `pengaturan` with the class schedule) to D1 and run it against the remote database. Do not apply it as written (it targets Supabase).
5. Ustadz checks the first verses and picks the week's pattern; test on real phones (microphone needs HTTPS, which `workers.dev` provides).
6. Retire Netlify manually from its dashboard once the Worker works; remove `netlify.toml`, `supabase/` and Supabase wording in `README.md` and `STATUS.md`.

Rollback: before real use, redeploy the previous version or delete and recreate the D1 database and reseed. After real use, roll back code only; migrations are additive.

## Open Questions

- Worker name and address. `wrangler.jsonc` still says `kelas-arab`, while the app is now named "Nafahat"; the name decides the `workers.dev` host. Safe to decide at first deploy.
- Whether the 90-second recording cap holds for long verses (see proposal open question 1). The byte cap in decision 6 holds regardless.
