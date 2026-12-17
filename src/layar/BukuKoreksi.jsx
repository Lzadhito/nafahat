import { createSignal, For, onSettled, Show } from 'solid-js'
import { api } from '../api.js'
import Kartu, { KATEGORI_LABEL } from '../komponen/Kartu.jsx'
import { pergi } from '../rute.js'
import { saya } from '../api.js'
import { tampilLokal } from '../lib/waktu.js'

/** Semua kartu milik peserta, bisa disaring menurut kategori dan halaman. */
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
      <h2 class="text-lg font-bold">Buku Koreksi</h2>
      <Show when={galat()}><div role="alert" class="alert alert-error text-sm">{galat()}</div></Show>
      <Show when={daftar().length}>
        <div class="flex flex-wrap gap-2">
          <For each={daftar()}>{(r) => <button class={`btn btn-sm ${r.dibuka ? '' : 'btn-primary'}`} onClick={() => pergi(`/koreksi/${r.id}`)}>{r.halaman} · {tampilLokal(r.dikirim, saya().zona)}{r.dibuka ? '' : ' · baru'}</button>}</For>
        </div>
      </Show>
      <div class="flex gap-2">
        <select class="select select-sm" value={kat()} onChange={(e) => { setKat(e.currentTarget.value); muat() }}>
          <option value="">Semua kategori</option>
          <For each={Object.entries(KATEGORI_LABEL)}>{([k, l]) => <option value={k}>{l}</option>}</For>
          <option value="tanpa">Tanpa kategori</option>
        </select>
        <select class="select select-sm" value={hal()} onChange={(e) => { setHal(e.currentTarget.value); muat() }}>
          <option value="">Semua halaman</option>
          <For each={halaman()}>{([id, l]) => <option value={id}>{l}</option>}</For>
        </select>
      </div>
      <Show when={kartu()} fallback={<span class="loading loading-dots" />}>{(daftarKartu) => (
        <For each={daftarKartu()} fallback={<p class="text-sm opacity-70">Belum ada kartu koreksi.</p>}>{(c) => <Kartu kartu={c} rekamanId={c.rekaman_id} peserta diPerbarui={muat} />}</For>
      )}</Show>
    </div>
  )
}
