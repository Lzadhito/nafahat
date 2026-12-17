import { saya } from '../api.js'
import { pergi } from '../rute.js'

// Beranda sementara. Fase berikutnya menggantinya dengan satu tindakan terpenting per peran.
export default function Beranda() {
  return (
    <div class="space-y-3">
      <p>Assalamu'alaikum, <b>{saya().nama}</b>.</p>
      <div class="card bg-base-200"><div class="card-body gap-2 p-4">
        <p class="text-sm">Fitur setoran, koreksi, dan latihan dibangun bertahap. Halaman uji rekam fase 0 masih tersedia.</p>
        <button class="btn btn-sm self-start" onClick={() => pergi('/uji')}>Buka halaman uji rekam</button>
      </div></div>
    </div>
  )
}
