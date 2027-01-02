// "Salatku": surah yang dibaca orangnya saat salat, ayat mana yang sudah dipahami, bekal sebelum salat, dan surat tiap surah.
import { createMemo, createSignal, For, onSettled, Show } from 'solid-js'
import { Arab } from '../komponen/AyatKata.jsx'
import { BelumDiperiksa } from '../komponen/Quest.jsx'
import { AyatSurah, hitungAyat, TanyaAyat } from '../komponen/Salat.jsx'
import Taburan from '../komponen/Taburan.jsx'
import SALAT from '../../data/quest/salat.json' with { type: 'json' }
import { t } from '../bahasa/index.js'
import { saya } from '../api.js'
import { pergi } from '../rute.js'
import { hariIni } from '../lib/belajar.js'
import { AL_FATIHAH, artiNamaSurah, namaSurah, namaSurahArab, surahSalat } from '../lib/mufradat/jalur.js'
import { muatSalat, muatSurahSalat } from '../lib/mufradat/salatku.js'
import { ayatSiap, bacaShalat, idAyat, jatuhTempoKata, keadaanSurah, lupakanDariShalat, MAKS_SUSUN, simpanShalat, susunArti, tandaiDariShalat } from '../lib/mufradat/shalat.js'
import { kirimTertunda, muatRingkasan, ringkasan, simpanSalat } from '../lib/mufradat/toko.js'
import { meredup } from '../lib/quest/inti.js'
import { bawa, keadaan, muatQuest, simpanRakaat } from '../lib/quest/toko.js'
import { dibuka, muatTilawah } from '../lib/tilawah/toko.js'

const milik = () => saya()?.id ?? ''
const kata = () => ringkasan()?.kata ?? {}
const Galat = (props) => <div role="alert" class="alert alert-warning text-sm">{props.pesan}<button class="btn btn-xs" onClick={() => props.ulang()}>{t('Coba lagi')}</button></div>

async function siapkan() {
  await kirimTertunda()
  if (!(await muatRingkasan().catch(() => ringkasan()))) throw new Error(t('Data belajar belum bisa dimuat. Periksa sambungan, lalu coba lagi.'))
}
/** Jalankan `isi` sesudah progres dimuat. Mengembalikan [hasil, galat, ulang]. */
function pakai(isi) {
  const [hasil, setHasil] = createSignal(null), [galat, setGalat] = createSignal(null)
  const muat = () => { setGalat(null); siapkan().then(isi).then(setHasil).catch((e) => setGalat(e.message)) }
  onSettled(() => { muat() })
  return [hasil, galat, muat]
}
const Tunggu = (props) => <Show when={props.galat} fallback={<span class="loading loading-dots" />}><Galat pesan={props.galat} ulang={props.ulang} /></Show>

export default function Shalat() {
  const catatan = bacaShalat(milik())
  const [daftar, galat, ulang] = pakai(() => muatSalat())
  const [buka, setBuka] = createSignal(null) // surah yang terbuka; null = yang pertama belum tuntas
  onSettled(() => { lupakanDariShalat(); muatQuest(); muatTilawah() })
  const isi = createMemo(() => (daftar() ?? []).map(({ s, data }) => {
    const k = data && keadaanSurah(data, kata())
    return { s, data, k, siap: k && ayatSiap(k, catatan.baca), jatuh: data ? jatuhTempoKata(data, kata(), hariIni()) : new Set() }
  }))
  const hitung = createMemo(() => hitungAyat(daftar()))
  const terbuka = () => buka() ?? (isi().find((x) => !x.k?.tuntas) ?? isi()[0])?.s
  const jumlahSegar = () => new Set(isi().flatMap((x) => [...x.jatuh])).size
  const pesanPaham = (s) => dibuka().includes(`p${s}`)
  const pesanRedup = (s) => pesanPaham(s) && meredup(keadaan().ulang[`p${s}`], hariIni())
  const belajar = (k) => { tandaiDariShalat(); pergi(`/kata/belajar/${k.berikut.id}`) }
  return (
    <div class="shalat mufradat space-y-4">
      <Show when={daftar()} fallback={<Tunggu galat={galat()} ulang={ulang} />}>
        <TanyaAyat />
        <section class="space-y-2">
          <Show when={hitung()} fallback={<h2 class="text-2xl">{t('Surah yang kamu baca saat salat')}</h2>}>{(h) => <>
            <h2 class="text-2xl" data-hitung={`${h().n}/${h().jumlah}`}>{t('Kamu memahami {n} dari {jumlah} ayat yang kamu baca', h())}</h2>
            <progress class="progress progress-success h-3 w-full" value={h().n} max={h().jumlah} aria-hidden="true" />
          </>}</Show>
          <button type="button" class="btn btn-primary w-full" data-bekal onClick={() => pergi('/kata/shalat/bekal')}>{t('Siapkan bacaan salat')}</button>
        </section>
        <div class="space-y-3">
          <For each={isi()}>{(x) => (
            <section class="card bg-base-100" data-surah={x.s} data-paham={pesanPaham(x.s) ? '' : undefined}>
              <button type="button" class="flex w-full items-center gap-3 p-4 text-start" aria-expanded={terbuka() === x.s ? 'true' : 'false'} data-buka={x.s} onClick={() => setBuka(terbuka() === x.s ? 0 : x.s)}>
                <span class="min-w-0 flex-1"><b class="block text-lg">{namaSurah(x.s)}</b>
                  <Show when={x.k && !x.data.polos}><span class="block text-sm opacity-70">{t('{n} dari {jumlah} ayat kamu pahami', { n: x.k.paham.size, jumlah: x.k.jumlah })}</span>
                    <progress class="progress progress-success" value={x.k.paham.size} max={x.k.jumlah} aria-hidden="true" /></Show>
                </span>
                <Show when={x.k?.tuntas}><span class="text-success" aria-hidden="true">✓</span></Show>
                <span class="text-2xl opacity-70" aria-hidden="true">{terbuka() === x.s ? '⌃' : '⌄'}</span>
              </button>
              <Show when={terbuka() === x.s}>
                <div class="space-y-3 px-4 pb-4">
                  <Show when={x.k} fallback={<Galat pesan={t('Belum bisa dimuat.')} ulang={ulang} />}>
                    <AyatSurah keadaan={x.k} jatuh={x.jatuh} />
                    <div class="grid gap-2">
                      <Show when={x.k.tuntas}><button type="button" class={`btn w-full ${catatan.surat.includes(x.s) ? '' : 'btn-primary'}`} data-surat={x.s} onClick={() => pergi(`/kata/shalat/${x.s}`)}>{catatan.surat.includes(x.s) ? t('Baca lagi tanpa terjemahan') : t('Buka surat {surah}', { surah: namaSurah(x.s) })}</button></Show>
                      <Show when={!x.k.tuntas && x.siap}>{(a) => <button type="button" class="btn btn-primary w-full" onClick={() => pergi(`/kata/shalat/${x.s}/${a().a}`)}>{t('Baca ayat {a} tanpa terjemahan', { a: a().a })}</button>}</Show>
                      <Show when={!x.data.polos && x.k.berikut}>{(b) => <button type="button" class={`btn w-full ${x.siap ? '' : 'btn-primary'}`} onClick={() => belajar(x.k)}>{t('Pelajari {n} kata berikutnya', { n: b().kata.length })}</button>}</Show>
                      <Show when={SALAT.surah.includes(x.s)}><button type="button" class="btn w-full" data-pahami={x.s} onClick={() => pergi(`/tilawah/salat/${x.s}`)}>{pesanRedup(x.s) ? t('Segarkan pesan surah ini') : pesanPaham(x.s) ? t('Baca lagi pesannya') : t('Pahami pesan {nama}', { nama: namaSurah(x.s) })}</button></Show>
                    </div>
                  </Show>
                </div>
              </Show>
            </section>
          )}</For>
        </div>
        <button type="button" class="btn w-full" data-ubah-surah onClick={() => pergi('/kata/shalat/pilih')}>{t('Ubah surah salatmu')}</button>
        <Show when={jumlahSegar()}>{(n) => <button class="btn btn-secondary w-full" onClick={() => { tandaiDariShalat(); pergi('/kata/belajar/ulang') }}>{t('Segarkan {n} kata', { n: n() })}</button>}</Show>
        <section class="space-y-1 opacity-70"><b>{t('Ruku’, sujud, dan tasyahud')}</b><p class="text-sm">{t('Segera hadir')}</p></section>
        <p class="text-center text-sm opacity-70">{t('Terjemahan Kemenag RI. Tafsir Al-Mukhtashar, lewat QuranEnc.com.')}</p>
        <BelumDiperiksa />
      </Show>
    </div>
  )
}

/** Centang surah yang dibaca saat salat. Yang dipilih lebih dulu dipelajari lebih dulu. */
export function PilihSurahSalat() {
  const [pilih, setPilih] = createSignal([])
  const [siap, galat, ulang] = pakai(() => { setPilih(surahSalat(ringkasan())); return true })
  const [pesan, setPesan] = createSignal(null)
  const [sibuk, setSibuk] = createSignal(false)
  const ubah = (s) => setPilih(pilih().includes(s) ? pilih().filter((x) => x !== s) : [...pilih(), s])
  async function simpan() {
    setSibuk(true); setPesan(null)
    try { await simpanSalat(pilih()); pergi('/kata/shalat') } catch (e) { setPesan(e.message) } finally { setSibuk(false) }
  }
  return (
    <Show when={siap()} fallback={<Tunggu galat={galat()} ulang={ulang} />}>
      <div class="space-y-3">
        <p>{t('Centang surah yang biasa kamu baca saat salat. Tombol Belajar kata baru mendahulukan surah-surah ini, mulai dari yang kamu centang lebih dulu.')}</p>
        <ul class="space-y-1">
          <li class="flex items-center gap-3 rounded-box bg-base-200 px-3 py-3"><span class="w-5 text-center text-success" aria-hidden="true">✓</span><span><b>{namaSurah(1)}</b> <span class="text-sm opacity-70">{t('selalu ada')}</span></span></li>
          <For each={Array.from({ length: 113 }, (_, i) => 114 - i)}>{(s) => (
            <li><label class="flex cursor-pointer items-center gap-3 rounded-box px-3 py-3">
              <input type="checkbox" class="checkbox checkbox-primary checkbox-sm" data-salat={s} checked={pilih().includes(s)} disabled={!pilih().includes(s) && pilih().length >= 40} onChange={() => ubah(s)} />
              <span class="flex-1"><b>{namaSurah(s)}</b> <span class="text-sm opacity-70">{artiNamaSurah(s)}</span></span><span class="text-sm opacity-60">{s}</span>
            </label></li>
          )}</For>
        </ul>
        <div class="sticky bottom-0 bg-base-100 py-3">
          <Show when={pesan()}><div role="alert" class="alert alert-error mb-2 text-sm">{pesan()}</div></Show>
          <button type="button" class="btn btn-primary w-full" data-simpan-salat disabled={sibuk()} onClick={simpan}>{t('Simpan {n} surah', { n: pilih().length + 1 })}</button>
        </div>
      </div>
    </Show>
  )
}

/** Sebelum salat: pilih surah untuk dua rakaat, lalu ingat lagi isinya. */
export function Bekal() {
  const [baca, setBaca] = createSignal(false)
  const [isi, galat, ulang] = pakai(async () => { muatQuest(); return new Map((await muatSalat()).map((x) => [x.s, x.data])) })
  const surah = () => surahSalat(ringkasan())
  // Pilihan lama yang surahnya sudah tidak dicentang diganti surah pertama.
  const rakaat = () => (surah().length ? keadaan().rakaat.map((s, i) => (surah().includes(s) ? s : surah()[i] ?? surah()[0])) : [])
  const pilih = (r, s) => simpanRakaat(rakaat().map((x, i) => (i === r ? s : x)))
  const Bacaan = (props) => (
    <section class="card gap-2 bg-base-100 p-4" data-bacaan={props.s}>
      <p class="text-sm opacity-70">{props.ket}</p>
      <h2 class="text-xl">{namaSurah(props.s)}</h2>
      <Show when={isi().get(props.s)} fallback={<Galat pesan={t('Belum bisa dimuat.')} ulang={ulang} />}>{(d) => <AyatSurah keadaan={keadaanSurah(d(), kata())} />}</Show>
    </section>
  )
  return (
    <Show when={isi()} fallback={<Tunggu galat={galat()} ulang={ulang} />}>
      <div class="mufradat space-y-4">
        <Show when={baca() || !surah().length} fallback={
          <>
            <For each={[0, 1]}>{(r) => (
              <section class="card gap-2 bg-base-100 p-3">
                <h2 class="font-bold">{t('Sesudah Al-Fatihah, rakaat {n}', { n: r + 1 })}</h2>
                <div class="flex flex-wrap gap-2">
                  <For each={surah()}>{(s) => <button type="button" class={`btn btn-sm h-11 pilihan ${rakaat()[r] === s ? 'pilihan-aktif' : ''}`} aria-pressed={rakaat()[r] === s ? 'true' : 'false'} data-rakaat={`${r}-${s}`} onClick={() => pilih(r, s)}>{namaSurah(s)}</button>}</For>
                </div>
              </section>
            )}</For>
            <button type="button" class="btn btn-primary w-full" data-lanjut onClick={() => { setBaca(true); window.scrollTo(0, 0) }}>{t('Ingat isinya')}</button>
          </>
        }>
          <p>{t('Kata yang kamu kenal menyala. Ketuk bila ingin mencocokkan artinya.')}</p>
          <Bacaan s={AL_FATIHAH.surah} ket={t('Setiap rakaat')} />
          <For each={rakaat()}>{(s, r) => <Bacaan s={s} ket={t('Rakaat {n}', { n: r() + 1 })} />}</For>
          <p class="text-center text-sm opacity-70">{t('Terjemahan Kemenag RI. Tafsir Al-Mukhtashar, lewat QuranEnc.com.')}</p>
          <p class="text-center font-bold">{t('Letakkan HP-mu. Selamat salat.')}</p>
          <button type="button" class="btn btn-primary w-full" onClick={() => pergi('/kata/shalat')}>{t('Tutup')}</button>
        </Show>
      </div>
    </Show>
  )
}

const TeksAyat = (props) => <p class="text-center leading-loose" dir="rtl" lang="ar"><For each={props.ayat.kata}>{(k) => <><Arab class="text-3xl">{k.ar}</Arab>{' '}</>}</For></p>

/** Membaca satu ayat tanpa terjemahan, lalu boleh membawanya ke salat berikutnya. */
export function BacaAyat(props) {
  const { s, a } = props
  const [k, galat, ulang] = pakai(async () => {
    const d = await muatSurahSalat(s), x = d && keadaanSurah(d, kata())
    if (!x?.paham.has(a)) pergi('/kata/shalat') // katanya belum lengkap dikenal
    return x
  })
  const [usai, setUsai] = createSignal(false)
  function selesai() {
    const c = bacaShalat(milik()), id = idAyat(s, a)
    if (!c.baca.includes(id)) simpanShalat(milik(), { ...c, baca: [...c.baca, id] })
    setUsai(true); window.scrollTo(0, 0)
  }
  const lanjut = () => pergi('/kata/shalat')
  return (
    <Show when={k()} fallback={<Tunggu galat={galat()} ulang={ulang} />}>{(x) => {
      const ayat = x().data.ayat.find((y) => y.a === a)
      return (
        <div class="space-y-4" data-tantangan>
          <Show when={!usai()} fallback={
            <>
              <h2 class="text-2xl">{t('Kamu memahaminya sendiri.')}</h2>
              <TeksAyat ayat={ayat} />
              <section class="card bg-base-100" role="status"><div class="card-body gap-2 p-4"><p>{ayat.terjemah}</p><p class="text-xs opacity-60">{t('Terjemahan: Kemenag RI')}</p></div></section>
              <p>{t('Bawa ayat ini ke salatmu berikutnya? Besok kami tanyakan artinya.')}</p>
              <button type="button" class="btn btn-primary w-full" data-bawa-ayat onClick={() => { bawa('tafsir', { s, a: a - 1 }); lanjut() }}>{t('Bawa ayat ini')}</button>
              <button type="button" class="btn btn-ghost w-full" onClick={lanjut}>{t('Lanjut')}</button>
            </>
          }>
            <h2 class="text-2xl">{t('Baca tanpa terjemahan')}</h2>
            <Show when={ayat.kata.length <= MAKS_SUSUN} fallback={
              <>
                <p class="text-sm">{t('Semua kata ayat ini sudah kamu kenal. Baca pelan-pelan dan pahami sendiri.')}</p>
                <TeksAyat ayat={ayat} />
                <button type="button" class="btn btn-primary w-full" onClick={selesai}>{t('Cocokkan artinya')}</button>
              </>
            }><Susun surah={s} ayat={ayat} selesai={selesai} /></Show>
          </Show>
        </div>
      )
    }}</Show>
  )
}

/** Susun arti satu ayat, kata demi kata. */
function Susun(props) {
  const { ayat } = props
  const { benar, ubin } = susunArti(ayat, `${props.surah}-${ayat.a}`)
  const [isi, setIsi] = createSignal([]) // indeks ubin yang sudah dipilih
  const [salah, setSalah] = createSignal(false)
  const periksa = () => (isi().every((x, i) => ubin[x] === benar[i]) ? props.selesai() : setSalah(true))
  return (
    <>
      <p class="text-sm">{t('Semua kata ayat ini sudah kamu kenal. Susun artinya, kata demi kata.')}</p>
      <TeksAyat ayat={ayat} />
      <div class="jawaban-susun flex min-h-28 flex-wrap content-start gap-2 rounded-box border-2 border-dashed border-base-300 p-2" aria-label={t('Jawabanmu')}>
        <For each={isi()}>{(x, i) => <button type="button" class="ubin" onClick={() => { setIsi(isi().filter((_, j) => j !== i())); setSalah(false) }}>{ubin[x]}</button>}</For>
      </div>
      <Show when={salah()}><p role="status"><b>{t('Belum tepat.')}</b> {t('Ketuk satu arti untuk memindahkannya.')}</p></Show>
      <div class="flex flex-wrap justify-center gap-2" data-ubin>
        <For each={ubin}>{(u, i) => <button type="button" class={`ubin ${isi().includes(i()) ? 'ubin-terpakai' : ''}`} disabled={isi().includes(i())} onClick={() => setIsi([...isi(), i()])}>{u}</button>}</For>
      </div>
      <button type="button" class="btn btn-primary w-full" disabled={isi().length < ubin.length} onClick={periksa}>{t('Periksa')}</button>
      <button type="button" class="btn btn-ghost w-full" onClick={() => pergi('/kata/shalat')}>{t('Kembali')}</button>
    </>
  )
}

const BUKA = 1100, PUDAR = 300 // lama surat terbuka dan memudar, sama dengan .surat-belajar di styles.css

/** Surat satu surah yang dipahami seluruhnya: amplopnya dibuka sekali, lalu surahnya dibaca tanpa terjemahan. */
export function SuratSurah(props) {
  const { s } = props
  const [k, galat, ulang] = pakai(async () => {
    const d = await muatSurahSalat(s), x = d && keadaanSurah(d, kata())
    if (!x?.tuntas) pergi('/kata/shalat')
    return x
  })
  const pernah = bacaShalat(milik()).surat.includes(s)
  const [tahap, setTahap] = createSignal(pernah ? 'habis' : 'surat') // surat → terbuka → usai → habis
  const [arti, setArti] = createSignal([]) // nomor ayat yang artinya dibuka
  let jeda
  onSettled(() => () => clearTimeout(jeda))
  function buka() {
    const c = bacaShalat(milik())
    simpanShalat(milik(), { ...c, surat: [...new Set([...c.surat, s])] })
    setTahap('terbuka')
    jeda = setTimeout(() => { setTahap('usai'); jeda = setTimeout(() => setTahap('habis'), PUDAR) }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : BUKA)
  }
  const ketuk = (a) => setArti(arti().includes(a) ? arti().filter((x) => x !== a) : [...arti(), a])
  return (
    <Show when={k()?.tuntas && k()} fallback={<Tunggu galat={galat()} ulang={ulang} />}>{(x) => (
      <>
        <Show when={tahap() !== 'habis'}>
          <div class={`surat-belajar ${tahap() === 'surat' ? '' : 'terbuka'} ${tahap() === 'usai' ? 'usai' : ''}`} data-surat-surah={tahap()}>
            <div class="muka" inert={tahap() !== 'surat'}>
              <p class="font-extrabold">{t('Setiap katanya kini kamu kenal')}</p>
              <h2 class="text-3xl">{namaSurah(s)}</h2>
              <div class="amplop-surat" aria-hidden="true">
                <div class="isi" /><div class="depan" /><div class="tutup" />
                <span class={`sirah-segel ${namaSurahArab(s).length > 7 ? 'panjang' : ''}`} lang="ar">{namaSurahArab(s)}</span>
              </div>
              <button type="button" class="btn btn-primary mt-6 w-full" onClick={buka}>{t('Buka suratnya')}</button>
              <button type="button" class="btn btn-ghost" onClick={() => pergi('/kata/shalat')}>{t('Nanti saja')}</button>
            </div>
          </div>
        </Show>
        <div class="space-y-3" data-tamat-shalat>
          <Show when={!pernah && tahap() === 'habis'}><Taburan /></Show>
          <h2 class="text-2xl text-primary">{t('Kamu memahami seluruh {surah}', { surah: namaSurah(s) })}</h2>
          <p>{t('Baca pelan-pelan dan pahami sendiri. Ketuk ayat untuk mencocokkan artinya.')}</p>
          <For each={x().data.ayat}>{(a) => (
            <button type="button" class="card w-full bg-base-100 p-3 text-center" aria-expanded={arti().includes(a.a) ? 'true' : 'false'} onClick={() => ketuk(a.a)}>
              <Arab class="block text-2xl leading-loose">{a.kata.map((y) => y.ar).join(' ')}</Arab>
              <Show when={arti().includes(a.a)}><span class="block text-sm">{a.terjemah}</span></Show>
            </button>
          )}</For>
          <p class="text-xs opacity-60">{t('Terjemahan: Kemenag RI')}</p>
          <button type="button" class="btn btn-primary w-full" onClick={() => pergi('/kata/shalat')}>{t('Kembali ke Salatku')}</button>
        </div>
      </>
    )}</Show>
  )
}
