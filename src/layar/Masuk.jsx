import { createSignal, onSettled, Show } from 'solid-js'
import { bahasa, t } from '../bahasa/index.js'
import PilihBahasa from '../komponen/PilihBahasa.jsx'
import { baruKeluar, masukGoogle } from '../api.js'
import { adaTamu } from '../lib/pindah.js'
import { jalur, pergi } from '../rute.js'

const SKRIP_GOOGLE = 'https://accounts.google.com/gsi/client'
const muatSkrip = () => window.google?.accounts?.id ? Promise.resolve() : new Promise((jadi, gagal) => {
  const s = Object.assign(document.createElement('script'), { src: SKRIP_GOOGLE, async: true, onload: jadi, onerror: () => gagal(new Error(t('Tidak bisa memuat tombol Google. Periksa internet lalu muat ulang.'))) })
  document.head.append(s)
})

/**
 * Satu jalan masuk: tombol "Masuk dengan Google". Orang yang pernah masuk di browser ini
 * langsung dimasukkan otomatis (auto select), kecuali baru saja menekan Keluar.
 * Masuk tidak wajib: `tanpaAkun` kembali ke belajar dengan progres di perangkat.
 */
export default function Masuk(props) {
  const [galat, setGalat] = createSignal(null)
  const [sibuk, setSibuk] = createSignal(false)
  const [tidakSiap, setTidakSiap] = createSignal(false)
  let wadah

  async function terima({ credential }) {
    setSibuk(true); setGalat(null)
    const tujuan = adaTamu() ? '/kata' : '/' // yang sudah belajar tanpa akun kembali ke pelajarannya
    try { await masukGoogle(credential); if (jalur() === '/masuk') pergi(tujuan) } catch (e) { setGalat(e.message) } finally { setSibuk(false) }
  }

  onSettled(() => {
    (async () => {
      try {
        const konfig = await fetch('/api/konfig').then((r) => (r.ok ? r.json() : null)).catch(() => null)
        if (!konfig) throw new Error(t('Server Nafahat tidak bisa dihubungi. Periksa internet lalu muat ulang.'))
        const clientId = konfig.google_client_id
        if (!clientId) { setTidakSiap(true); return }
        await muatSkrip()
        const id = window.google.accounts.id
        id.initialize({ client_id: clientId, callback: terima, auto_select: !baruKeluar(), use_fedcm_for_prompt: true, cancel_on_tap_outside: false })
        id.renderButton(wadah, { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: bahasa, width: Math.min(wadah.clientWidth || 320, 400) })
        if (!baruKeluar()) id.prompt()
      } catch (e) { setGalat(e.message) }
    })()
  })

  return (
    <div class="amplop mx-auto flex min-h-dvh max-w-xl flex-col">
      <div class="tutup-amplop flex min-h-[52dvh] flex-col justify-center gap-2 !rounded-b-[4.5rem] p-8 pb-14 text-center">
        <h1><img src="/nafahat.svg" alt="Nafahat" class="mx-auto h-12" /></h1>
      </div>
      <div class="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6 pt-20">
      <Show when={galat() ?? props.galat}><div role="alert" class="alert alert-warning text-sm">{galat() ?? props.galat}</div></Show>
      <Show when={!tidakSiap()} fallback={<p class="alert text-sm">{t('Masuk dengan Google belum disiapkan.')}</p>}>
        <div ref={wadah} class="flex min-h-11 w-full justify-center" data-uji="tombol-google" />
        <Show when={sibuk()}><p class="text-center text-sm opacity-70">{t('Memeriksa…')}</p></Show>
      </Show>
      <button class="btn btn-ghost border border-white/55 text-white" onClick={() => props.tanpaAkun()}>{t('Lanjut tanpa akun')}</button>
      <PilihBahasa bendera />
      </div>
    </div>
  )
}
