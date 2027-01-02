import { bahasa, t } from '../bahasa/index.js'

const SUMBER = [
  { n: t('Tafsīr Ijmāliyy 30 Juz'), t: t("Nur Fajri Romadhon, Sepurnama Bersama Al-Qur'an. Kutipan bertanda nomor halaman berasal dari buku ini. Tanda … berarti ada bagian yang dilewati. Bukunya boleh diperbanyak selama bukan untuk tujuan komersial.") },
  ...(bahasa === 'en' ? [
    { n: t('Terjemahan kutipan buku'), t: t('Kutipan buku diterjemahkan dari bahasa Indonesia dengan bantuan AI dan belum diperiksa.') },
    { n: t('Tafsir Al-Mukhtashar'), t: t('Al-Mukhtasar fi Tafsir edisi bahasa Inggris, lewat Quranic Universal Library (Tarteel). Dipakai untuk tafsir setiap ayat, dan untuk kutipan di bagian yang tidak dibahas buku di atas. Isinya tidak diubah. Ayat 2:3, 4:98, 14:49, 37:165, dan 42:49 belum punya tafsirnya.'), u: 'https://qul.tarteel.ai/resources/tafsir/266' },
    { n: t('Teks Arab dan terjemahan'), t: t('Terjemahan Saheeh International, lewat QuranEnc.com (english_saheeh), beserta teks Arab dari Kementerian Agama RI. Nomor catatan kakinya tidak ditampilkan.'), u: 'https://quranenc.com/en/browse/english_saheeh' },
  ] : [
    { n: t('Tafsir Al-Mukhtashar'), t: t('Terjemahan Al-Mukhtaṣar fī Tafsīr Al-Qur`ān Al-Karīm Berbahasa Indonesia V1.0.0, lewat QuranEnc.com (indonesian_mokhtasar). Dipakai untuk tafsir setiap ayat, dan untuk kutipan di bagian yang tidak dibahas buku di atas. Isinya tidak diubah.'), u: 'https://quranenc.com/id/browse/indonesian_mokhtasar' },
    { n: t('Teks Arab dan terjemahan'), t: t('Terjemahan Kementerian Agama RI V1.0.1 beserta teks Arabnya, lewat QuranEnc.com (indonesian_affairs). Nomor catatan kakinya tidak ditampilkan.'), u: 'https://quranenc.com/id/browse/indonesian_affairs' },
  ]),
]

/** Sumber tafsir dan bagian yang disusun AI. */
export default function TilawahSumber() {
  return (
    <div class="space-y-4">
      <div role="note" class="alert alert-warning text-sm">{t('Pilihan kutipan, pembagian singgahan, pilihan jawaban, dan pengelompokan ayat disusun dengan bantuan AI dan belum diperiksa ahli ilmu.')}</div>
      {SUMBER.map((s) => <div class="card bg-base-100"><div class="card-body gap-1 p-4"><h2 class="text-lg font-bold">{s.n}</h2><p>{s.t}</p>{s.u && <a class="link break-all" href={s.u} target="_blank" rel="noreferrer">{s.u.replace('https://', '')}</a>}</div></div>)}
      <p>{t('Singgahan tiap juz mengikuti urutan pembahasan Tafsīr Ijmāliyy. Nama singgahan, kalimat penyambung, dan soalnya memakai kalimat buku itu, dan jawabannya selalu ayat. Tidak semua ayat dibahas di singgahan; ayat lainnya bisa dibuka lewat "Baru selesai tilawah?".')}</p>
      <p>{t('Setiap surah dibagi menjadi surat-surat yang bersambung, jadi semua ayat punya tafsir. Bila ayat pilihanmu berada di tengah satu pembahasan, seluruh pembahasan itu ikut dibuka.')}</p>
    </div>
  )
}
