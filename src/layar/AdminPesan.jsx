import { createSignal, For, onSettled, Show } from 'solid-js'
import { api } from '../api.js'

const NILAI = { 'lebih-ringan': 'Lebih ringan', sama: 'Sama', 'lebih-berat': 'Lebih berat' }
const teksPesan = (m) => `${m.isi}\n${location.origin}/#${m.tautan}`

/** Kotak keluar pengingat (salin pesan), tampil di tab Matn untuk admin. */
export function KotakPesan() {
  const [daftar, setDaftar] = createSignal(null)
  const [galat, setGalat] = createSignal(null)
  const [disalin, setDisalin] = createSignal(null)
  const muat = async () => { try { setDaftar(await api('/api/admin/pesan')) } catch (e) { setGalat(e.message) } }
  onSettled(() => { muat() })
  async function salin(m) {
    try { await navigator.clipboard.writeText(teksPesan(m)); setDisalin(m.id) } catch { setGalat('Salin gagal; tekan lama pada teks pesan.') }
  }
  async function tandai(m) { try { await api(`/api/admin/pesan/${m.id}/terkirim`, { method: 'POST' }); await muat() } catch (e) { setGalat(e.message) } }
  return (
    <div class="space-y-3">
      <h2 class="text-lg font-bold">Pesan pengingat</h2>
      <p class="text-xs opacity-70">Salin pesan, kirim lewat WhatsApp, lalu tandai terkirim. Pesan tidak memuat rincian koreksi dan tidak memuat tautan pribadi.</p>
      <Show when={galat()}><div role="alert" class="alert alert-error text-sm">{galat()}</div></Show>
      <Show when={daftar()} fallback={<span class="loading loading-dots" />}>{(d) => (
        <For each={d()} fallback={<p class="text-sm opacity-70">Tidak ada pesan yang menunggu.</p>}>{(m) => (
          <div class="card bg-base-200"><div class="card-body gap-2 p-3 text-sm">
            <b>{m.nama}</b>
            <p class="whitespace-pre-wrap wrap-anywhere">{teksPesan(m)}</p>
            <div class="grid grid-cols-2 gap-2">
              <button class="btn btn-sm btn-primary" onClick={() => salin(m)}>{disalin() === m.id ? 'Tersalin' : 'Salin pesan'}</button>
              <Show when={m.wa} fallback={<span />}><a class="btn btn-sm" target="_blank" rel="noopener" href={`https://wa.me/${m.wa}?text=${encodeURIComponent(teksPesan(m))}`}>Buka WhatsApp</a></Show>
              <button class="btn btn-sm btn-ghost col-span-2" onClick={() => tandai(m)}>Tandai terkirim</button>
            </div>
          </div></div>
        )}</For>
      )}</Show>
    </div>
  )
}

/** Ukuran keberhasilan, segmen Laporan di lembar Kelola kelas. */
export function Laporan() {
  const [ukuran, setUkuran] = createSignal(null)
  const [galat, setGalat] = createSignal(null)
  onSettled(() => { api('/api/admin/ukuran').then(setUkuran).catch((e) => setGalat(e.message)) })
  const persen = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : '–')
  return (
    <div class="space-y-3">
      <h2 class="text-lg font-bold">Ukuran keberhasilan</h2>
      <Show when={galat()}><div role="alert" class="alert alert-error text-sm">{galat()}</div></Show>
      <Show when={ukuran()}>{(u) => (
        <div class="space-y-3 text-sm">
          <section><b>Waktu koreksi ustadz per pekan</b>
            <For each={u().waktu_koreksi} fallback={<p class="opacity-70">Belum ada data.</p>}>{(r) => <p>{r.pekan}: {r.menit ?? 0} menit untuk {r.koreksi} koreksi</p>}</For></section>
          <section><b>Setor sebelum batas</b>
            <For each={u().setor_tepat_waktu} fallback={<p class="opacity-70">Belum ada data.</p>}>{(r) => <p>{r.pekan}: {r.tepat}/{r.penugasan} ({persen(r.tepat, r.penugasan)})</p>}</For></section>
          <section><b>Koreksi dibuka dalam 48 jam</b>
            <For each={u().koreksi_dibuka_48_jam} fallback={<p class="opacity-70">Belum ada data.</p>}>{(r) => <p>{r.pekan}: {r.dibuka}/{r.terkirim} ({persen(r.dibuka, r.terkirim)})</p>}</For></section>
          <section><b>Hari berlatih per pekan (target ≥ {u().hari_latihan.target})</b>
            <For each={u().hari_latihan.peserta}>{(o) => <p>{o.nama}: {u().hari_latihan.pekan.map((k) => `${k.slice(5)}=${o.per_pekan[k]}`).join(' · ') || '–'}</p>}</For></section>
          <section><b>Kesalahan per kategori</b>
            <For each={u().kesalahan_per_kategori} fallback={<p class="opacity-70">Belum ada data.</p>}>{(r) => <p>{r.pekan}: {r.kategori} {r.n}</p>}</For></section>
          <section><b>Penilaian ustadz dibanding WhatsApp</b>
            <For each={u().penilaian_ustadz} fallback={<p class="opacity-70">Belum ada penilaian.</p>}>{(r) => <p>{r.pekan}: {NILAI[r.nilai]} ({r.n})</p>}</For></section>
        </div>
      )}</Show>
    </div>
  )
}
