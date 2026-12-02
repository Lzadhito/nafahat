# Design

## Context

See proposal.md. Today: `app/app.mjs` (375 lines) holds all screens as functions returning `{html, bind}`; state is module variables; `tampil()` re-renders. Logic modules (`akses`, `papan`, `repo-lokal`, `seed`) are pure and tested. Hosting must be free with hard limits; Supabase (later) owns data, auth, audio and the akhwat access rule, so no app server is needed. The Fase 0 server needs ffmpeg and stays a local tool.

## Goals / Non-Goals

**Goals:**
- Same screens, texts, classes and behavior, ported to React components.
- One project, one test runner, one build.
- Deployable by connecting the repo to Cloudflare.

**Non-Goals:**
- Supabase repo, push scheduler, audio conversion in the browser, license/Code of Conduct, routing library, TypeScript.

## Decisions

- **Vite + React SPA, no server.** CSR only, as the owner required. Alternatives: TanStack Start/Next (bring an SSR runtime to switch off; free serverless memory resets so dummy data cannot live there), Hono server (needs an always-on host; no free host fits without sleeping or billing).
- **Cloudflare Workers static assets** with `not_found_handling: single-page-application`, no Worker script. Alternatives: Netlify (pauses at 300 credits, 2026 reports of wrongly blocked deploys), Fly.io (bills past $5), Render (sleeps, random restarts). Deploy through Cloudflare's Git integration, so no wrangler dependency.
- **Logic moved unchanged** into `src/lib/` (git mv, imports renamed). The UI depends on the repo only through its async methods, so the Supabase repo can replace it later.
- **State by hooks, not a library.** `App` holds the person and tab; a `refresh` counter re-reads from the repo after each action, matching `tampil()`. A `useRekam` hook owns MediaRecorder, the 90 s limit and the timer.
- **No router.** 3–4 tabs kept as state; `?t=` and `?tab=` read once at start.
- **Same markup and daisyUI classes.** React escapes text, so `esc()` goes away. The Arabic rules (`.arab`, `.milik`, `.samar`) move to `src/index.css`.
- **Tests with Vitest**, only changing the `test` import; `node:assert` stays. The Fase 0 test stays a plain node script outside Vitest.
- **Built CSS no longer committed**; Tailwind runs inside Vite.

## Risks / Trade-offs

- [Port changes behavior by accident] → keep markup identical; run all 24 tests plus the 390px browser walkthrough with a fake microphone and compare with `output/demo/` screenshots.
- [Moved relative paths break scripts (VAPID key path, Fase 0 output dir)] → fix and run each script once.
- [Service worker path changes when served from `public/`] → keep it at the site root.
- [No server ffmpeg, so phones may not play each other's recordings] → deferred; Fase 0 phone test decides (record as `audio/mp4` or convert in the browser).
- [Cloudflare static-assets behavior differs from Pages] → verify the SPA fallback with `npm run preview` and the first deploy.

## Migration Plan

1. Work on a branch; files are moved with git mv so history follows.
2. Land in order: setup, moves, UI port, deploy config, docs.
3. Rollback: revert the branch; the old `app/` still exists in history.
