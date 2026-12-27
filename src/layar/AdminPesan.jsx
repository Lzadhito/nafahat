import { createSignal, For, onSettled, Show } from 'solid-js'
import { api } from '../api.js'
import { t } from '../bahasa/index.js'

const NILAI = { 'lebih-ringan': t('Lebih ringan'), sama: t('Sama'), 'lebih-berat': t('Lebih berat') }
const teksPesan = (m) => `${m.isi}\n${location.origin}/#${m.tautan}`

/** Kotak keluar pengingat (salin pesan), tampil di tab Matn untuk admin. */
export function KotakPesan() {
  const [daftar, setDaftar] = createSignal(null)
  const [galat, setGalat] = createSignal(null)
  const [disalin, setDisalin] = createSignal(null)
  const muat = async () => { try { setDaftar(await api('/api/admin/pesan')) } catch (e) { setGalat(e.message) } }
  onSettled(() => { muat() })
  async function salin(m) {
    try { await navigator.clipboard.writeText(teksPesan(m)); setDisalin(m.id) } catch { setGalat(t('Salin gagal; tekan lama pada teks pesan.')) }
  }
  async function tandai(m) { try { await api(`/api/admin/pesan/${m.id}/terkirim`, { method: 'POST' }); await muat() } catch (e) { setGalat(e.message) } }
  return (
    <div class="space-y-3">
      <h2 class="text-lg font-bold">{t('Pesan pengingat')}</h2>
      <p class="text-xs opacity-70">{t('Salin pesan, kirim lewat WhatsApp, lalu tandai terkirim. Pesan tidak memuat rincian koreksi dan tidak memuat tautan pribadi.')}</p>
      <Show when={galat()}><div role="alert" class="alert alert-error text-sm">{galat()}</div></Show>
      <Show when={daftar()} fallback={<span class="loading loading-dots" />}>{(d) => (
        <For each={d()} fallback={<p class="text-sm opacity-70">{t('Tidak ada pesan yang menunggu.')}</p>}>{(m) => (
          <div class="card bg-base-200"><div class="card-body gap-2 p-3 text-sm">
            <b>{m.nama}</b>
            <p class="whitespace-pre-wrap wrap-anywhere">{teksPesan(m)}</p>
            <div class="grid grid-cols-2 gap-2">
              <button class="btn btn-sm btn-primary" onClick={() => salin(m)}>{disalin() === m.id ? t('Tersalin') : t('Salin pesan')}</button>
              <Show when={m.wa} fallback={<span />}><a class="btn btn-sm" target="_blank" rel="noopener" href={`https://wa.me/${m.wa}?text=${encodeURIComponent(teksPesan(m))}`}>{t('Buka WhatsApp')}</a></Show>
              <button class="btn btn-sm btn-ghost col-span-2" onClick={() => tandai(m)}>{t('Tandai terkirim')}</button>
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
      <h2 class="text-lg font-bold">{t('Ukuran keberhasilan')}</h2>
      <Show when={galat()}><div role="alert" class="alert alert-error text-sm">{galat()}</div></Show>
      <Show when={ukuran()}>{(u) => (
        <div class="space-y-3 text-sm">
          <section><b>{t('Waktu koreksi ustadz per pekan')}</b>
            <For each={u().waktu_koreksi} fallback={<p class="opacity-70">{t('Belum ada data.')}</p>}>{(r) => <p>{t('{pekan}: {menit} menit untuk {koreksi} koreksi', { pekan: r.pekan, menit: r.menit ?? 0, koreksi: r.koreksi })}</p>}</For></section>
          <section><b>{t('Setor sebelum batas')}</b>
            <For each={u().setor_tepat_waktu} fallback={<p class="opacity-70">{t('Belum ada data.')}</p>}>{(r) => <p>{t('{pekan}: {tepat}/{penugasan} ({persen})', { pekan: r.pekan, tepat: r.tepat, penugasan: r.penugasan, persen: persen(r.tepat, r.penugasan) })}</p>}</For></section>
          <section><b>{t('Koreksi dibuka dalam 48 jam')}</b>
            <For each={u().koreksi_dibuka_48_jam} fallback={<p class="opacity-70">{t('Belum ada data.')}</p>}>{(r) => <p>{t('{pekan}: {dibuka}/{terkirim} ({persen})', { pekan: r.pekan, dibuka: r.dibuka, terkirim: r.terkirim, persen: persen(r.dibuka, r.terkirim) })}</p>}</For></section>
          <section><b>{t('Hari berlatih per pekan (target ≥ {target})', { target: u().hari_latihan.target })}</b>
            <For each={u().hari_latihan.peserta}>{(o) => <p>{o.nama}: {u().hari_latihan.pekan.map((k) => `${k.slice(5)}=${o.per_pekan[k]}`).join(' · ') || '–'}</p>}</For></section>
          <section><b>{t('Kesalahan per kategori')}</b>
            <For each={u().kesalahan_per_kategori} fallback={<p class="opacity-70">{t('Belum ada data.')}</p>}>{(r) => <p>{t('{pekan}: {kategori} {n}', { pekan: r.pekan, kategori: r.kategori, n: r.n })}</p>}</For></section>
          <section><b>{t('Penilaian ustadz dibanding WhatsApp')}</b>
            <For each={u().penilaian_ustadz} fallback={<p class="opacity-70">{t('Belum ada penilaian.')}</p>}>{(r) => <p>{t('{pekan}: {nilai} ({n})', { pekan: r.pekan, nilai: NILAI[r.nilai], n: r.n })}</p>}</For></section>
        </div>
      )}</Show>
    </div>
  )
}
