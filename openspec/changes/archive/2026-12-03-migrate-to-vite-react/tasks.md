# Tasks

## 1. Project setup

- [x] 1.1 Install `react react-dom` and dev deps `vite @vitejs/plugin-react @tailwindcss/vite vitest`; remove `@tailwindcss/cli`. Verify `npm ls` shows them and `package.json` scripts `dev build preview test` exist.
- [x] 1.2 Add `vite.config.js` (react + tailwind plugins, Vitest includes `src`, `server`, `scripts` tests but not `scripts/fase0`) and point `index.html` at `/src/main.jsx`. Verify `npm run build` produces `dist/`.
- [x] 1.3 Add `.gitignore` entry for `dist/` and stop tracking `app/style.css`. Verify `git status` shows no built CSS.

## 2. Move logic and tests (already moved with git mv; finish and verify)

- [x] 2.1 Fix remaining paths: `scripts/buat-kunci.js` writes `src/vapid-publik.js`, Fase 0 server writes to `output/fase0`. Verify `node scripts/buat-kunci.js` stops safely when `.env` exists (or generates keys in a temp copy) and `node scripts/fase0/test.mjs` passes.
- [x] 2.2 Run `npm test`. Verify all 24 tests pass under Vitest.
- [x] 2.3 Verify `node scripts/demo.js` and `node scripts/simulasi.js` still run.

## 3. Port the UI to React

- [x] 3.1 Create `src/main.jsx`, `src/App.jsx`, `src/ui.jsx` (Kepala, Kartu, Langkah, icons), and `src/index.css` with `@source "./"`. Verify the shell shows header, demo person picker, dock tabs and "Tautan tidak dikenal." for an unknown `?t=`.
- [x] 3.2 Create `src/useRekam.js` (MediaRecorder, 90 s limit, timer, retake). Verify with a fake microphone: record, stop, play back, retake.
- [x] 3.3 Port Latihan (stage 1) and Tabir (stage 2) screens, including send and play joint conversation. Verify the full flow at 390px for an ikhwan and an akhwat.
- [x] 3.4 Port Pengingat (push opt-in) and register `/sw.js`. Verify the opt-in shows its error messages and the service worker registers.
- [x] 3.5 Port Kelas, Koreksi and Atur screens. Verify note sending, schedule saving, reminder time, new link and adding a hiwar.
- [x] 3.6 Delete `app/`. Verify the app no longer references it and compare screenshots with `output/demo/`.

## 4. Deploy config

- [x] 4.1 Add `wrangler.jsonc` (static assets from `./dist`, SPA fallback, no Worker script). Verify `npm run build` then `npm run preview` serve a deep link such as `/?t=tok-i1`.
- [x] 4.2 Verify the build output and tracked files contain no `.env`, private VAPID key, PDF or audio (spec: No secrets in the repo).

## 5. Docs

- [x] 5.1 Update `STATUS.md` (stack decision, new commands and paths, new open questions from the plan) and `supabase/README.md` paths. Verify every command and path written there runs or exists.
