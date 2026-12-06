> **ABANDONED (5 Des 2026).** This change was replaced by `quran-understanding`, which removes hiwar and ta'bir from the app. Do NOT apply or archive it: its delta specs would restore the dialogue requirements that `quran-understanding` removes. Delete the folder after `quran-understanding` is archived.

# Proposal

## Why

The ustadz has to type every hiwar himself, and when scheduling he picks one by title and types a start line without seeing any text, which is confusing. The class uses *Al-'Arabiyyah Baina Yadaik* Jilid 2A, so its dialogues can be prepared once from the scanned PDF. Neither the owner nor the ustadz has time to check a library in advance, so the check has to happen at the moment the ustadz picks a hiwar.

## What Changes

- Extract every dialogue in ABY 2A once, automatically, from the page images (the PDF has no text layer). Lines with doubtful vowel marks are flagged. The result stays outside git and the build.
- Load that extraction file into the app as a hiwar library (unit, dialogue, title, book page, lines, flags), with each hiwar marked "belum diperiksa".
- Replace the title-only dropdown in the ustadz's scheduling form with a picker and a **preview**: the full hiwar text, the daily split by date (which lines each day gets), and flagged lines highlighted.
- Make the preview **editable**: the ustadz can fix text, vowel marks and role names, and add or delete lines. Saving the schedule saves his edits and marks the hiwar "diperiksa".
- **Lock rule**: once a hiwar has been scheduled, its line structure (adding, deleting or reordering lines) is locked. Text and role edits stay allowed.
- Participants can open the **full hiwar** of today's slice, with today's lines highlighted. It is not available during the recording step.
- Dialogues with more than two speakers are practised as two **sides** (A and B): each speaker is assigned to a side (default: alternating by first appearance, adjustable by the ustadz), so one participant voices several speakers.
- **BREAKING (product rule)**: the app no longer limits textbook display to the current slice. The ustadz and participants see whole hiwars, as extracted text only, never as page images.
- **BREAKING (product rule)**: textbook text no longer needs a human check before it enters the app. The ustadz's preview before first use replaces it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `lesson-content`: dialogues gain a source page, a per-line doubt flag and a review status; the library can be loaded from an extraction file kept outside the repository; checking moves to the ustadz's preview before first use; whole hiwars may be displayed as text to class members; line structure locks after first scheduling.
- `ustadz-review`: scheduling shows a hiwar picker with an editable preview of the full text, the daily split and the flags.
- `daily-practice`: participants can view the full hiwar of today's slice outside the recording step; the daily role is a side that may cover several speakers.

## Impact

- Code: `src/layar/Koreksi.jsx` (picker, preview, editing), `src/layar/Latihan.jsx` (full-hiwar view), `src/layar/Atur.jsx` (load the library file), `src/lib/repo-lokal.js` (import, edit with lock rule, review status), tests in `src/lib/`.
- Data: hiwar records gain unit, dialogue number, book and PDF page, review status and per-line doubt notes. `supabase/rls.sql` draft gains a hiwar table policy.
- Tooling: a one-time extraction run over `assets/V2-Arabiyah-Baina-Yadaik-2-A.pdf`, writing to `output/` (both gitignored). Needs `pdftoppm` (poppler), already installed.
- Copyright: no textbook text or images enter git or `dist/`. The library reaches the app only by loading the gitignored file at runtime.
- Out of scope: Supabase wiring, other books or jilid, model audio from the publisher, re-slicing schedules after a structural edit, copying a hiwar as a new one.
