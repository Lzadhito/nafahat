import { bahasa, t } from '../bahasa/index.js'
import { daftarFoto, LISENSI_FOTO } from '../lib/mufradat/gambar.js'

const URL_LISENSI = 'https://creativecommons.org/licenses/by/2.0/'

/** Sumber dan atribusi fitur mufradat. */
export default function MufradatSumber() {
  const SUMBER = [
    { n: 'Quran Foundation', t: t('Quran data provided by Quran Foundation. Teks kata (Utsmani), arti per kata bahasa Indonesia, dan audio per kata diambil lewat Content API mereka dan disimpan sementara di server dan perangkat ini.') },
    { n: t('Terjemahan Kementerian Agama RI'), t: t('Terjemahan ayat Kementerian Agama RI, lewat QuranEnc.com (indonesian_affairs). Isinya tidak diubah.') },
    { n: 'Quranic Arabic Corpus', t: t('Akar kata di Kartu Kata, kata bonus, dan pemisahan imbuhan dari kata inti: Quranic Arabic Corpus v0.4, © 2011 Kais Dukes, lisensi GPL, versi perbaikan dari github.com/mustafa0x/quran-morphology. Hanya akar, kata dasar, potongan kata, dan lokasinya yang diambil.'), u: 'https://corpus.quran.com' },
    // Kuis kata mirip hanya ada dalam bahasa Indonesia.
    bahasa === 'id' && { n: t('Tafsir Al-Mukhtashar'), t: t('Kutipan tentang beda kata yang mirip: Terjemahan Al-Mukhtaṣar fī Tafsīr Al-Qur`ān Al-Karīm Berbahasa Indonesia V1.0.0, lewat QuranEnc.com (indonesian_mokhtasar). Isinya tidak diubah; hanya dipotong menjadi kutipan, dan tafsir lengkapnya bisa dibuka. Pasangan katanya dipilih dengan bantuan AI.'), u: 'https://quranenc.com/id/browse/indonesian_mokhtasar' },
    { n: 'Tafsīr Ijmāliyy 30 Juz', t: t("Kutipan di Pahami Surah: Nur Fajri Romadhon, Sepurnama Bersama Al-Qur'an. Isinya tidak diubah; hanya dipotong menjadi kutipan. Bukunya boleh diperbanyak selama bukan untuk tujuan komersial. Judul, soal, dan rangkumannya disusun dengan bantuan AI, bukan bagian dari buku.") },
    { n: t('Qari'), t: t('Audio bacaan per kata lewat CDN Quran Foundation (audio.qurancdn.com).') },
    { n: 'quran-meta', t: t('Batas juz dan nama surah bahasa Indonesia (lisensi MIT).') },
    { n: 'KFGQPC HAFS Uthmanic Script', t: t('Huruf Arab Mushaf Madinah dari King Fahd Glorious Quran Printing Complex, dipakai tanpa diubah.') },
  ].filter(Boolean)
  return (
    <div class="space-y-3">
      <p class="text-sm">{t('Arti kata utuh dan terjemahan ayat diambil dari sumber terbitan berikut, tidak dibuat oleh AI. Yang disusun dengan bantuan AI hanya arti kata inti (kata sesudah imbuhannya dilepas) dan arti imbuhan (وَ, بِ, ـهِمْ, dan seterusnya). Keduanya belum diperiksa ahli ilmu.')}</p>
      {SUMBER.map((s) => <div class="card bg-base-100"><div class="card-body gap-1 p-3"><h2 class="font-bold">{s.n}</h2><p class="text-sm">{s.t}</p>{s.u && <a class="link text-sm" href={s.u} target="_blank" rel="noreferrer">{s.u.replace('https://', '')}</a>}</div></div>)}
      <details class="card bg-base-100" data-kredit-foto><summary class="cursor-pointer p-3 font-bold">{t('Foto kata')} · {LISENSI_FOTO}</summary>
        <div class="space-y-2 p-3 pt-0 text-sm">
          <p>{t('Foto di pelajaran dari Flickr lewat Open Images, berlisensi Creative Commons Attribution 2.0. Tiap foto dipotong dan diperkecil. Fotonya menggambarkan arti kata sehari-hari, bukan peristiwa di ayat.')}</p>
          <a class="link" href={URL_LISENSI} target="_blank" rel="noreferrer">{URL_LISENSI.replace('https://', '')}</a>
          <ul class="space-y-2">{daftarFoto().map((f) => <li class="flex items-center gap-2"><img src={f.src} alt="" loading="lazy" class="h-10 w-10 flex-none rounded object-cover" /><span class="min-w-0 break-words"><a class="link" href={f.url} target="_blank" rel="noreferrer">{f.judul || t('Tanpa judul')}</a> · {f.oleh}</span></li>)}</ul>
        </div>
      </details>
      <p class="text-xs opacity-70">{t('Tidak ada latihan berbicara; mikrofon tidak dipakai di fitur ini.')}</p>
    </div>
  )
}
