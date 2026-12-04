# Tasks

## 1. Hiwar data and lock rule (repo)

- [x] 1.1 Extend the hiwar record in `src/lib/repo-lokal.js` with `unit`, `urutan`, `halamanBuku`, `status` ("belum diperiksa" / "diperiksa") and an optional `ragu` note per line; existing hiwars without these fields keep working. Verify `npm test` still passes.
- [x] 1.2 Add `ubahHiwar(ustadzId, hiwarId, { judul, baris })`: ustadz only; renumbers lines; refuses a changed line count or order when any schedule entry references the hiwar (text and role edits allowed, model audio kept). Verify with tests in `src/lib/repo.test.js` or `fitur.test.js`: add/delete before scheduling works and renumbers; add/delete/reorder after scheduling throws `Ditolak` and leaves the count unchanged; a vowel fix after scheduling is saved; a non-ustadz is refused.
- [x] 1.3 Make `jadwalSimpan` mark the hiwar "diperiksa" for stage 1. Verify a test: a loaded hiwar is "belum diperiksa" until its first schedule is saved.
- [x] 1.4 Add `muatPustaka(adminId, data)`: admin only; validates the file shape; adds hiwars with ids `aby2a-u<unit>-<urutan>` that are not yet present, never overwrites existing ones; throws an Indonesian error and adds nothing for an invalid file. Verify tests: first load adds all as "belum diperiksa"; second load after an edit keeps the edit; an invalid file adds nothing.
- [x] 1.5 Make `jadwalHari` also return the full line list of the hiwar. Verify a test: the result has all lines plus today's slice range, and no other person's data is added.
- [x] 1.6 Add a `hiwar` table with read-for-class-members and write-for-ustadz policies to `supabase/rls.sql`, loading restricted to admin. Verify by reading the draft against the policies in the design.

- [x] 1.7 Add sides: `sisi` override on a hiwar, effective map (alternating by first appearance, overrides applied) returned by `jadwalHari` and `daftarHiwar`-readers; `ubahHiwar` accepts `sisi`, drops entries for vanished labels, refuses a map leaving a side empty (2+ speakers), and allows it after scheduling. Verify tests: 4 speakers default to A,B,A,B; an override is kept and survives a rename of another speaker; an empty side is refused; a side change on a scheduled hiwar succeeds.

## 2. Extraction (one-time run, outside git)

- [x] 2.1 Render PDF pages to images with `pdftoppm -r 300` into `output/halaman/` (dialogue pages only; found from 40 dpi contact sheets) and find the dialogue pages by their «الحوار» headings. Verify the page list is written to `output/` and `git status` shows nothing under `output/` or `assets/`.
- [x] 2.2 Read each dialogue page image and write one JSON per dialogue in the shape of `output/dialog-hal-pdf030.json`, extended with `unit`, `urutan` and `halaman_buku`, with a doubt note on every line whose marks are unclear. Verify every dialogue has at least two lines, role labels and no empty text, and page 30 matches the existing file.
- [x] 2.3 Merge all dialogues into `output/hiwar-aby2a.json`. Verify `muatPustaka` accepts it in a Node check and ids are unique.

## 3. Library loading (Atur)

- [ ] 3.1 Add a "Muat pustaka hiwar" file input to `src/layar/Atur.jsx` that reads the JSON in the browser and calls `muatPustaka`, showing how many hiwars were added or an Indonesian error. Verify in the browser at 390px: load `output/hiwar-aby2a.json`, see the count; load it again, see none added; load a wrong file, see the error.
- [ ] 3.2 Verify a build contains no textbook text: run `npm run build` and search `dist/` for a distinctive line from the extraction; also confirm `git ls-files` lists no PDF, audio or extraction file.

## 4. Ustadz picker, preview and editing (Koreksi)

- [ ] 4.1 Replace the title-only dropdown in `FormJadwal` (`src/layar/Koreksi.jsx`) with a picker listing unit, title, book page and review status. Verify in the browser that the list shows those fields for the loaded library.
- [ ] 4.2 Add the preview under the picker: full text with line numbers and role labels, flagged lines highlighted with their note, and date dividers from `rencanaJadwal` using the form's start date, start line and days. Verify in the browser: changing days or start line moves the dividers; a flagged line (page 30, line 6) is highlighted.
- [ ] 4.2b Show each speaker's side (A/B) in the preview with a switch, saved through `ubahHiwar`'s `sisi`. Verify in the browser with `aby2a-u2-2` (7 speakers): defaults alternate, switching moves a speaker, a change that empties a side shows the error.
- [ ] 4.3 Make the preview editable using a draft copy in component state: edit text and role per line; add and delete line controls only when the hiwar is unscheduled. "Simpan jadwal" calls `ubahHiwar` and then the schedule save; picking another hiwar discards the draft. Verify in the browser: a corrected line reaches the participant's Latihan; leaving without saving changes nothing; a previously scheduled hiwar shows no add/delete controls.
- [ ] 4.4 Update existing Koreksi tests or the 2-week simulation only if they break. Verify `npm test` passes.

## 5. Full hiwar for participants (Latihan)

- [ ] 5.0 Replace the "first or second label" logic in `src/layar/Latihan.jsx` with the side map: mark every line of today's side as "bagianmu" and list that side's speakers in the recording prompt; when today's side has no line in the slice, treat the whole slice as the participant's part. Verify in the browser with `aby2a-u8-2`: on A and B days different speakers are marked, and all of a side's speakers are marked at once; a slice with none of the side's lines is fully marked.
- [ ] 5.1 Add a "Lihat seluruh hiwar" collapsible to the hiwar view in `src/layar/Latihan.jsx` with today's lines highlighted, hidden while `rekam.status` is `merekam`. Verify in the browser at 390px: all lines shown with today's highlighted; the control is absent during recording and returns afterwards.
- [ ] 5.2 Verify the akhwat and ikhwan participant views both show the full hiwar and that nothing in it exposes another participant's recording (`npm test` access tests pass unchanged).

## 6. Wrap-up

- [ ] 6.1 Update `STATUS.md` (library flow, how to run the extraction and load the file, the lock rule, the refresh-loses-library trade-off, open questions on 3+ speakers and passages) and `CLAUDE.md` only if its PDF rules need a line about the extraction file. Verify the new steps work as written.
- [ ] 6.2 Run `npm test`, `npm run build` and `openspec validate aby-hiwar-library --strict`; all pass.

## Workflow follow-up

- Archive the change after the owner has checked the extraction and the preview on a real phone.
