import { createSignal, For, onSettled, Show } from 'solid-js'
import { pergi } from '../rute.js'
import { t, tj } from '../bahasa/index.js'
import { namaSurah } from '../lib/mufradat/jalur.js'
import { cocok, idSurat, jalurPilihan, rentang, tambahan } from '../lib/tilawah/isi.js'
import { dibuka, muatSurah, muatTilawah, simpanPilihan } from '../lib/tilawah/toko.js'
import { BarisSurat } from './Tilawah.jsx'

export const Muat = (props) => (
  <Show when={props.gagal} fallback={<span class="loading loading-dots" />}>
    <div role="alert" class="alert alert-error">{t('Tafsir belum bisa dimuat. Periksa sambungan internetmu.')}</div>
    <button class="btn btn-primary mt-3 w-full" onClick={props.ulang}>{t('Coba lagi')}</button>
  </Show>
)

/** Surat-surat yang mencakup ayat pilihan: amplop berikutnya yang belum dibuka, lalu urutannya. */
export default function TilawahPilihan(props) {
  const p = props.p
  const [surat, setSurat] = createSignal(null)
  const [gagal, setGagal] = createSignal(false)
  const [terbuka, setTerbuka] = createSignal(false)
  let jeda
  const muat = () => { setGagal(false); muatSurah(p.s).then((d) => setSurat(cocok(d.surat, p)), () => setGagal(true)) }
  onSettled(() => { simpanPilihan(p); muatTilawah(); muat(); return () => clearTimeout(jeda) })
  const kini = () => surat().find((x) => !dibuka().includes(idSurat(p.s, x)))
  function buka(x) {
    if (terbuka()) return
    setTerbuka(true)
    jeda = setTimeout(() => pergi(`${jalurPilihan(p)}/${x.a}`), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1300)
  }
  return (
    <Show when={surat()} fallback={<Muat gagal={gagal()} ulang={muat} />}>
      <div class="space-y-4 p-1">
        <p data-cakupan>{surat().length === 1 ? t('Ada satu surat, mencakup ayat {rentang} tanpa terputus.', { rentang: rentang(surat()[0].a, surat().at(-1).b) }) : t('Ada {n} surat, mencakup ayat {rentang} tanpa terputus.', { n: surat().length, rentang: rentang(surat()[0].a, surat().at(-1).b) })}</p>
        <Show when={kini()}>{(x) => (
          <>
            <p class="text-center text-xl font-bold">{x().tanya}</p>
            <button class={`tilawah-amplop ${terbuka() ? 'buka' : ''}`} aria-label={t('Buka surat {surah} {rentang}', { surah: namaSurah(p.s), rentang: rentang(x().a, x().b) })} onClick={() => buka(x())}>
              <span class="isi" /><span class="depan" /><span class="tutup" /><span class="segel" lang="ar" aria-hidden="true">ن</span>
              <span class="nama">{namaSurah(p.s)} {rentang(x().a, x().b)}</span>
            </button>
            <Show when={tambahan(x(), p, namaSurah)}>{(gab) => <p class="rounded-box bg-secondary p-3 text-white" data-gabung>{tj('Digabung dengan {judul}, karena satu pembahasan.', { judul: <b>{gab()}</b> })}</p>}</Show>
          </>
        )}</Show>
        <Show when={surat().length > 1 || !kini()}>
          <h2 class="text-xl">{kini() ? t('Urutan suratnya') : t('Sudah kamu buka')}</h2>
          <ol class="space-y-2"><For each={surat()}>{(x) => <BarisSurat s={p.s} x={x} p={p} />}</For></ol>
        </Show>
        <button class={`btn w-full ${kini() ? '' : 'btn-primary'}`} onClick={() => pergi('/tilawah')}>{kini() ? t('Pilih ayat lain') : t('Lanjut ke ayat berikutnya')}</button>
      </div>
    </Show>
  )
}
