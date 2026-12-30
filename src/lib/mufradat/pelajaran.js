// Penyusun pelajaran: membagi satu bagian menjadi pelajaran pendek dan menyusun latihannya.
// Murni dan deterministik (benih dari id pelajaran) supaya mudah diuji. Tanpa latihan berbicara.
import { kunciKata, rapiArti, kerangka, maknaKata } from './kata.js'
import { calonPengecohGambar } from './gambar.js'
import { ATURAN_MUFRADAT } from './jadwal.js'
import { pengecohMirip } from './pengecoh.js'
import { satuanKata, satuanSurah } from './urai.js'

/** Pembangkit acak berbenih (mulberry32). */
export function acakBerbenih(teks) {
  let h = 1779033703
  for (const c of String(teks)) h = Math.imul(h ^ c.charCodeAt(0), 3432918353), h = (h << 13) | (h >>> 19)
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const kocok = (arr, acak) => {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

/** Kata-kata surah (data dari Worker) dengan lokasi dan kunci, dibatasi rentang ayat. */
export function kataSurah(data, dari = 1, sampai = Infinity) {
  const hasil = []
  for (const ay of data.ayat) {
    if (ay.a < dari || ay.a > sampai) continue
    for (const k of ay.kata) if (k.arti) hasil.push({ ...k, a: ay.a, lokasi: `${data.surah}:${ay.a}:${k.p}`, kunci: kunciKata(k) })
  }
  return hasil
}

/**
 * Kata yang pernah dipelajari (lokasi + kunci tersimpan) di data surahnya; null bila tidak ada. Kata gabungan yang dulu
 * dipelajari utuh kini ditanyakan kata intinya, dengan kunci lama supaya tingkat dan jadwalnya berlanjut.
 */
export function cariDikenal(data, lokasi, kunci) {
  const satuan = satuanSurah(data)
  const s = satuan.find((k) => k.kunci === kunci)
  if (s) return s
  const utuh = kataSurah(data).find((k) => k.lokasi === lokasi && k.kunci === kunci)
  const inti = utuh && satuan.find((k) => k.lokasi === lokasi && !k.imbuhan)
  return inti ? { ...inti, kunci } : utuh ?? null
}

/** Nomor pelajaran per kata inti mulai dari 101, supaya tidak tertukar dengan pelajaran kata utuh yang sudah tercatat. */
const NOMOR_AWAL = 101

/**
 * Keadaan belajar satu bagian menurut kata yang sudah dikenal (`kata` = ringkasan progres, per kunci).
 * Satuan yang sudah dikenal dari surah mana pun tidak dikenalkan lagi, dan kata yang dulu dipelajari utuh
 * dihitung mengenal kata intinya.
 * @returns {{
 *   jumlah: number, dikenal: object[],
 *   berikut: {id: string, bagian: string, kata: object[]} | null, tuntasSesudah: boolean,
 *   statusKata: (a: number, k: object) => 'selesai' | 'berikut' | 'terkunci' | 'tanpa',
 * }} dikenal = satuan yang sudah dikenal, dengan kunci tempat tingkatnya tersimpan; berikut = pelajaran sesudah ini (≤ 4 satuan).
 */
export function keadaanBagian(data, bagian, kata = {}) {
  const pernahUtuh = (k) => !!k.arti && kunciKata(k) in kata
  const lama = new Map() // kunci satuan → kunci kata utuh yang dulu dipelajari
  for (const ay of data.ayat) for (const k of ay.kata) {
    if (pernahUtuh(k)) for (const s of satuanKata(data.surah, ay.a, k)) if (!s.imbuhan && !lama.has(s.kunci)) lama.set(s.kunci, kunciKata(k))
  }
  const kenal = (s) => s.kunci in kata || lama.has(s.kunci)
  const pertama = new Map() // kemunculan pertama tiap satuan, urut mushaf
  for (const s of satuanSurah(data, bagian.dari, bagian.sampai)) if (!pertama.has(s.kunci)) pertama.set(s.kunci, s)
  const satuan = [...pertama.values()]
  const dikenal = satuan.filter(kenal).map((s) => (s.kunci in kata ? s : { ...s, kunci: lama.get(s.kunci) }))
  const baru = satuan.filter((s) => !kenal(s))
  const isi = baru.slice(0, ATURAN_MUFRADAT.kataPerPelajaran)
  // Hanya tempat pertama satuan itu yang dibingkai: imbuhan seperti ال ada di mana-mana.
  const tempatBerikut = new Set(isi.map((s) => s.lokasi))
  return {
    jumlah: satuan.length, dikenal, tuntasSesudah: baru.length === isi.length,
    berikut: isi.length ? { id: `${bagian.id}~${NOMOR_AWAL + dikenal.length}`, bagian: bagian.id, kata: isi } : null,
    statusKata(a, k) {
      const s = satuanKata(data.surah, a, k)
      if (!s.length) return 'tanpa'
      if (pernahUtuh(k) || s.every(kenal)) return 'selesai'
      return tempatBerikut.has(s[0].lokasi) ? 'berikut' : 'terkunci'
    },
  }
}

/** Pengecoh: kata lain yang kerangkanya berbeda dan tidak berbagi makna dengan target maupun satu sama lain. */
function pengecoh(target, kolam, n, acak) {
  const dipakaiArti = new Set(maknaKata(target))
  const dipakaiAr = new Set([kerangka(target.ar)])
  const hasil = []
  for (const k of n > 0 ? kocok(kolam, acak) : []) {
    const makna = maknaKata(k), kr = kerangka(k.ar)
    if (makna.some((m) => dipakaiArti.has(m)) || dipakaiAr.has(kr)) continue
    for (const m of makna) dipakaiArti.add(m)
    dipakaiAr.add(kr); hasil.push(k)
    if (hasil.length === n) break
  }
  return hasil
}

const pilihArti = (t, kolam, acak) => kocok([t.arti, ...pengecoh(t, kolam, 3, acak).map((k) => k.arti)], acak)
const pilihAr = (t, kolam, acak) => kocok([t, ...pengecoh(t, kolam, 3, acak)], acak).map((k) => ({ ar: k.ar, kunci: k.kunci }))

function soalE2(t, kolam, acak, jenis = 'E2') { return { jenis, kata: t, pilihan: pilihArti(t, kolam, acak), benar: t.arti, kunci: [t.kunci] } }
function soalE3(t, kolam, acak) { return { jenis: 'E3', kata: t, pilihan: pilihAr(t, kolam, acak), benar: t.kunci, kunci: [t.kunci] } }
/**
 * Pilih arti di antara kata yang bentuknya mirip. Pengganti soal ketik arti: satu kata bisa diartikan dengan banyak cara,
 * jadi jawaban ketikan yang masuk akal sering disalahkan. Kolam yang terlalu kecil dilengkapi pengecoh biasa.
 */
function soalE8(t, kolam, acak) {
  const mirip = pengecohMirip(t, kocok(kolam, acak), 3)
  const makna = new Set(mirip.flatMap((k) => maknaKata(k)))
  const sisa = pengecoh(t, kolam.filter((k) => !maknaKata(k).some((m) => makna.has(m))), 3 - mirip.length, acak)
  return { jenis: 'E8', kata: t, pilihan: kocok([t, ...mirip, ...sisa], acak).map(({ ar, arti }) => ({ ar, arti })), benar: t.arti, kunci: [t.kunci] }
}
/** Pilih gambar untuk kata Arab ini, tanpa lewat arti Indonesianya. Null bila katanya tidak bergambar. */
function soalE12(t, acak) {
  const lain = kocok(calonPengecohGambar(t.kunci), acak).slice(0, 3)
  if (lain.length < 3) return null
  return { jenis: 'E12', kata: t, pilihan: kocok([t.kunci, ...lain], acak), benar: t.kunci, kunci: [t.kunci] }
}
function soalE5(daftar, acak) {
  const unik = []
  const artiAda = new Set(), arAda = new Set()
  for (const k of daftar) {
    const makna = maknaKata(k), kr = kerangka(k.ar)
    if (makna.some((m) => artiAda.has(m)) || arAda.has(kr)) continue
    for (const m of makna) artiAda.add(m)
    arAda.add(kr); unik.push(k)
  }
  if (unik.length < 3) return null
  return { jenis: 'E5', pasangan: unik, kanan: kocok(unik.map((k) => k.kunci), acak), kunci: unik.map((k) => k.kunci) }
}
/** Lengkapi ayat: satu kata target dikosongkan; pilihan bentuk Arab. Ayat dipotong ≤ 9 kata di sekitar target. */
function soalE6(t, data, kolam, acak) {
  const ay = data.ayat.find((x) => x.a === t.a)
  if (!ay || ay.kata.length < 3) return null
  const i = ay.kata.findIndex((k) => k.p === t.p)
  const awal = Math.max(0, Math.min(i - 4, ay.kata.length - 9))
  const potong = ay.kata.slice(awal, awal + 9)
  return { jenis: 'E6', kata: t, ayat: { a: ay.a, terjemah: ay.terjemah, kata: potong.map((k) => k.ar), kosong: i - awal, terpotong: awal > 0 || awal + 9 < ay.kata.length }, pilihan: pilihAr(t, kolam, acak), benar: t.kunci, kunci: [t.kunci] }
}
/** Susun arti potongan ayat: 3–4 kata berurutan; ubin = arti per kata (+1 pengecoh), dikocok. */
function soalE7(t, data, kolam, acak) {
  const ay = data.ayat.find((x) => x.a === t.a)
  const kata = (ay?.kata ?? []).filter((k) => k.arti)
  const i = kata.findIndex((k) => k.p === t.p)
  if (kata.length < 3 || i < 0) return null
  const awal = Math.max(0, Math.min(i - 1, kata.length - 4))
  const potong = kata.slice(awal, awal + 4)
  const artiUnik = new Set(potong.map((k) => rapiArti(k.arti)))
  if (artiUnik.size !== potong.length) return null
  const lain = pengecoh(t, kolam.filter((k) => !artiUnik.has(rapiArti(k.arti))), 1, acak)
  const ubin = kocok([...potong.map((k) => k.arti), ...lain.map((k) => k.arti)], acak)
  return { jenis: 'E7', kata: t, potongan: potong.map((k) => ({ ar: k.ar, arti: k.arti })), ubin, benar: potong.map((k) => k.arti), kunci: [t.kunci] }
}

/** Penanda ال tidak punya arti tersendiri, jadi tidak ditanyakan di dalam ayat (cukup dikenalkan di kartunya). */
const tanpaMakna = (s) => s.kunci === 'imbuhan|al'

/**
 * Bagian kata di ayat: hanya bagian yang ditanyakan yang ditandai di ayat, lalu artinya dipilih. Yang ditandai dan yang
 * ditanyakan selalu sama. Pengecoh pertama = arti bagian lain dari kata itu, supaya batas imbuhan dan kata inti terlatih.
 */
function soalE11(target, data, kolam, acak, dinilai) {
  const ay = data.ayat.find((x) => x.a === target.a)
  const k = ay?.kata.find((x) => x.p === target.p)
  if (!k?.u || k.u.length < 2) return null
  const makna = new Set(maknaKata(target))
  const lain = []
  for (const s of satuanKata(data.surah, target.a, k)) {
    const m = maknaKata(s)
    if (s.bagian === target.bagian || tanpaMakna(s) || lain.length === 3 || m.some((x) => makna.has(x))) continue
    for (const x of m) makna.add(x)
    lain.push(s)
  }
  const sisa = pengecoh(target, kolam.filter((x) => !tanpaMakna(x) && !maknaKata(x).some((m) => makna.has(m))), 3 - lain.length, acak)
  return { jenis: 'E11', kata: target, ayat: ay, potongan: k.u.map((b) => b.ar), pilihan: kocok([target, ...lain, ...sisa].map((x) => x.arti), acak), benar: target.arti, kunci: dinilai ? [target.kunci] : [], tanpaNilai: !dinilai }
}
/** Sampai dua soal uraikan kata dari kata-kata gabungan pelajaran ini: sekali imbuhannya, sekali kata intinya. */
function soalUraikan(T, data, kolam, acak) {
  const kunci = new Set(T.map((t) => t.kunci))
  const hasil = [], dipakai = new Set()
  for (const t of T) {
    if (hasil.length === 2) break
    if (dipakai.has(t.lokasi)) continue
    const ay = data.ayat.find((x) => x.a === t.a)
    const satuan = satuanKata(data.surah, t.a, ay.kata.find((x) => x.p === t.p))
    // Hanya yang sudah dikenalkan: satuan pelajaran ini, atau awalan di depannya (dikenalkan lebih dulu karena urut mushaf).
    const boleh = satuan.filter((s) => !tanpaMakna(s) && (kunci.has(s.kunci) || (s.imbuhan && s.bagian < t.bagian)))
    const target = boleh.find((s) => s.imbuhan === (hasil.length === 0)) ?? boleh[0]
    const soal = target && soalE11(target, data, kolam, acak, kunci.has(target.kunci))
    if (soal) { hasil.push(soal); dipakai.add(t.lokasi) }
  }
  return hasil
}

/**
 * Susun latihan satu pelajaran.
 * @param {{pelajaran, data, status: Record<string, number>, kolam: object[], dengar: boolean}} o
 *   status = tingkat penguasaan per kunci (0/absen = Baru); kolam = kata lain untuk pengecoh.
 */
export function susunLatihan({ pelajaran, data, status = {}, kolam, dengar = false, contoh = [], seakar = [] }) {
  const acak = acakBerbenih(pelajaran.id)
  const T = pelajaran.kata
  const kol = kolam ?? satuanSurah(data)
  const utuh = kataSurah(data) // soal di dalam ayat dan soal dengar memakai bentuk kata apa adanya
  const diAyat = (t) => ({ ...utuh.find((x) => x.lokasi === t.lokasi) ?? t, kunci: t.kunci })
  const iDengar = dengar ? T.findLastIndex((t) => !t.imbuhan) : -1
  const hasil = []
  for (const [i, t] of T.entries()) {
    if (!status[t.kunci]) hasil.push({ jenis: 'E1', kata: t, kunci: [t.kunci], tanpaNilai: true })
    hasil.push(soalE12(t, acak) ?? soalE2(t, kol, acak))
    if (i === iDengar) hasil.push(soalE2(diAyat(t), utuh, acak, 'E4'))
  }
  const e5 = soalE5(T, acak)
  if (e5) hasil.push(e5)
  for (const t of T.slice(0, 2)) hasil.push(soalE3(t, kol, acak))
  hasil.push(...soalUraikan(T, data, kol, acak))
  const e6 = soalE6(diAyat(T.findLast((t) => !t.imbuhan) ?? T.at(-1)), data, utuh, acak)
  if (e6) hasil.push(e6)
  const e7 = soalE7(diAyat(T[0]), data, utuh, acak)
  if (e7) hasil.push(e7)
  // Kata di ayat lain (dari Kartu Kata): ditanyakan, tetapi tidak mengubah tingkat kata asal karena bentuk dan artinya bisa beda.
  for (const c of contoh.slice(0, ATURAN_MUFRADAT.soalContoh)) hasil.push({ jenis: 'E10', kata: c.kata, ayat: c.ayat, pilihan: pilihArti(c.kata, utuh, acak), benar: c.kata.arti, kunci: [], tanpaNilai: true })
  // Kata baru seakar: diperkenalkan lalu diuji dua arah, dan ikut dinilai seperti kata pelajaran.
  for (const t of seakar) hasil.push({ jenis: 'E1', kata: t, kunci: [t.kunci], tanpaNilai: true }, soalE2(t, kol, acak))
  for (const t of seakar) hasil.push(soalE3(t, kol, acak))
  for (const t of T.filter((t, i) => i % 2 === 0 && !t.imbuhan)) hasil.push(soalE8(t, kol, acak))
  return hasil
}

/**
 * Tes penempatan: satu soal per kata dari kata-kata unik bagian itu (Al-Fatihah), diambil merata dari awal sampai akhir.
 * Soal bergantian pilih arti (E2) dan pilih kata Arab (E3); pengecoh dari bagian yang sama.
 */
export function susunPenempatan({ data, bagian, n = ATURAN_MUFRADAT.penempatan.soal }) {
  const acak = acakBerbenih(`penempatan-${bagian.id}`)
  const kolam = satuanSurah(data, bagian.dari, bagian.sampai)
  const unik = []
  const ada = new Set()
  for (const k of kolam) if (!ada.has(k.kunci)) { ada.add(k.kunci); unik.push(k) }
  const m = Math.min(n, unik.length)
  const target = Array.from({ length: m }, (_, i) => unik[Math.floor((i * unik.length) / m)])
  const soal = target.map((t, i) => (i % 2 === 0 ? soalE2(t, kolam, acak) : soalE3(t, kolam, acak)))
  return { target, soal }
}

/**
 * Sisipkan soal kata lama merata di antara soal pelajaran. Kartu perkenalan (E1) tidak dipisahkan dari soal pertamanya.
 */
export function sisipkanLama(soalBaru, soalLama) {
  const hasil = []
  const sisa = [...soalLama]
  const jarak = soalBaru.length / (soalLama.length + 1)
  soalBaru.forEach((s, i) => {
    hasil.push(s)
    const seharusnya = Math.min(soalLama.length, Math.floor((i + 1) / jarak))
    if (s.jenis !== 'E1') while (soalLama.length - sisa.length < seharusnya) hasil.push(sisa.shift())
  })
  return [...hasil, ...sisa]
}

/** Murajaah: kata jatuh tempo; jenis soal makin sulit menurut tingkat. */
export function susunMurajaah({ kata, kolam, status = {}, benih = 'murajaah' }) {
  const acak = acakBerbenih(benih)
  const hasil = []
  for (const t of kata) {
    const tk = status[t.kunci] ?? 1
    hasil.push(tk >= 3 && !t.imbuhan ? soalE8(t, kolam, acak) : tk >= 2 ? soalE3(t, kolam, acak) : soalE2(t, kolam, acak))
  }
  for (let i = 0; i + 3 <= kata.length; i += 4) { const e5 = soalE5(kata.slice(i, i + 4), acak); if (e5) hasil.push(e5) }
  return kocok(hasil, acak)
}

/**
 * Hasil per kata dari catatan jawaban: benar bila semua soal yang memuat kata itu benar pada percobaan pertama.
 * @param {{kunci: string[], benar: boolean, salahKunci?: string[]}[]} catatan
 */
export function hasilPerKata(catatan) {
  const hasil = {}
  for (const c of catatan) {
    for (const k of c.kunci) hasil[k] ??= true
    if (!c.benar) for (const k of c.salahKunci ?? c.kunci) hasil[k] = false
  }
  return hasil
}
