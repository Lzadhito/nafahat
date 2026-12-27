/** Sumber dan atribusi fitur mufradat. */
export default function MufradatSumber() {
  const SUMBER = [
    { n: 'Quran Foundation', t: 'Quran data provided by Quran Foundation. Teks kata (Utsmani), arti per kata bahasa Indonesia, dan audio per kata diambil lewat Content API mereka dan disimpan sementara di server dan perangkat ini.' },
    { n: 'Terjemahan Kementerian Agama RI', t: 'Terjemahan ayat Kementerian Agama RI, lewat QuranEnc.com (indonesian_affairs). Isinya tidak diubah.' },
    { n: 'Quranic Arabic Corpus', t: 'Akar kata di Kartu Kata dan kata bonus: Quranic Arabic Corpus v0.4, © 2011 Kais Dukes, lisensi GPL, versi perbaikan dari github.com/mustafa0x/quran-morphology. Hanya akar, kata dasar, dan lokasinya yang diambil.', u: 'https://corpus.quran.com' },
    { n: 'Tafsir Al-Mukhtashar', t: 'Kutipan tentang beda kata yang mirip: Terjemahan Al-Mukhtaṣar fī Tafsīr Al-Qur`ān Al-Karīm Berbahasa Indonesia V1.0.0, lewat QuranEnc.com (indonesian_mokhtasar). Isinya tidak diubah; hanya dipotong menjadi kutipan, dan tafsir lengkapnya bisa dibuka. Pasangan katanya dipilih dengan bantuan AI.', u: 'https://quranenc.com/id/browse/indonesian_mokhtasar' },
    { n: 'Tafsīr Ijmāliyy 30 Juz', t: "Kutipan di Pahami Surah: Nur Fajri Romadhon, Sepurnama Bersama Al-Qur'an. Isinya tidak diubah; hanya dipotong menjadi kutipan. Bukunya boleh diperbanyak selama bukan untuk tujuan komersial. Judul, soal, dan rangkumannya disusun dengan bantuan AI, bukan bagian dari buku." },
    { n: 'Qari', t: 'Audio bacaan per kata lewat CDN Quran Foundation (audio.qurancdn.com).' },
    { n: 'quran-meta', t: 'Batas juz dan nama surah bahasa Indonesia (lisensi MIT).' },
    { n: 'KFGQPC HAFS Uthmanic Script', t: 'Huruf Arab Mushaf Madinah dari King Fahd Glorious Quran Printing Complex, dipakai tanpa diubah.' },
  ]
  return (
    <div class="space-y-3">
      <p class="text-sm">Arti kata di fitur ini tidak dibuat oleh AI atau ditulis sendiri. Semuanya diambil dari sumber berikut.</p>
      {SUMBER.map((s) => <div class="card bg-base-100"><div class="card-body gap-1 p-3"><h2 class="font-bold">{s.n}</h2><p class="text-sm">{s.t}</p>{s.u && <a class="link text-sm" href={s.u} target="_blank" rel="noreferrer">{s.u.replace('https://', '')}</a>}</div></div>)}
      <p class="text-xs opacity-70">Tidak ada latihan berbicara; mikrofon tidak dipakai di fitur ini.</p>
    </div>
  )
}
