import { createEffect, createSignal, For, onSettled, Show } from 'solid-js'
import { pergi } from '../rute.js'
import { bahasa, t } from '../bahasa/index.js'
import { namaSurah } from '../lib/mufradat/jalur.js'
import { idSurat, jalurPilihan, jumlahAyat, rapikan, rentang } from '../lib/tilawah/isi.js'
import { dibuka, muatSurah, muatTilawah, pilihan, simpanPilihan } from '../lib/tilawah/toko.js'

const SURAH = Array.from({ length: 114 }, (_, i) => i + 1)

/** Satu surat di daftar: tanda sudah dibuka, judul atau pertanyaannya, dan ayatnya. */
export function BarisSurat(props) {
  const sudah = () => dibuka().includes(idSurat(props.s, props.x))
  return (
    <li>
      <button class="card w-full flex-row items-center gap-3 bg-base-100 p-3 text-start" onClick={() => pergi(`${jalurPilihan(props.p)}/${props.x.a}`)}>
        <span class={`grid size-9 shrink-0 place-items-center rounded-full font-extrabold text-white ${sudah() ? 'bg-success' : 'bg-secondary'}`} aria-label={sudah() ? t('sudah dibuka') : t('belum dibuka')}>{sudah() ? '✓' : '✉\uFE0E'}</span>
        <span><b class="block">{sudah() ? props.x.judul : props.x.tanya}</b><span class="text-sm opacity-70">{namaSurah(props.s)} {rentang(props.x.a, props.x.b)}</span></span>
      </button>
    </li>
  )
}

/** Tab Tilawah: pembaca memilih ayat yang baru dibacanya, dari mana saja. */
export default function Tilawah() {
  const [data, setData] = createSignal(null) // { s, surat } surah yang sedang dipilih
  let dari, sampai
  onSettled(() => { muatTilawah({ maju: true }) })
  createEffect(() => pilihan().s, (s) => { muatSurah(s).then((d) => setData({ s, surat: d.surat }), () => {}) })
  const lama = () => (data()?.s === pilihan().s ? data().surat.filter((x) => dibuka().includes(idSurat(data().s, x))) : [])
  function ubah(p) {
    const baru = rapikan(p)
    dari.value = baru.a; sampai.value = baru.b // isian yang dirapikan bisa sama dengan pilihan lama
    simpanPilihan(baru)
    return baru
  }
  const ubahDari = () => {
    const { s, a, b } = pilihan(), x = Number(dari.value)
    ubah({ s, a: x, b: x > Number(sampai.value) ? x + b - a : sampai.value })
  }
  const isian = 'input h-16 w-full text-center text-3xl font-bold text-primary'
  return (
    <form class="space-y-4" onSubmit={(e) => { e.preventDefault(); pergi(jalurPilihan(ubah({ s: pilihan().s, a: dari.value, b: sampai.value }))) }}>
      <div><h2 class="text-3xl text-primary">{t('Kamu mau memahami yang mana?')}</h2><p class="mt-1">{t('Pilih surah dan ayat yang baru kamu baca.')}</p><Show when={bahasa !== 'id'}><p class="mt-1 text-sm opacity-70">{t('Isi tafsir di tab ini masih berbahasa Indonesia.')}</p></Show></div>
      <label class="block font-bold">{t('Surah')}
        <select class="select mt-1 h-14 w-full text-lg" onChange={(e) => ubah({ s: Number(e.currentTarget.value), a: 1, b: 5 })}>
          <For each={SURAH}>{(s) => <option value={s} selected={pilihan().s === s}>{s}. {namaSurah(s)}</option>}</For>
        </select>
      </label>
      <div class="grid grid-cols-2 gap-3">
        <label class="font-bold">{t('Dari ayat')}<input ref={(el) => { dari = el }} class={`${isian} mt-1`} type="number" inputmode="numeric" min="1" max={jumlahAyat(pilihan().s)} value={pilihan().a} onFocus={(e) => e.currentTarget.select()} onChange={ubahDari} /></label>
        <label class="font-bold">{t('Sampai ayat')}<input ref={(el) => { sampai = el }} class={`${isian} mt-1`} type="number" inputmode="numeric" min="1" max={jumlahAyat(pilihan().s)} value={pilihan().b} onFocus={(e) => e.currentTarget.select()} onChange={() => ubah({ ...pilihan(), b: sampai.value })} /></label>
      </div>
      <p class="text-sm opacity-70">{t('{surah} punya {jumlah} ayat.', { surah: namaSurah(pilihan().s), jumlah: jumlahAyat(pilihan().s) })}</p>
      <button class="btn btn-primary btn-lg w-full">{t('Pahami ayat ini')}</button>
      <Show when={lama().length}>
        <h2 class="pt-2 text-xl">{t('Sudah kamu buka di {surah}', { surah: namaSurah(pilihan().s) })}</h2>
        <ol class="space-y-2"><For each={lama()}>{(x) => <BarisSurat s={data().s} x={x} p={{ s: data().s, a: x.a, b: x.b }} />}</For></ol>
      </Show>
      <div class="text-center"><p class="text-sm opacity-70">{t('Judul, pertanyaan, dan pengelompokan ayat belum diperiksa ahli ilmu.')}</p><button type="button" class="btn btn-ghost btn-sm" onClick={() => pergi('/tilawah/sumber')}>{t('Sumber tafsir')}</button></div>
    </form>
  )
}
