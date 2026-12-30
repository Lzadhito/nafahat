// Istiqamah di Nafahat: hitungan hari di kepala layar, lembar sepekan, kartu ajakan, dan baris di Akun.
import { createSignal, For, onSettled, Show } from 'solid-js'
import { saya } from '../api.js'
import { lokal, t } from '../bahasa/index.js'
import { belajar, ditutup, hariIni, muatBelajar, tutupKartu } from '../lib/belajar.js'
import { ALAMAT_ISTIQAMAH, bolehKartu, pekan, terhubung } from '../lib/istiqamah.js'
import { selisihHari } from '../lib/waktu.js'

const Matahari = (p) => (
  <svg viewBox="0 0 24 24" class={`matahari ${p.class}`} aria-hidden="true">
    <g class="sinar" stroke="#F4A52A" stroke-width="2.4" stroke-linecap="round" fill="none"><path d="M12 5V3M6.6 7.4 5.2 6M17.4 7.4 18.8 6M3.9 13H2M22 13h-1.9" /></g>
    <path class="terbit" d="M5.5 18a6.5 6.5 0 0 1 13 0Z" fill="#FFD04A" />
    <path d="M2.5 20.5h19" stroke="#8FD3A0" stroke-width="2.6" stroke-linecap="round" />
  </svg>
)
const Logo = (p) => <img src="/istiqamah.svg" alt="" class={`shrink-0 ${p.class ?? 'size-12'}`} />
const Buka = (p) => <a class={p.class} href={ALAMAT_ISTIQAMAH} target="_blank" rel="noopener">{t('Buka Istiqamah')}</a>

const namaHari = (tanggal) => new Intl.DateTimeFormat(lokal, { timeZone: 'UTC', weekday: 'short' }).format(new Date(`${tanggal}T00:00:00Z`))
function kapan(sinkron) {
  const n = selisihHari(sinkron, hariIni())
  return n <= 0 ? t('hari ini') : n === 1 ? t('kemarin') : t('{n} hari lalu', { n })
}

/** Status tersambung: tampil sebagai pengganti ajakan. */
function Terhubung() {
  return (
    <a class="card border border-base-300 bg-base-100 text-start" href={ALAMAT_ISTIQAMAH} target="_blank" rel="noopener" data-terhubung><div class="card-body flex-row items-center gap-3 p-4">
      <Logo />
      <div class="min-w-0 flex-1"><b>{t('Terhubung dengan Istiqamah')} ✓</b><p class="text-sm opacity-70">{t('Terakhir sinkron: {kapan}', { kapan: kapan(belajar().sinkron) })}</p></div>
      <span class="text-2xl opacity-70" aria-hidden="true">›</span>
    </div></a>
  )
}

const ajakanSinkron = () => (saya() ? t('Hari belajar bahasa Arab dan Sirah tercentang otomatis. Pakai akun Google yang sama.') : t('Masuk di Nafahat dengan akun Google yang sama supaya hari belajarmu tercentang otomatis.'))

function Lembar(props) {
  let dialog
  onSettled(() => { dialog.showModal() })
  return (
    <dialog ref={(el) => { dialog = el }} class="modal modal-bottom text-base-content" aria-label={t('{hari} hari istiqamah', { hari: belajar().istiqamah })} onClose={() => props.tutup()} onClick={(e) => { if (e.target === dialog) dialog.close() }}>
      <div class="modal-box kertas mx-auto max-h-[88dvh] max-w-xl space-y-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div class="flex items-center gap-3"><Matahari class="size-14 shrink-0" /><div>
          <h2 class="text-2xl text-primary">{t('{hari} hari istiqamah', { hari: belajar().istiqamah })}</h2>
          <p class="text-sm opacity-70">{t('Belajar bahasa Arab, Sirah, atau Tafsir, semuanya dihitung.')}</p>
        </div></div>
        <ol class="grid grid-cols-7 gap-1 text-center text-xs font-bold">
          <For each={pekan(hariIni())}>{(d) => (
            <li>
              <span class={`mx-auto mb-1 grid size-9 place-items-center rounded-full ${belajar().hari.has(d) ? 'bg-success text-white' : 'border-2 border-base-300'}`} role="img" aria-label={belajar().hari.has(d) ? t('belajar') : t('belum belajar')}>{belajar().hari.has(d) ? '✓' : ''}</span>
              {namaHari(d)}
            </li>
          )}</For>
        </ol>
        <Show when={belajar().termuat}>
          <Show when={terhubung(belajar().sinkron, hariIni())} fallback={
            <div class="card border border-base-300 bg-base-100"><div class="card-body gap-3 p-4">
              <div class="flex items-center gap-3"><Logo /><div class="flex-1"><b class="block text-lg leading-tight">{t('Jaga juga kebiasaan lain')}</b><p class="mt-1 text-sm opacity-70">{t('Shalat tepat waktu, dzikir, puasa sunnah.')} {ajakanSinkron()}</p></div></div>
              <Buka class="btn btn-primary w-full" />
            </div></div>
          }><Terhubung /></Show>
        </Show>
        <button class="btn btn-ghost w-full" onClick={() => dialog.close()}>{t('Tutup')}</button>
      </div>
    </dialog>
  )
}

/** Matahari dan jumlah hari di kepala layar; membuka lembar sepekan. */
export function TombolIstiqamah() {
  const [buka, setBuka] = createSignal(false)
  onSettled(() => { muatBelajar() })
  return (
    <>
      <button class="btn btn-sm ml-auto shrink-0 gap-1 rounded-full border-0 bg-base-100 px-3 text-base font-black text-primary" onClick={() => setBuka(true)} aria-label={t('{hari} hari istiqamah', { hari: belajar().istiqamah })} data-istiqamah>
        <Matahari class="size-6" />{belajar().istiqamah}
      </button>
      <Show when={buka()}><Lembar tutup={() => setBuka(false)} /></Show>
    </>
  )
}

/** Kartu ajakan sesudah belajar. "Nanti saja" menyembunyikan semua kartu di perangkat ini. */
export function KartuIstiqamah(props) {
  onSettled(() => { muatBelajar() })
  const tampil = () => {
    const b = belajar()
    return b.termuat && bolehKartu({ hariIni: hariIni(), sinkron: b.sinkron, ditutup: ditutup(), jumlahHari: b.hari.size }, props.minHari)
  }
  return (
    <Show when={tampil()}>
      <div class="card border border-base-300 bg-base-100 text-start" data-kartu-istiqamah><div class="card-body gap-3 p-4">
        <div class="flex items-center gap-3"><Logo />
          <div class="min-w-0 flex-1"><b class="block text-lg leading-tight">{props.judul}</b><p class="mt-1 text-sm opacity-70">{saya() || !props.sinkron ? props.isi : ajakanSinkron()}</p></div></div>
        <div class="flex gap-2"><Buka class="btn btn-sm flex-1" /><button type="button" class="btn btn-ghost btn-sm" onClick={tutupKartu}>{t('Nanti saja')}</button></div>
      </div></div>
    </Show>
  )
}

/** Baris tetap di lembar Akun. */
export function BarisIstiqamah() {
  onSettled(() => { muatBelajar() })
  return (
    <Show when={belajar().termuat}>
      <Show when={terhubung(belajar().sinkron, hariIni())} fallback={
        <a class="card bg-base-200" href={ALAMAT_ISTIQAMAH} target="_blank" rel="noopener" data-ajakan><div class="card-body flex-row items-center gap-3 p-4">
          <Logo class="size-11" />
          <div class="min-w-0 flex-1"><b>{t('Catat kebiasaanmu di Istiqamah')}</b><p class="text-sm opacity-70">{t('Pakai akun Google yang sama supaya hari belajarmu tercentang otomatis.')}</p></div>
          <span class="text-2xl opacity-70" aria-hidden="true">›</span>
        </div></a>
      }><Terhubung /></Show>
    </Show>
  )
}
