import { createSignal, For, onSettled, Show } from 'solid-js'
import { api } from '../api.js'
import Kartu, { KATEGORI_LABEL } from '../komponen/Kartu.jsx'
import { pergi } from '../rute.js'
import { saya } from '../api.js'
import { tampilLokal } from '../lib/waktu.js'
import { t } from '../bahasa/index.js'

/** Lembar Buku koreksi (dibuka dari tab Matn): semua kartu milik peserta, bisa disaring menurut kategori dan halaman. */
export default function BukuKoreksi() {
  const [kartu, setKartu] = createSignal(null)
  const [daftar, setDaftar] = createSignal([])
  const [kat, setKat] = createSignal('')
  const [hal, setHal] = createSignal('')
  const [halaman, setHalaman] = createSignal([])
  const [galat, setGalat] = createSignal(null)
  const muat = async () => {
    try {
      const q = new URLSearchParams(); if (kat()) q.set('kategori', kat()); if (hal()) q.set('halaman', hal())
      const r = await api(`/api/buku-koreksi?${q}`)
      setKartu(r.kartu)
      if (!kat() && !hal()) setHalaman([...new Map(r.kartu.map((c) => [c.halaman_id, c.halaman])).entries()])
      setDaftar(await api('/api/saya/koreksi'))
    } catch (e) { setGalat(e.message) }
  }
  onSettled(() => { muat() })
  return (
    <div class="space-y-3">
      <Show when={galat()}><div role="alert" class="alert alert-error text-sm">{galat()}</div></Show>
      <Show when={daftar().length}>
        <ul class="list rounded-box bg-base-200">
          <For each={daftar()}>{(r) => (
            <li><button class="list-row w-full items-center text-start" onClick={() => pergi(`/koreksi/${r.id}`)}>
              <span class="list-col-grow"><b>{t('Koreksi {halaman}', { halaman: r.halaman })}</b><span class="block text-xs opacity-70">{t('Setoran {waktu}', { waktu: tampilLokal(r.dikirim, saya().zona) })}</span></span>
              <Show when={!r.dibuka} fallback={<span class="opacity-50">›</span>}><span class="badge badge-primary">{t('baru')}</span></Show>
            </button></li>
          )}</For>
        </ul>
        <h3 class="pt-1 font-semibold">{t('Semua kartu')}</h3>
      </Show>
      <div class="grid grid-cols-2 gap-2">
        <select class="select select-sm w-full" value={kat()} onChange={(e) => { setKat(e.currentTarget.value); muat() }}>
          <option value="">{t('Semua kategori')}</option>
          <For each={Object.entries(KATEGORI_LABEL)}>{([k, l]) => <option value={k}>{l}</option>}</For>
          <option value="tanpa">{t('Tanpa kategori')}</option>
        </select>
        <select class="select select-sm w-full" value={hal()} onChange={(e) => { setHal(e.currentTarget.value); muat() }}>
          <option value="">{t('Semua halaman')}</option>
          <For each={halaman()}>{([id, l]) => <option value={id}>{l}</option>}</For>
        </select>
      </div>
      <Show when={kartu()} fallback={<span class="loading loading-dots" />}>{(daftarKartu) => (
        <For each={daftarKartu()} fallback={<p class="text-sm opacity-70">{t('Belum ada kartu koreksi.')}</p>}>{(c) => <Kartu kartu={c} rekamanId={c.rekaman_id} peserta diPerbarui={muat} />}</For>
      )}</Show>
    </div>
  )
}
