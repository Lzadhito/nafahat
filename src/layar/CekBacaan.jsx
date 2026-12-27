import { createSignal, For, onSettled, Show } from 'solid-js'
import { api } from '../api.js'
import { Butir } from '../komponen/Arab.jsx'
import PemutarKoreksi from '../komponen/PemutarKoreksi.jsx'
import { antreTanda } from '../lib/tanda.js'
import { pergi } from '../rute.js'
import { t } from '../bahasa/index.js'

/** Sesudah setoran terkirim: murid mendengar rekamannya, melihat harakat, dan mengetuk kata yang meleset. */
export default function CekBacaan(props) {
  const [d, setD] = createSignal(null)
  const [butir, setButir] = createSignal([])
  const [galat, setGalat] = createSignal(null)
  let tersimpan = Promise.resolve()
  const muat = async () => {
    try {
      const c = await api(`/api/penugasan/${props.id}/cek/buka`, { method: 'POST' })
      const h = await api(`/api/matn/halaman/${c.halaman_id}`)
      setButir(h.butir.map((b) => ({ ...b, bagian: b.bagian.map((g) => ({ ...g, kata: g.kata.map((k) => ({ id: k.id, gundul: k.gundul, berharakat: c.harakat[k.id] ?? null })) })) })))
      setD(c)
    } catch (e) { setGalat(e.message) }
  }
  onSettled(() => { muat() })
  const simpan = antreTanda((ids) => api(`/api/penugasan/${props.id}/cek/meleset`, { method: 'PUT', body: { kata_ids: ids } }), (e) => { setGalat(e.message); muat() })
  function ketuk(k) {
    const meleset = d().meleset.includes(k.id) ? d().meleset.filter((id) => id !== k.id) : [...d().meleset, k.id]
    setD({ ...d(), meleset })
    tersimpan = simpan(meleset)
  }
  const kelas = (k) => `${d().meleset.includes(k.id) ? 'kata-meleset' : d().ragu.includes(k.id) ? 'kata-ragu' : ''} ${k.berharakat ? '' : 'kata-pudar'}`
  async function selesai() {
    setGalat(null)
    try { await tersimpan; if (galat()) return; await api(`/api/penugasan/${props.id}/cek/selesai`, { method: 'POST' }); pergi('/') } catch (e) { setGalat(e.message) }
  }
  return (
    <div class="space-y-3 pb-32">
      <Show when={galat()}><div role="alert" class="alert alert-error text-sm">{galat()}</div></Show>
      <Show when={d()} fallback={<Show when={!galat()}><span class="loading loading-dots" /></Show>}>{(c) => (
        <>
          <Show when={c().rekaman.ada} fallback={<div role="alert" class="alert alert-warning text-sm">{t('Rekaman sudah dihapus karena masa simpan habis.')}</div>}>
            <PemutarKoreksi rekamanId={c().rekaman.id} bagian={c().rekaman.bagian} />
          </Show>
          <p class="text-sm">{c().terkunci ? t('Koreksi ustadz sudah terkirim, jadi tanda di sini tidak bisa diubah lagi.') : t('Dengarkan rekamanmu, lalu ketuk kata yang ternyata meleset.')} {t('Kata yang pudar belum punya harakat; tunggu koreksi ustadz.')}</p>
          <div>
            <For each={butir()}>{(b) => <Butir butir={b} lapis="berharakat" kelas={kelas} onKata={c().terkunci ? undefined : ketuk} />}</For>
          </div>
          <Show when={!c().terkunci}>
            <div class="fixed inset-x-0 bottom-0 z-10 border-t border-base-300 bg-base-100 p-2 pb-[max(.5rem,env(safe-area-inset-bottom))]">
              <button class="btn btn-primary mx-auto flex w-full max-w-xl" onClick={selesai} data-uji="selesai-cek">{c().meleset.length ? t('Selesai · {n} kata meleset', { n: c().meleset.length }) : t('Selesai · tidak ada yang meleset')}</button>
            </div>
          </Show>
        </>
      )}</Show>
    </div>
  )
}
