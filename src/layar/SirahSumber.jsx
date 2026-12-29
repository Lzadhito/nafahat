import { For } from 'solid-js'
import { t } from '../bahasa/index.js'
import { BUKU, JENIS } from '../lib/sirah/isi.js'

const ARTI = {
  q: t('Ayat yang berkaitan dengan peristiwa itu. Teks dan terjemahan Kementerian Agama RI dari QuranEnc.com.'),
  s: t('Diceritakan ulang dari Sahih al-Bukhari atau Sahih Muslim, dengan nomor hadisnya.'),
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
      <p>{t('Ceritanya ditulis ulang dengan bantuan AI, bukan terjemahan kata demi kata. Ucapan dalam tanda petik adalah maknanya. Setiap adegan punya label dan tautan supaya bisa dicek langsung.')}</p>
      <p>{t('Catatan tentang kuat atau lemahnya riwayat di balik ayat dirujuk ke Shahih As-Sirah An-Nabawiyyah karya Al-Albani, At-Ta’liq ‘ala Ar-Rahiq Al-Makhtum karya Mahmud Al-Mallah, dan Al-Isti’ab fi Bayan Al-Asbab karya Salim Al-Hilali dan Muhammad Musa Alu Nashr.')}</p>
      <p>{t('Pelajarannya diringkas dari kitab para ulama dan hadis, dengan tautan di bawah tiap pelajaran.')}</p>
      <dl class="space-y-3">
        <For each={Object.keys(JENIS)}>{(j) => <div><dt><span class={`sirah-cap sirah-${j}`}>{JENIS[j]}</span></dt><dd class="mt-1">{ARTI[j]}</dd></div>}</For>
      </dl>
      <p>{t('Peta dan gambar hanya memuat tempat dan benda, sebagai ilustrasi dan bukan bentuk aslinya. Hanya peta Hijrah yang mengikuti letak sebenarnya, dengan Jalur pesisir sebagai perkiraan dan jarak di sekitar Makkah diperbesar. Jalan di perjalanan lain menunjukkan urutan peristiwa, bukan letaknya.')}</p>
    </div>
  )
}
