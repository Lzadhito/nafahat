import { createSignal, For, onSettled, Show } from 'solid-js'
import { api } from '../api.js'
import { mainkanSuara } from '../lib/audio.js'
import { jumlahTertunda, kirimTertunda, tambahJawaban } from '../lib/antreanLatihan.js'
import { KATEGORI_LABEL } from '../komponen/Kartu.jsx'
import { pergi } from '../rute.js'
import { t } from '../bahasa/index.js'

/** Sesi latihan harian: baca konteks, ingat bentuk benar, buka jawaban, nilai diri. */
export default function Latihan() {
  const [kartu, setKartu] = createSignal(null)
  const [no, setNo] = createSignal(0)
  const [buka, setBuka] = createSignal(false)
  const [bebas, setBebas] = createSignal(false)
  const [tertunda, setTertunda] = createSignal(jumlahTertunda())
  const [galat, setGalat] = createSignal(null)
  const [main, setMain] = createSignal(false)
  let berhenti = null
  const segarkan = () => setTertunda(jumlahTertunda())
  async function muat(mode) {
    setGalat(null); setNo(0); setBuka(false); setBebas(mode === 'bebas')
    try { await kirimTertunda(); segarkan(); setKartu((await api(mode === 'bebas' ? '/api/latihan/bebas' : '/api/latihan/sesi')).kartu) } catch (e) { setGalat(e.message) }
  }
  onSettled(() => {
    muat('sesi')
    const online = () => kirimTertunda().then(segarkan)
    window.addEventListener('online', online)
    return () => window.removeEventListener('online', online)
  })
  const k = () => kartu()?.[no()]
  async function jawab(hasil) {
    if (!bebas()) { tambahJawaban(k().id, hasil); segarkan(); kirimTertunda().then(segarkan) }
    berhenti?.(); setMain(false)
    setBuka(false); setNo(no() + 1)
  }
  async function putar() {
    if (main()) { berhenti?.(); setMain(false); return }
    try { setMain(true); berhenti = await mainkanSuara(k().suara_id) } catch (e) { setMain(false); setGalat(e.message) }
  }
  return (
    <div class="space-y-3">
      <Show when={tertunda() > 0}><p class="text-xs opacity-70">{t('{n} jawaban menunggu jaringan; akan terkirim otomatis.', { n: tertunda() })}</p></Show>
      <Show when={galat()}><div role="alert" class="alert alert-error text-sm">{galat()}</div></Show>
      <Show when={kartu()} fallback={<span class="loading loading-dots" />}>{(daftar) => (
        <Show when={k()} fallback={
          <div class="card bg-base-200"><div class="card-body gap-2 p-4">
            <h3 class="font-bold">{daftar().length ? t('Latihan selesai. Barakallahu fiik.') : t('Belum ada kartu untuk dilatih hari ini.')}</h3>
            <p class="text-sm">{bebas() ? t('Ulangan bebas tidak mengubah jadwalmu.') : t('Jadwal ulang sudah diatur sesuai jawabanmu.')}</p>
            <div class="flex gap-2"><button class="btn btn-sm" onClick={() => muat('bebas')}>{t('Ulangan bebas')}</button><button class="btn btn-sm btn-ghost" onClick={() => pergi('/')}>{t('Selesai')}</button></div>
          </div></div>
        }>
          <div class="space-y-2">
            <progress class="progress progress-primary w-full" value={no()} max={daftar().length} />
            <p class="text-xs opacity-70">{t('Kartu {no} dari {total}', { no: no() + 1, total: daftar().length })}{bebas() ? t(' · ulangan bebas') : ''}</p>
            <div class="card bg-base-100"><div class="card-body gap-2 p-3">
              <p class="arab text-center text-[0.9em]" lang="ar">
                <For each={k().konteks.gundul}>{(g, i) => <span class={k().konteks.idx.includes(i()) ? 'font-bold text-primary underline' : 'opacity-80'}>{g}{' '}</span>}</For>
              </p>
              <Show when={!buka()} fallback={
                <div class="space-y-2">
                  <p class="arab text-center font-bold" lang="ar">{k().bentuk.map((b) => b ?? '…').join(' ')}</p>
                  <div class="flex flex-wrap gap-2 text-xs">
                    <Show when={k().kategori}><span class="badge badge-sm">{KATEGORI_LABEL[k().kategori]}</span></Show>
                    <Show when={k().rujukan}><span>{t('Rujukan: {rujukan}', { rujukan: k().rujukan })}</span></Show>
                  </div>
                  <Show when={k().teks}><p class="text-sm">{k().teks}</p></Show>
                  <Show when={k().suara_id}><button class={`btn btn-sm ${main() ? 'btn-active' : ''}`} onClick={putar}>{t('▶ Penjelasan ustadz')}</button></Show>
                  <div class="grid grid-cols-2 gap-2 pt-1">
                    <button class="btn btn-success" onClick={() => jawab('ingat')}>{t('Ingat')}</button>
                    <button class="btn btn-warning" onClick={() => jawab('lupa')}>{t('Lupa')}</button>
                  </div>
                </div>
              }>
                <p class="text-center text-sm">{t('Bacakan bentuk yang benar untuk kata bergaris, lalu buka jawaban.')}</p>
                <button class="btn btn-primary" onClick={() => setBuka(true)}>{t('Buka jawaban')}</button>
              </Show>
            </div></div>
          </div>
        </Show>
      )}</Show>
    </div>
  )
}
