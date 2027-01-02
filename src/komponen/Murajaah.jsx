// Dua tombol belajar di tab Bahasa Arab (murajaah dan kata baru) beserta sarannya. Saran tidak pernah menghalangi kata baru.
import { createMemo, createSignal, onSettled, Show } from 'solid-js'
import { t } from '../bahasa/index.js'
import { pergi } from '../rute.js'
import { saya } from '../api.js'
import { keadaanMurajaah } from '../lib/mufradat/murajaah.js'
import { ringkasan } from '../lib/mufradat/toko.js'

const keMurajaah = () => pergi('/kata/belajar/murajaah')
const keBaru = () => pergi('/kata/belajar/lanjut')
const kapan = (hari) => (hari <= 1 ? t('besok') : t('{n} hari lagi', { n: hari }))
/** "4 kata mulai pudar", atau pesan surah bila hanya itu yang perlu diulang. */
const perluApa = (m) => (m.jatuh ? t('{n} kata mulai pudar', { n: m.jatuh }) : t('Pesan surah waktunya diulang'))

// Pengingat sebelum kata baru cukup sekali sehari di perangkat ini.
const kunciIngat = () => `nafahat-saran-murajaah-${saya()?.id ?? ''}`
const sudahDiingatkan = (hari) => { try { return localStorage.getItem(kunciIngat()) === hari } catch { return true } }
const tandaiDiingatkan = (hari) => { try { localStorage.setItem(kunciIngat(), hari) } catch { /* penyimpanan ditutup */ } }

const [ingatkan, setIngatkan] = createSignal(false)
/** Mulai kata baru. Bila kata lama sudah menumpuk, tawarkan murajaah dulu, sekali sehari. */
export function belajarBaru() {
  const r = ringkasan()
  if (!r || !keadaanMurajaah(r).menumpuk || sudahDiingatkan(r.hari_ini)) return keBaru()
  tandaiDiingatkan(r.hari_ini)
  setIngatkan(true)
}

function PengingatMurajaah(props) {
  let kotak
  const pilih = (ke) => { setIngatkan(false); ke?.() }
  onSettled(() => { kotak.showModal(); return () => setIngatkan(false) })
  return (
    <dialog ref={kotak} class="modal modal-bottom" aria-labelledby="judul-saran-murajaah" onCancel={() => pilih()} data-saran-murajaah>
      <div class="modal-box mx-auto max-w-xl space-y-3 p-5">
        <h2 id="judul-saran-murajaah" class="text-2xl text-primary">{t('{n} kata mulai pudar', { n: props.n })}</h2>
        <p>{t('Ulangi sebentar sebelum menambah kata baru, supaya yang sudah kamu pelajari tidak hilang.')}</p>
        <button type="button" class="btn btn-primary w-full" onClick={() => pilih(keMurajaah)}>{t('Murajaah dulu')}</button>
        <button type="button" class="btn btn-ghost w-full" onClick={() => pilih(keBaru)}>{t('Tetap belajar kata baru')}</button>
      </div>
    </dialog>
  )
}

/** Ajakan kecil di atas kotak ayat, supaya terlihat tanpa menggulir. Hanya tampil bila ada yang perlu diulang. */
export function AjakanMurajaah() {
  const m = createMemo(() => keadaanMurajaah(ringkasan()))
  return <Show when={m().perlu}><button type="button" class="btn btn-sm btn-primary shrink-0" data-ajakan-murajaah onClick={keMurajaah}>{m().jatuh ? t('Murajaah {n} kata', { n: m().jatuh }) : t('Murajaah')}</button></Show>
}

/** Isi terbawah tab Bahasa Arab. `baru` = nama yang akan dipelajari, atau null bila semua bagian sudah tuntas. */
export function PilihBelajar(props) {
  const m = createMemo(() => keadaanMurajaah(ringkasan()))
  const saran = () => (m().perlu ? t('Ulangi dulu sebentar, lalu tambah kata baru.')
    : m().berikut ? t('Murajaah berikutnya {kapan}, {n} kata.', { kapan: kapan(m().berikut.hari), n: m().berikut.n }) : '')
  const kelas = (utama) => `btn btn-lg h-auto min-h-16 w-full flex-col gap-0 py-2 ${utama ? 'btn-primary' : ''}`
  return (
    <section class="space-y-3" data-pilih-belajar={m().perlu ? 'murajaah' : 'baru'}>
      <Show when={m().ada}>
        <div class="text-center" data-saran>
          <h2 class="text-lg font-bold">{m().perlu ? perluApa(m()) : t('Semua katamu masih segar')}</h2>
          <p class="text-sm opacity-70">{saran()}</p>
        </div>
        <button type="button" class={kelas(m().perlu)} data-mulai="murajaah" onClick={keMurajaah}>{t('Murajaah')}<span class="text-sm font-semibold">{m().perlu ? t('Mengingat kata lama') : t('Latihan bebas')}</span></button>
      </Show>
      <Show when={props.baru}>
        <button type="button" class={kelas(!m().perlu)} data-mulai="baru" onClick={belajarBaru}>{t('Belajar kata baru')}<span class="text-sm font-semibold">{props.baru}</span></button>
      </Show>
      <Show when={ingatkan()}><PengingatMurajaah n={m().jatuh} /></Show>
    </section>
  )
}

/** Di akhir sesi: ke mana sesudah ini. `ulangi` memulai sesi murajaah lagi, `usai` kembali ke halaman asal. */
export function SesudahSesi(props) {
  const m = createMemo(() => keadaanMurajaah(ringkasan()))
  return (
    <Show when={m().perlu} fallback={
      <div class="space-y-2">
        <Show when={m().berikut}>{(b) => <p class="text-sm" data-murajaah-berikut>{t('Murajaah berikutnya {kapan}, {n} kata.', { kapan: kapan(b().hari), n: b().n })}</p>}</Show>
        <button type="button" class="btn btn-primary w-full" onClick={() => props.usai()}>{t('Lanjut')}</button>
      </div>
    }>
      <div class="space-y-2" data-tawar-murajaah>
        <p><b>{perluApa(m())}.</b> {props.murajaah ? t('Masih ada yang menunggu diulang.') : t('Ulangi sebentar selagi masih ingat.')}</p>
        <button type="button" class="btn btn-primary w-full" onClick={() => (props.murajaah ? props.ulangi() : keMurajaah())}>{props.murajaah ? t('Murajaah lagi') : t('Murajaah sekarang')}</button>
        <button type="button" class="btn btn-ghost w-full" onClick={() => props.usai()}>{t('Nanti saja')}</button>
      </div>
    </Show>
  )
}
