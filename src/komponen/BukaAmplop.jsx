import { onSettled } from 'solid-js'

/** Animasi sesudah masuk (styles.css: .buka-amplop). Atasnya sama dengan layar masuk, jadi peralihannya tidak terasa. */
export default function BukaAmplop(props) {
  onSettled(() => {
    // Cadangan bila animationend tidak pernah datang, mis. animasi dimatikan oleh pengaturan gerak.
    const cadangan = setTimeout(() => props.selesai(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1600)
    return () => clearTimeout(cadangan)
  })
  return (
    <div class="buka-amplop" aria-hidden="true" data-buka-amplop onClick={() => props.selesai()}>
      <div class="badan" />
      <div class="tutup-amplop flex min-h-[52dvh] flex-col justify-center gap-2 !rounded-b-[4.5rem] p-8 pb-14 text-center">
        <img src="/nafahat-arab.svg" alt="" class="mx-auto h-28" />
      </div>
    </div>
  )
}
