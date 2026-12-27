import { createSignal, For, Show } from 'solid-js'
import { t } from '../bahasa/index.js'

// Tombol harakat per huruf (bukan mengetik). Huruf mengikuti teks gundul matn; hanya harakat yang ditambahkan.
const HURUF = /[\u0621-\u064A\u0671]/
const HARAKAT = [
  { k: '\u064E', l: 'fatha' }, { k: '\u064F', l: 'damma' }, { k: '\u0650', l: 'kasra' }, { k: '\u0652', l: 'sukun' },
  { k: '\u064B', l: 'fathatain' }, { k: '\u064C', l: 'dammatain' }, { k: '\u064D', l: 'kasratain' },
]
const SYADDAH = '\u0651'

/** Rakit satu kata dari keadaan per huruf. */
export const rakitKata = (huruf) => huruf.map((h) => h.c + (h.syaddah ? SYADDAH : '') + (h.harakat ?? '')).join('')
export const awalKata = (gundul) => [...gundul].map((c) => ({ c, syaddah: false, harakat: null, bisa: HURUF.test(c) }))

/**
 * @param {{gundul:string[], awal?:(string|null)[], onSimpan:(bentuk:string[])=>void, label?:string}} props
 */
export default function HarakatComposer(props) {
  const [kata, setKata] = createSignal(props.gundul.map(awalKata))
  const [pilih, setPilih] = createSignal({ k: 0, h: 0 })
  const ubah = (fn) => setKata(kata().map((huruf, i) => (i === pilih().k ? huruf.map((h, j) => (j === pilih().h ? fn({ ...h }) : h)) : huruf)))
  const lengkap = () => kata().every((huruf) => huruf.some((h) => h.harakat || h.syaddah))
  return (
    <div class="space-y-2">
      <For each={kata()}>{(huruf, k) => (
        <div class="arab flex flex-wrap justify-center rounded-box bg-base-200" dir="rtl" lang="ar">
          <For each={huruf}>{(h, j) => (
            <button type="button" disabled={!h.bisa} class={`kata ${pilih().k === k() && pilih().h === j() ? 'kata-tanda-aktif kata-tanda' : ''}`} onClick={() => setPilih({ k: k(), h: j() })}>
              {h.c}{h.syaddah ? SYADDAH : ''}{h.harakat ?? ''}
            </button>
          )}</For>
        </div>
      )}</For>
      <div class="flex flex-wrap justify-center gap-1" dir="ltr">
        <For each={HARAKAT}>{(x) => <button type="button" class="btn btn-sm arab !text-xl" aria-label={x.l} onClick={() => ubah((h) => ({ ...h, harakat: h.harakat === x.k ? null : x.k }))}>◌{x.k}</button>}</For>
        <button type="button" class="btn btn-sm arab !text-xl" aria-label={t('syaddah')} onClick={() => ubah((h) => ({ ...h, syaddah: !h.syaddah }))}>◌{SYADDAH}</button>
        <button type="button" class="btn btn-sm" onClick={() => ubah((h) => ({ ...h, harakat: null, syaddah: false }))}>{t('Hapus')}</button>
      </div>
      <button class="btn btn-primary btn-sm" disabled={!lengkap()} onClick={() => props.onSimpan(kata().map(rakitKata))}>{props.label ?? t('Kirim ke ustadz')}</button>
      <Show when={!lengkap()}><p class="text-xs opacity-70">{t('Ketuk huruf, lalu ketuk harakatnya. Setiap kata perlu minimal satu harakat.')}</p></Show>
    </div>
  )
}
