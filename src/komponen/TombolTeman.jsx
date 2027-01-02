// Tombol Teman di kepala layar: ikon saja, melebar dengan label selama halaman Teman terbuka. Segel merah = ada surat.
import { createEffect, onSettled, Show } from 'solid-js'
import { t } from '../bahasa/index.js'
import { jalur, pergi } from '../rute.js'
import { muatBelajar } from '../lib/belajar.js'
import { muatTanda, suratBaru } from '../lib/temanData.js'

export const IkonTeman = (p) => (
  <svg viewBox="0 0 24 24" class={p.class ?? 'size-5'} fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2" /><path d="M3 19c.6-3.6 3-5.4 6-5.4s5.4 1.8 6 5.4" /><circle cx="17" cy="9" r="2.4" /><path d="M17.5 14c2 .4 3.2 1.9 3.7 4.4" /></svg>
)

export default function TombolTeman() {
  const terbuka = () => jalur() === '/teman' || jalur().startsWith('/teman/')
  // Kepala layar juga yang mengirim hari belajar yang masih antre di perangkat.
  onSettled(() => {
    muatBelajar()
    const lagi = () => { if (document.visibilityState === 'visible') muatTanda() }
    document.addEventListener('visibilitychange', lagi)
    return () => document.removeEventListener('visibilitychange', lagi)
  })
  createEffect(() => jalur(), () => { muatTanda() })
  return (
    <button class={`btn btn-sm relative ml-auto shrink-0 gap-0 overflow-visible rounded-full border-0 px-3 ${terbuka() ? 'btn-primary' : 'bg-base-100 text-primary'}`}
      onClick={() => pergi('/teman')} aria-label={suratBaru() ? t('Teman, ada surat untukmu') : t('Teman')} aria-current={terbuka() ? 'page' : undefined} data-tombol-teman>
      <IkonTeman />
      <span class={`label-teman ${terbuka() ? 'buka' : ''}`} aria-hidden="true">{t('Teman')}</span>
      <Show when={suratBaru() > 0}><span class="tanda-surat" data-tanda-surat /></Show>
    </button>
  )
}
