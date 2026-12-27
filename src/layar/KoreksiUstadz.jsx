import { createSignal, For, onSettled, Show } from 'solid-js'
import { api } from '../api.js'
import { Butir } from '../komponen/Arab.jsx'
import { KATEGORI_LABEL } from '../komponen/Kartu.jsx'
import PemutarKoreksi from '../komponen/PemutarKoreksi.jsx'
import Perekam from '../komponen/Perekam.jsx'
import { t, tj } from '../bahasa/index.js'

/** Layar terpenting: pemutar menempel di atas, teks halaman di bawah; ketuk kata yang salah = satu kartu. */
export default function KoreksiUstadz(props) {
  const [d, setD] = createSignal(null)
  const [aktif, setAktif] = createSignal(null) // id kartu yang sedang dibuka
  const [gabung, setGabung] = createSignal(false)
  const [pesan, setPesan] = createSignal(null)
  const [kirimOk, setKirimOk] = createSignal(false)
  let kendali = null
  const tanda = () => new Set((d()?.kartu ?? []).flatMap((c) => c.kata_ids))
  const tandaMurid = (k) => { const c = d()?.cek; return c?.meleset.includes(k.id) ? 'kata-murid-meleset' : c?.ragu.includes(k.id) ? 'kata-murid-ragu' : '' }
  const kartuAktif = () => d()?.kartu.find((c) => c.id === aktif())
  const muat = async () => { try { setD(await api(`/api/koreksi/${props.id}`)) } catch (e) { setPesan(e.message) } }
  onSettled(() => {
    muat()
    const ulang = setInterval(() => { if (document.visibilityState === 'visible') api(`/api/koreksi/${props.id}/aktif`, { method: 'POST', body: { detik: 15 } }).catch(() => {}) }, 15000)
    return () => clearInterval(ulang)
  })
  const ganti = (kartu) => setD({ ...d(), kartu: d().kartu.some((c) => c.id === kartu.id) ? d().kartu.map((c) => (c.id === kartu.id ? { ...c, ...kartu, rekaman_bagian: c.rekaman_bagian } : c)) : [...d().kartu, kartu] })
  async function ketuk(kata) {
    setPesan(null)
    try {
      if (gabung() && aktif()) { ganti(await api(`/api/kartu/${aktif()}/kata`, { method: 'POST', body: { kata_id: kata.id } })); return }
      // Satu ketukan = satu kartu; pemutaran tidak berhenti.
      const r = await api(`/api/koreksi/${props.id}/kartu`, { method: 'POST', body: { kata_id: kata.id, waktu_ms: kendali?.waktuMs() ?? 0 } })
      ganti({ ...r.kartu, rekaman_bagian: d().rekaman.bagian.map((b) => b.durasiMs) })
      setAktif(r.kartu.id)
    } catch (e) { setPesan(e.message) }
  }
  const ubah = async (id, sebagian) => { try { ganti(await api(`/api/kartu/${id}`, { method: 'PATCH', body: sebagian })) } catch (e) { setPesan(e.message) } }
  async function batalkan(id) { try { await api(`/api/kartu/${id}`, { method: 'DELETE' }); setD({ ...d(), kartu: d().kartu.filter((c) => c.id !== id) }); setAktif(null); setGabung(false) } catch (e) { setPesan(e.message) } }
  async function lepas(id, kataId) { try { const r = await api(`/api/kartu/${id}/kata/${kataId}`, { method: 'DELETE' }); if (r.dihapus) { setD({ ...d(), kartu: d().kartu.filter((c) => c.id !== id) }); setAktif(null) } else ganti(r) } catch (e) { setPesan(e.message) } }
  async function kirimKoreksi() { try { await api(`/api/koreksi/${props.id}/kirim`, { method: 'POST' }); setKirimOk(true); await muat() } catch (e) { setPesan(e.message) } }
  const simpanCatatan = (teks) => api(`/api/koreksi/${props.id}`, { method: 'PUT', body: { catatan_teks: teks } }).catch((e) => setPesan(e.message))
  const kataTeks = (id) => d().butir.flatMap((b) => b.bagian.flatMap((g) => g.kata)).find((k) => k.id === id)?.gundul

  return (
    <div class="space-y-2 pb-[60vh]">
      <Show when={pesan()}><div role="alert" class="alert alert-error text-sm">{pesan()}</div></Show>
      <Show when={d()} fallback={<span class="loading loading-dots" />}>{(k) => (
        <>
          <div class="flex items-center justify-between text-sm"><b>{k().peserta.nama} · {k().halaman.label}</b><span class={`badge ${k().status === 'terkirim' ? 'badge-success' : 'badge-warning'}`}>{k().status === 'terkirim' ? t('terkirim') : t('draf')}</span></div>
          <Show when={k().rekaman.ada} fallback={<div role="alert" class="alert alert-warning text-sm">{t('Rekaman sudah dihapus karena masa simpan habis.')}</div>}>
            <PemutarKoreksi rekamanId={k().rekaman.id} bagian={k().rekaman.bagian} kendali={(x) => { kendali = x }} />
          </Show>
          <p class="text-xs opacity-70">{t('Ketuk kata yang salah; kartu langsung dibuat dan bacaan tidak berhenti. Ketuk kata bertanda untuk membuka kartunya.')}</p>
          <Show when={k().cek?.sesudah_harakat}><p class="text-sm font-semibold text-warning">{t('Rekaman ini dikirim setelah murid melihat harakat halaman ini.')}</p></Show>
          <Show when={k().cek?.meleset.length || k().cek?.ragu.length}>
            <p class="text-xs opacity-70" data-uji="tanda-murid">{tj('Garis titik dari murid: {merah} sudah sadar meleset ({meleset}), {biru} ragu saat membaca ({ragu}).', { merah: <span class="kata-murid-meleset">{t('merah')}</span>, meleset: k().cek.meleset.length, biru: <span class="kata-murid-ragu">{t('biru')}</span>, ragu: k().cek.ragu.length })}</p>
          </Show>
          <div>
            <For each={k().butir}>{(b) => <Butir butir={b} lapis="gundul" tanda={tanda()} kelas={tandaMurid} aktif={kartuAktif()?.kata_ids?.[0]} onKata={ketuk} />}</For>
          </div>
        </>
      )}</Show>

      <div class="fixed inset-x-0 bottom-0 z-10 pb-[max(.5rem,env(safe-area-inset-bottom))] max-h-[45vh] overflow-y-auto border-t border-base-300 bg-base-100 p-2">
        <div class="mx-auto max-w-xl space-y-2">
          <Show when={kartuAktif()} fallback={
            <details>
              <summary class="cursor-pointer text-sm font-semibold">{t('Catatan umum untuk seluruh setoran ({n} kartu)', { n: d()?.kartu.length ?? 0 })}</summary>
              <div class="space-y-2 pt-2">
                <textarea class="textarea textarea-sm w-full" rows="2" placeholder={t('Kebiasaan, pujian, saran…')} value={d()?.catatan_teks ?? ''} onChange={(e) => simpanCatatan(e.currentTarget.value)} />
                <Perekam tujuan={`catatan:${props.id}`} jenis="catatan" ringkas setelahUnggah={async (id) => { await api(`/api/koreksi/${props.id}`, { method: 'PUT', body: { catatan_rekaman_id: id } }); await muat() }} />
                <Show when={d()?.catatan_rekaman_id}><p class="text-xs text-success">{t('Catatan suara tersimpan.')}</p></Show>
              </div>
            </details>
          }>{(c) => (
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <span class="arab text-lg" lang="ar">{c().kata_ids.map(kataTeks).join(' ')}</span>
                <button class="btn btn-ghost btn-xs" onClick={() => { setAktif(null); setGabung(false) }}>{t('Tutup')}</button>
              </div>
              <div class="flex flex-wrap gap-1">
                <For each={Object.entries(KATEGORI_LABEL)}>{([kode, label]) => (
                  <button class={`btn btn-xs ${c().kategori === kode ? 'btn-primary' : ''}`} onClick={() => ubah(c().id, { kategori: c().kategori === kode ? null : kode })}>{label}</button>
                )}</For>
              </div>
              <Show when={c().bentuk_status !== 'lengkap'}><p class="text-xs text-warning">{t('Bentuk benar belum ada (kata tanpa harakat). Peserta menyusunnya setelah mendengar penjelasanmu; kamu menyetujuinya.')}</p></Show>
              <Show when={c().bentuk_status === 'lengkap'}><p class="arab text-center">{c().bentuk.join(' ')}</p></Show>
              <div class="flex flex-wrap items-center gap-2">
                <button class={`btn btn-xs ${gabung() ? 'btn-active' : ''}`} onClick={() => setGabung(!gabung())}>{gabung() ? t('Selesai menggabung') : t('+ Gabung kata')}</button>
                <Show when={c().kata_ids.length > 1}><For each={c().kata_ids}>{(id) => <button class="btn btn-xs btn-outline arab !text-base" onClick={() => lepas(c().id, id)}>✕ {kataTeks(id)}</button>}</For></Show>
                <button class="btn btn-xs btn-error btn-outline ms-auto" onClick={() => batalkan(c().id)}>{t('Batalkan kartu')}</button>
              </div>
              <textarea class="textarea textarea-sm w-full" rows="1" placeholder={t("Catatan singkat (mis. mubtada' mu'akhkhar)")} value={c().teks ?? ''} onChange={(e) => ubah(c().id, { teks: e.currentTarget.value })} />
              <input class="input input-sm arab w-full" placeholder={t('Yang dibaca peserta (opsional)')} value={c().dibaca ?? ''} onChange={(e) => ubah(c().id, { dibaca: e.currentTarget.value })} />
              <div onClick={() => kendali?.jeda()}>
                <Perekam tujuan={`penjelasan:${c().id}`} jenis="penjelasan" ringkas setelahUnggah={async (id) => { await ubah(c().id, { suara_id: id }) }} />
              </div>
              <Show when={c().suara_id}><p class="text-xs text-success">{t('Penjelasan suara tersimpan di kartu.')}</p></Show>
            </div>
          )}</Show>
          <button class="btn btn-primary w-full" onClick={kirimKoreksi} data-uji="kirim-koreksi">{d()?.status === 'terkirim' ? t('Koreksi terkirim ✓ (perubahan langsung terlihat peserta)') : d()?.kartu.length ? t('Kirim koreksi') : t('Kirim koreksi (tanpa kartu)')}</button>
          <Show when={kirimOk()}><p class="text-success text-xs">{t('Terkirim. Peserta mendapat pemberitahuan.')}</p></Show>
        </div>
      </div>
    </div>
  )
}
