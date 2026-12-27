import { createSignal, For, onSettled, Show } from 'solid-js'
import { api, saya } from '../api.js'
import { Butir } from '../komponen/Arab.jsx'
import Perekam from '../komponen/Perekam.jsx'
import { pergi } from '../rute.js'
import { antreTanda } from '../lib/tanda.js'
import { tampilLokal } from '../lib/waktu.js'
import { t, tj } from '../bahasa/index.js'

const LABEL_STATUS = { 'belum-setor': t('Belum setor'), 'sudah-setor': t('Sudah setor'), 'sedang-dikoreksi': t('Sedang dikoreksi'), 'sudah-dikoreksi': t('Sudah dikoreksi'), 'sudah-dibuka': t('Sudah dibuka') }

export default function Setor() {
  const [tugas, setTugas] = createSignal(null) // penugasan aktif
  const [halaman, setHalaman] = createSignal(null)
  const [cek, setCek] = createSignal(null) // tanda ragu dan status cek sendiri
  const [kosong, setKosong] = createSignal(false)
  const [galat, setGalat] = createSignal(null)
  const muat = async () => {
    try {
      const daftar = await api('/api/saya/penugasan')
      const pilih = daftar.find((x) => x.status === 'belum-setor') ?? daftar[0]
      if (!pilih) { setKosong(true); return }
      setTugas(pilih)
      const [c, h] = await Promise.all([api(`/api/penugasan/${pilih.id}/cek`), halaman()?.id === pilih.halaman_id ? halaman() : api(`/api/matn/halaman/${pilih.halaman_id}`)])
      setCek(c)
      setHalaman(h)
    } catch (e) { setGalat(e.message) }
  }
  onSettled(() => { muat() })
  const simpanRagu = antreTanda((ids) => api(`/api/penugasan/${tugas().id}/cek/ragu`, { method: 'PUT', body: { kata_ids: ids } }), (e) => { setGalat(e.message); muat() })
  const bolehRagu = () => bolehRekam() && cek() && !cek().dibuka
  function ketukRagu(k) {
    const ragu = cek().ragu.includes(k.id) ? cek().ragu.filter((id) => id !== k.id) : [...cek().ragu, k.id]
    setCek({ ...cek(), ragu })
    simpanRagu(ragu)
  }
  const bisaCek = () => tugas()?.status !== 'belum-setor' && cek()?.bisa_dicek
  const bolehRekam = () => ['belum-setor', 'sudah-setor'].includes(tugas()?.status)
  return (
    <div class="space-y-3 pb-56">
      <Show when={galat()}><div role="alert" class="alert alert-error text-sm">{galat()}</div></Show>
      <Show when={kosong()}><div class="card bg-base-200"><div class="card-body p-4 text-sm">{t('Belum ada halaman untukmu. Ustadz menetapkan halaman setiap Kamis; kamu akan mendapat pemberitahuan.')}</div></div></Show>
      <Show when={tugas()}>{(tg) => (
        <>
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-bold">{tg().kitab} · {tg().halaman}</h2>
            <span class={`badge ${tg().status === 'belum-setor' ? 'badge-warning' : 'badge-success'}`}>{LABEL_STATUS[tg().status]}{tg().telat ? t(' · telat') : ''}</span>
          </div>
          <p class="text-sm opacity-80">{tj('Batas setor: {batas}', { batas: <b>{tampilLokal(tg().batas, saya().zona)}</b> })}</p>
          <Show when={tg().status !== 'belum-setor'}><p class="text-sm">{t('Dikirim {waktu}.', { waktu: tampilLokal(tg().dikirim, saya().zona) })}{tg().status === 'sudah-setor' ? t(' Kamu masih bisa menggantinya sampai ustadz mulai mengoreksi.') : ''}</p></Show>
          <Show when={bisaCek()}>
            <div class="card bg-base-200"><div class="card-body gap-2 p-4 text-sm">
              <b>{cek().selesai ? t('Bacaanmu sudah kamu cek') : t('Cek bacaanmu sendiri')}</b>
              <Show when={!cek().dibuka}><p>{t('Harakat halaman ini bisa dibuka sekarang. Kalau masih ingin merekam ulang, lakukan dulu: rekaman sesudah harakat dibuka diberi tanda untuk ustadz.')}</p></Show>
              <button class="btn btn-primary w-full" onClick={() => pergi(`/cek/${tg().id}`)} data-uji="buka-cek">{cek().dibuka ? (cek().selesai ? t('Lihat lagi') : t('Lanjut cek')) : t('Buka harakat dan cek')}</button>
            </div></div>
          </Show>
          <Show when={bolehRagu()}><p class="text-sm">{t('Ketuk kata yang kamu ragu harakatnya{ragu}. Ustadz akan melihatnya.', { ragu: cek().ragu.length ? t(' ({n} ditandai)', { n: cek().ragu.length }) : '' })}</p></Show>
          <Show when={halaman()} fallback={<span class="loading loading-dots" />}>{(h) => (
            <div>
              <For each={h().butir}>{(b) => <Butir butir={b} lapis="gundul" kelas={(k) => (cek()?.ragu.includes(k.id) ? 'kata-ragu' : '')} onKata={bolehRagu() ? ketukRagu : undefined} />}</For>
            </div>
          )}</Show>
          <Show when={bolehRekam()}>
            <div class="fixed inset-x-0 bottom-0 z-10 pb-[max(.5rem,env(safe-area-inset-bottom))] border-t border-base-300 bg-base-100 p-2">
              <div class="mx-auto max-w-xl">
                <Perekam tujuan={`setor:${tg().id}`} setelahUnggah={async (rekamanId) => { await api('/api/setoran', { method: 'POST', body: { penugasan_id: tg().id, rekaman_id: rekamanId } }) }} diKirim={muat} />
              </div>
            </div>
          </Show>
        </>
      )}</Show>
    </div>
  )
}
