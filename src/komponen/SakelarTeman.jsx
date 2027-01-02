// Dua sakelar Teman di Akun.
import { createSignal, onSettled, Show } from 'solid-js'
import { t } from '../bahasa/index.js'
import { teman, ubahTeman } from '../lib/temanData.js'

export default function SakelarTeman() {
  const [galat, setGalat] = createSignal(null)
  const coba = async (f) => { setGalat(null); try { await f() } catch (e) { setGalat(e.message) } }
  onSettled(() => { coba(() => ubahTeman()) })
  const Sakelar = (props) => (
    <label class="flex cursor-pointer items-center gap-3 py-2">
      <span class="min-w-0 flex-1"><b class="block">{props.judul}</b><span class="text-sm opacity-70">{props.ket}</span></span>
      <input type="checkbox" role="switch" class="toggle toggle-primary" checked={teman().profil[props.k]} data-sakelar={props.k}
        onChange={(e) => { const el = e.currentTarget; coba(() => ubahTeman('/saya', { method: 'PUT', body: { [props.k]: el.checked } })).then(() => { el.checked = teman().profil[props.k] }) }} />
    </label>
  )
  return (
    <div class="card bg-base-100" data-sakelar-teman><div class="card-body gap-0 p-4">
      <h2 class="text-xl text-primary">{t('Teman')}</h2>
      <Show when={galat()}><p class="alert alert-error text-sm" role="alert">{galat()}</p></Show>
      <Show when={teman()}>
        <Sakelar k="cari" judul={t('Orang lain bisa menemukanku')} ket={t('Yang terlihat hanya nama depanku.')} />
        <Sakelar k="hari" judul={t('Perlihatkan hari belajarku')} ket={t('Hanya yang saling mengikuti denganku yang melihat.')} />
      </Show>
    </div></div>
  )
}
