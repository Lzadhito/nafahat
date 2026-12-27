import { For, onSettled, Show } from 'solid-js'
import { pergi } from '../rute.js'
import { BAGIAN, berikutnya, BUKU, perjalanan } from '../lib/sirah/isi.js'
import { keadaan, muatSirah, terbuka } from '../lib/sirah/toko.js'

/** Tab Sirah: ajakan melanjutkan, lalu seluruh sirah sebagai satu jalan berisi 30 perjalanan. */
export default function Sirah() {
  onSettled(() => { muatSirah() })
  const kini = () => berikutnya(keadaan().selesai)
  const jumlah = (id) => perjalanan(id).daftar.length
  const rupa = (id) => (!id ? '' : terbuka(id) === jumlah(id) ? 'usai' : id === kini()?.id ? 'kini' : 'buka')
  return (
    <div class="space-y-5">
      <Show when={kini()} fallback={
        <div class="card amplop"><div class="card-body tutup-amplop p-4 pb-7"><h2 class="text-2xl">Masa Makkah selesai</h2><p>Semua surat sudah kamu buka. Kamu bisa membacanya lagi kapan saja.</p></div></div>
      }>{(p) => (
        <div class="card amplop"><div class="card-body tutup-amplop p-4 pb-7">
          <h2 class="text-2xl">{p().judul}</h2>
          <p>{p().isi}</p>
          <div class="flex items-center gap-3" role="img" aria-label={`${terbuka(p().id)} dari ${p().daftar.length} surat selesai`} data-kemajuan-sirah>
            <progress class="progress progress-primary flex-1" value={terbuka(p().id)} max={p().daftar.length} /><b>{terbuka(p().id)}/{p().daftar.length}</b>
          </div>
          <button class="btn btn-primary w-full" onClick={() => pergi(`/sirah/${p().id}`)}>{terbuka(p().id) ? `Lanjut: ${p().daftar[terbuka(p().id)].nama}` : 'Mulai perjalanan'}</button>
        </div></div>
      )}</Show>
      <div>
        <h2 class="text-xl">Seluruh sirah</h2>
        <p class="text-sm opacity-70">30 perjalanan, urut mengikuti {BUKU.judul}. Boleh mulai dari mana saja.</p>
      </div>
      <For each={BAGIAN}>{(b) => (
        <section class="space-y-2">
          <h3 class="flex items-center justify-between gap-2 text-lg">{b.judul}<Show when={!b.perjalanan[0].id}><span class="sirah-cap sirah-k">Segera hadir</span></Show></h3>
          <ol class="sirah-jalan">
            <For each={b.perjalanan}>{(x) => (
              <li class={rupa(x.id)}>
                <span class="sirah-titik" aria-hidden="true">{x.no}</span>
                <Show when={x.id} fallback={<div class="px-1 py-1"><b>{x.judul}</b><p class="text-sm opacity-70">{x.isi}</p></div>}>
                  <button class="card w-full bg-base-100 p-3 text-start" onClick={() => pergi(`/sirah/${x.id}`)}>
                    <span class="flex justify-between gap-2"><b>{x.judul}</b><span class="shrink-0 text-sm font-bold">{terbuka(x.id)}/{jumlah(x.id)}</span></span>
                    <p class="text-sm">{x.isi}</p>
                  </button>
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
