import { createSignal, For, onSettled, Show } from 'solid-js'
import { api, saya } from '../api.js'
import { tambahHari, tampilLokal } from '../lib/waktu.js'
import { t } from '../bahasa/index.js'

const LABEL = { 'belum-ditugaskan': t('Belum ditugaskan'), 'belum-setor': t('Belum setor'), 'sudah-setor': t('Sudah setor'), 'sedang-dikoreksi': t('Sedang dikoreksi'), 'sudah-dikoreksi': t('Sudah dikoreksi'), 'sudah-dibuka': t('Sudah dibuka') }

/** Ustadz memilih halaman tiap peserta dalam satu layar; admin hanya melihat status. */
export default function Penugasan() {
  const [papan, setPapan] = createSignal(null)
  const [pilihan, setPilihan] = createSignal({}) // orang_id -> halaman_id
  const [halaman, setHalaman] = createSignal([])
  const [pekan, setPekan] = createSignal(null)
  const [pesan, setPesan] = createSignal(null)
  const ustadz = () => saya().peran.includes('ustadz')
  const muat = async () => {
    try {
      const d = await api(`/api/pekan${pekan() ? `?pekan=${pekan()}` : ''}`)
      setPapan(d); setPekan(d.pekan)
      setPilihan(Object.fromEntries(d.peserta.filter((x) => x.halaman_id).map((x) => [x.orang_id, x.halaman_id])))
      const kitab = await api('/api/matn/kitab')
      setHalaman(kitab.flatMap((k) => k.halaman.filter((h) => h.status === 'siap').map((h) => ({ id: h.id, label: `${k.judul} · ${h.label}` }))))
    } catch (e) { setPesan({ ok: false, teks: e.message }) }
  }
  onSettled(() => { muat() })
  const geser = (n) => { setPekan(tambahHari(pekan(), 7 * n)); muat() }
  async function simpan() {
    const baris = Object.entries(pilihan()).filter(([, h]) => h).map(([orang_id, halaman_id]) => ({ orang_id, halaman_id }))
    try { await api('/api/penugasan', { method: 'PUT', body: { pekan: pekan(), penugasan: baris } }); setPesan({ ok: true, teks: t('Tersimpan. Peserta akan mendapat pengingat.') }); await muat() } catch (e) { setPesan({ ok: false, teks: e.message }) }
  }
  const samakan = (h) => setPilihan({ ...pilihan(), ...Object.fromEntries((papan()?.peserta ?? []).filter((x) => ['belum-ditugaskan', 'belum-setor'].includes(x.status)).map((x) => [x.orang_id, h])) })
  return (
    <div class="space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-lg font-bold">{t('Penugasan pekan')}</h2>
        <div class="join"><button class="btn btn-sm join-item" onClick={() => geser(-1)}>‹</button><span class="btn btn-sm join-item no-animation">{t('Kamis {tanggal}', { tanggal: pekan() })}</span><button class="btn btn-sm join-item" onClick={() => geser(1)}>›</button></div>
      </div>
      <Show when={pesan()}>{(p) => <div role="alert" class={`alert ${p().ok ? 'alert-success' : 'alert-error'} text-sm`}>{p().teks}</div>}</Show>
      <Show when={ustadz() && halaman().length}>
        <label class="flex items-center gap-2 text-sm">{t('Semua peserta ke')}
          <select class="select select-sm" onChange={(e) => e.currentTarget.value && samakan(e.currentTarget.value)}><option value="">{t('pilih halaman…')}</option><For each={halaman()}>{(h) => <option value={h.id}>{h.label}</option>}</For></select>
        </label>
      </Show>
      <Show when={papan()} fallback={<span class="loading loading-dots" />}>{(d) => (
        <For each={d().peserta}>{(x) => (
          <div class="card bg-base-200"><div class="card-body gap-1 p-3 text-sm">
            <div class="flex items-center justify-between"><b>{x.nama}</b><span class={`badge ${x.status === 'belum-ditugaskan' ? 'badge-ghost' : x.status === 'belum-setor' ? 'badge-warning' : 'badge-success'}`}>{LABEL[x.status]}{x.telat ? t(' · telat') : ''}</span></div>
            <Show when={ustadz()} fallback={<p>{x.halaman ? `${x.kitab} · ${x.halaman}` : '—'}</p>}>
              <select class="select select-sm w-full" disabled={['sudah-setor', 'sedang-dikoreksi', 'sudah-dikoreksi', 'sudah-dibuka'].includes(x.status)} value={pilihan()[x.orang_id] ?? ''} onChange={(e) => setPilihan({ ...pilihan(), [x.orang_id]: e.currentTarget.value })}>
                <option value="">{t('— tanpa halaman —')}</option>
                <For each={halaman()}>{(h) => <option value={h.id}>{h.label}</option>}</For>
              </select>
            </Show>
            <Show when={x.batas}><p class="opacity-70">{t('Batas: {waktu}', { waktu: tampilLokal(x.batas, x.zona) })} ({x.zona})</p></Show>
          </div></div>
        )}</For>
      )}</Show>
      <Show when={ustadz()}><button class="btn btn-primary" onClick={simpan}>{t('Simpan penugasan')}</button></Show>
      <Show when={!halaman().length && ustadz()}><p class="text-sm opacity-70">{t('Belum ada halaman berstatus siap. Admin menyiapkannya di Matn.')}</p></Show>
    </div>
  )
}
