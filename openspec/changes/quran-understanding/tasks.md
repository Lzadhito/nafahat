# Tasks

## 1. License and Qur'an data

- [x] 1.1 Replace `LICENSE` with GPLv3 (copyright Laksamana Zeisar Adhito) and set `"license": "GPL-3.0-or-later"` in `package.json`. Verify `head -3 LICENSE` shows GPLv3 and `npm install` still succeeds.
- [x] 1.2 Confirm the license of the Indonesian word-by-word meanings (quran.com / QUL resource, GTAF origin) and record the source URL and terms in `data/quran/LICENSE`. If it cannot be confirmed, use the QuranicWords fallback from design.md. Verify the notice names QAC with a link to corpus.quran.com and the meaning source with its terms.
- [x] 1.3 Download QAC v0.4 morphology and the meanings into `data/quran/sumber/` unchanged, and write `scripts/quran-data.js` that generates `data/quran/surah/001.json`–`114.json` (design decision 2 and 3) plus a mismatch report. Verify with a test: 114 files, 6,236 verses, 77,429 words; spot-check 1:1, 2:255 and 112:1 word text, root and case against corpus.quran.com; mismatch report lists every verse whose word counts differ.
- [x] 1.4 Add the grammar-term mapping and pattern list (design decision 4). Verify with a test that every tag value occurring in the data maps to a term (no unmapped values) and that each pattern has at least one matching word in the Qur'an.

Hasil kelompok 1 (5 Des 2026): lisensi arti per kata dari quran.com/QUL **tidak bisa dikonfirmasi** (QUL menandainya "Not yet confirmed"), jadi dipakai cadangan di design.md, diperluas dari "hanya kata yang dikutip" menjadi arti per lema untuk semua kata yang lemanya cocok (`data/quran/sumber/quranicwords-arti-id.json`, GPLv3). 76% kata punya arti default; sisanya kosong untuk diisi ustadz. Karena arti tidak lagi per posisi kata, laporan "jumlah kata berbeda" menjadi pemeriksaan nomor kata berurutan (di uji `scripts/quran-data.test.js`). Spot-check 1:1, 2:255, 112:1 cocok dengan corpus.quran.com.

## 2. Remove hiwar and ta'bir

- [x] 2.1 Delete `Tabir.jsx`, `PratinjauHiwar.jsx`, `src/lib/jadwal.js`, `peranHari`, `papan.js` streak logic, the hiwar/jadwal/model/ukuran/`muatPustaka` methods in `repo-lokal.js`, the ABY auto-load in `src/repo.js`, the hiwar parts of `Latihan.jsx`, `Koreksi.jsx`, `Atur.jsx`, the hiwar seed in `seed.js`, and their tests. Verify `npm test` and `npm run build` pass and `rg -i "hiwar|tabir|ta'bir|potongan|rangkaian|peranHari" src server scripts` finds nothing.
- [x] 2.2 Remove or rewrite `scripts/simulasi.js` and `scripts/demo.js` so they no longer use hiwar or streaks. Verify `node scripts/demo.js` runs and `npm test` passes.

Hasil kelompok 2 (5 Des 2026): `setoran` dipertahankan sementara tanpa kolom `peran` (satu per orang per hari) sampai diganti `rekaman` mingguan di 8.1; `papan()` kini hanya `sudahHariIni` dari setoran; `pengingatSiap` tidak lagi memeriksa jadwal (ditulis ulang di 9.1). `scripts/simulasi.js` dan ujinya dihapus (seluruhnya bertumpu pada hiwar). `scripts/video-demo.mjs` (belum masuk git, demo alur hiwar) dipindah ke `output/video-demo-hiwar.mjs`. `scripts/seed-produksi.js` tidak lagi menyisipkan `ukuran_potongan` (`insert into pengaturan default values`); `supabase/rls.sql` masih memuat tabel hiwar dan kolom itu, dibereskan bersama 10.2/10.3.

## 3. Content in the repo

- [x] 3.1 Add repo methods to read a verse (lazy per-surah load), list checked verses, and save the ustadz's meaning overrides and checked status (design decision 5); only the ustadz may write. Verify with tests: override wins over prefill; unchecked verses are absent from the checked list; a participant or admin writing is refused.
- [x] 3.2 Add the unvowelled-text function (design decision 9). Verify with a test on 1:1 and 2:255 that no character in the stripped ranges remains and the letters are unchanged.
- [x] 3.3 Add a "Sumber" screen reachable by every member with QAC attribution, the corpus.quran.com link and the meaning credit. Verify in the browser at 390px with a screenshot.

Hasil kelompok 3 (5 Des 2026): `buatRepo(awal, muatSurah)` menerima pemuat surah (`src/lib/quran.js`, `import.meta.glob`, jalan di browser dan Vitest; skrip Node biasa seperti `scripts/demo.js` tidak memerlukannya). Method: `bacaAyat` (peserta hanya boleh membuka ayat yang sudah diperiksa), `daftarAyatDiperiksa`, `periksaAyat` (hanya ustadz; menyimpan arti suntingan lalu menandai diperiksa; kata yang tidak disebut tidak berubah). Layar Sumber dibuka dari tautan "Sumber data dan lisensi" di kaki halaman, tidak ada di menu bawah. `tanpaHarakat` (`src/lib/arab.js`) juga membuang tatwil (U+0640, 495 kata membawanya), selain rentang di design.md.

## 4. Class schedule and weeks

- [x] 4.1 Add the admin `kelas` setting (default Tuesday 05:15 Asia/Jakarta) and the Atur form for it; add `awalPekan` and the local-Saturday helper (design decision 6). Verify with tests: Tuesday 05:14 WIB belongs to the previous week and 05:15 to the new one; the Seoul participant sees 07:15; Saturday resolves to each person's own local Saturday; a non-admin cannot change the setting.
- [x] 4.2 Show "Kelas berikutnya" with the time in the viewer's own zone. Verify in the browser for a WIB and a KST participant.

Hasil kelompok 4 (5 Des 2026): `src/lib/pekan.js` berisi `awalPekan`, `kelasBerikutnya`, `sabtuPekan`, `waktuLokal`, dan `tampilWaktu` (murni, hanya Intl; uji termasuk pergantian waktu musim panas di London). Repo: `bacaKelas` (semua) dan `setKelas` (admin). "Kelas berikutnya" ada di layar Kelas, jadwal diubah di Atur. `sabtuPekan` memakai Sabtu pertama pada atau sesudah tanggal lokal awal minggu, bukan "sesudah" secara ketat, supaya tidak pernah jatuh di luar minggu itu bila kelas diatur pada hari Jumat atau Sabtu; untuk kelas Selasa hasilnya sama.

## 5. Ustadz: pattern, verse search, checking

- [ ] 5.1 Add weekly pattern selection, verse search by pattern with the matching word highlighted, picking verses for the week, and picking the recitation verse (only checked verses). Verify with tests for search results on a known pattern and for refusal when a participant tries to set the pattern.
- [ ] 5.2 Build the verse-check screen in Koreksi: word list with vowelled text, prefilled meaning (editable), morphology in class terms, unvowelled preview, "Tandai diperiksa". Verify in the browser at 390px: edit one meaning, mark checked, reload the verse and see the edit; screenshot.

## 6. Daily quiz

- [ ] 6.1 Implement `buatKuis` (design decision 7) with the pool fallback order. Verify with tests: same date gives the same quiz; five questions with at least one pattern question; correct answers match the data; fallback to last week's pattern; no unchecked verse ever appears; empty pool returns "not ready".
- [ ] 6.2 Store the first completion per local date, allow retries without storing, and keep results readable only by the owner. Verify with tests: retry does not change the record; ustadz, admin and another participant are refused.
- [ ] 6.3 Build the quiz on the Today screen: full verse with reference and highlighted word, immediate check, correct answer shown, summary at the end, retry button, "belum siap" state. Verify in the browser at 390px through a full quiz, a wrong answer and the not-ready state; screenshots.

## 7. Board

- [ ] 7.1 Make the board show only "sudah belajar hari ini" per participant, ordered by name, with no counts or scores, derived from quiz completions in each person's local day. Verify with tests (a recitation does not change the board; order is by name) and a 390px screenshot.

## 8. Weekly recitation

- [ ] 8.1 Replace `setoran` with weekly `rekaman` (design decision 8): one per participant per week, closed when the next week starts, recording limits as before, access through `bolehDengar`. Verify with tests: second send in a week refused; send after Saturday accepted; send for last week after Tuesday 05:15 refused; other participants and admin refused on read, including for the akhwat participant.
- [ ] 8.2 Build the participant task screen: unvowelled verse and reference only while recording, recommended Saturday shown, re-record before sending, then the correction with the vowelled verse. Verify in the browser at 390px with the fake microphone; screenshots.
- [ ] 8.3 Turn the ustadz queue into the weekly queue with player, unvowelled and vowelled verse, corrected status and text/voice correction. Verify in the browser that the ustadz hears a recording and the owner sees the correction immediately, and that the admin screen has no player.

## 9. Reminders

- [ ] 9.1 Update `pengingatSiap` and message texts (design decision 10): daily reminder only when today's quiz is not done, weekly reminder on local Saturday when the recitation is missing, default `jam` 18:00. Verify `server/pengingat.test.js` with cases for WIB and KST, quiz done, recitation sent, and the late-send window.
- [ ] 9.2 Let participants change their own reminder time in the Pengingat screen. Verify with a test (a participant may change only their own time) and in the browser.

## 10. Docs and other changes

- [ ] 10.1 Update `README.md`, `STATUS.md` and `CLAUDE.md`: goal, weekly rhythm, quiz and recitation, no ranking, GPLv3, data sources, glossary, phase table. Verify `rg -i "hiwar|ta'bir|streak|MIT" README.md STATUS.md CLAUDE.md` shows only intended historical mentions.
- [ ] 10.2 Retarget `worker-d1-backend`: replace hiwar, `muatPustaka`, jadwal, model and ukuran items with Qur'an data, overrides, kuis, rekaman and `kelas`. Verify `openspec validate worker-d1-backend --strict` passes and `rg -i "hiwar|aby" openspec/changes/worker-d1-backend` finds nothing.
- [ ] 10.3 Update `seed-produksi`: reminder default 18:00, drop the ABY item, seed the `kelas` setting. Verify `openspec validate seed-produksi --strict` passes.
- [ ] 10.4 Mark `aby-hiwar-library` as abandoned in its proposal so it is not archived. Verify the note is present.

## 11. Integration check

- [ ] 11.1 Walk one class week in the browser at 390px on the dummy repo: ustadz checks verses and picks a pattern, a participant takes the quiz, board shows the check, participant records the weekly verse, ustadz corrects, participant sees it. Verify with screenshots of each step and a clean `npm test` and `npm run build`; scan `dist/` for ABY text, PDFs and audio (none).

## Workflow follow-up

- Archive the change after the owner reviews it; at archive, delete `openspec/specs/tabir/` and rewrite the Purpose of `openspec/specs/daily-practice/spec.md` for the quiz.
