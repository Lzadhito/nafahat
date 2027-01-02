// Ajakan ke aplikasi Istiqamah. Hanya ada di Akun (pengaturan).
import { onSettled, Show } from 'solid-js'
import { t } from '../bahasa/index.js'
import { belajar, hariIni, muatBelajar } from '../lib/belajar.js'
import { ALAMAT_ISTIQAMAH, terhubung } from '../lib/istiqamah.js'
import { selisihHari } from '../lib/waktu.js'

const Logo = (p) => <img src="/istiqamah.svg" alt="" class={`shrink-0 ${p.class ?? 'size-12'}`} />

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
