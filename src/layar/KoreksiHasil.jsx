import { createSignal, For, onSettled, Show } from 'solid-js'
import { api } from '../api.js'
import { Butir } from '../komponen/Arab.jsx'
import Kartu from '../komponen/Kartu.jsx'
import { mainkanSuara } from '../lib/audio.js'
import { pergi } from '../rute.js'

/** Hasil koreksi untuk peserta: teks dengan kata bertanda, kartu, catatan umum. */
export default function KoreksiHasil(props) {
  const [d, setD] = createSignal(null)
  const [galat, setGalat] = createSignal(null)
  const [aktif, setAktif] = createSignal(null)
  const [catatanMain, setCatatanMain] = createSignal(false)
  let berhenti = null
  const muat = async () => { try { setD(await api(`/api/koreksi/${props.id}`)) } catch (e) { setGalat(e.status === 404 ? 'Koreksi ini tidak ditemukan.' : e.message) } }
  onSettled(() => { muat().then(() => api(`/api/koreksi/${props.id}/dibuka`, { method: 'POST' }).catch(() => {})) })
  const tanda = () => new Set((d()?.kartu ?? []).flatMap((c) => c.kata_ids))
  const bukaKartu = (kata) => { const c = d().kartu.find((x) => x.kata_ids.includes(kata.id)); if (c) { setAktif(c.id); document.getElementById(`kartu-${c.id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }) } }
  async function catatan() {
    if (catatanMain()) { berhenti?.(); setCatatanMain(false); return }
    try { berhenti = await mainkanSuara(d().catatan_rekaman_id); setCatatanMain(true) } catch (e) { setGalat(e.message) }
  }
  return (
    <div class="space-y-3">
      <button class="btn btn-ghost btn-sm" onClick={() => pergi('/buku')}>← Buku Koreksi</button>
      <Show when={galat()}><div role="alert" class="alert alert-error text-sm">{galat()}</div></Show>
      <Show when={d()} fallback={<Show when={!galat()}><span class="loading loading-dots" /></Show>}>{(k) => (
        <>
          <h2 class="text-lg font-bold">Koreksi {k().halaman.kitab} · {k().halaman.label}</h2>
          <Show when={k().catatan_teks || k().catatan_rekaman_id}>
            <div class="card bg-base-200"><div class="card-body gap-2 p-3 text-sm">
              <b>Catatan ustadz</b>
              <Show when={k().catatan_teks}><p>{k().catatan_teks}</p></Show>
              <Show when={k().catatan_rekaman_id}><button class="btn btn-sm self-start" onClick={catatan}>{catatanMain() ? '❚❚ Jeda' : '▶ Dengar catatan'}</button></Show>
            </div></div>
          </Show>
          <p class="text-sm">{k().kartu.length ? `${k().kartu.length} kata perlu dilatih. Ketuk kata bertanda untuk melihat kartunya.` : 'Tidak ada kata yang perlu dilatih. Alhamdulillah.'}</p>
          <div>
            <For each={k().butir}>{(b) => <Butir butir={b} lapis="gundul" tanda={tanda()} onKata={bukaKartu} />}</For>
          </div>
          <For each={k().kartu}>{(c) => (
            <div id={`kartu-${c.id}`} class={aktif() === c.id ? 'rounded-box ring-2 ring-primary' : ''}>
              <Kartu kartu={c} rekamanId={k().rekaman.id} peserta diPerbarui={muat} />
            </div>
          )}</For>
        </>
      )}</Show>
    </div>
  )
}
