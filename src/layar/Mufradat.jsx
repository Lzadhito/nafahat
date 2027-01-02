import { createEffect, createMemo, createSignal, For, onSettled, Show } from 'solid-js'
import { pergi } from '../rute.js'
import KartuKata from '../komponen/KartuKata.jsx'
import { t } from '../bahasa/index.js'
import KenalanArab from './KenalanArab.jsx'
import { bunyikan, bunyiNyala, setBunyi } from '../lib/bunyi.js'
import { ATURAN_MUFRADAT } from '../lib/mufradat/jadwal.js'
import { terbangkanKata } from '../lib/gerak.js'
import { ambilBaru } from '../lib/mufradat/baru.js'
import { AL_FATIHAH, bagianAktif, bagianSesudah, surahSalat } from '../lib/mufradat/jalur.js'
import { fotoBagian } from '../lib/mufradat/gambar.js'
import { keadaanBagian } from '../lib/mufradat/pelajaran.js'
import { pahamiBerikut } from '../lib/mufradat/pahami.js'
import { kunciKata } from '../lib/mufradat/kata.js'
import { satuanKata } from '../lib/mufradat/urai.js'
import { KartuSalat, TanyaAyat } from '../komponen/Salat.jsx'
import { AjakanMurajaah, belajarBaru, PilihBelajar } from '../komponen/Murajaah.jsx'
import { jatuhTempoKata, lupakanDariShalat, perluDiingat } from '../lib/mufradat/shalat.js'
import { kirimTertunda, muatRingkasan, muatSurah, ringkasan, simpanProfil } from '../lib/mufradat/toko.js'

const PILIHAN_TARGET = [
  { k: 'ringan', t: t('Ringan'), m: t('sekitar 5 menit') },
  { k: 'rutin', t: t('Rutin'), m: t('sekitar 10 menit') },
  { k: 'tekun', t: t('Tekun'), m: t('sekitar 15 menit') },
  { k: 'intens', t: t('Intens'), m: t('sekitar 25 menit') },
]

/** Pengaturan belajar. Di perkenalan, `awal` mengisi pilihannya dan `kirim` menggantikan penyimpanannya. */
export function AturMufradat(props) {
  const p = props.awal ?? ringkasan()?.profil
  const [target, setTarget] = createSignal(p?.target ?? 'rutin')
  const [dengar, setDengar] = createSignal(p?.dengar ?? false)
  const [bunyi, pilihBunyi] = createSignal(bunyiNyala())
  const [galat, setGalat] = createSignal(null)
  const [simpan, setSimpan] = createSignal(false)
  async function kirimAtur() {
    setSimpan(true); setGalat(null)
    try { await (props.kirim ?? simpanProfil)({ target: target(), dengar: dengar(), pilihan: ringkasan()?.profil?.pilihan ?? null }); props.selesai?.() } catch (e) { setGalat(e.message) } finally { setSimpan(false) }
  }
  return (
    <div class="mufradat space-y-4">
      <div class="space-y-2">
        <h2 class="text-lg font-bold">{t('Berapa lama kamu ingin belajar setiap hari?')}</h2>
        <p class="text-sm opacity-70">{t('Bisa diubah kapan saja.')}</p>
        <div class="grid gap-2">
          <For each={PILIHAN_TARGET}>{(o) => (
            <button type="button" class={`btn pilihan h-auto min-h-14 w-full justify-between ${target() === o.k ? 'pilihan-aktif' : ''}`} aria-pressed={target() === o.k ? 'true' : 'false'} onClick={() => setTarget(o.k)}>
              <span><b>{o.t}</b> · <span class="font-semibold">{o.m}</span></span>
            </button>
          )}</For>
        </div>
      </div>
      <label class="flex items-center justify-between gap-3">
        <span><b>{t('Latihan dengar')}</b><br /><span class="text-sm opacity-70">{t('Dengarkan bacaan kata, lalu pilih artinya. Tidak ada latihan berbicara.')}</span></span>
        <input type="checkbox" class="toggle toggle-primary" checked={dengar()} onChange={(e) => setDengar(e.currentTarget.checked)} />
      </label>
      <label class="flex items-center justify-between gap-3">
        <span><b>{t('Bunyi saat belajar')}</b><br /><span class="text-sm opacity-70">{t('Nada pendek saat jawaban diperiksa dan pelajaran selesai. Langsung berlaku di perangkat ini.')}</span></span>
        <input type="checkbox" class="toggle toggle-primary" checked={bunyi()} onChange={(e) => { const nyala = e.currentTarget.checked; pilihBunyi(nyala); setBunyi(nyala); bunyikan('benar') }} />
      </label>
      <Show when={galat()}><div role="alert" class="alert alert-error text-sm">{galat()}</div></Show>
      <button class="btn btn-primary w-full" disabled={simpan()} onClick={kirimAtur}>{props.tombol ?? t('Simpan')}</button>
    </div>
  )
}

const angkaArab = (n) => n.toLocaleString('ar-EG')

/**
 * Peta pelajaran "Mushaf bercahaya": teks ayat bagian aktif. Kata menyala bila semua bagiannya (imbuhan dan kata inti)
 * sudah dikenal, memudar bila waktunya diulang, berbingkai bila pelajaran berikutnya mengambil salah satu bagiannya dari kata itu, selain itu redup. Tap kata yang menyala untuk membuka
 * Kartu Kata, tap kata berbingkai untuk memulai pelajarannya.
 */
function MushafBercahaya(props) {
  const keadaan = createMemo(() => keadaanBagian(props.pl.data, props.pl.bagian, props.kata))
  const foto = createMemo(() => fotoBagian(props.pl.data, props.pl.bagian, props.kata, keadaan().statusKata))
  const ayat = () => props.pl.data.ayat.filter((ay) => ay.a >= props.pl.bagian.dari && ay.a <= props.pl.bagian.sampai)
  const kartuUntuk = (ay, k) => {
    const satuan = satuanKata(props.pl.bagian.surah, ay.a, k)
    const utuh = kunciKata(k) // kata yang dulu dipelajari utuh menyimpan tingkatnya di sini
    return { ...k, lokasi: `${props.pl.bagian.surah}:${ay.a}:${k.p}`, kunci: utuh in props.kata ? utuh : (satuan.find((s) => !s.imbuhan) ?? satuan[0]).kunci }
  }
  const [kartu, setKartu] = createSignal(null) // kata yang Kartu Kata-nya terbuka
  const jatuh = createMemo(() => jatuhTempoKata(props.pl.data, props.kata, props.hariIni))
  const pudar = (a, k) => perluDiingat(props.pl.bagian.surah, a, k, jatuh()) || props.kata[kunciKata(k)]?.j <= props.hariIni
  const adaPudar = () => ayat().some((ay) => ay.kata.some((k) => keadaan().statusKata(ay.a, k) === 'selesai' && pudar(ay.a, k)))
  let wadah
  const baru = ambilBaru() // kata dari pelajaran yang baru selesai
  const isBaru = (ay, k) => baru.size > 0 && [kunciKata(k), ...satuanKata(props.pl.bagian.surah, ay.a, k).map((s) => s.kunci)].some((x) => baru.has(x))
  onSettled(() => terbangkanKata(wadah, wadah.querySelectorAll('.mkata-selesai[data-baru]')))
  // Gulirkan halaman mushaf agar kata berikutnya terlihat.
  createEffect(() => keadaan().berikut?.id, (id) => {
    const el = id && wadah?.querySelector('.mkata-berikut')
    if (el && el.offsetTop + el.offsetHeight > wadah.clientHeight) wadah.scrollTo({ top: Math.max(0, el.offsetTop - wadah.clientHeight / 3) })
  })
  /** Urutan menyala kata yang sudah dipahami, dibatasi supaya surah panjang tidak lama menunggu. */
  const giliran = (a, p) => Math.min(props.pl.data.ayat.filter((x) => x.a >= props.pl.bagian.dari && x.a < a).reduce((n, x) => n + x.kata.length, 0) + p - 1, 30)
  return (
    <div class="space-y-3">
      <Show when={foto().length}><div class="foto-surah" data-foto-surah aria-hidden="true"><For each={foto()}>{(x) => <span class={x.kenal ? 'kenal' : ''}><Show when={x.kenal}><img src={x.src} alt="" loading="lazy" /></Show></span>}</For></div></Show>
      <div class="flex items-center justify-between gap-2">
        <p class="text-sm opacity-70">{t('{dikenal} dari {jumlah} kata sudah kamu pahami', { dikenal: keadaan().dikenal.length, jumlah: keadaan().jumlah })}</p>
        <AjakanMurajaah />
      </div>
      <div ref={wadah} class="mushaf" aria-label={t('Ayat {judul}', { judul: props.pl.bagian.judul })}>
        <p class="arab-quran mushaf-teks">
          <For each={ayat()}>{(ay) => (
            <>
              <For each={ay.kata}>{(k) => {
                const st = () => keadaan().statusKata(ay.a, k)
                return (
                  <>
                    <Show when={st() === 'selesai' || st() === 'berikut'} fallback={<span class={`mkata mkata-${st()}`}>{k.ar}</span>}>
                      <button
                        type="button"
                        class={`mkata mkata-${st()} ${st() === 'selesai' && pudar(ay.a, k) ? 'mkata-redup' : ''}`}
                        style={{ '--i': giliran(ay.a, k.p) }}
                        data-baru={isBaru(ay, k) ? '' : undefined}
                        title={st() === 'selesai' ? k.arti : undefined}
                        aria-label={st() === 'selesai' ? t('{ar}: sudah dipahami, artinya {arti}', { ar: k.ar, arti: k.arti }) : t('{ar}: pelajaran berikutnya', { ar: k.ar })}
                        onClick={() => (st() === 'selesai' ? setKartu(kartuUntuk(ay, k)) : belajarBaru())}
                      >{k.ar}</button>
                    </Show>{' '}
                  </>
                )
              }}</For>
              <span class="nomor-ayat" aria-label={t('ayat {a}', { a: ay.a })}>{angkaArab(ay.a)}</span>{' '}
            </>
          )}</For>
        </p>
      </div>
      <div class="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs opacity-70" aria-hidden="true">
        <span><i class="legenda mkata-selesai" /> {t('sudah dipahami, tap untuk kartunya')}</span>
        <Show when={adaPudar()}><span><i class="legenda mkata-selesai mkata-redup" /> {t('mulai pudar, waktunya diulang')}</span></Show>
        <span><i class="legenda mkata-berikut" /> {t('berikutnya')}</span>
        <span><i class="legenda mkata-terkunci" /> {t('belum')}</span>
      </div>
      <Show when={kartu()} keyed>{(k) => <KartuKata kata={k} tutup={() => setKartu(null)} />}</Show>
    </div>
  )
}

/** Yang dibuka tombol kata baru: pesan surah yang baru tuntas, atau bagian aktif. Null bila semuanya tuntas. */
function namaBaru(r) {
  const pesan = pahamiBerikut(r.tuntas, r.pahami)
  return pesan ? t('Pahami pesan {nama}', { nama: pesan.nama }) : bagianAktif(r.tuntas, r.profil.pilihan, surahSalat(r))?.judul ?? null
}

/** Tab Mufradat: peta pelajaran berupa ayat yang menyala kata demi kata. */
export default function Mufradat() {
  const [galat, setGalat] = createSignal(null)
  const [pelajaran, setPelajaran] = createSignal(null)
  const [galatData, setGalatData] = createSignal(null)
  let bagianDimuat = null
  async function muatBagian(r) {
    const b = bagianAktif(r.tuntas, r.profil?.pilihan, surahSalat(r))
    if (!b || b.id === bagianDimuat) return
    bagianDimuat = b.id
    setPelajaran(null); setGalatData(null)
    try { const data = await muatSurah(b.surah); setPelajaran({ bagian: b, data }) } catch (e) { setGalatData(e.message); bagianDimuat = null }
  }
  onSettled(() => {
    lupakanDariShalat()
    kirimTertunda().then(muatRingkasan).then(muatBagian).catch((e) => { if (ringkasan()) muatBagian(ringkasan()); else setGalat(e.message) })
  })
  return (
    <div class="mufradat space-y-4">
      <Show when={galat()}><div role="alert" class="alert alert-error text-sm">{galat()}</div></Show>
      <Show when={ringkasan()} fallback={<Show when={!galat()}><span class="loading loading-dots" /></Show>}>{(r) => (
        <Show when={r().profil} fallback={<KenalanArab />}>
          <TanyaAyat />
          <Show when={bagianAktif(r().tuntas, r().profil.pilihan, surahSalat(r()))} fallback={
            <p class="font-bold">{t('Masya Allah, semua bagian sudah tuntas.')}</p>
          }>{(b) => (
            <div class="space-y-3">
              <div class="flex items-center gap-3">
                <div class="min-w-0 flex-1">
                  <p class="text-xs font-bold uppercase tracking-wide opacity-60">{r().profil.pilihan === b().id ? t('Juz {juz} · pilihanmu', { juz: b().juz }) : surahSalat(r()).includes(b().surah) ? t('Juz {juz} · surah salatmu', { juz: b().juz }) : t('Juz {juz}', { juz: b().juz })}</p>
                  <h2 class="text-xl font-extrabold">{b().judul}<Show when={b().rentang}><span class="text-base font-semibold opacity-70"> · {b().rentang}</span></Show></h2>
                </div>
                <button class="btn btn-sm shrink-0" onClick={() => pergi('/kata/pilih')}>{t('Ganti')}</button>
              </div>
              <Show when={b().id === AL_FATIHAH.id && !r().penempatan && !r().selesai.some((p) => p.startsWith(AL_FATIHAH.id + '~'))}>
                <div class="kartu-tes"><div class="flex items-start gap-3">
                  <span class="text-3xl" aria-hidden="true">🎯</span>
                  <div class="flex-1 space-y-1"><p class="text-lg font-black">{t('Sudah paham arti Al-Fatihah?')}</p>
                  <p class="text-sm font-semibold">{t('Ikuti tes penempatan {soal} soal dari kata-kata Al-Fatihah. Benar {lulus} atau lebih, kamu langsung lanjut ke Juz 30.', { soal: ATURAN_MUFRADAT.penempatan.soal, lulus: ATURAN_MUFRADAT.penempatan.lulus })}</p></div>
                </div>
                  <button class="btn btn-secondary mt-3 w-full" onClick={() => pergi('/kata/belajar/penempatan')}>{t('Ikut tes penempatan')}</button>
                </div>
              </Show>
              <Show when={galatData()}><div role="alert" class="alert alert-warning text-sm">{galatData()}<button class="btn btn-xs" onClick={() => muatBagian(ringkasan())}>{t('Coba lagi')}</button></div></Show>
              <Show when={pelajaran()?.bagian.id === b().id ? pelajaran() : null} fallback={<Show when={!galatData()}><span class="loading loading-dots" /></Show>}>{(pl) => (
                <MushafBercahaya pl={pl()} kata={r().kata} hariIni={r().hari_ini} />
              )}</Show>
              <Show when={bagianSesudah(b().id, r().tuntas, surahSalat(r()))}>{(n) => <p class="text-center text-xs opacity-60">{t('Sesudah ini: {judul} (Juz {juz})', { judul: n().judul, juz: n().juz })}</p>}</Show>
            </div>
          )}</Show>
          <KartuSalat />
          <div class="flex justify-center gap-2 pt-2 text-sm">
            <button class="btn btn-ghost btn-sm" onClick={() => pergi('/kata/atur')}>{t('Pengaturan belajar')}</button>
            <button class="btn btn-ghost btn-sm" onClick={() => pergi('/kata/sumber')}>{t('Sumber')}</button>
          </div>
          <Show when={Object.keys(r().kata).length}>{(n) => (
            <button class="card w-full bg-base-100 text-start" onClick={() => pergi('/kata/kenal')}>
              <div class="card-body flex-row items-center gap-3 p-4"><span class="text-2xl" aria-hidden="true">📖</span><div class="flex-1"><b>{t('Kata yang kukenal')}</b><p class="text-sm opacity-70">{t('{n} kata', { n: n() })}</p></div><span class="text-2xl opacity-70" aria-hidden="true">›</span></div>
            </button>
          )}</Show>
          <PilihBelajar baru={namaBaru(r())} />
        </Show>
      )}</Show>
    </div>
  )
}
