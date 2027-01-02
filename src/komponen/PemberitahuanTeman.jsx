// Pemberitahuan satu kali: Teman terbuka untuk semua. Belum ada yang bisa menemukan akun ini sebelum dijawab.
import { createSignal, onSettled, Show } from 'solid-js'
import { t } from '../bahasa/index.js'
import { ubahTeman } from '../lib/temanData.js'

export default function PemberitahuanTeman() {
  const [galat, setGalat] = createSignal(null)
  let kotak
  onSettled(() => { kotak.showModal() })
  const jawab = async (body) => { setGalat(null); try { await ubahTeman('/saya', { method: 'PUT', body }) } catch (e) { setGalat(e.message) } }
  return (
    <dialog ref={kotak} class="modal modal-bottom" aria-labelledby="judul-teman-terbuka" onCancel={(e) => e.preventDefault()} data-teman-terbuka>
      <div class="modal-box mx-auto max-w-xl space-y-3 p-5">
        <h2 id="judul-teman-terbuka" class="text-2xl text-primary">{t('Teman sekarang terbuka untuk semua')}</h2>
        <p>{t('Yang juga belajar di sini bisa menemukanmu lewat nama depan. Hari belajarmu hanya terlihat oleh yang saling mengikuti denganmu.')}</p>
        <p>{t('Ikhwan dan akhwat sama-sama bisa melihatmu.')}</p>
        <Show when={galat()}><p class="alert alert-error text-sm" role="alert">{galat()}</p></Show>
        <button type="button" class="btn btn-primary w-full" onClick={() => jawab({ tahu: true })}>{t('OK')}</button>
        <button type="button" class="btn btn-ghost h-auto min-h-10 w-full py-2" onClick={() => jawab({ cari: false })}>{t('Sembunyikan aku. Aku di bawah 18 tahun atau tidak mau.')}</button>
      </div>
    </dialog>
  )
}
