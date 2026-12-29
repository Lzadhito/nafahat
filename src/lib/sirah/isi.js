// Isi Sirah: kerangka 30 perjalanan dan surat-surat masa Makkah, dengan rujukannya.
import { isikan, t, terjemahkan } from '../../bahasa/index.js'
import AQABAH from '../../../data/sirah/aqabah.json' with { type: 'json' }
import ARAB from '../../../data/sirah/arab.json' with { type: 'json' }
import BOIKOT from '../../../data/sirah/boikot.json' with { type: 'json' }
import DIAM from '../../../data/sirah/diam.json' with { type: 'json' }
import HIJRAH from '../../../data/sirah/hijrah.json' with { type: 'json' }
import ISRA from '../../../data/sirah/isra.json' with { type: 'json' }
import LUAR from '../../../data/sirah/luar.json' with { type: 'json' }
import MUDA from '../../../data/sirah/muda.json' with { type: 'json' }
import KERANGKA from '../../../data/sirah/perjalanan.json' with { type: 'json' }
import TERANG from '../../../data/sirah/terang.json' with { type: 'json' }
import WAHYU from '../../../data/sirah/wahyu.json' with { type: 'json' }

export const BUKU = KERANGKA.buku
export const BAGIAN = terjemahkan(KERANGKA.bagian)
const SURAT = { arab: ARAB, muda: MUDA, wahyu: WAHYU, diam: DIAM, terang: TERANG, boikot: BOIKOT, luar: LUAR, isra: ISRA, aqabah: AQABAH, hijrah: HIJRAH }

/** Perjalanan yang sudah berisi, urut buku: { no, id, judul, isi, daftar }. Yang belum punya `id` tampil "Segera hadir". */
export const PERJALANAN = BAGIAN.flatMap((b) => b.perjalanan).filter((p) => p.id).map((p) => ({ ...p, daftar: terjemahkan(SURAT[p.id].surat) }))
export const perjalanan = (id) => PERJALANAN.find((p) => p.id === id)

export const JENIS = { q: t('Al-Quran'), s: t('Hadis sahih'), h: t('Riwayat hasan'), k: t('Kitab sirah'), d: t('Diperselisihkan') }

// Kitab penilai sanad di Turath, untuk pertanyaan "Ingat lagi". `pg` = nomor halaman di tautan Turath.
const KITAB_SANAD = { 592: t('Sahih As-Sirah (Al-Albani) hlm. {hlm}'), 122396: t('As-Sirah As-Sahihah (Al-Umari) hlm. {hlm}') }

/** Kitab yang dikutip pelajaran tiap kisah, menurut nomornya di Turath. */
const KITAB = {
  197: 'Zad al-Ma’ad', 4426: 'At-Tamhid (Syarh Kitab at-Tauhid)', 9725: 'Syarh as-Safariniyyah', 9820: 'Ar-Rahiq Al-Makhtum',
  10816: 'Shahih al-Atsar wa Jamil al-‘Ibar', 31465: 'Mukhtashar Sirah ar-Rasul', 97933: 'Subul as-Salam min Shahih Sirah',
}

/** Sumber pelajaran satu kisah sebagai tautan: halaman kitab, lalu hadis. */
export function rujukanPelajaran(p) {
  return [
    ...(p.rujukan ?? []).map((r) => ({ t: t('{buku}, hlm. {hlm}', { buku: KITAB[r.buku], hlm: r.jilid ? `${r.jilid}/${r.hlm}` : r.hlm }), u: `https://turath.io/book/${r.buku}?page=${r.page}` })),
    ...(p.hadis ?? []).map((n) => ({ t: `al-Bukhari ${n}`, u: `https://sunnah.com/bukhari:${n}` })),
  ]
}

/** Rujukan satu adegan sebagai tautan: ayat, hadis, lalu halaman buku. */
export function rujukan(a) {
  const r = []
  if (a.ayat) r.push({ t: t(a.ayat.potongan ? 'Potongan {surah} ayat {a}' : '{surah} ayat {a}', { surah: a.ayat.nama, a: String(a.ayat.ayat).replace('-', '–') }), u: `https://quran.com/${a.ayat.surah}/${a.ayat.ayat}` })
  for (const n of [a.hadis ?? []].flat()) r.push({ t: `al-Bukhari ${n}`, u: `https://sunnah.com/bukhari:${n}` })
  if (a.muslim) r.push({ t: `Muslim ${parseInt(a.muslim)}`, u: `https://sunnah.com/muslim:${a.muslim}` })
  // Sampai hlm. 157, nomor halaman di Turath selalu dua lebih kecil dari halaman cetaknya.
  if (a.hlm) r.push({ t: t(a.sampai ? 'Ar-Rahiq hlm. {hlm}–{sampai}' : 'Ar-Rahiq hlm. {hlm}', { hlm: a.hlm, sampai: a.sampai }), u: `${BUKU.tautan}?page=${a.hlm - 2}` })
  for (const k of a.kitab ?? []) r.push({ t: isikan(KITAB_SANAD[k.buku], { hlm: k.sampai ? `${k.hlm}–${k.sampai}` : k.hlm }), u: `https://turath.io/book/${k.buku}?page=${k.pg}` })
  return r
}

/** Banyaknya surat yang selesai berurutan dari awal; surat berikutnya itulah yang terbuka. */
export const jumlahUrut = (daftar, selesai) => { let n = 0; while (n < daftar.length && selesai.includes(daftar[n].id)) n++; return n }

/** Perjalanan yang diajak lanjut: yang terakhir disentuh bila belum tamat, atau yang belum tamat paling awal. */
export function berikutnya(selesai) {
  const belum = (p) => p && jumlahUrut(p.daftar, selesai) < p.daftar.length
  const akhir = perjalanan(selesai.at(-1)?.split('-')[0])
  return belum(akhir) ? akhir : PERJALANAN.find((p) => p.no > (akhir?.no ?? 0) && belum(p)) ?? PERJALANAN.find(belum)
}
