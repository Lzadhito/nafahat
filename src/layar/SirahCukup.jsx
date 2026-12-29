import { createSignal, onSettled, Show } from 'solid-js'
import { t } from '../bahasa/index.js'
import { pergi } from '../rute.js'
import { JENIS, rujukan } from '../lib/sirah/isi.js'

const [HADIS] = rujukan({ muslim: '783' })

/** Alasan "Cukup untuk hari ini", dengan sumbernya. */
function Kenapa(props) {
  let dialog
  onSettled(() => { dialog.showModal() })
  return (
    <dialog ref={(el) => { dialog = el }} class="modal modal-bottom text-base-content" aria-label={t('Sedikit, tapi terus')} onClose={() => props.tutup()} onClick={(e) => { if (e.target === dialog) dialog.close() }}>
      <div class="modal-box kertas mx-auto max-h-[88dvh] max-w-xl space-y-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <h2 class="text-2xl text-primary">{t('Sedikit, tapi terus')}</h2>
        <p class="arab-quran text-center text-3xl leading-loose" lang="ar">أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ تَعَالَى أَدْوَمُهَا وَإِنْ قَلَّ</p>
        <p class="text-center">{t('“Amalan yang paling dicintai Allah Ta’ala adalah yang paling terus-menerus, walaupun sedikit.”')}</p>
        <p class="flex flex-wrap items-center gap-x-3 text-sm"><span class="sirah-cap sirah-s">{JENIS.s}</span><a class="link inline-block py-1.5" href={HADIS.u} target="_blank" rel="noreferrer">{HADIS.t}</a></p>
        <p>{t('Syaikh Ibnu Utsaimin menjelaskan: kerjakan dengan ringan, lalu berhenti selagi masih ingin, bukan setelah bosan.')}</p>
        <p class="text-sm"><a class="link inline-block py-1.5" href="https://app.turath.io/book/9260?page=795" target="_blank" rel="noreferrer">{t('Syarh Riyadhush Shalihin {jilid}/{hlm}', { jilid: 2, hlm: 213 })}</a></p>
        <p class="border-s-4 border-base-300 ps-3 text-sm">{t('“Satu kisah sehari” adalah saran aplikasi ini, bukan ketentuan agama. Kalau masih kuat, silakan lanjut.')}</p>
        <p class="text-sm opacity-70">{t('Terjemahan dan ringkasan di atas dibuat dengan bantuan AI dan belum diperiksa ahli ilmu.')}</p>
        <button class="btn w-full" onClick={() => dialog.close()}>{t('Tutup')}</button>
      </div>
    </dialog>
  )
}

/** Ajakan berhenti sesudah kisah baru hari ini. Melanjutkan tetap bisa, tanpa batas. */
export function SirahCukup(props) {
  const [buka, setBuka] = createSignal(false)
  return (
    <div class="space-y-2 text-secondary-content" data-cukup>
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-xl">{t('Cukup untuk hari ini')}</h2>
        <button type="button" class="btn btn-ghost btn-circle shrink-0" aria-label={t('Kenapa?')} onClick={() => setBuka(true)}>
          <svg viewBox="0 0 24 24" class="size-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5" /><path d="M9.2 9.3a2.9 2.9 0 0 1 5.6 1c0 1.9-2.8 2.4-2.8 4.2M12 17.6h.01" /></svg>
        </button>
      </div>
      <p class="text-sm">{props.perjalanan ? t('Perjalanan berikutnya: {judul}. Besok kita lanjutkan, insya Allah.', { judul: props.nama }) : t('Kisah berikutnya: {nama}. Besok kita lanjutkan, insya Allah.', { nama: props.nama })}</p>
      <div class="flex gap-2">
        <Show when={!props.beranda}><button class="btn btn-primary flex-1" onClick={() => pergi('/sirah')}>{t('Selesai')}</button></Show>
        <button class={`btn ${props.beranda ? 'w-full' : 'btn-ghost flex-1'}`} onClick={props.lanjut}>{t('Lanjut membaca')}</button>
      </div>
      <Show when={buka()}><Kenapa tutup={() => setBuka(false)} /></Show>
    </div>
  )
}
