# Sumber mentah

| Berkas | Asal | Keterangan |
|---|---|---|
| `quranic-corpus-morphology-0.4.txt` | Quranic Arabic Corpus v0.4 (Kais Dukes, Univ. Leeds), https://corpus.quran.com/download | Salinan persis tanpa ubahan (akhir baris CRLF dipertahankan, lihat `.gitattributes`). Unduhan resmi meminta e-mail, jadi diambil dari cermin GitHub `bnjasim/quranic-corpus` (cabang master). SHA-256 setelah CRLF dijadikan LF: `910b721a8f04f4334ac5d4c62b19e858f5d720c525bb975f2e750ea2c6bb532d`, sama dengan yang dicatat pihak lain dari unduhan resmi. SHA-256 berkas apa adanya: `a1d12923815341face765083805d2148ed2d9f5cc3f7d6665219d887675d8c46`. |
| `quranicwords-arti-id.json` | QuranicWords, `dataset/words.json` pada komit `3437ef974a4b33d055805e5026e8a7cfa899010e` (15 Okt 2026), https://github.com/rmrashahriar/QuranicWords | SHA-256 berkas asli: `7dc8a39be0810cbb759fbcefd66b1037787df622f05f624b02f2dfe578cc93f5`. Dataset ini berlisensi GPL-3.0-atau-lebih-baru. Hanya kolom Indonesia yang diambil: `[{ id, arabic, root, category, arti: meaning.in }]` (3.833 lema). Ini arti per lema, bukan per kata di ayat. |

Cara membuat ulang `quranicwords-arti-id.json` dari berkas asli:

```js
const w = JSON.parse(fs.readFileSync('words.json', 'utf8'));
fs.writeFileSync('quranicwords-arti-id.json', JSON.stringify(w.map(x => ({
  id: x.id, arabic: x.arabic, root: x.root, category: x.category, arti: x.meaning.in,
}))) + '\n');
```
