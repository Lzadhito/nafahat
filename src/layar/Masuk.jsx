import { createSignal, Show } from 'solid-js'
import { masukKode, masukTautan } from '../api.js'

export default function Masuk(props) {
  const [kode, setKode] = createSignal('')
  const [galat, setGalat] = createSignal(null)
  const [tautan, setTautan] = createSignal('')
  const [galatTautan, setGalatTautan] = createSignal(null)
  const [sibuk, setSibuk] = createSignal(false)
  async function kirimKode(e) {
    e.preventDefault()
    setSibuk(true); setGalat(null)
    try { await masukKode(kode()) } catch (err) { setGalat(err.message) } finally { setSibuk(false) }
  }
  async function kirimTautan(e) {
    e.preventDefault()
    setSibuk(true); setGalatTautan(null)
    try { await masukTautan(tautan()) } catch (err) { setGalatTautan(err.message) } finally { setSibuk(false) }
  }
  return (
    <div class="mx-auto max-w-md space-y-4 p-4">
      <h1 class="text-2xl font-bold">Nafahat</h1>
      <p>Buka aplikasi ini lewat <b>tautan pribadi</b> dari admin (biasanya lewat WhatsApp). Tautan itu rahasia; jangan dibagikan.</p>
      <Show when={props.galat}><div role="alert" class="alert alert-warning text-sm">{props.galat}</div></Show>
      <form class="card bg-base-200" onSubmit={kirimTautan}>
        <div class="card-body gap-2 p-4">
          <h2 class="card-title text-base">Tautan tidak terbuka?</h2>
          <p class="text-sm">Tempel tautan pribadi dari admin di sini (boleh seluruh tautan atau bagian setelah <code>#t=</code>).</p>
          <div class="join w-full">
            <input class="input join-item w-full font-mono text-xs" placeholder="https://…/#t=…" autocomplete="off" autocapitalize="off" value={tautan()} onInput={(e) => setTautan(e.currentTarget.value)} />
            <button class="btn btn-primary join-item" disabled={sibuk() || tautan().trim().length < 16}>Masuk</button>
          </div>
          <Show when={galatTautan()}><p class="text-error text-sm">{galatTautan()}</p></Show>
        </div>
      </form>
      <form class="card bg-base-200" onSubmit={kirimKode}>
        <div class="card-body gap-2 p-4">
          <h2 class="card-title text-base">Sudah masuk di browser lain?</h2>
          <p class="text-sm">Dari aplikasi yang sudah masuk, buka Pengaturan lalu ketuk "Buat kode masuk". Ketik kodenya di sini (berlaku 10 menit, sekali pakai).</p>
          <div class="join w-full">
            <input class="input join-item w-full font-mono uppercase tracking-widest" placeholder="ABCD-2345" autocomplete="off" autocapitalize="characters" value={kode()} onInput={(e) => setKode(e.currentTarget.value)} />
            <button class="btn btn-primary join-item" disabled={sibuk() || kode().replace(/[^A-Za-z0-9]/g, '').length < 8}>Masuk</button>
          </div>
          <Show when={galat()}><p class="text-error text-sm">{galat()}</p></Show>
        </div>
      </form>
    </div>
  )
}
