import { createSignal, For, Show } from 'solid-js'
import { api } from '../api.js'
import { mainkanPotongan, mainkanSuara } from '../lib/audio.js'
import HarakatComposer from './Harakat.jsx'
import { labelLetak } from '../lib/matn/letak.js'
import { t } from '../bahasa/index.js'

export const KATEGORI_LABEL = { 'irab': "I'rab", 'sukun-berlebih': t('Sukun berlebihan'), 'sharaf-wazan': t('Sharaf: wazan'), 'sharaf-jenis': t('Sharaf: jenis kata'), 'makna': t('Makna/mufradat'), 'huruf': t('Huruf/partikel'), 'lain': t('Lain-lain') }

/** Satu kartu koreksi. Bagian yang tidak diisi ustadz tidak ditampilkan. */
export default function Kartu(props) {
  // props.kartu, props.rekamanId, props.peserta (bool: boleh menyusun bentuk benar), props.diPerbarui()
  const k = () => props.kartu
  const [main, setMain] = createSignal(null) // 'bacaan' | 'suara'
  const [berhenti, setBerhenti] = createSignal(null)
  const [galat, setGalat] = createSignal(null)
  const [susun, setSusun] = createSignal(false)
  async function putar(jenis, fn) {
    if (main() === jenis) { berhenti()?.(); setMain(null); return }
    setGalat(null)
    try { setMain(jenis); const h = await fn(); setBerhenti(() => h) } catch (e) { setMain(null); setGalat(e.message) }
  }
  const bentukGabung = () => k().bentuk.map((b) => b ?? '…').join(' ')
  async function kirimUsulan(bentuk) {
    try { await api(`/api/kartu/${k().id}/usulan`, { method: 'PUT', body: { bentuk } }); setSusun(false); props.diPerbarui?.() } catch (e) { setGalat(e.message) }
  }
  return (
    <div class="card bg-base-100"><div class="card-body gap-2 p-3">
      <div class="flex flex-wrap items-baseline justify-between gap-2 text-xs opacity-80">
        <span>{labelLetak(k().konteks.letak)}{k().nama_surah ? ` · ${k().nama_surah}: ${k().ayat}` : ''}</span>
        <Show when={k().kategori}><span class="badge badge-sm">{KATEGORI_LABEL[k().kategori]}</span></Show>
      </div>
      <Show when={k().bentuk_status === 'lengkap'} fallback={
        <div class="rounded-box bg-warning/20 p-2 text-sm">
          <b class="arab block text-center">{k().konteks.idx.map((i) => k().konteks.gundul[i]).join(' ')}</b>
          <Show when={k().bentuk_status === 'menunggu'} fallback={<p>{t('Bentuk benar belum ada. Dengarkan penjelasan ustadz, lalu susun bentuk yang benar.')}</p>}>
            <p>{t('Usulanmu menunggu persetujuan ustadz. Kartu ini masuk latihan setelah disetujui.')}</p>
            <Show when={k().usulan}><p class="arab text-center">{k().usulan.map((u) => u ?? '').join(' ')}</p></Show>
          </Show>
        </div>
      }>
        <p class="arab text-center font-bold" lang="ar">{bentukGabung()}</p>
      </Show>
      <p class="arab text-center text-[0.8em]" lang="ar">
        <For each={k().konteks.gundul}>{(g, i) => <span class={k().konteks.idx.includes(i()) ? 'font-bold text-primary' : 'opacity-80'}>{k().konteks.harakat[i()] ?? g}{' '}</span>}</For>
      </p>
      <div class="flex flex-wrap gap-2">
        <Show when={k().bacaan_ada && props.rekamanId}><button class={`btn btn-sm ${main() === 'bacaan' ? 'btn-active' : ''}`} onClick={() => putar('bacaan', () => mainkanPotongan(props.rekamanId, k().rekaman_bagian ?? props.bagian ?? [], k().waktu_ms, 12000))}>{t('▶ Bacaanmu')}</button></Show>
        <Show when={k().suara_id}><button class={`btn btn-sm ${main() === 'suara' ? 'btn-active' : ''}`} onClick={() => putar('suara', () => mainkanSuara(k().suara_id))}>{t('▶ Penjelasan ustadz')}</button></Show>
      </div>
      <Show when={k().dibaca}><p class="text-sm">{t('Yang kamu baca:')} <span class="arab" lang="ar">{k().dibaca}</span></p></Show>
      <Show when={k().teks}><p class="text-sm">{t('Catatan:')} {k().teks}</p></Show>
      <Show when={galat()}><p class="text-error text-xs">{galat()}</p></Show>
      <Show when={props.peserta && k().bentuk_status === 'belum'}>
        <Show when={susun()} fallback={<button class="btn btn-sm btn-primary self-start" onClick={() => setSusun(true)}>{t('Susun bentuk benar')}</button>}>
          <HarakatComposer gundul={k().konteks.idx.map((i) => k().konteks.gundul[i])} onSimpan={kirimUsulan} />
        </Show>
      </Show>
    </div></div>
  )
}
