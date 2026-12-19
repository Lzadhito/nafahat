import { createSignal, For, onSettled, Show } from 'solid-js'
import { pergi } from '../rute.js'
import { ATURAN_MUFRADAT, jatuhTempoHariIni } from '../lib/mufradat/jadwal.js'
import { AL_FATIHAH, bagianAktif, bagianSesudah } from '../lib/mufradat/jalur.js'
import { bagiPelajaran } from '../lib/mufradat/pelajaran.js'
import { kirimTertunda, muatRingkasan, muatSurah, ringkasan, simpanProfil, targetXp } from '../lib/mufradat/toko.js'

const PILIHAN_TARGET = [
  { k: 'ringan', t: 'Ringan', m: 'sekitar 5 menit' },
  { k: 'rutin', t: 'Rutin', m: 'sekitar 10 menit' },
  { k: 'tekun', t: 'Tekun', m: 'sekitar 15 menit' },
  { k: 'intens', t: 'Intens', m: 'sekitar 25 menit' },
]

/** Pengaturan belajar: dipakai saat pertama kali dan dari lembar pengaturan. */
export function AturMufradat(props) {
  const p = ringkasan()?.profil
  const [target, setTarget] = createSignal(p?.target ?? 'rutin')
  const [dengar, setDengar] = createSignal(p?.dengar ?? false)
  const [galat, setGalat] = createSignal(null)
  const [simpan, setSimpan] = createSignal(false)
  async function kirimAtur() {
    setSimpan(true); setGalat(null)
    try { await simpanProfil({ target: target(), dengar: dengar(), pilihan: ringkasan()?.profil?.pilihan ?? null }); props.selesai?.() } catch (e) { setGalat(e.message) } finally { setSimpan(false) }
  }
  return (
    <div class="mufradat space-y-4">
      <div class="space-y-2">
        <h2 class="text-lg font-bold">Berapa lama kamu ingin belajar setiap hari?</h2>
        <p class="text-sm opacity-70">Bisa diubah kapan saja.</p>
        <div class="grid gap-2">
          <For each={PILIHAN_TARGET}>{(o) => (
            <button type="button" class={`btn pilihan h-auto min-h-14 w-full justify-between ${target() === o.k ? 'pilihan-aktif' : ''}`} aria-pressed={target() === o.k} onClick={() => setTarget(o.k)}>
              <span><b>{o.t}</b> · <span class="font-semibold">{o.m}</span></span><span class="text-sm opacity-70">{ATURAN_MUFRADAT.target[o.k]} XP</span>
            </button>
          )}</For>
        </div>
      </div>
      <label class="flex items-center justify-between gap-3">
        <span><b>Latihan dengar</b><br /><span class="text-sm opacity-70">Dengarkan bacaan kata, lalu pilih artinya. Tidak ada latihan berbicara.</span></span>
        <input type="checkbox" class="toggle toggle-primary" checked={dengar()} onChange={(e) => setDengar(e.currentTarget.checked)} />
      </label>
      <Show when={galat()}><div role="alert" class="alert alert-error text-sm">{galat()}</div></Show>
      <button class="btn btn-primary w-full" disabled={simpan()} onClick={kirimAtur}>{props.tombol ?? 'Simpan'}</button>
    </div>
  )
}

function Statistik(props) {
  const r = () => props.r
  const persen = () => Math.min(100, Math.round((100 * r().xp_hari_ini) / targetXp(r())))
  return (
    <div class="grid grid-cols-3 gap-2 text-center">
      <div class="card bg-base-100 p-2"><div class="text-xl font-black text-[var(--oranye-gelap)]">🔥 {r().istiqamah}</div><div class="text-xs opacity-70">hari istiqamah</div></div>
      <div class="card bg-base-100 p-2 col-span-2">
        <div class="flex items-baseline justify-between"><span class="font-black text-[var(--kuning-gelap)]">⚡ {r().xp_hari_ini} XP</span><span class="text-xs opacity-70">target {targetXp(r())}</span></div>
        <progress class="progress progress-accent mt-1 w-full" value={persen()} max="100" aria-label={`${r().xp_hari_ini} dari ${targetXp(r())} XP hari ini`} />
      </div>
    </div>
  )
}

/** Tab Mufradat: jalan belajar bergaya aplikasi bahasa. */
export default function Mufradat() {
  const [galat, setGalat] = createSignal(null)
  const [pelajaran, setPelajaran] = createSignal(null)
  const [galatData, setGalatData] = createSignal(null)
  let bagianDimuat = null
  async function muatBagian(r) {
    const b = bagianAktif(r.tuntas, r.profil?.pilihan)
    if (!b || b.id === bagianDimuat) return
    bagianDimuat = b.id
    setPelajaran(null); setGalatData(null)
    try { setPelajaran({ bagian: b, daftar: bagiPelajaran(await muatSurah(b.surah), b) }) } catch (e) { setGalatData(e.message); bagianDimuat = null }
  }
  onSettled(() => {
    kirimTertunda().then(muatRingkasan).then(muatBagian).catch((e) => { if (ringkasan()) muatBagian(ringkasan()); else setGalat(e.message) })
  })
  const jatuh = () => jatuhTempoHariIni(ringkasan()?.kata ?? {}, ringkasan()?.hari_ini ?? '').length
  const selesai = () => new Set(ringkasan()?.selesai ?? [])
  /** Indeks pelajaran pertama yang belum selesai (yang "berikutnya"). */
  const berikut = () => pelajaran()?.daftar.findIndex((p) => !selesai().has(p.id)) ?? -1
  return (
    <div class="mufradat space-y-4">
      <Show when={galat()}><div role="alert" class="alert alert-error text-sm">{galat()}</div></Show>
      <Show when={ringkasan()} fallback={<Show when={!galat()}><span class="loading loading-dots" /></Show>}>{(r) => (
        <Show when={r().profil} fallback={
          <div class="space-y-4">
            <div class="card bg-primary text-primary-content"><div class="card-body p-4">
              <h2 class="text-xl font-extrabold">Pahami bacaan Al-Qur'an, kata demi kata.</h2>
              <p class="text-sm">Mulai dari Al-Fatihah yang kamu baca setiap hari, lalu Juz 30, 29, dan seterusnya. Kamu juga bisa memilih surah sendiri.</p>
            </div></div>
            <AturMufradat tombol="Mulai belajar" selesai={() => muatBagian(ringkasan())} />
          </div>
        }>
          <Statistik r={r()} />
          <Show when={jatuh() > 0}>
            <button class="card w-full bg-secondary text-secondary-content text-start" onClick={() => pergi('/kata/belajar/murajaah')}>
              <div class="card-body flex-row items-center gap-3 p-4"><span class="text-2xl" aria-hidden="true">🔁</span><div class="flex-1"><b>Murajaah {jatuh()} kata</b><p class="text-sm">Ulangi kata yang sudah waktunya diulang.</p></div><span class="text-2xl opacity-70">›</span></div>
            </button>
          </Show>
          <Show when={bagianAktif(r().tuntas, r().profil.pilihan)} fallback={<div class="card bg-base-100"><div class="card-body p-4">Masya Allah, semua bagian sudah tuntas.</div></div>}>{(b) => (
            <div class="space-y-3">
              <div class="flex items-center justify-between gap-2">
                <div>
                  <p class="text-xs font-bold uppercase tracking-wide opacity-60">Juz {b().juz}{r().profil.pilihan === b().id ? ' · pilihanmu' : ''}</p>
                  <h2 class="text-xl font-extrabold">{b().judul}<Show when={b().rentang}><span class="text-base font-semibold opacity-70"> · {b().rentang}</span></Show></h2>
                </div>
                <button class="btn btn-sm" onClick={() => pergi('/kata/pilih')}>Ganti</button>
              </div>
              <Show when={b().id === AL_FATIHAH.id && !r().penempatan && !r().selesai.some((p) => p.startsWith(AL_FATIHAH.id + '~'))}>
                <div class="kartu-tes"><div class="flex items-start gap-3">
                  <span class="text-3xl" aria-hidden="true">🎯</span>
                  <div class="flex-1 space-y-1"><p class="text-lg font-black">Sudah paham arti Al-Fatihah?</p>
                  <p class="text-sm font-semibold">Ikuti tes penempatan {ATURAN_MUFRADAT.penempatan.soal} soal dari kata-kata Al-Fatihah. Benar {ATURAN_MUFRADAT.penempatan.lulus} atau lebih, kamu langsung lanjut ke Juz 30.</p></div>
                </div>
                  <button class="btn btn-secondary mt-3 w-full" onClick={() => pergi('/kata/belajar/penempatan')}>Ikut tes penempatan</button>
                </div>
              </Show>
              <Show when={galatData()}><div role="alert" class="alert alert-warning text-sm">{galatData()}<button class="btn btn-xs" onClick={() => muatBagian(ringkasan())}>Coba lagi</button></div></Show>
              <Show when={pelajaran()?.bagian.id === b().id ? pelajaran() : null} fallback={<Show when={!galatData()}><span class="loading loading-dots" /></Show>}>{(pl) => (
                <ol class="jalan-belajar flex flex-col items-center gap-4 py-2" aria-label={`Pelajaran ${b().judul}`}>
                  <For each={pl().daftar}>{(p, i) => {
                    const status = () => (selesai().has(p.id) ? 'selesai' : i() === berikut() ? 'berikut' : 'terkunci')
                    const geser = () => [0, 3, 4.5, 3, 0, -3, -4.5, -3][i() % 8]
                    return (
                      <li style={{ transform: `translateX(${geser()}rem)` }} class="flex flex-col items-center gap-1">
                        <Show when={status() === 'berikut'}><span class="gelembung-mulai mb-2" aria-hidden="true">MULAI</span></Show>
                        <button
                          class={`simpul simpul-${status()}`}
                          disabled={status() === 'terkunci'}
                          aria-label={`Pelajaran ${p.no}: ${p.kata.map((k) => k.arti).join(', ')} (${status() === 'selesai' ? 'selesai' : status() === 'berikut' ? 'berikutnya' : 'terkunci'})`}
                          onClick={() => pergi(`/kata/belajar/${p.id}`)}
                        >{status() === 'selesai' ? '✓' : status() === 'berikut' ? '★' : p.no}</button>
                      </li>
                    )
                  }}</For>
                </ol>
              )}</Show>
              <Show when={bagianSesudah(b().id, r().tuntas)}>{(n) => <p class="text-center text-xs opacity-60">Sesudah ini: {n().judul} (Juz {n().juz})</p>}</Show>
            </div>
          )}</Show>
          <div class="flex justify-center gap-2 pt-2 text-sm">
            <button class="btn btn-ghost btn-sm" onClick={() => pergi('/kata/atur')}>Pengaturan belajar</button>
            <button class="btn btn-ghost btn-sm" onClick={() => pergi('/kata/sumber')}>Sumber</button>
          </div>
        </Show>
      )}</Show>
    </div>
  )
}
