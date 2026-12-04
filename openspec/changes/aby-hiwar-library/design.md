# Design

## Context

- `assets/V2-Arabiyah-Baina-Yadaik-2-A.pdf` is 258 scanned pages with no text layer (`pdftotext` returns nothing). The one dialogue extracted so far (`output/dialog-hal-pdf030.json`, PDF page 30 = book page 2) was read visually from a 300 dpi page image, with one line carrying a doubt note.
- Hiwars live in the dummy repo (`src/lib/repo-lokal.js`) as `{ id, judul, baris: [{ no, peran, teks }] }`, coming from `seed.js` or the admin's "Tambah hiwar" form. The dummy repo resets on page refresh.
- A schedule entry stores `hiwarId`, `dari`, `sampai` (line numbers) and optionally `model` audio. `rencanaJadwal` in `src/lib/jadwal.js` already computes the daily split.
- `jadwalHari` returns only the slice's lines; the participant screen never sees the rest.
- Textbook text must never be in git or `dist/`. `assets/` and `output/` are gitignored.

## Goals / Non-Goals

**Goals:**
- One automated extraction run over 2A, producing a file the app can load.
- The ustadz checks a hiwar in the same place he schedules it, with no separate review screen.
- Line numbers referenced by schedules and model audio never shift.

**Non-Goals:**
- A perfect extraction. Doubt notes and the ustadz's preview are the safety net.
- Re-slicing existing schedules after a structural edit, or a "copy as new hiwar" action.
- Supabase wiring. This change only extends the RLS draft.

## Decisions

### Extraction: render page images, read them with a vision model, write one JSON file

Render pages with `pdftoppm -r 300` into `output/halaman/`, then have an agent session read each page image and write lines, roles and doubt notes using the existing `dialog-hal-pdf030.json` shape, extended with `unit`, `urutan` (the dialogue's place in its unit) and `halaman_buku`. Pages without a dialogue are skipped by finding headings such as «الحوار». All dialogues are merged into `output/hiwar-aby2a.json`.

- Alternative: Tesseract Arabic OCR. Rejected: it drops or garbles harakat, which is exactly what matters here.
- Alternative: extract unit by unit as the class advances. Rejected by the owner: one run is less total work.
- Doubt notes are written for any line where a mark is unclear, stained, handwritten-over or cut off, so the ustadz's attention goes where the risk is.

### Loading: the admin picks the file in Atur, the browser parses it

A "Muat pustaka hiwar" file input in Atur reads the JSON in the browser and calls a new repo method that validates it and adds hiwars. Ids are derived from the source (`aby2a-u<unit>-<urutan>`), so loading twice skips hiwars already present and keeps the ustadz's edits.

- Alternative: `import` the file from `output/` in Vite. Rejected: it would be bundled into `dist/` and break the copyright rule.
- Alternative: a Node import script. Right for Supabase later (service key, writes rows once), but in the dummy phase the data lives in the browser, so it cannot be used yet.
- Trade-off: in the dummy phase the library is lost on refresh and must be loaded again. Acceptable until Supabase is wired.

### Review status and lock are derived from schedules

- `status` (`belum diperiksa` / `diperiksa`) is stored on the hiwar and set to `diperiksa` when the ustadz saves a schedule for it.
- "Scheduled" is not a stored flag: a hiwar is locked when any schedule entry references its id. This cannot drift out of sync with the schedule.
- The repo enforces the lock (`ubahHiwar` rejects a changed line count or order on a locked hiwar), not only the UI. Same pattern as access checks today.

### Editing: a draft in the form, saved together with the schedule

The preview holds an editable copy of the hiwar in component state. "Simpan jadwal" first saves the hiwar (`ubahHiwar`), then the schedule entries. Picking another hiwar discards the draft. Lines are renumbered on add/delete while the hiwar is unlocked.

- Alternative: auto-save every keystroke. Rejected: a half-finished edit would reach participants and the "leave without saving" behaviour would be lost.
- Text edits on a locked hiwar keep existing model audio. The fixes are expected to be small (a vowel mark), and dropping the ustadz's recording for that would cost more than it saves.

### Preview and split use existing code

The daily split in the preview calls `rencanaJadwal` with the form values and draws a divider with the date before each day's first line. No new scheduling logic.

### Two sides, not two speakers

A day's role stays "A" or "B" (`peranHari`). Each hiwar has an optional `sisi` map (speaker label -> 'A' | 'B') that overrides the default of alternating by first appearance. The effective map is computed on read, so renaming a speaker or editing lines never leaves a stale entry: labels without an override fall back to the default. `ubahHiwar` accepts `sisi`, drops entries for labels that no longer exist and refuses a map that leaves a side empty (two or more speakers). Changing sides is not a structural edit, so it is allowed after scheduling. `jadwalHari` returns the effective map and Latihan marks every line whose speaker is on today's side as "bagianmu".

- Alternative: pick sides by position in the slice. Rejected: the same speaker could switch sides between days.
- Alternative: one participant per speaker. Rejected: the class does the hiwar as two roles, so one side voices several speakers.

### Side has no line in today's slice

When none of today's lines belong to the participant's side, Latihan marks the whole slice as theirs and the recording step covers all of it. The day counts as submitted once they send it, as usual. Rare with alternation and 8-line slices.

### Full hiwar for participants

`jadwalHari` also returns the full line list of the hiwar. Latihan adds a "Lihat seluruh hiwar" collapsible with today's lines highlighted, rendered only when the recorder is not in the `merekam` state. Who may read hiwar text: every class member (participants, ustadz, admin). Who may edit: the ustadz. Who may load the library: the admin. The RLS draft in `supabase/rls.sql` gets matching policies for a `hiwar` table.

## Risks / Trade-offs

- [An unflagged harakat error slips through because the ustadz skims] → Doubt notes highlight the riskiest lines; text stays editable after scheduling; his corrections on recordings catch errors in practice.
- [The vision model misreads a whole page, e.g. merges two dialogues] → The ustadz can add, delete and fix lines before first scheduling; the dev can fix the JSON and reload (new ids only, so a fixed hiwar that was already loaded needs its id changed or the repo cleared).
- [Extraction file lost, since it is gitignored] → Keep a copy with the PDF outside the repo; the run can be repeated from the PDF.
- [A day's slice may contain no line of one side, e.g. a long run by one speaker] → The recording step then has nothing to record for that side; the preview's daily split shows each side's lines per day so the ustadz can adjust the start line or sides. Decided: the participant then records the whole slice (see Decisions).

## Open Questions

- Should the extraction also include the reading passages or only the «الحوار» dialogues? Only dialogues are planned; adding passages later does not change this design.
