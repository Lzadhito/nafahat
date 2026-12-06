# Proposal

## Why

The earlier layout put everything for the participant and the ustadz on one long page, with admin and the weekly-preparation form mixed into the ustadz's screen. The ustadz's real job each day is to review submissions, yet the first thing shown was the preparation form. With up to 7 submissions a day, the review list also became very long (about 2.5 phone screens).

## What Changes

- Bring back a bottom menu that shows only the pages of the person's roles: **Koreksi** (ustadz), **Latihan** (participant), **Kelas** (everyone), **Atur** (admin).
- The app opens on the first page of the menu, so the ustadz lands directly on **Koreksi**, the page for their daily task.
- The Koreksi menu item shows a small badge with the number of today's submissions still awaiting a correction.
- Split Koreksi into read and create: Koreksi only reviews submissions; the weekly-preparation form (pattern, verses, recording verse) moves to its own page `pekan`, opened from a "+ Materi minggu ini" button on Koreksi.
- Make the review list compact for many submissions: progress line and bar ("N dari M sudah dikoreksi"), pending items first with the note box opened on demand, corrected items collapsed to one row whose note opens on tap.
- Remove the admin icon from the header; Atur is now a menu item.

## Capabilities

### New Capabilities

### Modified Capabilities
- `app-delivery`: pages, the bottom menu per role, the opening page, and what `?tab=` may open.
- `ustadz-review`: the daily queue becomes a review-only page with progress and compact rows; weekly preparation becomes a separate page reached from it.

## Impact

- `src/App.jsx` (menu, opening page, `?tab=`), `src/layar/Koreksi.jsx` (compact review list, entry button), `src/ui.jsx` (menu icons, `buka` in context), `src/index.css` (dock safe-area padding).
- `src/layar/PekanUstadz.jsx` is unchanged; it is now shown as the `pekan` page.
- No data, repo, or access-control changes. The akhwat recording rule is untouched.
