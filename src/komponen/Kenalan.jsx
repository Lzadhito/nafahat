import { createSignal, For, onSettled, Show } from 'solid-js'
import { t } from '../bahasa/index.js'
import { setKenalanTampil } from '../lib/kenalan.js'

/**
 * Kerangka perkenalan: garis langkah, isi satu langkah, lalu tombol Kembali dan Lanjut.
 * `pindah(n)` membuka langkah ke-n (mulai 0). Tanpa `lanjut`, langkah itu membawa tombolnya sendiri.
 */
export default function Kenalan(props) {
  let atas
  onSettled(() => { setKenalanTampil(true); return () => setKenalanTampil(false) })
  const [arah, setArah] = createSignal(1) // -1 saat mundur, supaya isinya masuk dari kiri
  const pindah = (n) => { setArah(n < props.hal ? -1 : 1); props.pindah(n); window.scrollTo(0, 0); atas?.focus({ preventScroll: true }) }
  return (
    <section class="space-y-5 outline-none" tabindex="-1" ref={(el) => { atas = el }} data-kenalan={props.nama} style={{ '--arah': arah() }}>
      <div class="flex items-center gap-3">
        <div class="sirah-garis flex-1" role="img" aria-label={t('Langkah {hal} dari {jumlah}', { hal: props.hal + 1, jumlah: props.jumlah })}>
          <For each={Array.from({ length: props.jumlah }, (_, i) => i)}>{(i) => <i class={i <= props.hal ? 'ya' : ''} />}</For>
        </div>
        <Show when={props.lewati}><button class="btn btn-ghost btn-sm" onClick={() => props.lewati()}>{t('Lewati')}</button></Show>
      </div>
      {props.children}
      <div class="flex gap-2">
        <Show when={props.hal > 0}><button class="btn" onClick={() => pindah(props.hal - 1)}>{t('Kembali')}</button></Show>
        <Show when={props.lanjut}><button class="btn btn-primary flex-1" onClick={() => pindah(props.hal + 1)}>{t('Lanjut')}</button></Show>
      </div>
    </section>
  )
}
