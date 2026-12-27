import { For, onSettled, Show } from 'solid-js'
import { pergi } from '../rute.js'
import { BAGIAN, BUKU, SURAT } from '../lib/sirah/isi.js'
import { muatSirah, terbuka } from '../lib/sirah/toko.js'

/** Tab Sirah: ajakan melanjutkan Hijrah, lalu seluruh sirah sebagai satu jalan berisi 30 perjalanan. */
export default function Sirah() {
  onSettled(() => { muatSirah() })
  const tamat = () => terbuka() === SURAT.length
  return (
    <div class="space-y-5">
      <div class="card amplop"><div class="card-body tutup-amplop p-4 pb-7">
        <h2 class="text-2xl">Perjalanan Hijrah</h2>
        <p>{tamat() ? 'Semua surat sudah kamu buka. Kamu bisa membacanya lagi kapan saja.' : 'Ikuti jalan Nabi ﷺ dari Makkah ke Madinah, satu surat pendek setiap kali.'}</p>
        <div class="flex items-center gap-3" role="img" aria-label={`${terbuka()} dari ${SURAT.length} surat selesai`} data-kemajuan-sirah>
          <progress class="progress progress-primary flex-1" value={terbuka()} max={SURAT.length} /><b>{terbuka()}/{SURAT.length}</b>
        </div>
        <button class="btn btn-primary w-full" onClick={() => pergi('/sirah/hijrah')}>{tamat() ? 'Buka peta' : terbuka() ? `Lanjut: ${SURAT[terbuka()].nama}` : 'Mulai perjalanan'}</button>
      </div></div>
      <div>
        <h2 class="text-xl">Seluruh sirah</h2>
        <p class="text-sm opacity-70">30 perjalanan, urut mengikuti {BUKU.judul}. Perjalanan lain menyusul satu per satu.</p>
      </div>
      <For each={BAGIAN}>{(b) => (
        <section class="space-y-2">
          <h3 class="text-lg">{b.judul}</h3>
          <ol class="sirah-jalan">
            <For each={b.perjalanan}>{(x) => (
              <li class={x.id ? (tamat() ? 'usai' : 'kini') : ''}>
                <span class="sirah-titik" aria-hidden="true">{x.no}</span>
                <Show when={x.id} fallback={<div class="px-1 py-1"><b>{x.judul}</b><p class="text-sm opacity-70">{x.isi}</p></div>}>
                  <button class="card w-full bg-base-100 p-3 text-start" onClick={() => pergi(`/sirah/${x.id}`)}><b>{x.judul}</b><p class="text-sm">{x.isi}</p></button>
                </Show>
              </li>
            )}</For>
          </ol>
        </section>
      )}</For>
      <div class="text-center"><button class="btn btn-ghost btn-sm" onClick={() => pergi('/sirah/sumber')}>Sumber dan arti label</button></div>
    </div>
  )
}
