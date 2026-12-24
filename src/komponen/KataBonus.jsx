import { createSignal, For, onSettled, Show } from 'solid-js'
import { saya } from '../api.js'
import { catatSelesai, muatBonus } from '../lib/mufradat/toko.js'
import { Arab } from './AyatKata.jsx'

/** Sampai 2 kata seakar di akhir pelajaran. Boleh dilewati; yang diambil masuk murajaah mulai besok. */
export default function KataBonus(props) {
  const [bonus, setBonus] = createSignal([])
  const [diambil, setDiambil] = createSignal(new Set())
  // Tambahan saja: bila luring atau sumber gagal, bagian ini tidak muncul dan pelajaran tetap selesai.
  onSettled(() => { muatBonus(props.kata).then(setBonus).catch(() => {}) })
  const asal = (b) => props.kata.find((k) => k.lokasi === b.dari)?.ar
  function ambil(b) {
    if (diambil().has(b.kunci)) return
    setDiambil(new Set([...diambil(), b.kunci]))
    catatSelesai({ jenis: 'bonus', kata: [{ kunci: b.kunci, lokasi: b.lokasi, benar: true }] }, saya().zona)
  }
  return (
    <Show when={bonus().length > 0}>
      <section class="space-y-2 text-start" aria-label="Kata bonus">
        <h3 class="text-lg font-extrabold">Kata bonus dari akar yang sama</h3>
        <p class="text-sm opacity-70">Boleh dilewati. Yang kamu ambil ikut murajaah mulai besok.</p>
        <For each={bonus()}>{(b) => (
          <div class="card bg-base-100"><div class="card-body flex-row items-center gap-3 p-3">
            <button type="button" class="flex min-w-0 flex-1 items-center gap-3 text-start" aria-label={`Buka kartu kata ${b.ar}, ${b.arti}`} onClick={() => props.buka(b)}>
              <Arab class="text-3xl">{b.ar}</Arab>
              <span class="min-w-0"><b>{b.arti}</b><br /><span class="text-xs opacity-70">seakar dengan <Arab class="text-base">{asal(b)}</Arab> · {b.jumlah} kali di Al-Qur'an</span></span>
            </button>
            <button type="button" class={`btn btn-sm ${diambil().has(b.kunci) ? 'btn-success' : 'btn-secondary'}`} disabled={diambil().has(b.kunci)} aria-label={diambil().has(b.kunci) ? `${b.arti} sudah diambil` : `Ambil ${b.arti}`} onClick={() => ambil(b)}>{diambil().has(b.kunci) ? '✓ Diambil' : 'Ambil'}</button>
          </div></div>
        )}</For>
      </section>
    </Show>
  )
}
