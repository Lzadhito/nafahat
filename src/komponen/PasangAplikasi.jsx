import { createSignal, Show } from 'solid-js'
import { t } from '../bahasa/index.js'
import { acaraPasang, iosSafari, sedangDitunda, setAcaraPasang, sudahTerpasang, tundakan } from '../lib/pasang.js'

/** Toaster ajakan memasang aplikasi, memakai warna tema sendiri: amplop biru muda dengan tulisan cokelat.
 * `tampil`: hanya di beranda (tab Arabic, Sirah, Tafsir). Peristiwa peramban ditangkap di lib/pasang.js, jadi tidak terlewat di layar lain. */
export default function PasangAplikasi(props) {
  const ios = iosSafari(navigator.userAgent, navigator.maxTouchPoints)
  const [tutup, setTutup] = createSignal(sudahTerpasang() || sedangDitunda(localStorage))
  const nanti = () => { tundakan(localStorage); setTutup(true) }
  const pasang = async () => {
    const e = acaraPasang()
    if (!e) return
    setAcaraPasang(null)
    await e.prompt()
    const { outcome } = await e.userChoice
    if (outcome === 'dismissed') tundakan(localStorage)
    setTutup(true)
  }
  const acara = acaraPasang
  return (
    <Show when={props.tampil && !tutup() && (acara() || ios)}>
      <div class="toast toast-center toast-bottom z-40 w-full max-w-xl px-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))]" data-pasang>
        <div role="alert" class="alert di-biru w-full border-0 bg-secondary items-start gap-3 shadow-lg">
          <img src="/ikon.svg" alt="" class="size-10 shrink-0 rounded-xl ring-2 ring-base-200" />
          <div class="min-w-0 flex-1 text-sm">
            <p class="font-bold">{t('Install Nafahat')}</p>
            <Show when={ios} fallback={<p>{t('Buka langsung dari layar utama, tanpa peramban.')}</p>}>
              <p>{t('Ketuk tombol Bagikan, lalu pilih "Tambah ke Layar Utama".')}</p>
            </Show>
            <div class="mt-2 flex gap-2">
              <Show when={acara()}><button class="btn btn-sm btn-primary" onClick={pasang}>{t('Install')}</button></Show>
              <button class="btn btn-sm btn-ghost rounded-full border border-primary/45" onClick={nanti}>{t('Nanti saja')}</button>
            </div>
          </div>
          <button class="btn btn-ghost btn-circle btn-sm" aria-label={t('Tutup')} onClick={nanti}>✕</button>
        </div>
      </div>
    </Show>
  )
}
