import { createSignal, onSettled, Show } from 'solid-js'
import { t } from '../bahasa/index.js'
import { iosSafari, sedangDitunda, sudahTerpasang, tundakan } from '../lib/pasang.js'

/** Toaster ajakan memasang aplikasi, memakai warna tema sendiri: amplop biru dengan tulisan putih. */
export default function PasangAplikasi() {
  const [acara, setAcara] = createSignal(null)
  const [ios, setIos] = createSignal(false)
  const [tutup, setTutup] = createSignal(true)
  onSettled(() => {
    if (sudahTerpasang() || sedangDitunda(localStorage)) return
    if (iosSafari(navigator.userAgent, navigator.maxTouchPoints)) { setIos(true); setTutup(false) }
    const masuk = (e) => { e.preventDefault(); setAcara(e); setTutup(false) }
    const terpasang = () => { setAcara(null); setTutup(true) }
    window.addEventListener('beforeinstallprompt', masuk)
    window.addEventListener('appinstalled', terpasang)
    return () => { window.removeEventListener('beforeinstallprompt', masuk); window.removeEventListener('appinstalled', terpasang) }
  })
  const nanti = () => { tundakan(localStorage); setTutup(true) }
  const pasang = async () => {
    const e = acara()
    if (!e) return
    setAcara(null)
    await e.prompt()
    const { outcome } = await e.userChoice
    if (outcome === 'dismissed') tundakan(localStorage)
    setTutup(true)
  }
  return (
    <Show when={!tutup() && (acara() || ios())}>
      <div class="toast toast-center toast-bottom z-40 w-full max-w-xl px-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))]" data-pasang>
        <div role="alert" class="alert di-biru w-full border-0 bg-secondary items-start gap-3 shadow-lg">
          <img src="/ikon.svg" alt="" class="size-10 shrink-0" />
          <div class="min-w-0 flex-1 text-sm">
            <p class="font-bold">{t('Pasang Nafahat')}</p>
            <Show when={ios()} fallback={<p>{t('Buka langsung dari layar utama, tanpa peramban.')}</p>}>
              <p>{t('Ketuk tombol Bagikan, lalu pilih "Tambah ke Layar Utama".')}</p>
            </Show>
            <div class="mt-2 flex gap-2">
              <Show when={acara()}><button class="btn btn-sm btn-primary" onClick={pasang}>{t('Pasang')}</button></Show>
              <button class="btn btn-sm btn-ghost rounded-full border border-white/55" onClick={nanti}>{t('Nanti saja')}</button>
            </div>
          </div>
          <button class="btn btn-ghost btn-circle btn-sm" aria-label={t('Tutup')} onClick={nanti}>✕</button>
        </div>
      </div>
    </Show>
  )
}
