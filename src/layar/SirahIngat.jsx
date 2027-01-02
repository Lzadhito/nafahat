// "Ingat lagi": satu pertanyaan dari kisah lama. Tanpa skor; jawabannya hanya mengatur kapan ditanya lagi.
import { createSignal, For, Show } from 'solid-js'
import { saya } from '../api.js'
import { t } from '../bahasa/index.js'
import { hariIni } from '../lib/belajar.js'
import { JENIS, perjalanan, rujukan } from '../lib/sirah/isi.js'
import { keadaan, simpanUlang } from '../lib/sirah/toko.js'
import { catatanBaru, perluTanya, pilihSoal, SOAL } from '../lib/sirah/ulang.js'
import { ZONA_TAMU } from '../lib/tamu.js'
import { pergi } from '../rute.js'

export function Sumber(props) {
  return (
    <p class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <span class={`sirah-cap sirah-${props.a.jenis}`}>{JENIS[props.a.jenis]}</span>
      <For each={rujukan(props.a)}>{(r) => <a class="link inline-block py-1.5" href={r.u} target="_blank" rel="noreferrer">{r.t}</a>}</For>
    </p>
  )
}

/** Urutan acak (Fisher–Yates). */
const acak = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
const zona = () => saya()?.zona ?? ZONA_TAMU
const soalLain = () => pilihSoal(keadaan(), hariIni(), zona())
/** Pertanyaan wajib hari ini, atau null. */
export const soalWajib = () => (perluTanya(keadaan(), hariIni(), zona()) ? soalLain() : null)

function Soal(props) {
  const id = props.id, s = SOAL[id]
  const [p, no] = id.split('-')
  const urutan = acak(s.pilihan.map((_, i) => i))
  const [pilih, setPilih] = createSignal(null) // indeks pilihan; -1 = "Aku lupa"
  const [lagi, setLagi] = createSignal(null)
  const tepat = () => pilih() === s.benar
  function jawab(i) {
    if (pilih() != null) return
    setPilih(i)
    simpanUlang(id, catatanBaru(keadaan().ulang[id], i === s.benar, hariIni()))
    props.dijawab?.()
    setLagi(soalLain())
  }
  return (
    <div class="space-y-4" data-ingat={id}>
      <div><p class="font-bold opacity-70">{t('Ingat lagi')}</p><p class="mb-3 text-sm opacity-70" data-asal>{t('Dari kisah lama: {judul}', { judul: perjalanan(p).daftar[no - 1].judul })}</p><h2 class="text-xl">{s.tanya}</h2></div>
      <div class="grid gap-2">
        <For each={[...urutan, -1]}>{(i) => (
          <button type="button" class={`btn pilihan h-auto min-h-14 w-full justify-start text-start ${pilih() === i ? 'pilihan-aktif' : ''}`} aria-pressed={pilih() === i} disabled={pilih() != null && pilih() !== i} onClick={() => jawab(i)}>{i < 0 ? t('Aku lupa') : s.pilihan[i]}</button>
        )}</For>
      </div>
      <Show when={props.lewati && pilih() == null}><button class="btn btn-ghost w-full" onClick={props.lewati}>{t('Lewati')}</button></Show>
      <div aria-live="polite" class="space-y-3">
        <Show when={pilih() != null}>
          <div class={`rounded-box p-3 ${tepat() ? 'bg-success text-white' : 'bg-secondary text-secondary-content'}`}><b class="block">{tepat() ? t('Kamu masih ingat.') : t('Ini jawabannya.')}</b>{s.jawab}</div>
          <Sumber a={s.sumber} />
          <Show when={!tepat()}><button class="btn btn-ghost btn-sm" onClick={() => pergi(`/sirah/${p}/${no}`)}>{t('Baca lagi kisahnya')}</button></Show>
          <div class="flex gap-2">
            <Show when={lagi()}><button class="btn" onClick={() => props.lagi(lagi())}>{t('Satu lagi')}</button></Show>
            <button class="btn btn-primary flex-1" onClick={props.lanjut}>{t('Lanjut')}</button>
          </div>
        </Show>
      </div>
    </div>
  )
}

/** Mulai dari kisah `props.id`; "Satu lagi" mengganti pertanyaannya. `lewati` (opsional) menampilkan tombol Lewati sebelum dijawab. */
export default function Ingat(props) {
  const [id, setId] = createSignal(props.id)
  return <Show when={id()} keyed>{(x) => <Soal id={x} lewati={props.lewati} lagi={setId} lanjut={props.lanjut} dijawab={props.dijawab} />}</Show>
}
