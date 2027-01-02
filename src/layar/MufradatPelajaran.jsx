import { createSignal, For, Match, onSettled, Show, Switch } from 'solid-js'
import { KartuIstiqamah } from '../komponen/Istiqamah.jsx'
import TandaPilih from '../komponen/TandaPilih.jsx'
import { HARI_KARTU_PELAJARAN } from '../lib/istiqamah.js'
import { saya } from '../api.js'
import { Arab, KonteksAyat, TombolDengar } from '../komponen/AyatKata.jsx'
import GambarKata from '../komponen/GambarKata.jsx'
import KartuKata from '../komponen/KartuKata.jsx'
import { BacaanPahami, HasilPahami } from '../komponen/PahamiSurah.jsx'
import SuratBelajar from '../komponen/SuratBelajar.jsx'
import SoalMirip from '../komponen/SoalMirip.jsx'
import Taburan from '../komponen/Taburan.jsx'
import UraiKata from '../komponen/UraiKata.jsx'
import { pergi } from '../rute.js'
import { t, tj } from '../bahasa/index.js'
import { bunyikan } from '../lib/bunyi.js'
import { ATURAN_MUFRADAT, jatuhTempoHariIni, jumlahSisipan, lulusPenempatan, pilihLama, TINGKAT } from '../lib/mufradat/jadwal.js'
import { AL_FATIHAH, bagianAktif, cariBagian, namaSurah, namaSurahArab, surahSalat } from '../lib/mufradat/jalur.js'
import { susunMirip } from '../lib/mufradat/mirip.js'
import { pahamiBerikut, pahamiJatuhTempo, pahamiUntuk, susunPahami } from '../lib/mufradat/pahami.js'
import { cariDikenal, hasilPerKata, keadaanBagian, sisipkanLama, susunLatihan, susunMurajaah, susunPenempatan } from '../lib/mufradat/pelajaran.js'
import { satuanSurah } from '../lib/mufradat/urai.js'
import { tandaiBaru } from '../lib/mufradat/baru.js'
import { SesudahPelajaran } from '../komponen/Salat.jsx'
import { asalShalat } from '../lib/mufradat/shalat.js'
import { catatSelesai, muatBonus, muatKartu, muatMirip, muatRingkasan, muatSurah, ringkasan } from '../lib/mufradat/toko.js'

const PETUNJUK = {
  E1: t('Kata baru'), E2: t('Pilih arti kata ini'), E3: t('Pilih kata Arab untuk arti ini'), E4: t('Dengarkan, lalu pilih artinya'),
  E5: t('Pasangkan kata dengan artinya'), E6: t('Lengkapi ayat ini'), E7: t('Susun arti potongan ayat ini'), E8: t('Jangan tertukar: apa arti kata ini?'),
  E9: t('Kata mana yang dimaksud tafsir ini?'),
  E10: t('Di ayat lain, apa arti kata yang ditandai?'),
  E12: t('Pilih gambar untuk kata ini'),
  E11: t('Apa arti bagian yang ditandai?'),
}
// Nama tingkat dari lib (Baru, Kenal, …) ditulis sebagai kunci tetap supaya bisa diterjemahkan.

/** Kartu perkenalan: tidak ada yang dijawab, langsung Lanjut. */
const hanyaDibaca = (s) => s.jenis === 'E1' || s.jenis === 'P1' || !!s.perkenalan

function SoalPasangan(props) {
  const [kiri, setKiri] = createSignal(null)
  const [cocok, setCocok] = createSignal(new Set())
  const [kedip, setKedip] = createSignal(null)
  const salah = new Set()
  const arti = Object.fromEntries(props.soal.pasangan.map((k) => [k.kunci, k]))
  function pilihKanan(kunci) {
    const k = kiri()
    if (!k || cocok().has(kunci)) return
    if (k === kunci) {
      const baru = new Set(cocok()); baru.add(kunci); setCocok(baru); setKiri(null)
      if (baru.size === props.soal.pasangan.length) props.selesai(salah.size === 0, [...salah])
      else bunyikan('cocok')
    } else { salah.add(k); bunyikan('salah'); setKedip(kunci); setTimeout(() => setKedip(null), 400) }
  }
  return (
    <div class="pasangan grid grid-cols-2 gap-3">
      <div class="grid gap-2">
        <For each={props.soal.pasangan}>{(k) => (
          <button type="button" class={`btn pilihan h-auto min-h-14 ${cocok().has(k.kunci) ? 'pilihan-padam' : kiri() === k.kunci ? 'pilihan-aktif' : ''}`} disabled={cocok().has(k.kunci)} aria-pressed={kiri() === k.kunci} onClick={() => setKiri(k.kunci)}><Arab class="text-3xl">{k.ar}</Arab></button>
        )}</For>
      </div>
      <div class="grid gap-2">
        <For each={props.soal.kanan}>{(kunci) => (
          <button type="button" class={`btn pilihan h-auto min-h-14 ${cocok().has(kunci) ? 'pilihan-padam' : kedip() === kunci ? 'pilihan-salah' : ''}`} disabled={cocok().has(kunci)} onClick={() => pilihKanan(kunci)}>{arti[kunci].arti}</button>
        )}</For>
      </div>
    </div>
  )
}

/** Hasil tes penempatan: skor, lalu Al-Fatihah dilewati (lulus) atau mulai dari pelajaran 1. */
function HasilPenempatan(props) {
  const benar = () => props.h.kata.filter((k) => k.benar).length
  const berikut = () => bagianAktif(ringkasan()?.tuntas ?? [], null, surahSalat(ringkasan()))
  return (
    <div class="hasil space-y-4 text-center">
      <Show when={props.h.lulus}><Taburan /></Show>
      <p class="hasil-ikon text-5xl" aria-hidden="true">{props.h.lulus ? '🏆' : '🌱'}</p>
      <h2 class="text-2xl font-black">{props.h.lulus ? t('Al-Fatihah dilewati!') : t('Kita mulai dari Al-Fatihah')}</h2>
      <div class="mx-auto max-w-40">
        <div class="kotak-stat" style={{ '--warna': props.h.lulus ? 'var(--color-success)' : 'var(--color-primary)' }}><div>{t('Skor')}</div><div>🎯 {benar()}/{props.h.kata.length}</div></div>
      </div>
      <Show when={props.h.lulus} fallback={
        <p class="font-semibold">{t('Perlu {lulus} jawaban benar untuk melewati Al-Fatihah. Tidak apa-apa: kita pelajari kata demi kata dari pelajaran pertama.', { lulus: ATURAN_MUFRADAT.penempatan.lulus })}</p>
      }>
        <p class="font-semibold">{t('Masya Allah! Kata yang kamu jawab tetap masuk murajaah supaya terus teringat.')}</p>
        <Show when={berikut()}>{(b) => <p class="font-black text-primary">{t('Berikutnya: {judul} (Juz {juz})', { judul: b().judul, juz: b().juz })}</p>}</Show>
      </Show>
      <ul class="space-y-2 text-start">
        <For each={props.h.kata}>{(k, i) => (
          <li style={{ '--i': i() }} class={`pilihan flex items-center gap-3 rounded-2xl p-3 ${k.benar ? 'pilihan-benar' : 'pilihan-salah'}`}>
            <Arab class="text-3xl">{k.ar}</Arab><span class="flex-1 font-bold">{k.arti}</span>
            <span class="lencana-umpan !h-8 !w-8 !text-base" aria-label={k.benar ? t('benar') : t('belum tepat')}>{k.benar ? '✓' : '✕'}</span>
          </li>
        )}</For>
      </ul>
      <button class="btn btn-primary w-full" onClick={() => pergi('/kata')}>{t('Lanjut')}</button>
    </div>
  )
}

/** Bahan tambahan tidak boleh menahan pelajaran: gagal atau terlalu lama berarti dilewati. */
const atauLewati = (janji, ms = 6000) => Promise.race([janji.catch(() => null), new Promise((r) => setTimeout(() => r(null), ms))])

/** Contoh kata seakar di ayat lain (untuk soal) dan sampai 2 kata seakar baru beserta surahnya. */
async function bahanSeakar(semua) {
  const kata = semua.filter((k) => !k.imbuhan)
  const [bonus, ...kartu] = await Promise.all([atauLewati(kata.length ? muatBonus(kata) : Promise.resolve([])), ...kata.map((k) => atauLewati(muatKartu(k.lokasi)))])
  const contoh = [], dipakai = new Set()
  for (const k of kartu) {
    const c = k?.contoh.find((x) => x.arti && !dipakai.has(`${x.surah}:${x.a}`))
    if (!c) continue
    dipakai.add(`${c.surah}:${c.a}`)
    contoh.push({ kata: { ar: c.ar, arti: c.arti, asal: c.asal, lokasi: c.lokasi }, ayat: c })
  }
  const data = new Map(), seakar = []
  for (const b of bonus ?? []) {
    const [s, a, p] = b.lokasi.split(':').map(Number)
    const d = await atauLewati(muatSurah(s))
    if (!d) continue
    data.set(s, d)
    seakar.push({ ...b, a, p, seakar: kata.find((k) => k.lokasi === b.dari)?.ar })
  }
  return { contoh, seakar, data }
}

/** Isi surat sebelum belajar, mengikuti urutan pilihan sesi di `siapkan`: pesan surah, kata lama saja, atau pelajaran berikutnya. */
function isiSurat(id, r) {
  const lanjut = id === 'lanjut'
  const pesan = lanjut && pahamiBerikut(r.tuntas, r.pahami)
  if (pesan) return { judul: t('Pahami pesan {nama}', { nama: pesan.nama }), ket: t('Bahasa Arab'), segel: namaSurahArab(pesan.surah) }
  const b = lanjut ? bagianAktif(r.tuntas, r.profil?.pilihan, surahSalat(r)) : cariBagian(id.split('~')[0])
  if (!b || (lanjut && jatuhTempoHariIni(r.kata, r.hari_ini).length >= ATURAN_MUFRADAT.maksMurajaah)) return { judul: t('Mengingat kata lama'), ket: t('Bahasa Arab'), segel: 'القرآن' }
  return { judul: b.judul, ket: [t('Juz {juz}', { juz: b.juz }), b.rentang].filter(Boolean).join(' · '), segel: namaSurahArab(b.surah) }
}

/** Lembar pelajaran: soal satu per satu, tombol Periksa, umpan balik, ringkasan akhir. */
export default function MufradatPelajaran(props) {
  // "ulang" = quiz murajaah dari Kata yang kukenal: kata lama saja, lalu kembali ke daftarnya.
  const quiz = () => props.id === 'ulang'
  const kembali = () => pergi(asalShalat() ? '/kata/shalat' : quiz() ? '/kata/kenal' : '/kata')
  const [galat, setGalat] = createSignal(null)
  const [surat, setSurat] = createSignal(null) // isi surat sebelum belajar; tes penempatan tidak memakainya
  const [mulai, setMulai] = createSignal(props.id === 'penempatan')
  const [sesi, setSesi] = createSignal(null) // { soal: [], target: [], data: Map, jenis, pelajaran, bagianTuntas }
  const [no, setNo] = createSignal(0)
  const [jawab, setJawab] = createSignal(null)
  const [susun, setSusun] = createSignal([])
  const [cek, setCek] = createSignal(null) // 'benar' | 'salah'
  const [hasil, setHasil] = createSignal(null)
  const [kartu, setKartu] = createSignal(null) // kata yang Kartu Kata-nya terbuka
  const catatan = []
  let catatanPahami = [] // jawaban pertama tiap soal makna: { id, benar }

  /** Soal kata lama. Surah yang gagal dimuat dilewati supaya pelajaran tetap bisa berjalan. */
  async function siapkanLama(r, status, dipilih, benih) {
    const surah = [...new Set(dipilih.map((kunci) => Number(r.kata[kunci].l.split(':')[0])))]
    const dimuat = await Promise.allSettled(surah.map(muatSurah))
    const data = new Map(dimuat.flatMap((h, i) => (h.status === 'fulfilled' ? [[surah[i], h.value]] : [])))
    const kolam = [...data.values()].flatMap((d) => satuanSurah(d))
    const target = dipilih.map((kunci) => { const { l } = r.kata[kunci], d = data.get(Number(l.split(':')[0])); return d && cariDikenal(d, l, kunci) }).filter(Boolean)
    return { target, data, soal: susunMurajaah({ kata: target, kolam, status, benih }) }
  }
  async function sesiLamaSaja(r, status, benih, pesan = true) {
    const lama = await siapkanLama(r, status, pilihLama(r.kata, r.hari_ini, ATURAN_MUFRADAT.maksMurajaah), benih)
    if (!lama.target.length) { setGalat(t('Kata yang perlu diulang belum bisa dimuat. Periksa sambungan, lalu coba lagi.')); return }
    setSesi({ jenis: 'murajaah', ...lama, soal: [...lama.soal, ...(pesan ? pahamiJatuhTempo(r.pahami, r.hari_ini, benih) : [])] })
  }
  /** Sesi "Pahami Surah" untuk surah yang mufradatnya sudah tuntas. */
  function mulaiPahami(surah) {
    catatan.length = 0; catatanPahami = []
    setNo(0); setHasil(null); setKartu(null)
    setSesi({ jenis: 'pahami', surah, target: [], data: new Map(), soal: susunPahami(surah, `${ringkasan()?.hari_ini}`) })
  }
  /** Semua kata bagian ini sudah dikenal (misalnya dari surah lain): cukup mengulang kata-katanya, lalu bagian ini tuntas. */
  function sesiUlangBagian(r, status, bagian, d, dikenal) {
    const milik = new Map(dikenal.map((k) => [k.kunci, k]))
    const dipilih = pilihLama(Object.fromEntries(Object.entries(r.kata).filter(([kunci]) => milik.has(kunci))), r.hari_ini, ATURAN_MUFRADAT.maksMurajaah)
    const target = dipilih.map((kunci) => milik.get(kunci))
    setSesi({ jenis: 'murajaah', target, data: new Map([[bagian.surah, d]]), bagianTuntas: bagian.id, soal: susunMurajaah({ kata: target, kolam: satuanSurah(d), status, benih: `${bagian.id}-${r.hari_ini}-${r.xp_hari_ini}` }) })
  }

  async function siapkan() {
    const r = ringkasan() ?? (await muatRingkasan().catch(() => null))
    const status = Object.fromEntries(Object.entries(r?.kata ?? {}).map(([k, v]) => [k, v.t]))
    if (props.id === 'penempatan') {
      const d = await muatSurah(AL_FATIHAH.surah)
      const { target, soal } = susunPenempatan({ data: d, bagian: AL_FATIHAH })
      setSesi({ jenis: 'penempatan', target, data: new Map([[AL_FATIHAH.surah, d]]), soal })
      return
    }
    // Satu tombol "Belajar": pelajaran berikutnya dengan kata lama disisipkan. Bila terlalu banyak kata jatuh tempo,
    // atau semua bagian sudah tuntas, sesi berisi kata lama saja.
    const lanjut = props.id === 'lanjut'
    if ((lanjut || quiz()) && !r) throw new Error(t('Data belajar belum bisa dimuat. Periksa sambungan, lalu coba lagi.'))
    if (r && (lanjut || quiz() || cariBagian(props.id.split('~')[0]))) setSurat(isiSurat(props.id, r))
    else setMulai(true)
    if (quiz()) return sesiLamaSaja(r, status, `ulang-${r.hari_ini}-${r.xp_hari_ini}`, false)
    const benih = lanjut ? `${r.hari_ini}-${r.xp_hari_ini}` : ''
    const jatuh = lanjut ? jatuhTempoHariIni(r.kata, r.hari_ini).length : 0
    const pesan = lanjut && pahamiBerikut(r.tuntas, r.pahami)
    if (pesan) return mulaiPahami(pesan)
    const bagian = lanjut ? bagianAktif(r.tuntas, r.profil?.pilihan, surahSalat(r)) : cariBagian(props.id.split('~')[0])
    if (lanjut && (!bagian || jatuh >= ATURAN_MUFRADAT.maksMurajaah)) return sesiLamaSaja(r, status, benih)
    if (!bagian) { setGalat(t('Pelajaran tidak ditemukan.')); return }
    const d = await muatSurah(bagian.surah)
    const { berikut: pel, dikenal, tuntasSesudah } = keadaanBagian(d, bagian, r?.kata)
    if (!pel) {
      if (dikenal.length) sesiUlangBagian(r, status, bagian, d, dikenal)
      else setGalat(t('Pelajaran tidak ditemukan.'))
      return
    }
    const [{ contoh, seakar, data }, lama] = await Promise.all([
      bahanSeakar(pel.kata),
      lanjut ? siapkanLama(r, status, pilihLama(r.kata, r.hari_ini, jumlahSisipan(jatuh), pel.kata.map((k) => k.kunci)), benih) : { target: [], data: new Map(), soal: [] },
    ])
    const soalBaru = susunLatihan({ pelajaran: pel, data: d, status, dengar: !!r?.profil?.dengar, contoh, seakar })
    setSesi({ jenis: 'pelajaran', pelajaran: pel.id, target: [...pel.kata, ...seakar, ...lama.target], data: new Map([...lama.data, ...data, [bagian.surah, d]]), bagianTuntas: tuntasSesudah ? bagian.id : null,
      soal: sisipkanLama(soalBaru, [...lama.soal.filter((s) => s.jenis !== 'E5'), ...(lanjut ? pahamiJatuhTempo(r.pahami, r.hari_ini, benih) : [])]) })
  }
  /** Tambahkan soal beda kata yang mirip di akhir sesi. Bila gagal dimuat (mis. luring), sesi berjalan tanpa soal ini. */
  async function tambahMirip() {
    const s = sesi()
    if (!s || s.jenis === 'penempatan' || s.jenis === 'pahami') return
    const r = ringkasan()
    const baru = new Set(s.target.filter((k) => !r?.kata[k.kunci]).map((k) => k.lokasi))
    const soalMirip = susunMirip({ pasangan: await muatMirip(s.target.filter((k) => !k.imbuhan)), baru, benih: `${r?.hari_ini}-${r?.xp_hari_ini}` })
    if (soalMirip.length && !hasil()) setSesi({ ...sesi(), soal: [...sesi().soal, ...soalMirip] })
  }
  // Pelajarannya disiapkan selagi surat dan doanya dibaca.
  onSettled(() => { siapkan().then(() => { tambahMirip().catch(() => {}) }, (e) => { setGalat(e.message); if (!surat()) setMulai(true) }) })

  const soal = () => sesi()?.soal[no()]
  const dataUntuk = (k) => sesi()?.data.get(Number(k.lokasi.split(':')[0]))
  const nama = (k) => namaSurah(Number(k.lokasi.split(':')[0]))
  const siapPeriksa = () => {
    const s = soal()
    if (!s) return false
    if (s.jenis === 'E7') return susun().length > 0
    return jawab() != null
  }
  function catat(s, benar, salahKunci) {
    if (s.jenis === 'P2') { if (!s.ulang) catatanPahami.push({ id: s.id, benar }) } else if (!s.ulang && !s.tanpaNilai) catatan.push({ kunci: s.kunci, benar, salahKunci })
    if (!benar && !s.ulang && sesi().jenis !== 'penempatan') setSesi({ ...sesi(), soal: [...sesi().soal, { ...s, ulang: true }] })
    setCek(benar ? 'benar' : 'salah')
    bunyikan(benar ? 'benar' : 'salah')
  }
  function periksa() {
    const s = soal()
    if (hanyaDibaca(s)) return lanjut()
    const benar = s.jenis === 'E7' ? susun().length === s.benar.length && susun().every((x, i) => s.ubin[x] === s.benar[i])
      : jawab() === s.benar
    catat(s, benar)
  }
  function lanjut() {
    setJawab(null); setSusun([]); setCek(null)
    if (no() + 1 < sesi().soal.length) { setNo(no() + 1); return }
    bunyikan('selesai')
    const per = hasilPerKata(catatan)
    const kata = sesi().target.map((k) => ({ kunci: k.kunci, lokasi: k.lokasi, benar: per[k.kunci] ?? true }))
    const baru = kata.filter((k) => !ringkasan()?.kata[k.kunci]).map((k) => k.kunci)
    tandaiBaru(baru)
    catatSelesai({ jenis: sesi().jenis === 'pahami' ? 'murajaah' : sesi().jenis, pahami: catatanPahami, pelajaran: sesi().pelajaran, bagian_tuntas: sesi().bagianTuntas, kata }, saya()?.zona)
    setHasil({ baru, salahPahami: catatanPahami.filter((x) => !x.benar).length, kata: sesi().target.map((k) => ({ ...k, benar: per[k.kunci] ?? true })), lulus: sesi().jenis === 'penempatan' && lulusPenempatan(kata) })
  }
  /** Kelas kartu pilihan: biru saat dipilih; sesudah diperiksa, jawaban benar hijau pekat berteks putih dan pilihan salah merah bata. */
  const kelasPilihan = (dipilih, benarnya) => (cek() ? (benarnya ? 'pilihan-benar' : dipilih ? 'pilihan-salah' : 'pilihan-padam') : dipilih ? 'pilihan-aktif' : '')
  const kataDiAyat = (k) => dataUntuk(k)?.ayat.find((a) => a.a === k.a)?.kata.find((x) => x.p === k.p)
  const jawabanBenar = (s) => (s.jenis === 'P2' ? (s.arab ? <Arab>{s.benar}</Arab> : s.benar) : ['E3', 'E6'].includes(s.jenis) ? <Arab>{s.kata.ar}</Arab> : s.jenis === 'E7' ? s.benar.join(' · ') : s.jenis === 'E9' ? <Arab>{s.pilihan.find((o) => o.lokasi === s.benar).ar}</Arab> : s.kata.arti)

  return (
    <>
    <Show when={surat()}>{(s) => <SuratBelajar judul={s().judul} ket={s().ket} segel={s().segel} mulai={() => setMulai(true)} kembali={kembali} />}</Show>
    <Show when={mulai()} fallback={<span class="loading loading-dots" />}>
    <div class="mufradat pelajaran space-y-4 pb-36">
      <Show when={galat()}><div role="alert" class="alert alert-warning text-sm">{galat()}<button class="btn btn-xs" onClick={kembali}>{t('Kembali')}</button></div></Show>
      <Show when={hasil()} fallback={
        <Show when={soal()} fallback={<Show when={!galat()}><span class="loading loading-dots" /></Show>}>
          {/* Di luar For, supaya bilahnya tidak dipasang ulang di setiap soal dan panjangnya bertambah halus. */}
          <progress class="progress progress-success h-4 w-full" value={no()} max={sesi().soal.length} aria-label={t('Latihan {no} dari {jumlah}', { no: no() + 1, jumlah: sesi().soal.length })} />
          <For each={[soal()]}>{(s) => (
          <>
            <h2 class="text-xl font-extrabold">{s.ulang ? t('Ulangi: ') : ''}{s.jenis === 'E1' && s.kata.seakar ? t('Kata seakar baru') : s.jenis === 'E1' && s.kata.imbuhan ? t('Imbuhan baru') : s.jenis === 'E9' && s.perkenalan ? t('Kenali bedanya') : s.judul ?? PETUNJUK[s.jenis]}</h2>
            <Switch>
              <Match when={s.jenis === 'E1'}>
                <div class="space-y-3 text-center">
                  <GambarKata kunci={s.kata.kunci} />
                  <div class="flex items-center justify-center gap-3"><Arab class="text-5xl leading-relaxed">{s.kata.ar}</Arab><Show when={!s.kata.satuan}><TombolDengar lokasi={s.kata.lokasi} /></Show></div>
                  <p class="text-2xl font-bold">{s.kata.arti}</p>
                  <Show when={s.kata.seakar}><p class="text-sm opacity-70">{tj('Kata seakar dengan {ar}', { ar: <Arab class="text-xl">{s.kata.seakar}</Arab> })}</p></Show>
                  <UraiKata kata={kataDiAyat(s.kata)} tampilUtuh={s.kata.satuan} lokasi={s.kata.lokasi} />
                  <KonteksAyat ayat={dataUntuk(s.kata)?.ayat.find((a) => a.a === s.kata.a)} p={s.kata.p} namaSurah={nama(s.kata)} />
                  <p class="text-xs opacity-60">{t(s.kata.satuan ? 'Terjemahan: Kemenag RI' : 'Arti per kata: Quran Foundation · Terjemahan: Kemenag RI')}</p>
                </div>
              </Match>
              <Match when={s.jenis === 'E12'}>
                <div class="flex justify-center py-4"><Arab class="text-5xl leading-relaxed">{s.kata.ar}</Arab></div>
                <div class="grid grid-cols-2 gap-3" role="radiogroup">
                  <For each={s.pilihan}>{(o, i) => (
                    <button type="button" role="radio" aria-checked={jawab() === o} aria-label={t('Gambar {n}', { n: i() + 1 })} disabled={!!cek()} class={`btn pilihan h-auto p-2 ${kelasPilihan(jawab() === o, o === s.benar)}`} onClick={() => setJawab(o)}>
                      <GambarKata kunci={o} pilihan />
                    </button>
                  )}</For>
                </div>
              </Match>
              <Match when={s.jenis === 'E2' || s.jenis === 'E4'}>
                <div class="flex justify-center py-4">
                  <Show when={s.jenis === 'E4' && !cek()} fallback={<Arab class="text-5xl leading-relaxed">{s.kata.ar}</Arab>}><TombolDengar lokasi={s.kata.lokasi} besar /></Show>
                </div>
                <div class="grid gap-2" role="radiogroup">
                  <For each={s.pilihan}>{(o, i) => (
                    <button type="button" role="radio" aria-checked={jawab() === o} disabled={!!cek()} class={`btn pilihan h-auto min-h-14 justify-start ${kelasPilihan(jawab() === o, o === s.benar)}`} onClick={() => setJawab(o)}>
                      <span class="nomor-pilihan">{i() + 1}</span>{o}
                    </button>
                  )}</For>
                </div>
              </Match>
              <Match when={s.jenis === 'E3' || s.jenis === 'E6'}>
                <Show when={s.jenis === 'E6'} fallback={<p class="py-4 text-center text-2xl font-bold">“{s.kata.arti}”</p>}>
                  <div class="rounded-box bg-base-200 p-3 text-center">
                    <p class="leading-loose" dir="rtl" lang="ar" data-ayat-e6>
                      <Show when={s.ayat.terpotong}><span class="opacity-50">… </span></Show>
                      <For each={s.ayat.kata}>{(k, i) => <>{i() === s.ayat.kosong ? <span class="mx-1 inline-block min-w-16 border-b-4 border-dashed border-primary align-bottom" role="img" aria-label={t('kata yang dikosongkan')} data-kosong>&nbsp;</span> : <Arab class="text-3xl">{k}</Arab>}{' '}</>}</For>
                    </p>
                    <Show when={s.ayat.terjemah}><p class="mt-1 text-sm opacity-80">{s.ayat.terjemah}</p></Show>
                  </div>
                </Show>
                <div class="grid grid-cols-2 gap-2" role="radiogroup">
                  <For each={s.pilihan}>{(o) => (
                    <button type="button" role="radio" aria-checked={jawab() === o.kunci} disabled={!!cek()} class={`btn pilihan h-auto min-h-16 ${kelasPilihan(jawab() === o.kunci, o.kunci === s.benar)}`} onClick={() => setJawab(o.kunci)}><Arab class="text-3xl">{o.ar}</Arab></button>
                  )}</For>
                </div>
              </Match>
              <Match when={s.jenis === 'P1'}><BacaanPahami soal={s} /></Match>
              <Match when={s.jenis === 'P2'}>
                <Show when={s.ayat}>{(a) => (
                  <div class="rounded-box bg-base-200 p-3 text-center" data-ayat-p2>
                    <p class="leading-loose" dir="rtl" lang="ar"><Arab class="text-3xl leading-loose">{a().ar}</Arab></p>
                    <Show when={cek()}><p class="mt-1 text-sm">{a().arti}</p></Show>
                    <p class="mt-1 text-xs opacity-70">{t('{surah} ayat {a}', { surah: a().nama, a: a().a })}</p>
                  </div>
                )}</Show>
                <div class="grid gap-2" role="radiogroup" data-soal-pahami={s.id}>
                  <For each={s.pilihan}>{(o, i) => (
                    <button type="button" role="radio" aria-checked={jawab() === o} disabled={!!cek()} class={`btn pilihan h-auto min-h-14 py-2 ${s.arab ? 'pilihan-ayat' : 'justify-start text-start'} ${kelasPilihan(jawab() === o, o === s.benar)}`} onClick={() => setJawab(o)}>
                      <Show when={s.arab} fallback={<><span class="nomor-pilihan">{i() + 1}</span>{o}</>}><span class="w-full text-start"><Arab class="block text-2xl font-normal leading-loose">{o}</Arab><span class="block text-sm font-normal">{s.artiPilihan[o]}</span><span class="mt-1 block text-sm font-bold" data-qs>{t('QS. {surah}: {a}', s.qsPilihan[o])}</span><TandaPilih aktif={jawab() === o} /></span></Show>
                    </button>
                  )}</For>
                </div>
              </Match>
              <Match when={s.jenis === 'E10'}>
                <KonteksAyat ayat={cek() ? s.ayat : { ...s.ayat, terjemah: null }} p={s.ayat.p} namaSurah={namaSurah(s.ayat.surah)} />
                <div class="grid gap-2" role="radiogroup">
                  <For each={s.pilihan}>{(o, i) => (
                    <button type="button" role="radio" aria-checked={jawab() === o} disabled={!!cek()} class={`btn pilihan h-auto min-h-14 justify-start ${kelasPilihan(jawab() === o, o === s.benar)}`} onClick={() => setJawab(o)}>
                      <span class="nomor-pilihan">{i() + 1}</span>{o}
                    </button>
                  )}</For>
                </div>
              </Match>
              <Match when={s.jenis === 'E11'}>
                <KonteksAyat ayat={cek() ? s.ayat : { ...s.ayat, terjemah: null }} p={s.kata.p} potongan={s.potongan} ditandai={s.kata.bagian} namaSurah={nama(s.kata)} />
                <div class="grid gap-2" role="radiogroup">
                  <For each={s.pilihan}>{(o, i) => (
                    <button type="button" role="radio" aria-checked={jawab() === o} disabled={!!cek()} class={`btn pilihan h-auto min-h-14 justify-start ${kelasPilihan(jawab() === o, o === s.benar)}`} onClick={() => setJawab(o)}>
                      <span class="nomor-pilihan">{i() + 1}</span>{o}
                    </button>
                  )}</For>
                </div>
                <Show when={cek()}><UraiKata kata={kataDiAyat(s.kata)} /></Show>
              </Match>
              <Match when={s.jenis === 'E5'}>
                <SoalPasangan soal={s} selesai={(benar, salahKunci) => catat(s, benar, salahKunci)} />
              </Match>
              <Match when={s.jenis === 'E7'}>
                <p class="text-center leading-loose" dir="rtl" lang="ar"><For each={s.potongan}>{(k) => <><Arab class="text-3xl">{k.ar}</Arab>{' '}</>}</For></p>
                <div class="jawaban-susun flex min-h-28 flex-wrap content-start gap-2 bg-[linear-gradient(transparent_calc(3.5rem-2px),var(--color-base-300)_calc(3.5rem-2px))] bg-[length:100%_3.5rem] py-2" aria-label={t('Jawabanmu')}>
                  <For each={susun()}>{(x, i) => <button type="button" class="ubin" disabled={!!cek()} onClick={() => setSusun(susun().filter((_, j) => j !== i()))}>{s.ubin[x]}</button>}</For>
                </div>
                <div class="flex flex-wrap justify-center gap-2">
                  <For each={s.ubin}>{(u, i) => <button type="button" class={`ubin ${susun().includes(i()) ? 'ubin-terpakai' : ''}`} disabled={!!cek() || susun().includes(i())} onClick={() => setSusun([...susun(), i()])}>{u}</button>}</For>
                </div>
              </Match>
              <Match when={s.jenis === 'E9'}>
                <SoalMirip soal={s} jawab={jawab()} diperiksa={!!cek()} pilih={setJawab} kelas={(lokasi) => kelasPilihan(jawab() === lokasi, lokasi === s.benar)} />
              </Match>
              <Match when={s.jenis === 'E8'}>
                <div class="py-4 text-center"><Arab class="text-5xl leading-relaxed">{s.kata.ar}</Arab></div>
                <div class="grid gap-2" role="radiogroup">
                  <For each={s.pilihan}>{(o, i) => (
                    <button type="button" role="radio" aria-checked={jawab() === o.arti} disabled={!!cek()} class={`btn pilihan h-auto min-h-14 justify-start text-start ${kelasPilihan(jawab() === o.arti, o.arti === s.benar)}`} onClick={() => setJawab(o.arti)}>
                      <span class="nomor-pilihan">{i() + 1}</span><span class="flex-1">{o.arti}</span>
                      <Show when={cek()}><Arab class={`text-2xl font-normal ${o.arti === s.benar || jawab() === o.arti ? '' : 'text-base-content'}`}>{o.ar}</Arab></Show>
                    </button>
                  )}</For>
                </div>
              </Match>
            </Switch>

            <div class={`fixed inset-x-0 bottom-0 z-40 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] ${cek() === 'benar' ? 'bilah-periksa bilah-benar' : cek() === 'salah' ? 'bilah-periksa bilah-salah' : 'bilah-periksa'}`}>
              <div class="mx-auto max-w-xl space-y-2">
                <Show when={cek()}>
                  <div role="status" class="flex items-start gap-3">
                    <span class="lencana-umpan" aria-hidden="true">{cek() === 'benar' ? '✓' : '✕'}</span>
                    <div class="flex-1">
                      <p class="text-xl font-black">{cek() === 'benar' ? t('Benar!') : t('Belum tepat')}</p>
                      <Show when={cek() === 'salah' && s.jenis !== 'E5'}><p class="text-sm font-bold">{t('Jawaban yang benar:')} <span class="font-black">{jawabanBenar(s)}</span></p></Show>
                      <Show when={s.alasan}><p class="text-sm font-semibold">{s.alasan}</p></Show>
                      <Show when={cek() === 'salah' && sesi().jenis !== 'penempatan'}><p class="text-xs font-semibold opacity-80">{t('Soal ini akan diulang di akhir.')}</p></Show>
                    </div>
                  </div>
                </Show>
                <Show when={cek() || hanyaDibaca(s)} fallback={
                  <Show when={s.jenis !== 'E5'}><button class="btn btn-primary w-full" disabled={!siapPeriksa()} onClick={periksa}>{t('Periksa')}</button></Show>
                }>
                  <button class={`btn w-full ${cek() === 'salah' ? 'btn-error' : cek() ? 'btn-success' : 'btn-primary'}`} onClick={lanjut}>{t('Lanjut')}</button>
                </Show>
              </div>
            </div>
          </>
        )}</For></Show>
      }>{(h) => (
        <Show when={sesi().jenis === 'pahami'} fallback={<Show when={sesi().jenis === 'penempatan'} fallback={
        <div class="hasil space-y-4 text-center">
          <Taburan />
          <p class="hasil-ikon text-5xl" aria-hidden="true">🎉</p>
          <h2 class="text-2xl font-extrabold">{quiz() ? t('Murajaah selesai') : t('Pelajaran selesai')}</h2>
          <div class="mx-auto max-w-40">
            <div class="kotak-stat" style={{ '--warna': 'var(--color-secondary)', '--warna-teks': 'var(--color-secondary-content)' }}><div>{t('Kata')}</div><div>📖 {h().kata.length}</div></div>
          </div>
          <SesudahPelajaran baru={h().baru} />
          <ul class="space-y-2 text-start">
            <For each={h().kata}>{(k, i) => (
              <li style={{ '--i': i() }} class="card bg-base-100"><button type="button" class="card-body flex-row items-center gap-3 p-3 text-start" disabled={k.imbuhan} aria-label={k.imbuhan ? undefined : t('Buka kartu kata {ar}, {arti}', { ar: k.ar, arti: k.arti })} onClick={() => setKartu(k)}>
                <GambarKata kunci={k.kunci} kecil /><Arab class="text-3xl">{k.ar}</Arab><span class="flex-1">{k.arti}<Show when={k.seakar}><span class="block text-xs opacity-70">{t('kata seakar baru')}</span></Show><Show when={k.imbuhan}><span class="block text-xs opacity-70">{t('imbuhan')}</span></Show></span>
                <span class={`badge ${k.benar ? 'badge-success' : 'badge-warning'}`}>{k.benar ? TINGKAT[Math.min(4, (ringkasan()?.kata[k.kunci]?.t ?? 1))] : t('diulang besok')}</span>
              </button></li>
            )}</For>
          </ul>
          <Show when={pahamiUntuk(sesi().bagianTuntas)} fallback={<button class="btn btn-primary w-full" onClick={kembali}>{t('Lanjut')}</button>}>{(s) => (
            <button class="btn btn-primary w-full" onClick={() => mulaiPahami(s())}>{t('Pahami pesan {nama}', { nama: s().nama })}</button>
          )}</Show>
          <KartuIstiqamah judul={t('Jaga terus setiap hari')} isi={t('Istiqamah otomatis mencentang hari belajarmu di Nafahat, bersama kebiasaan harianmu yang lain.')} minHari={HARI_KARTU_PELAJARAN} sinkron />
          <Show when={kartu()} keyed>{(k) => <KartuKata kata={k} tutup={() => setKartu(null)} />}</Show>
        </div>
        }><HasilPenempatan h={h()} /></Show>}><HasilPahami surah={sesi().surah} salah={h().salahPahami} lanjut={() => pergi('/kata')} /></Show>
      )}</Show>
    </div>
    </Show>
    </>
  )
}
