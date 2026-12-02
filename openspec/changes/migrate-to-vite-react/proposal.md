# Proposal

## Why

The app is hand-rolled JavaScript that builds pages from HTML strings (`app/app.mjs`) and is served with `python3 -m http.server`. Logic and tests sit in loose `fase*/` folders. This is hard to extend and does not build or deploy anywhere. The owner wants a real framework, a client-rendered front end only (no SSR), and hosting that is fully free with hard limits (no surprise billing), since the project will be open sourced.

## What Changes

- Replace the string-built UI with a React single-page app built by Vite, rendered entirely in the browser.
- Make the repo root one project: `src/` (app and logic), `server/` (push sending), `scripts/` (key generation, simulation, Fase 0 tool), `public/` (service worker, manifest, icons), `supabase/` (RLS draft).
- Move tests to Vitest; keep all 24 existing tests passing.
- Add a build and deploy setup for Cloudflare Workers static assets (assets only, no Worker code).
- Stop committing the built CSS; it is produced by the build.
- Keep dummy data and the current look: no new features, no Supabase wiring, no behavior change for users.
- Update `STATUS.md` with the new commands, paths and open questions.

## Capabilities

### New Capabilities
- `app-delivery`: how the app is delivered to phones: client-rendered static files, deep links, installable app with push handling, no secrets or copyrighted material shipped.

### Modified Capabilities

None. Participant, ustadz and admin behavior is unchanged; this change must not alter it.

## Impact

- Code: `app/` and `fase0/ fase1/ fase5/ fase6/` are removed; their files move (git mv) into the layout above.
- Dependencies: add `react`, `react-dom`, `vite`, `@vitejs/plugin-react`, `@tailwindcss/vite`, `vitest`; drop `@tailwindcss/cli`.
- Commands: `npm run dev | build | preview | test` replace `python3 -m http.server`, `npm run css` and `node --test`.
- Hosting: Cloudflare (free). Supabase stays for later, as in STATUS.md.
- Out of scope: Supabase repo, push scheduler, audio conversion, license choice, React Router, TypeScript.
