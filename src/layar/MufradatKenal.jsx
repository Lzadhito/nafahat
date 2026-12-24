import { createSignal, For, onSettled, Show } from 'solid-js'
import { pergi } from '../rute.js'
import { hariSejak, TINGKAT } from '../lib/mufradat/jadwal.js'
import { namaSurah } from '../lib/mufradat/jalur.js'
import { kataSurah } from '../lib/mufradat/pelajaran.js'
import { kirimTertunda, muatRingkasan, muatSurah, ringkasan } from '../lib/mufradat/toko.js'

const TINGKAT_KENAL = [1, 2, 3, 4]

/** Semua kata yang dikenal menurut tingkat, dengan murajaah yang selalu tersedia. */
export default function MufradatKenal() {
  const [galat, setGalat] = createSignal(null)
  const [isi, setIsi] = createSignal(new Map()) // "lokasi kunci" → kata dari data surah
  const [dipilih, setDipilih] = createSignal(null)

  async function muat() {
    setGalat(null)
    await kirimTertunda()
    const r = await muatRingkasan().catch((e) => { if (ringkasan()) return ringkasan(); throw e })
    const surah = [...new Set(Object.values(r.kata).map((v) => Number(v.l.split(':')[0])))]
    const hasil = await Promise.allSettled(surah.map(muatSurah))
    const m = new Map()
    for (const h of hasil) if (h.status === 'fulfilled') for (const k of kataSurah(h.value)) m.set(`${k.lokasi} ${k.kunci}`, k)
    setIsi(m)
    const gagal = hasil.find((h) => h.status === 'rejected')
    if (gagal) setGalat(`Sebagian tulisan Arab belum bisa dimuat. ${gagal.reason.message}`)
  }
  const mulai = () => muat().catch((e) => setGalat(e.message))
  onSettled(() => { mulai() })

  const semua = () => Object.entries(ringkasan()?.kata ?? {})
  const jumlah = (t) => semua().filter(([, v]) => v.t === t).length
  const aktif = () => dipilih() ?? TINGKAT_KENAL.find((t) => jumlah(t) > 0) ?? 1
  /** Kata pada tingkat aktif, yang paling dekat waktunya diulang di atas. */
  const daftar = () => semua().filter(([, v]) => v.t === aktif()).sort((a, b) => a[1].j.localeCompare(b[1].j))
    .map(([kunci, v]) => ({ kunci, ...v, kata: isi().get(`${v.l} ${kunci}`) }))
  const kapan = (j) => {
    const n = hariSejak(ringkasan().hari_ini, j)
    return n <= 0 ? 'ulang hari ini' : n === 1 ? 'ulang besok' : `ulang ${n} hari lagi`
  }
  const tempat = (l) => { const [s, a] = l.split(':'); return `QS. ${namaSurah(Number(s))}: ${a}` }

  return (
    <div class="mufradat space-y-4">
      <Show when={galat()}><div role="alert" class="alert alert-warning text-sm">{galat()}<button class="btn btn-xs" onClick={mulai}>Coba lagi</button></div></Show>
      <Show when={ringkasan()} fallback={<Show when={!galat()}><span class="loading loading-dots" /></Show>}>
        <Show when={semua().length > 0} fallback={
          <div class="card bg-base-100"><div class="card-body p-4">
            <p>Belum ada kata yang kamu kenal. Selesaikan satu pelajaran, lalu katanya muncul di sini.</p>
            <button class="btn btn-primary w-full" onClick={() => pergi('/kata')}>Mulai belajar</button>
          </div></div>
        }>
          <div class="space-y-2">
            <button class="btn btn-primary btn-lg w-full" onClick={() => pergi('/kata/belajar/murajaah-sekarang')}>Murajaah sekarang</button>
            <p class="text-center text-sm opacity-70">Tingkat kata hanya naik bila diulang pada waktunya.</p>
          </div>
          <div class="grid grid-cols-4 gap-2" role="tablist" aria-label="Tingkat">
            <For each={TINGKAT_KENAL}>{(t) => (
              <button type="button" role="tab" aria-selected={aktif() === t ? 'true' : 'false'} class={`btn pilihan h-auto min-h-16 flex-col gap-0 px-1 ${aktif() === t ? 'pilihan-aktif' : ''}`} onClick={() => setDipilih(t)}>
                <span class="text-xl font-black">{jumlah(t)}</span><span class="text-xs">{TINGKAT[t]}</span>
              </button>
            )}</For>
          </div>
          <ul class="space-y-2">
            <For each={daftar()} fallback={<li class="py-4 text-center text-sm opacity-70">Belum ada kata di tingkat {TINGKAT[aktif()]}.</li>}>{(k) => (
              <li class="card bg-base-100" data-kata><div class="card-body flex-row items-center gap-3 p-3">
                <div class="min-w-0 flex-1"><p class="font-bold">{k.kata?.arti ?? k.kunci.split('|')[1]}</p><p class="text-xs opacity-70">{tempat(k.l)} · {kapan(k.j)}</p></div>
                <Show when={k.kata}><span class="arab-quran text-3xl" lang="ar" dir="rtl">{k.kata.ar}</span></Show>
              </div></li>
            )}</For>
          </ul>
        </Show>
      </Show>
    </div>
  )
}
