import { createSignal, onSettled, Show } from 'solid-js'
import { baruKeluar, masukGoogle } from '../api.js'

const SKRIP_GOOGLE = 'https://accounts.google.com/gsi/client'
const muatSkrip = () => window.google?.accounts?.id ? Promise.resolve() : new Promise((jadi, gagal) => {
  const s = Object.assign(document.createElement('script'), { src: SKRIP_GOOGLE, async: true, onload: jadi, onerror: () => gagal(new Error('Tidak bisa memuat tombol Google. Periksa internet lalu muat ulang.')) })
  document.head.append(s)
})

/**
 * Satu jalan masuk: tombol "Masuk dengan Google". Orang yang pernah masuk di browser ini
 * langsung dimasukkan otomatis (auto select), kecuali baru saja menekan Keluar.
 * Tautan pribadi dari admin (/#t=…) tetap langsung memasukkan saat diketuk dari WhatsApp.
 */
export default function Masuk(props) {
  const [galat, setGalat] = createSignal(null)
  const [sibuk, setSibuk] = createSignal(false)
  const [tidakSiap, setTidakSiap] = createSignal(false)
  let wadah

  async function terima({ credential }) {
    setSibuk(true); setGalat(null)
    try { await masukGoogle(credential) } catch (e) { setGalat(e.message) } finally { setSibuk(false) }
  }

  onSettled(() => {
    (async () => {
      try {
        const konfig = await fetch('/api/konfig').then((r) => (r.ok ? r.json() : null)).catch(() => null)
        if (!konfig) throw new Error('Server Nafahat tidak bisa dihubungi. Periksa internet lalu muat ulang.')
        const clientId = konfig.google_client_id
        if (!clientId) { setTidakSiap(true); return }
        await muatSkrip()
        const id = window.google.accounts.id
        id.initialize({ client_id: clientId, callback: terima, auto_select: !baruKeluar(), use_fedcm_for_prompt: true, cancel_on_tap_outside: false })
        id.renderButton(wadah, { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: 'id', width: Math.min(wadah.clientWidth || 320, 400) })
        if (!baruKeluar()) id.prompt()
      } catch (e) { setGalat(e.message) }
    })()
  })

  return (
    <div class="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-6">
      <div class="space-y-2">
        <h1 class="merek text-4xl">Nafahat</h1>
        <p class="text-lg">Masuk dengan akun Google Anda.</p>
      </div>
      <Show when={galat() ?? props.galat}><div role="alert" class="alert alert-warning text-sm">{galat() ?? props.galat}</div></Show>
      <Show when={!tidakSiap()} fallback={<p class="alert text-sm">Masuk dengan Google belum disiapkan. Untuk sementara, buka tautan dari admin.</p>}>
        <div ref={wadah} class="flex min-h-11 w-full justify-center" data-uji="tombol-google" />
        <Show when={sibuk()}><p class="text-center text-sm opacity-70">Memeriksa…</p></Show>
      </Show>
      <p class="text-sm opacity-70">Pakai email yang sama dengan yang Anda berikan ke admin. Belum terdaftar? Kirim email Anda ke admin.</p>
    </div>
  )
}
