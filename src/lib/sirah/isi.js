// Isi Sirah: kerangka 30 perjalanan dan surat-surat perjalanannya, dengan rujukannya.
import { isikan, t, terjemahkan } from '../../bahasa/index.js'
import AQABAH from '../../../data/sirah/aqabah.json' with { type: 'json' }
import ARAB from '../../../data/sirah/arab.json' with { type: 'json' }
import BOIKOT from '../../../data/sirah/boikot.json' with { type: 'json' }
import DIAM from '../../../data/sirah/diam.json' with { type: 'json' }
import HIJRAH from '../../../data/sirah/hijrah.json' with { type: 'json' }
import ISRA from '../../../data/sirah/isra.json' with { type: 'json' }
import LUAR from '../../../data/sirah/luar.json' with { type: 'json' }
import MASYARAKAT from '../../../data/sirah/masyarakat.json' with { type: 'json' }
import MUDA from '../../../data/sirah/muda.json' with { type: 'json' }
import BADAR from '../../../data/sirah/badar.json' with { type: 'json' }
import JEDA from '../../../data/sirah/jeda.json' with { type: 'json' }
import UHUD from '../../../data/sirah/uhud.json' with { type: 'json' }
import RAJI from '../../../data/sirah/raji.json' with { type: 'json' }
import KHANDAQ from '../../../data/sirah/khandaq.json' with { type: 'json' }
import HUDAIBIYAH from '../../../data/sirah/hudaibiyah.json' with { type: 'json' }
import MUSTHALIQ from '../../../data/sirah/musthaliq.json' with { type: 'json' }
import RAJA from '../../../data/sirah/raja.json' with { type: 'json' }
import KHAIBAR from '../../../data/sirah/khaibar.json' with { type: 'json' }
import UMRAH from '../../../data/sirah/umrah.json' with { type: 'json' }
import MUTAH from '../../../data/sirah/mutah.json' with { type: 'json' }
import FATH from '../../../data/sirah/fath.json' with { type: 'json' }
import HUNAIN from '../../../data/sirah/hunain.json' with { type: 'json' }
import TABUK from '../../../data/sirah/tabuk.json' with { type: 'json' }
import DELEGASI from '../../../data/sirah/delegasi.json' with { type: 'json' }
import HAJI from '../../../data/sirah/haji.json' with { type: 'json' }
import WAFAT from '../../../data/sirah/wafat.json' with { type: 'json' }
import RUMAH from '../../../data/sirah/rumah.json' with { type: 'json' }
import AKHLAK from '../../../data/sirah/akhlak.json' with { type: 'json' }
import KITAB_LAIN from '../../../data/sirah/kitab.json' with { type: 'json' }
import KERANGKA from '../../../data/sirah/perjalanan.json' with { type: 'json' }
import TERANG from '../../../data/sirah/terang.json' with { type: 'json' }
import WAHYU from '../../../data/sirah/wahyu.json' with { type: 'json' }

export const BUKU = KERANGKA.buku
export const BAGIAN = terjemahkan(KERANGKA.bagian)
const SURAT = { arab: ARAB, muda: MUDA, wahyu: WAHYU, diam: DIAM, terang: TERANG, boikot: BOIKOT, luar: LUAR, isra: ISRA, aqabah: AQABAH, hijrah: HIJRAH, masyarakat: MASYARAKAT, badar: BADAR, jeda: JEDA, uhud: UHUD, raji: RAJI, khandaq: KHANDAQ, hudaibiyah: HUDAIBIYAH, musthaliq: MUSTHALIQ, raja: RAJA, khaibar: KHAIBAR, umrah: UMRAH, mutah: MUTAH, fath: FATH, hunain: HUNAIN, tabuk: TABUK, delegasi: DELEGASI, haji: HAJI, wafat: WAFAT, rumah: RUMAH, akhlak: AKHLAK }

/** Perjalanan yang sudah berisi, urut buku: { no, id, judul, isi, daftar }. Yang belum punya `id` tampil "Segera hadir". */
export const PERJALANAN = BAGIAN.flatMap((b) => b.perjalanan).filter((p) => p.id).map((p) => ({ ...p, daftar: terjemahkan(SURAT[p.id].surat) }))
export const perjalanan = (id) => PERJALANAN.find((p) => p.id === id)

export const JENIS = { q: t('Al-Quran'), s: t('Hadis sahih'), h: t('Riwayat hasan'), k: t('Kitab sirah'), d: t('Diperselisihkan') }

// Kitab penilai sanad di Turath, untuk pertanyaan "Ingat lagi". `pg` = nomor halaman di tautan Turath.
const KITAB_SANAD = { 592: t('Sahih As-Sirah (Al-Albani) hlm. {hlm}'), 122396: t('As-Sirah As-Sahihah (Al-Umari) hlm. {hlm}') }

/** Nomor halaman di Turath untuk satu halaman cetak Ar-Rahiq. Selisihnya bertambah setiap kali buku itu punya halaman kosong. */
const SELISIH = [[282, 7], [277, 6], [249, 5], [195, 4], [160, 3], [0, 2]]
export const halamanTurath = (hlm) => hlm - SELISIH.find(([mulai]) => hlm >= mulai)[1]

/** Kitab Sunan (nilai hadisnya dari Al-Albani) dan kitab selain Ar-Rahiq yang dirujuk adegan. */
const { sunan: SUNAN, kitab: KITAB } = terjemahkan(KITAB_LAIN)
export { KITAB }

/** Kitab yang dikutip pelajaran tiap kisah, menurut nomornya di Turath. */
const KITAB_PELAJARAN = {
  197: 'Zad al-Ma’ad', 4426: 'At-Tamhid (Syarh Kitab at-Tauhid)', 9725: 'Syarh as-Safariniyyah', 9820: 'Ar-Rahiq Al-Makhtum',
  10816: 'Shahih al-Atsar wa Jamil al-‘Ibar', 31465: 'Mukhtashar Sirah ar-Rasul', 97933: 'Subul as-Salam min Shahih Sirah',
}

/** Sumber pelajaran satu kisah sebagai tautan: halaman kitab, lalu hadis. */
export function rujukanPelajaran(p) {
  return [
    ...(p.rujukan ?? []).map((r) => ({ t: t('{buku}, hlm. {hlm}', { buku: KITAB_PELAJARAN[r.buku], hlm: r.jilid ? `${r.jilid}/${r.hlm}` : r.hlm }), u: `https://turath.io/book/${r.buku}?page=${r.page}` })),
    ...(p.hadis ?? []).map((n) => ({ t: `al-Bukhari ${n}`, u: `https://sunnah.com/bukhari:${n}` })),
    ...(p.muslim ?? []).map((n) => ({ t: `Muslim ${parseInt(n)}`, u: `https://sunnah.com/muslim:${n}` })),
  ]
}

/** Rujukan satu adegan sebagai tautan: ayat, hadis, halaman buku, lalu kitab lain (`lain`). */
export function rujukan(a) {
  const r = []
  if (a.ayat) r.push({ t: t(a.ayat.potongan ? 'Potongan {surah} ayat {a}' : '{surah} ayat {a}', { surah: a.ayat.nama, a: String(a.ayat.ayat).replace('-', '–') }), u: `https://quran.com/${a.ayat.surah}/${a.ayat.ayat}` })
  for (const n of [a.hadis ?? []].flat()) r.push({ t: `al-Bukhari ${n}`, u: `https://sunnah.com/bukhari:${n}` })
  if (a.muslim) r.push({ t: `Muslim ${parseInt(a.muslim)}`, u: `https://sunnah.com/muslim:${a.muslim}` })
  if (a.sunan) r.push({ t: t('{kitab} {no} ({nilai} menurut Al-Albani)', { kitab: SUNAN[a.sunan.id], no: a.sunan.no, nilai: a.sunan.nilai }), u: `https://sunnah.com/${a.sunan.id}:${a.sunan.no}` })
  if (a.hlm) r.push({ t: t(a.sampai ? 'Ar-Rahiq hlm. {hlm}–{sampai}' : 'Ar-Rahiq hlm. {hlm}', { hlm: a.hlm, sampai: a.sampai }), u: `${BUKU.tautan}?page=${halamanTurath(a.hlm)}` })
  for (const k of a.kitab ?? []) r.push({ t: t(k.bagian ? '{kitab} {bagian}/{hlm}' : '{kitab} hlm. {hlm}', { kitab: KITAB[k.id].singkat, bagian: k.bagian, hlm: k.hlm }), u: `https://turath.io/book/${KITAB[k.id].no}?page=${k.page}` })
  for (const l of a.lain ?? []) r.push({ t: l.t, u: l.tautan })
  for (const k of a.sanad ?? []) r.push({ t: isikan(KITAB_SANAD[k.buku], { hlm: k.sampai ? `${k.hlm}–${k.sampai}` : k.hlm }), u: `https://turath.io/book/${k.buku}?page=${k.pg}` })
  return r
}

/** Banyaknya surat yang selesai berurutan dari awal; surat berikutnya itulah yang terbuka. */
export const jumlahUrut = (daftar, selesai) => { let n = 0; while (n < daftar.length && selesai.includes(daftar[n].id)) n++; return n }

/** Perjalanan yang diajak lanjut: yang terakhir disentuh bila belum tamat, atau yang belum tamat paling awal. */
export function berikutnya(selesai) {
  const belum = (p) => p && jumlahUrut(p.daftar, selesai) < p.daftar.length
  const akhir = perjalanan(selesai.findLast((x) => !x.startsWith('m-'))?.split('-')[0])
  return belum(akhir) ? akhir : PERJALANAN.find((p) => p.no > (akhir?.no ?? 0) && belum(p)) ?? PERJALANAN.find(belum)
}
