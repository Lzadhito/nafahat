import { createSignal, For, onSettled, Show } from 'solid-js'
import { api, saya } from '../api.js'
import { Butir } from '../komponen/Arab.jsx'
import Perekam from '../komponen/Perekam.jsx'
import { tampilLokal } from '../lib/waktu.js'

const LABEL_STATUS = { 'belum-setor': 'Belum setor', 'sudah-setor': 'Sudah setor', 'sedang-dikoreksi': 'Sedang dikoreksi', 'sudah-dikoreksi': 'Sudah dikoreksi', 'sudah-dibuka': 'Sudah dibuka' }

export default function Setor() {
  const [tugas, setTugas] = createSignal(null) // penugasan aktif
  const [halaman, setHalaman] = createSignal(null)
  const [kosong, setKosong] = createSignal(false)
  const [galat, setGalat] = createSignal(null)
  const muat = async () => {
    try {
      const daftar = await api('/api/saya/penugasan')
      const t = daftar.find((x) => x.status === 'belum-setor') ?? daftar[0]
      if (!t) { setKosong(true); return }
      setTugas(t)
      if (!halaman() || halaman().id !== t.halaman_id) setHalaman(await api(`/api/matn/halaman/${t.halaman_id}`))
    } catch (e) { setGalat(e.message) }
  }
  onSettled(() => { muat() })
  const bolehRekam = () => ['belum-setor', 'sudah-setor'].includes(tugas()?.status)
  return (
    <div class="space-y-3 pb-56">
      <Show when={galat()}><div role="alert" class="alert alert-error text-sm">{galat()}</div></Show>
      <Show when={kosong()}><div class="card bg-base-200"><div class="card-body p-4 text-sm">Belum ada halaman untukmu. Ustadz menetapkan halaman setiap Kamis; kamu akan mendapat pemberitahuan.</div></div></Show>
      <Show when={tugas()}>{(t) => (
        <>
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-bold">{t().kitab} · {t().halaman}</h2>
            <span class={`badge ${t().status === 'belum-setor' ? 'badge-warning' : 'badge-success'}`}>{LABEL_STATUS[t().status]}{t().telat ? ' · telat' : ''}</span>
          </div>
          <p class="text-sm opacity-80">Batas setor: <b>{tampilLokal(t().batas, saya().zona)}</b></p>
          <Show when={t().status !== 'belum-setor'}><p class="text-sm">Dikirim {tampilLokal(t().dikirim, saya().zona)}.{t().status === 'sudah-setor' ? ' Kamu masih bisa menggantinya sampai ustadz mulai mengoreksi.' : ''}</p></Show>
          <Show when={halaman()} fallback={<span class="loading loading-dots" />}>{(h) => (
            <div>
              <For each={h().butir}>{(b) => <Butir butir={b} lapis="gundul" />}</For>
            </div>
          )}</Show>
          <Show when={bolehRekam()}>
            <div class="fixed inset-x-0 bottom-0 z-10 pb-[max(.5rem,env(safe-area-inset-bottom))] border-t border-base-300 bg-base-100 p-2">
              <div class="mx-auto max-w-xl">
                <Perekam tujuan={`setor:${t().id}`} setelahUnggah={async (rekamanId) => { await api('/api/setoran', { method: 'POST', body: { penugasan_id: t().id, rekaman_id: rekamanId } }) }} diKirim={muat} />
              </div>
            </div>
          </Show>
        </>
      )}</Show>
    </div>
  )
}
