import { createSignal, For, onSettled, Show } from 'solid-js'
import { saya } from '../api.js'
import { lokal, t, tj } from '../bahasa/index.js'
import { cariBagian } from '../lib/mufradat/jalur.js'
import { lepas, nantiSaja, pindahkan } from '../lib/pindah.js'

const tanggal = (w) => new Intl.DateTimeFormat(lokal, { timeZone: saya().zona, day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(w))
const namaBagian = (id) => { const b = cariBagian(id); return b ? [b.judul, b.rentang].filter(Boolean).join(' ') : id }
const MAKS_BAGIAN = 3

/** Satu pilihan progres beserta pratinjau isinya. */
function Pilihan(props) {
  const d = () => props.d
  const baris = () => [
    [t('Kata yang kukenal'), d().kata],
    [t('Pelajaran yang selesai'), d().pelajaran],
    [t('Hari beruntun bahasa Arab'), t('{n} hari', { n: d().istiqamah })],
    [t('Kisah sirah selesai'), d().sirah],
    [t('Surat tafsir dibuka'), d().tafsir],
  ]
  const tuntas = () => d().tuntas.slice(-MAKS_BAGIAN).map(namaBagian).join(', ') + (d().tuntas.length > MAKS_BAGIAN ? t(' dan {n} lainnya', { n: d().tuntas.length - MAKS_BAGIAN }) : '')
  return (
    <button type="button" role="radio" aria-checked={props.dipilih ? 'true' : 'false'} data-pilihan={props.k} class={`btn pilihan h-auto w-full flex-col items-stretch gap-2 p-4 text-start font-normal ${props.dipilih ? 'pilihan-aktif' : ''}`} onClick={() => props.pilih(props.k)}>
      <span class="block"><b class="text-lg">{props.judul}</b><span class="block text-sm opacity-80">{d().terakhir ? t('Terakhir belajar {tanggal}', { tanggal: tanggal(d().terakhir) }) : ''}</span></span>
      <span class="block space-y-1">
        <For each={baris()}>{([nama, isi]) => <span class="flex justify-between gap-3"><span>{nama}</span><b class="shrink-0">{isi}</b></span>}</For>
        <Show when={d().tuntas.length}><span class="flex justify-between gap-3"><span class="shrink-0">{t('Surah tuntas')}</span><b class="text-end">{tuntas()}</b></span></Show>
      </span>
      <span class={`mt-1 flex min-h-11 items-center justify-center rounded-full font-bold ${props.dipilih ? 'bg-white text-[var(--biru-gelap)]' : 'bg-secondary text-secondary-content'}`}>{props.dipilih ? `✓ ${t('Dipilih')}` : t('Pilih ini')}</span>
    </button>
  )
}

/**
 * Sesudah masuk dengan progres yang dibuat tanpa akun. Akun kosong langsung diisi tanpa bertanya;
 * akun yang sudah berisi menampilkan dua pratinjau, dan orangnya memilih salah satu.
 */
export default function Pindah() {
  const [dua, setDua] = createSignal(null) // { akun, perangkat }
  const [pilih, setPilih] = createSignal(null) // 'akun' | 'perangkat'
  const [galat, setGalat] = createSignal(null)
  const [sibuk, setSibuk] = createSignal(true)
  async function jalankan(ganti) {
    setSibuk(true); setGalat(null)
    try { const d = await pindahkan(ganti); if (d) setDua(d) } catch (e) { setGalat(e.message) } finally { setSibuk(false) }
  }
  onSettled(() => { jalankan(false) })
  return (
    <div class="lembar kertas mx-auto min-h-dvh max-w-xl space-y-4 p-4 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <Show when={dua()} fallback={
        <div class="space-y-4 py-10 text-center">
          <Show when={galat()} fallback={<><span class="loading loading-dots" /><p>{t('Memindahkan progresmu ke akun…')}</p></>}>
            <div role="alert" class="alert alert-warning text-start text-sm">{t('Progresmu belum bisa dipindahkan, tetapi masih aman di perangkat ini. {pesan}', { pesan: galat() })}</div>
            <button class="btn btn-primary w-full" onClick={() => jalankan(false)}>{t('Coba lagi')}</button>
            <button class="btn btn-ghost w-full" onClick={nantiSaja}>{t('Nanti saja')}</button>
          </Show>
        </div>
      }>{(d) => (
        <>
          <div class="space-y-1">
            <h1 class="text-2xl font-extrabold">{t('Progres mana yang mau dipakai?')}</h1>
            <p>{tj('Akun {nama} sudah punya progres, dan di perangkat ini juga ada progres dari belajar tanpa akun.', { nama: <b>{saya().email ?? saya().nama}</b> })}</p>
          </div>
          <div class="space-y-3" role="radiogroup" aria-label={t('Progres mana yang mau dipakai?')}>
            <Pilihan k="akun" judul={t('Tersimpan di akun')} d={d().akun} dipilih={pilih() === 'akun'} pilih={setPilih} />
            <Pilihan k="perangkat" judul={t('Di perangkat ini')} d={d().perangkat} dipilih={pilih() === 'perangkat'} pilih={setPilih} />
          </div>
          <Show when={pilih()}><p role="status" class="alert alert-warning text-sm">{pilih() === 'akun' ? t('Progres di perangkat ini akan dihapus dan tidak bisa dikembalikan.') : t('Progres di akun akan diganti dan tidak bisa dikembalikan.')}</p></Show>
          <Show when={galat()}><div role="alert" class="alert alert-error text-sm">{galat()}</div></Show>
          <button class="btn btn-primary w-full" disabled={!pilih() || sibuk()} onClick={() => (pilih() === 'akun' ? lepas() : jalankan(true))}>
            {!pilih() ? t('Pilih salah satu') : pilih() === 'akun' ? t('Pakai progres akun') : t('Pakai progres perangkat ini')}
          </button>
        </>
      )}</Show>
    </div>
  )
}
