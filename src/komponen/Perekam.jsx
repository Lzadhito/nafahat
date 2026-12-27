import { createSignal, For, onSettled, Show } from 'solid-js'
import { kirim } from '../api.js'
import { infoPerangkat } from '../lib/perangkat.js'
import { unggahRekaman } from '../lib/rekam/antrean.js'
import { dukungan, SesiRekam } from '../lib/rekam/sesi.js'
import { daftarMeta, hapusSegmen, isiBagian, simpanMeta } from '../lib/rekam/simpan.js'
import { lokal, t } from '../bahasa/index.js'

/** Cara rekam bawaan. Keputusan akhir menunggu hasil uji HP asli fase 0. */
export const CARA_BAWAAN = 'B'
export const jam = (ms) => {
  const d = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`
}

/**
 * Perekam bacaan/suara dengan jeda, dengar ulang, rekam ulang, simpan bertahap di HP, dan kirim ulang otomatis.
 * Rekaman tidak dihapus dari HP sebelum server mengonfirmasi utuh DAN `setelahUnggah` berhasil.
 * @param {{tujuan:string, jenis?:string, ringkas?:boolean, setelahUnggah:(rekamanId:string, meta:object)=>Promise<void>, diKirim?:()=>void}} props
 */
export default function Perekam(props) {
  const dk = dukungan()
  const perangkat = infoPerangkat()
  const cara = dk.B ? CARA_BAWAAN : 'A'
  const [versi, setVersi] = createSignal(0)
  const [detik, setDetik] = createSignal(0)
  const [tertunda, setTertunda] = createSignal([])
  const [kemajuan, setKemajuan] = createSignal(null)
  const [pesanKirim, setPesanKirim] = createSignal(null)
  const [dengar, setDengar] = createSignal([])
  const [yakinBuang, setYakinBuang] = createSignal(false)
  const sesi = new SesiRekam({ onUbah: () => setVersi((v) => v + 1) })
  const s = () => (versi(), sesi)
  const keadaan = () => s().keadaan
  const punyaTujuan = (m) => m.info?.tujuan === props.tujuan

  const muatTertunda = async () => setTertunda((await daftarMeta()).filter((m) => m.status !== 'terkirim' && punyaTujuan(m)).sort((a, b) => b.dibuat.localeCompare(a.dibuat)))
  onSettled(() => {
    muatTertunda().then(async () => {
      const tertinggal = tertunda().find((m) => m.status === 'merekam' || m.status === 'terhenti')
      if (tertinggal) await sesi.muat(tertinggal.id)
    })
    const t = setInterval(() => setDetik((d) => d + 1), 500)
    return () => clearInterval(t)
  })

  async function siapkanDengar() {
    dengar().forEach((u) => URL.revokeObjectURL(u.url))
    const isi = await isiBagian(sesi.meta.id)
    setDengar(isi.map((b, i) => ({ url: URL.createObjectURL(new Blob([b], { type: sesi.meta.bagian[i].format })), format: sesi.meta.bagian[i].format })))
  }
  const mulai = async () => { setYakinBuang(false); setPesanKirim(null); setDengar([]); await sesi.mulai(cara, { ...perangkat, ua: undefined, tujuan: props.tujuan }); muatTertunda() }
  const selesai = async () => { await sesi.selesai(); await siapkanDengar(); muatTertunda() }
  const buang = async () => { await sesi.buang(); setYakinBuang(false); setDengar([]); muatTertunda() }

  async function kirimRekaman(meta) {
    setPesanKirim(null)
    setKemajuan({ terkirim: 0, total: 1 })
    meta.status = 'mengirim'; await simpanMeta(meta)
    try {
      const isi = await isiBagian(meta.id)
      const bagian = isi.map((bytes, i) => ({ format: meta.bagian[i].format, bytes, durasiMs: Math.round(meta.bagian[i].durasiMs) }))
      await unggahRekaman({ id: meta.id, cara: meta.cara, jenis: props.jenis ?? 'setoran', info: { ...meta.info, durasiMs: bagian.reduce((t, b) => t + b.durasiMs, 0) }, bagian, kirim, kemajuan: (k) => setKemajuan(k) })
      await props.setelahUnggah(meta.id, meta)
      meta.status = 'terkirim'; await simpanMeta(meta)
      await hapusSegmen(meta.id)
      setPesanKirim({ jenis: 'sukses', teks: t('Terkirim. Salinan di HP sudah dihapus.') })
      if (sesi.meta?.id === meta.id) { sesi.ubah({ meta: null, keadaan: 'siaga' }); setDengar([]) }
      props.diKirim?.()
    } catch (e) {
      meta.status = 'gagal'; meta.galat = e.message; await simpanMeta(meta)
      setPesanKirim({ jenis: 'galat', teks: t('Belum terkirim: {galat}. Rekaman tetap aman di HP; ketuk "Kirim" lagi saat sinyal kembali.', { galat: e.message }) })
    } finally { setKemajuan(null); muatTertunda() }
  }

  return (
    <div class="space-y-2">
      <Show when={!dk.mikrofon}><div role="alert" class="alert alert-warning text-sm">{t('Browser ini tidak bisa merekam. Bila dibuka dari WhatsApp, ketuk menu ⋮ atau ikon kompas lalu pilih "Buka di Chrome/Safari".')}</div></Show>

      <Show when={keadaan() === 'siaga' || keadaan() === 'menyiapkan'}>
        <button class="btn btn-primary btn-lg w-full" disabled={!dk.mikrofon || keadaan() === 'menyiapkan'} onClick={mulai} data-uji="mulai-rekam">● {t(props.ringkas ? 'Rekam' : 'Mulai merekam')}</button>
      </Show>

      <Show when={['merekam', 'dijeda', 'menutup'].includes(keadaan())}>
        <div class="flex items-center gap-3">
          <span class={`badge ${keadaan() === 'merekam' ? 'badge-error' : 'badge-ghost'}`}>{t(keadaan() === 'merekam' ? '● Merekam' : keadaan() === 'dijeda' ? 'Dijeda' : 'Sebentar…')}</span>
          <span class="font-mono text-2xl" data-uji="durasi">{(detik(), jam(s().durasiMs))}</span>
        </div>
        <Show when={s().pesanLayar}><p class="text-warning text-xs">{s().pesanLayar}</p></Show>
        <div class="flex gap-2">
          <Show when={keadaan() === 'merekam'} fallback={<button class="btn" disabled={keadaan() !== 'dijeda'} onClick={() => sesi.lanjut()}>{t('▶ Lanjut')}</button>}>
            <button class="btn" onClick={() => sesi.jeda()}>{t('❚❚ Jeda')}</button>
          </Show>
          <button class="btn btn-primary" disabled={!['merekam', 'dijeda'].includes(keadaan())} onClick={selesai} data-uji="selesai-rekam">{t('■ Selesai')}</button>
        </div>
      </Show>

      <Show when={keadaan() === 'terhenti'}>
        <p class="text-sm">{t('Rekaman {durasi} tersimpan di HP.', { durasi: jam(s().durasiMs) })}</p>
        <div class="flex gap-2">
          <button class="btn btn-primary" onClick={() => sesi.lanjutkan()}>{t('▶ Lanjutkan merekam')}</button>
          <button class="btn" onClick={async () => { sesi.meta.status = 'siap'; await simpanMeta(sesi.meta); sesi.ubah({ keadaan: 'siap' }); await siapkanDengar(); muatTertunda() }}>{t('Selesai di sini')}</button>
        </div>
      </Show>

      <Show when={s().pesan}><div role="alert" class="alert alert-warning text-sm">{s().pesan}</div></Show>

      <Show when={keadaan() === 'siap' && s().meta}>
        <p class="text-sm">{t('Rekaman {durasi}. Dengarkan dulu bila perlu.', { durasi: jam(s().durasiMs) })}</p>
        <For each={dengar()}>{(d) => <audio controls preload="metadata" src={d.url} class="w-full" />}</For>
        <div class="flex flex-wrap gap-2">
          <button class="btn btn-primary" disabled={!!kemajuan()} onClick={() => kirimRekaman(sesi.meta)} data-uji="kirim-rekam">{t('Kirim')}</button>
          <Show when={yakinBuang()} fallback={<button class="btn btn-ghost" onClick={() => setYakinBuang(true)}>{t('Rekam ulang')}</button>}>
            <span class="flex items-center gap-2 text-sm">{t('Buang rekaman ini?')} <button class="btn btn-error btn-sm" onClick={buang}>{t('Ya, buang')}</button><button class="btn btn-sm" onClick={() => setYakinBuang(false)}>{t('Batal')}</button></span>
          </Show>
        </div>
      </Show>

      <Show when={kemajuan()}>{(k) => <div><progress class="progress progress-primary w-full" value={k().terkirim} max={k().total} /><p class="text-xs">{t('Mengirim potongan {terkirim}/{total}…', { terkirim: k().terkirim, total: k().total })}</p></div>}</Show>
      <Show when={pesanKirim()}>{(p) => <div role="alert" class={`alert ${p().jenis === 'sukses' ? 'alert-success' : 'alert-error'} text-sm`} data-uji="pesan-kirim">{p().teks}</div>}</Show>

      <Show when={tertunda().filter((m) => m.id !== s().meta?.id).length}>
        <div class="rounded-box bg-base-200 p-2 text-sm">
          <p class="font-semibold">{t('Belum terkirim (tersimpan di HP)')}</p>
          <For each={tertunda().filter((m) => m.id !== s().meta?.id)}>{(m) => (
            <div class="flex items-center justify-between gap-2 py-1">
              <span>{new Date(m.dibuat).toLocaleString(lokal)} · {jam(m.bagian.reduce((t, b) => t + b.durasiMs, 0))}</span>
              <button class="btn btn-xs btn-primary" disabled={!!kemajuan()} onClick={() => kirimRekaman(m)}>{t('Kirim')}</button>
            </div>
          )}</For>
        </div>
      </Show>
    </div>
  )
}
