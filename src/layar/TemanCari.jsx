// Cari teman (/teman/jelajah): nyalakan sekali, lalu ikuti dengan satu ketukan. Orang asing hanya terlihat nama depannya.
import { createSignal, For, onSettled, Show } from 'solid-js'
import { api } from '../api.js'
import { t } from '../bahasa/index.js'
import { teman, ubahTeman } from '../lib/temanData.js'

export default function TemanCari() {
  const [kata, setKata] = createSignal('')
  const [orang, setOrang] = createSignal(null)
  const [jk, setJk] = createSignal(null)
  const [dewasa, setDewasa] = createSignal(false)
  const [lain, setLain] = createSignal(null)
  const [galat, setGalat] = createSignal(null)
  let urut = 0, jeda
  const coba = async (f) => { setGalat(null); try { await f() } catch (e) { setGalat(e.message) } }
  const muat = (q) => coba(async () => {
    const n = ++urut
    const r = await api(`/api/teman/jelajah?q=${encodeURIComponent(q)}`)
    if (n === urut) setOrang(r.orang)
  })
  onSettled(() => {
    coba(async () => { await ubahTeman(); if (teman()?.profil.jelajah) await muat('') })
    return () => clearTimeout(jeda)
  })
  const ketik = (v) => { setKata(v); clearTimeout(jeda); jeda = setTimeout(() => muat(v), 300) }
  const nyalakan = () => coba(async () => {
    await ubahTeman('/jelajah', { method: 'PUT', body: { jk: teman().profil.jk ?? jk(), dewasa: dewasa() } })
    await muat('')
  })
  const ubah = (path, init) => coba(async () => { await ubahTeman(path, init); await muat(kata()) })

  return (
    <div class="space-y-3">
      <Show when={galat()}><p class="alert alert-error text-sm" role="alert">{galat()}</p></Show>
      <Show when={teman()} fallback={<Show when={!galat()}><div class="p-8 text-center"><span class="loading loading-dots" /></div></Show>}>
        <Show when={teman().profil.jelajah} fallback={
          <div class="card bg-base-100" data-nyalakan><div class="card-body gap-4 p-5">
            <h2 class="text-2xl text-primary">{t('Kenalan dengan teman belajar baru')}</h2>
            <p>{t('Nyalakan untuk melihat orang lain. Mereka juga bisa menemukan dan mengikutimu.')}</p>
            <ul class="space-y-2 text-sm">
              <li>• {t('Ikhwan hanya melihat ikhwan, akhwat hanya melihat akhwat.')}</li>
              <li>• {t('Yang terlihat hanya nama depanmu.')}</li>
              <li>• {t('Hari belajar baru terlihat setelah kalian saling mengikuti.')}</li>
              <li>• {t('Surat berisi kalimat siap pakai atau tulisan temanmu sendiri. Siapa pun bisa kamu blokir atau laporkan.')}</li>
            </ul>
            <Show when={!teman().profil.jk}>
              <div class="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t('Kamu ikhwan atau akhwat?')}>
                <For each={[['l', t('Ikhwan')], ['p', t('Akhwat')]]}>{([k, nama]) => (
                  <button type="button" role="radio" aria-checked={String(jk() === k)} class={`pilihan rounded-box p-3 font-bold ${jk() === k ? 'pilihan-aktif' : ''}`} onClick={() => setJk(k)}>{nama}</button>
                )}</For>
              </div>
            </Show>
            <label class="flex items-center gap-3 font-bold"><input type="checkbox" class="checkbox" checked={dewasa()} onChange={(e) => setDewasa(e.currentTarget.checked)} />{t('Umurku 18 tahun atau lebih')}</label>
            <button class="btn btn-primary w-full" disabled={!dewasa() || !(jk() || teman().profil.jk)} onClick={nyalakan}>{t('Nyalakan Cari teman')}</button>
          </div></div>
        }>
          <input type="search" class="input w-full rounded-full bg-base-100" placeholder={t('Cari nama depan')} aria-label={t('Cari nama depan')} value={kata()} onInput={(e) => ketik(e.currentTarget.value)} />
          <Show when={orang()} fallback={<div class="p-4 text-center"><span class="loading loading-dots" /></div>}>
            <Show when={orang().length} fallback={<p class="p-4 text-center opacity-70">{kata() ? t('Tidak ada nama itu.') : t('Belum ada orang lain di sini. Undang temanmu lewat tautan lingkaran.')}</p>}>
              <ul class="space-y-2">
                <For each={orang()}>{(x) => (
                  <li class="card bg-base-100" data-calon={x.id}><div class="card-body gap-2 p-3">
                    <div class="flex items-center gap-3">
                      <span class="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-lg font-black" aria-hidden="true">{x.nama[0]}</span>
                      <div class="min-w-0 flex-1"><b class="block truncate">{x.nama}</b>
                        <span class="text-sm opacity-70">{x.mengikuti ? (x.diikuti ? t('Saling mengikuti') : t('Mengikutimu')) : x.lewat ? t('Teman {nama}', { nama: x.lewat }) : ''}</span></div>
                      <button class={`btn btn-sm ${x.diikuti ? '' : 'btn-primary'}`} aria-pressed={String(x.diikuti)} onClick={() => ubah(`/ikuti/${x.id}`, { method: x.diikuti ? 'DELETE' : 'PUT' })}>{x.diikuti ? t('Diikuti ✓') : x.mengikuti ? t('Ikuti balik') : t('Ikuti')}</button>
                      <button type="button" class="btn btn-ghost btn-circle btn-sm" aria-label={t('Pilihan untuk {nama}', { nama: x.nama })} aria-expanded={String(lain() === x.id)} onClick={() => setLain(lain() === x.id ? null : x.id)}>⋯</button>
                    </div>
                    <Show when={lain() === x.id}>
                      <div class="flex justify-end gap-2">
                        <button class="btn btn-ghost btn-sm" onClick={() => ubah(`/blokir/${x.id}`, { method: 'PUT', body: { lapor: false } })}>{t('Blokir')}</button>
                        <button class="btn btn-ghost btn-sm" onClick={() => ubah(`/blokir/${x.id}`, { method: 'PUT', body: { lapor: true } })}>{t('Blokir dan laporkan')}</button>
                      </div>
                    </Show>
                  </div></li>
                )}</For>
              </ul>
            </Show>
          </Show>
          <button class="btn btn-ghost btn-sm w-full" onClick={() => coba(async () => { await ubahTeman('/saya', { method: 'PUT', body: { jelajah: false } }); setOrang(null) })}>{t('Berhenti tampil di Cari teman')}</button>
        </Show>
      </Show>
    </div>
  )
}
