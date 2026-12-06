# Tasks

Assumes the answers proposed in proposal.md open questions 1 and 2 (recordings capped at about 90 seconds; audio deleted after 30 days, recitation rows kept). Revisit groups 4 and 6 if the owner decides otherwise.

## 1. Worker skeleton and local D1

- [ ] 1.1 Add `wrangler` and `miniflare` as dev dependencies; create `worker/index.js` that answers `GET /api/ping` with JSON. Verify with `npx wrangler dev` and `curl localhost:<port>/api/ping`.
- [ ] 1.2 Update `wrangler.jsonc`: `main`, D1 binding, `assets.run_worker_first: ["/api/*"]` (keep the single-page fallback), crons `*/5 * * * *` and a daily one. Verify `curl /api/nope` returns a JSON 404 while `curl /some/path` returns the entry page.
- [ ] 1.3 Write `migrations/0001_init.sql` with the tables, unique indexes and `(pemilik, tanggal)` / `(pemilik, pekan)` indexes from design decision 4. Verify `wrangler d1 migrations apply --local` succeeds and `.schema` shows no raw-token column.
- [ ] 1.4 Add `.dev.vars` and `.wrangler/` to `.gitignore`. Verify `git status` ignores them after creating empty files.
- [ ] 1.5 Reconcile the D1 schema with the old material: list every Supabase-era data artifact (`supabase/rls.sql`, `src/lib/seed.js`, the `seed-produksi` roster and settings) and mark each as carried over, rewritten or dropped, in a short table appended to design.md. Verify the table covers every table and column in `rls.sql` and that the D1 migration in 1.3 follows it.

## 2. D1 repo and shared contract tests

- [ ] 2.1 Turn `repo.test.js`, `fitur.test.js`, `kuis.test.js` and `rekaman.test.js` into a suite parameterised by repo factory; add a test helper that builds a Miniflare D1, applies the migration and loads `dummy` with hashed tokens. Verify `npm test` still passes for the local repo with the suite unchanged in meaning.
- [ ] 2.2 Implement `worker/repo-d1.js` for identity, orang, rekaman, koreksi and papan methods, reusing `akses.js`; a recitation plus its audio in one `batch`, duplicate rule via the unique index. Verify the contract suite passes for these methods against D1, including refusal for admin, other ikhwan and other akhwat.
- [ ] 2.3 Implement the remaining methods (checked verses and meaning edits, week choices, pattern search, quiz read and finish, class schedule, reminder time, subscriptions, reminders, `buatUlangToken`) with token generation (128-bit) and SHA-256 storage, and the surah and pattern loaders over `env.ASSETS` (design decision 5). Verify the whole contract suite is green against D1 and that no raw token is readable from any table after `tambahOrang` and `buatUlangToken`.
- [ ] 2.4 Add a query-counter wrapper around the D1 binding in tests. Verify every method used by screens stays well under 50 queries, including `bacaKuis` and `selesaiKuis` with 20 checked verses and `antreanUstadz` with 7 recitations.

## 3. HTTP gateway

- [ ] 3.1 Implement token authentication in the Worker (Bearer header, hash lookup, per-request caller memo) and `POST /api/masuk`. Verify tests: no token, unknown token and revoked (after `buatUlangToken`) all return the same 401 with no data.
- [ ] 3.2 Implement the method table dispatch with identity substitution and `Object.hasOwn` guard; scheduler-only methods are absent. Verify tests: a participant sending the ustadz's id as first argument still gets participant results or refusal; `/api/pengingatSiap`, `/api/constructor` and `/api/__proto__` return 404.
- [ ] 3.3 Implement audio upload (binary body, size cap about 1.9 MB with an Indonesian error) and `GET /api/audio/<id>` through the single `bolehDengar` check. Verify tests: owner and ustadz succeed; other participants and admin receive the same refusal as for a nonexistent id; oversized upload is refused and stores nothing.
- [ ] 3.4 Confirm no request logging captures `Authorization` or the token. Verify by reading the Worker code and `wrangler.jsonc` (observability off) and a test that exercises an error path and inspects captured console output.

## 4. Browser client

- [ ] 4.1 Write `src/lib/repo-http.js` exposing the same methods as `repo-lokal.js`: calls `/api/<method>`, sends the token header, converts `blob:` audio to an upload on `kirimRekaman` and `tambahKoreksi`, and resolves returned audio ids into authenticated `blob:` URLs for `bacaTugas`, `bacaRekaman`, `daftarKoreksi` and `antreanUstadz`. Verify with unit tests using a fake `fetch` against the real Worker handler.
- [ ] 4.2 Store the token in `localStorage` after a successful `masuk` and use it when `?t=` is absent (personal-links "Session is remembered"); show "Tautan tidak dikenal." for an unknown or revoked token. Verify in the browser at 390px: open with `?t=`, reload without it, still signed in; open with a bad token, see the message and no data.
- [ ] 4.3 Make `src/repo.js` choose between the dummy repo (dev default) and the HTTP client (production builds, and a `dev:api` mode where Vite proxies `/api` to `wrangler dev`). Verify `npm run build` then scan `dist/` for PDFs, audio, textbook text and the string `tok-` (dummy tokens): none found.
- [ ] 4.4 Check each screen that reads audio tolerates an expired recording with no audio (Latihan weekly task, Koreksi) and shows Indonesian text instead of a broken player. Verify in the browser by deleting an audio row in local D1.
- [ ] 4.5 End-to-end in the browser against `wrangler dev` with local D1: the ustadz checks verses, a participant takes the quiz and records the weekly verse with the fake microphone, the ustadz hears it and corrects, the participant sees the correction, and the admin sees no player. Verify with screenshots at 390px of Latihan, Koreksi and Atur.

## 5. Reminders and push

- [ ] 5.1 Reduce `server/pengingat.js` to the pure scheduler logic (no `node:` imports, no CLI block) and move the sender into `worker/push.js` using `@mmmike/web-push` (check its maintenance first; fallback is a Web Crypto implementation of RFC 8291/8292). Verify `server/pengingat.test.js` passes and the Worker bundles (`wrangler deploy --dry-run`).
- [ ] 5.2 Add `scheduled()` dispatch on `event.cron`: 5-minute run calls `jalankanPengingat`, with an optional per-run cap on people. Verify with a test that runs it against D1 with a fake sender at 18:00 WIB and 18:00 KST for different participants (daily and, on Saturday, weekly), and that expired or gone subscriptions (404/410) are removed.
- [ ] 5.3 Replace `web-push` in `scripts/buat-kunci.js` with the library's key generator; the private key and subject become Worker secrets, the public key stays in `src/vapid-publik.js`. Verify the script prints the `wrangler secret put` commands and writes no private key to a tracked file.
- [ ] 5.4 Measure CPU time on the deployed Worker (needs owner approval to deploy): one and seven pushes, and `bacaKuis` and `selesaiKuis` with checked verses in the largest surah (Al-Baqarah). Verify from Workers logs or metrics that each stays under 10 ms CPU; otherwise set the per-run cap, or store compact checked verses in D1 (design decision 5), and record the numbers in design.md.

## 6. Retention

- [ ] 6.1 Implement the daily cron: delete `audio` older than 30 days, keep `rekaman` and `koreksi` rows. Verify with a test using `waktu` injection that audio at 29 days survives and audio at 31 days is deleted, that the rows and the correction texts remain, and that the board is unchanged afterwards.

## 7. Specs, docs and cleanup

- [ ] 7.1 Update `README.md` (lines mentioning Supabase, GitHub Actions and anonymous sessions), `STATUS.md` (decisions, phase table, stack, how to deploy), and `CLAUDE.md` if it names Supabase. Verify with `rg -i "supabase|github actions|netlify"` that only intended historical mentions remain.
- [ ] 7.2 Remove `supabase/` and `netlify.toml`; update the comment in `src/lib/akses.js` that refers to `supabase/rls.sql`. Verify `npm test` and `npm run build` still pass.
- [ ] 7.3 Add the deploy and migration steps (create D1, apply migrations, set secrets, deploy, retire Netlify) to `STATUS.md`. Verify the steps by following them on a clean checkout up to a `--dry-run` deploy.
- [ ] 7.4 Retarget the in-flight `seed-produksi` change to D1 (hashed tokens, `pengaturan`, `wrangler d1 execute` instead of the Supabase service key). Verify `openspec validate seed-produksi` passes and its design no longer mentions Supabase.
- [ ] 7.5 Validate this change with `openspec validate worker-d1-backend --strict`.

## 8. First deployment (owner action, needs approval)

- [ ] 8.1 Owner creates the D1 database and secrets, and the first deploy goes to `*.workers.dev`; apply the seed. Verify on real phones (iPhone and Android): sign in from a link, take the quiz, record and send the weekly verse, hear it back, ustadz corrects, and a different participant's link cannot fetch that audio id (expect the refusal).

## Workflow follow-up

- Archive the change after review; verify `openspec/specs/access-control` and `app-delivery` show the new wording.
- Delete the old Netlify site manually from its dashboard once the Worker is live.
