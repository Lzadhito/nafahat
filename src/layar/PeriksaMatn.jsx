import { createSignal, For, onSettled, Show } from 'solid-js'
import { api, saya } from '../api.js'
import { labelLetak } from '../lib/matn/letak.js'
import { t, tj } from '../bahasa/index.js'

const LABEL = { 'cocok': t('cocok'), 'cocok-longgar': t('usulan'), 'tidak-cocok': t('tidak cocok'), 'kosong-bukan-ayat': t('bukan ayat'), 'kosong-rujukan': t('rujukan bermasalah') }
const KELAS = { 'cocok': '', 'cocok-longgar': 'kata-usulan', 'tidak-cocok': 'kata-masalah', 'kosong-bukan-ayat': 'kata-kosong', 'kosong-rujukan': 'kata-masalah' }

/** Layar pemeriksaan: kedua lapis berdampingan, kata bermasalah atau kosong ditandai. */
export default function PeriksaMatn(props) {
  const [h, setH] = createSignal(null)
  const [pesan, setPesan] = createSignal(null)
  const [saring, setSaring] = createSignal('masalah')
  const [isian, setIsian] = createSignal({})
  const [rujukan, setRujukan] = createSignal({})
  const admin = () => saya().peran.includes('admin')
  const ustadz = () => saya().peran.includes('ustadz')
  const muat = async () => { try { setH(await api(`/api/matn/halaman/${props.id}`)) } catch (e) { setPesan(e.message) } }
  onSettled(() => { muat() })
  const jalankan = async (fn) => { setPesan(null); try { await fn(); await muat() } catch (e) { setPesan(e.message) } }
  const tampil = (k) => saring() === 'semua' || (saring() === 'masalah' ? !(k.status === 'cocok' && k.berharakat) || (k.berharakat && !k.disetujui) : k.berharakat === null)
  return (
    <div class="space-y-3">
      <Show when={pesan()}><div role="alert" class="alert alert-error text-sm">{pesan()}</div></Show>
      <Show when={h()} fallback={<span class="loading loading-dots" />}>{(d) => (
        <>
          <div class="flex items-center justify-between"><h2 class="text-lg font-bold">{d().kitab.judul} · {d().label}</h2><span class={`badge ${d().status === 'siap' ? 'badge-success' : 'badge-warning'}`}>{d().status}</span></div>
          <div class="stats stats-vertical sm:stats-horizontal w-full bg-base-200 text-center text-sm">
            <div class="stat p-2"><div class="stat-title">{t('Terisi')}</div><div class="stat-value text-xl">{d().ringkas.terisi}</div></div>
            <div class="stat p-2"><div class="stat-title">{t('Usulan')}</div><div class="stat-value text-xl">{d().ringkas.usulan}</div></div>
            <div class="stat p-2"><div class="stat-title">{t('Bermasalah')}</div><div class="stat-value text-xl">{d().ringkas.tidakCocok}</div></div>
            <div class="stat p-2"><div class="stat-title">{t('Kosong')}</div><div class="stat-value text-xl">{d().ringkas.kosong}</div></div>
            <div class="stat p-2"><div class="stat-title">{t('Menunggu ustadz')}</div><div class="stat-value text-xl">{d().ringkas.menunggu}</div></div>
          </div>
          <div class="join">
            <button class={`btn btn-sm join-item ${saring() === 'masalah' ? 'btn-active' : ''}`} onClick={() => setSaring('masalah')}>{t('Perlu diperiksa')}</button>
            <button class={`btn btn-sm join-item ${saring() === 'kosong' ? 'btn-active' : ''}`} onClick={() => setSaring('kosong')}>{t('Kosong')}</button>
            <button class={`btn btn-sm join-item ${saring() === 'semua' ? 'btn-active' : ''}`} onClick={() => setSaring('semua')}>{t('Semua')}</button>
          </div>
          <Show when={admin()}>
            <div class="flex gap-2">
              <Show when={d().status === 'draf'} fallback={<button class="btn btn-sm" onClick={() => jalankan(() => api(`/api/matn/halaman/${d().id}/draf`, { method: 'POST' }))}>{t('Kembalikan ke draf')}</button>}>
                <button class="btn btn-sm btn-primary" onClick={() => jalankan(() => api(`/api/matn/halaman/${d().id}/siap`, { method: 'POST' }))}>{t('Tandai siap dipakai')}</button>
              </Show>
            </div>
          </Show>
          <For each={d().butir}>{(b) => (
            <div class="card bg-base-100"><div class="card-body gap-1 p-3">
              <b class="text-sm">{labelLetak(b.letak)}</b>
              <For each={b.bagian}>{(g) => (
                <div>
                  <Show when={g.jenis === 'kutipan'}>
                    <div class="flex flex-wrap items-center gap-2 text-xs">
                      <span>{tj('Kutipan {teks} → {rujukan}', { teks: g.rujukan_teks ?? t('(tanpa rujukan)'), rujukan: <b dir="ltr">{g.rujukan ?? '?'}</b> })}</span>
                      <Show when={g.galat}><span class="text-error">{g.galat}</span></Show>
                      <Show when={admin()}>
                        <input class="input input-xs w-28" placeholder={t('surah:ayat')} dir="ltr" value={rujukan()[`${b.butir}-${g.bagian}`] ?? ''} onInput={(e) => setRujukan({ ...rujukan(), [`${b.butir}-${g.bagian}`]: e.currentTarget.value })} />
                        <button class="btn btn-xs" disabled={!rujukan()[`${b.butir}-${g.bagian}`]} onClick={() => jalankan(() => api(`/api/matn/halaman/${d().id}/rujukan`, { method: 'PUT', body: { butir: b.butir, bagian: g.bagian, rujukan: rujukan()[`${b.butir}-${g.bagian}`] } }))}>{t('Pakai rujukan ini')}</button>
                      </Show>
                    </div>
                  </Show>
                  <Show when={g.jenis === 'kalimat'}><p class="text-xs opacity-60">{t('Kalimat penulis')}</p></Show>
                  <For each={g.kata.filter(tampil)}>{(k) => (
                    <div class="flex flex-wrap items-center gap-2 border-t border-base-200 py-1">
                      <span class="arab kata w-24 text-center">{k.gundul}</span>
                      <span class={`arab kata w-28 text-center ${k.berharakat ? '' : 'kata-kosong'}`}>{k.berharakat ?? '—'}</span>
                      <span class={`badge badge-sm ${KELAS[k.status]}`}>{LABEL[k.status]}{k.berharakat && k.asal !== 'mushaf' ? (k.disetujui ? t(' · disetujui') : t(' · menunggu ustadz')) : ''}</span>
                      <Show when={k.usulan || k.pembanding}><span class="arab text-base opacity-70" title={t('usulan/pembanding, tidak terisi otomatis')}>{k.usulan ?? k.pembanding}</span></Show>
                      <Show when={k.asal !== 'mushaf' && (admin() || ustadz())}>
                        <Show when={k.usulan}><button class="btn btn-xs" onClick={() => jalankan(() => api(`/api/matn/kata/${k.id}`, { method: 'PUT', body: { terima_usulan: true } }))}>{t('Terima usulan')}</button></Show>
                        <input class="input input-xs arab w-28" style={{ 'font-size': '1.25rem', 'line-height': '1.8' }} placeholder={t('harakat')} value={isian()[k.id] ?? ''} onInput={(e) => setIsian({ ...isian(), [k.id]: e.currentTarget.value })} />
                        <button class="btn btn-xs" disabled={!isian()[k.id]} onClick={() => jalankan(() => api(`/api/matn/kata/${k.id}`, { method: 'PUT', body: { berharakat: isian()[k.id] } }))}>{t('Isi')}</button>
                        <Show when={ustadz() && k.berharakat && !k.disetujui}><button class="btn btn-xs btn-success" onClick={() => jalankan(() => api(`/api/matn/kata/${k.id}/setujui`, { method: 'POST' }))}>{t('Setujui')}</button></Show>
                      </Show>
                    </div>
                  )}</For>
                </div>
              )}</For>
            </div></div>
          )}</For>
        </>
      )}</Show>
    </div>
  )
}
