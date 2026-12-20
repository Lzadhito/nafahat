import { createSignal, Show } from 'solid-js'
import { masuk } from '../api.js'
import { bacaIsianMasuk } from '../lib/masuk.js'

/**
 * Satu kotak, satu tombol. Kotak menerima apa saja yang dimiliki orang: tautan pribadi utuh,
 * seluruh pesan WhatsApp yang memuat tautan itu, tokennya saja, atau kode masuk 8 huruf.
 * Menempel isian yang sah langsung memasukkan tanpa perlu menekan tombol.
 */
export default function Masuk(props) {
  const [isi, setIsi] = createSignal('')
  const [galat, setGalat] = createSignal(null)
  const [sibuk, setSibuk] = createSignal(false)
  async function kirim(teks = isi()) {
    if (sibuk()) return
    setSibuk(true); setGalat(null)
    try { await masuk(teks) } catch (err) { setGalat(err.message) } finally { setSibuk(false) }
  }
  function tempel(e) {
    const teks = e.clipboardData?.getData('text') ?? ''
    if (!bacaIsianMasuk(teks)) return
    e.preventDefault()
    setIsi(teks.trim())
    kirim(teks)
  }
  return (
    <div class="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-6">
      <div class="space-y-2">
        <h1 class="merek text-4xl">Nafahat</h1>
        <p class="text-lg">Tempel tautan masuk dari admin di sini.</p>
      </div>
      <Show when={galat() ?? props.galat}><div role="alert" class="alert alert-warning text-sm">{galat() ?? props.galat}</div></Show>
      <form class="space-y-3" onSubmit={(e) => { e.preventDefault(); kirim() }}>
        <input
          class="input input-lg w-full"
          aria-label="Tautan atau kode masuk"
          placeholder="Tempel tautan di sini"
          autocomplete="off" autocapitalize="off" spellcheck={false}
          value={isi()} onInput={(e) => setIsi(e.currentTarget.value)} onPaste={tempel}
          data-uji="isian-masuk"
        />
        <button class="btn btn-primary btn-lg w-full" disabled={sibuk() || !bacaIsianMasuk(isi())}>
          {sibuk() ? 'Memeriksa…' : 'Masuk'}
        </button>
      </form>
      <p class="text-sm opacity-70">
        Tautannya ada di pesan WhatsApp dari admin. Belum punya? Minta kepada admin.
        Kalau diberi kode 8 huruf (dari Akun di perangkat lain), ketik kode itu di kotak yang sama.
      </p>
    </div>
  )
}
