import { For } from 'solid-js'
import { t } from '../bahasa/index.js'
import { daftarLukisan } from '../lib/sirah/lukisan.js'
import { BUKU, JENIS, KITAB } from '../lib/sirah/isi.js'

export const ARTI = {
  q: t('Ayat yang berkaitan dengan peristiwa itu. Teks dan terjemahan Kementerian Agama RI dari QuranEnc.com.'),
  s: t('Diceritakan ulang dari Sahih al-Bukhari atau Sahih Muslim, atau dari kitab Sunan bila Al-Albani menilainya sahih atau hasan. Nomor hadisnya disebut.'),
  h: t('Riwayat yang dinilai hasan oleh Al-Albani atau Akram Al-Umari, dengan halaman kitabnya.'),
  k: t('Dari Ar-Rahiq Al-Makhtum, dengan halamannya. Sanadnya belum diperiksa satu per satu.'),
  d: t('Kisah atau tanggal yang dinilai berbeda oleh para ulama, atau sanadnya belum terbukti sahih. Catatannya menjelaskan.'),
}

/** Sumber sirah dan arti label pada setiap adegan. */
export default function SirahSumber() {
  return (
    <div class="space-y-4">
      <div role="note" class="alert alert-warning text-sm">{t('Isi Sirah belum diperiksa ahli ilmu.')}</div>
      <div class="card bg-base-100"><div class="card-body gap-1 p-4">
        <h2 class="text-lg font-bold">{BUKU.judul}</h2>
        <p>{t('Karya {penulis}, cetakan Dar wa Maktabah Al-Hilal. Urutan perjalanan dan judul kisah mengikuti bab-bab buku ini. Nomor halamannya bisa berbeda dari cetakan lain.', { penulis: BUKU.penulis })}</p>
        <a class="link" href={BUKU.tautan} target="_blank" rel="noreferrer">{t('Baca teks Arabnya di Turath')}</a>
      </div></div>
      <div class="card bg-base-100"><div class="card-body gap-1 p-4">
        <h2 class="text-lg font-bold">{t('Kitab pembanding masa Madinah')}</h2>
        <p>{t('Dipakai untuk memeriksa riwayat yang terkenal. Riwayat yang ditolak para ulama hadis tidak diceritakan, dan yang diperselisihkan diberi label.')}</p>
        <ul class="list-disc ps-5"><For each={Object.values(KITAB)}>{(k) => <li><a class="link" href={`https://turath.io/book/${k.no}`} target="_blank" rel="noreferrer">{k.judul}</a>, {k.penulis}</li>}</For></ul>
      </div></div>
      <p>{t('Ceritanya ditulis ulang dengan bantuan AI, bukan terjemahan kata demi kata. Ucapan dalam tanda petik adalah maknanya. Setiap adegan punya label dan tautan supaya bisa dicek langsung.')}</p>
      <p>{t('Catatan tentang kuat atau lemahnya riwayat di balik ayat dirujuk ke Shahih As-Sirah An-Nabawiyyah karya Al-Albani, At-Ta’liq ‘ala Ar-Rahiq Al-Makhtum karya Mahmud Al-Mallah, dan Al-Isti’ab fi Bayan Al-Asbab karya Salim Al-Hilali dan Muhammad Musa Alu Nashr.')}</p>
      <p>{t('Pelajarannya diringkas dari kitab para ulama dan hadis, dengan tautan di bawah tiap pelajaran.')}</p>
      <dl class="space-y-3">
        <For each={Object.keys(JENIS)}>{(j) => <div><dt><span class={`sirah-cap sirah-${j}`}>{JENIS[j]}</span></dt><dd class="mt-1">{ARTI[j]}</dd></div>}</For>
      </dl>
      <div class="space-y-2">
        <h2 class="text-lg font-bold">{t('Tahun dan umur')}</h2>
        <p>{t('Menghitung “tahun ke sekian kenabian” adalah cara ulama belakangan. Para sahabat menghitung sejak Nabi ﷺ tiba di Madinah (al-Bukhari 3934).')}</p>
        <p>{t('Umur yang ditulis “sekitar” adalah hitungan: 39 ditambah tahun kenabian. Tahun dan bulan sebagian besar dari Ar-Rahiq.')}</p>
      </div>
      <div class="space-y-2">
        <h2 class="text-lg font-bold">{t('Kartu nama')}</h2>
        <p>{t('Ketuk nama bergaris titik-titik untuk tahu siapa dia. Isinya dari Sahih al-Bukhari, Sahih Muslim, Siyar A’lam An-Nubala, Zad Al-Ma’ad, dan Ar-Rahiq, dengan tautan di setiap kartu.')}</p>
      </div>
      <details class="card bg-base-100" data-kredit-lukisan><summary class="cursor-pointer p-4 text-lg font-bold">{t('Lukisan kisah')}</summary>
        <div class="space-y-2 p-4 pt-0">
          <p>{t('Lukisan di awal kisah dibuat pada abad ke-19 dan awal abad ke-20, sebagian besar saat pelukisnya berkunjung ke Palestina, Yordania, Suriah, dan Lebanon. Semuanya sudah bebas hak cipta (CC0), dari Smithsonian dan The Metropolitan Museum of Art. Gambarnya dipotong, dan sebagian digelapkan untuk kisah malam.')}</p>
          <p>{t('Lukisan ini menggambarkan negeri di sekitarnya, bukan tempat kejadian kisahnya. Lukisan langit dan laut lepas berasal dari tempat lain, misalnya Amerika dan Kanada. Kisah tentang Ka’bah, masjid, dan surat tetap memakai gambar buatan sendiri.')}</p>
          <ul class="space-y-2 text-sm"><For each={daftarLukisan()}>{(l) => <li class="flex items-center gap-2"><img src={l.src} alt="" loading="lazy" class="h-10 w-14 flex-none rounded object-cover" /><span class="min-w-0 break-words"><a class="link" href={l.url} target="_blank" rel="noreferrer">{l.judul}</a> · {l.oleh}{l.tahun && `, ${l.tahun}`}</span></li>}</For></ul>
        </div>
      </details>
      <p>{t('Peta dan gambar hanya memuat tempat dan benda, sebagai ilustrasi dan bukan bentuk aslinya. Hanya peta Hijrah yang mengikuti letak sebenarnya, dengan Jalur pesisir sebagai perkiraan dan jarak di sekitar Makkah diperbesar. Jalan di perjalanan lain menunjukkan urutan peristiwa, bukan letaknya.')}</p>
    </div>
  )
}
