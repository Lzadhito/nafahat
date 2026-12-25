import { For, Show } from 'solid-js'

/** Satu butir (judul atau nomor) sebagai deretan kata kanan-ke-kiri. Nomor Indonesia/LTR di luar blok Arab. */
export function Butir(props) {
  // props.butir, props.lapis ('gundul'|'berharakat'), props.tanda (Set id kata), props.aktif (id), props.onKata (id),
  // props.kelas (kata -> kelas tambahan)
  return (
    <div class="flex items-start gap-2 border-b border-base-300 py-1">
      <span class="mt-3 w-8 shrink-0 text-end text-sm opacity-60" dir="ltr">{props.butir.letak === 'Judul' ? '' : props.butir.letak}</span>
      <div class={['arab min-w-0 flex-1', { 'font-bold': props.butir.jenis === 'judul' }]} lang="ar">
        <For each={props.butir.bagian}>{(g) => (
          <For each={g.kata}>{(k) => {
            const teks = () => (props.lapis === 'berharakat' ? (k.berharakat ?? k.gundul) : k.gundul)
            const kelas = () => `kata ${props.tanda?.has(k.id) ? 'kata-tanda' : ''} ${props.aktif === k.id ? 'kata-tanda-aktif' : ''} ${props.kelas?.(k) ?? ''}`
            return (
              <Show when={props.onKata} fallback={<span class={kelas()}>{teks()}</span>}>
                <button type="button" class={kelas()} onClick={() => props.onKata(k, g, props.butir)}>{teks()}</button>
              </Show>
            )
          }}</For>
        )}</For>
      </div>
    </div>
  )
}

export const ukuranArab = () => Number(localStorage.getItem('nafahat-ukuran-arab') ?? 1.75)
export function pasangUkuranArab(rem = ukuranArab()) {
  document.documentElement.style.setProperty('--ukuran-arab', `${rem}rem`)
  localStorage.setItem('nafahat-ukuran-arab', String(rem))
}
