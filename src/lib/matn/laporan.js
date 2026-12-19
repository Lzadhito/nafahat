// Laporan pemeriksaan berdampingan (HTML statis) untuk satu rentang halaman.
import { hitung } from './cocokkan.js'

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

const LABEL = {
  'cocok': 'cocok',
  'cocok-longgar': 'cocok longgar (usulan)',
  'tidak-cocok': 'tidak cocok',
  'kosong-bukan-ayat': 'kosong: bukan ayat',
  'kosong-rujukan': 'kosong: rujukan bermasalah',
}

export function buatLaporan({ judul, hasil, asal, gerbang, peringatan = [] }) {
  const n = hitung(hasil)
  const ringkas = Object.entries(LABEL).map(([k, l]) => `<li><span class="st st-${k}">${l}</span>: ${n[k] ?? 0}</li>`).join('')
  const barisKata = (k, letak) => `<tr class="st-${k.status}"><td>${esc(letak)}</td><td class="ar">${esc(k.gundul)}</td><td class="ar">${esc(k.berharakat ?? '')}</td><td>${LABEL[k.status]}</td><td class="ar">${esc(k.usulan ?? k.pembanding ?? '')}</td><td dir="ltr">${esc(k.posisiMushaf ?? '')}</td></tr>`
  const blok = hasil.map((b) => {
    if (b.jenis === 'judul') return b.kata.map((k) => barisKata(k, 'Judul')).join('')
    return b.bagian.map((bg) => {
      const kepala = bg.jenis === 'kutipan'
        ? `<tr class="kepala"><td colspan="6">${b.nomor} · kutipan ${esc(bg.rujukanTeks ?? '(tanpa rujukan)')}${bg.galat ? ` · <b>${esc(bg.galat)}</b>` : ''}</td></tr>`
        : `<tr class="kepala"><td colspan="6">${b.nomor} · kalimat penulis</td></tr>`
      return kepala + bg.kata.map((k) => barisKata(k, b.nomor)).join('')
    }).join('')
  }).join('')
  const tabelGerbang = gerbang ? `<h2>Gerbang fase 0 (b): ${gerbang.lolos ? '✅ LOLOS' : '❌ GAGAL'}</h2>
<table><thead><tr><th>Letak</th><th>Kata</th><th>Harapan</th><th>Hasil</th><th></th></tr></thead><tbody>
${gerbang.baris.map((g) => `<tr><td>${esc(g.letak)}</td><td class="ar">${esc(g.kata)}</td><td class="ar">${esc(g.harapan)}</td><td class="ar">${esc(g.catatan)}</td><td>${g.lolos ? '✅' : '❌'}</td></tr>`).join('')}
</tbody></table>` : ''
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(judul)}</title>
<style>
body{font-family:system-ui,sans-serif;margin:1rem;color:#222}
table{border-collapse:collapse;width:100%;margin:.5rem 0 1.5rem}td,th{border:1px solid #ccc;padding:.25rem .5rem;text-align:start;vertical-align:top}
.ar{font-family:"KFGQPC HAFS Uthmanic Script","Amiri","Noto Naskh Arabic",serif;font-size:1.5rem;direction:rtl;text-align:right;line-height:2}
.kepala td{background:#f3f3f3;font-weight:600}
.st-cocok td:nth-child(4){color:#176b2c}.st-cocok-longgar td:nth-child(4){color:#8a5a00;font-weight:600}
.st-tidak-cocok td:nth-child(4){color:#b00020;font-weight:700}.st-tidak-cocok{background:#fff0f0}
.st-kosong-bukan-ayat td:nth-child(4){color:#666}.st-kosong-rujukan{background:#fff0f0}
small{color:#555}
</style></head><body>
<h1>${esc(judul)}</h1>
<p><small>Matn: ${esc(asal.matn)}<br>Mushaf: ${esc(asal.mushaf)}<br>Dibuat: ${esc(asal.waktu)}</small></p>
<p><small>Teks Al-Qur'an dari <a href="https://tanzil.net">Tanzil.net</a> (Tanzil Quran Text Simple, CC BY 3.0). Lapis berharakat hanya diisi untuk kata berstatus "cocok". Kolom pembanding/usulan tidak pernah dipakai mengisi lapis.</small></p>
${peringatan.length ? `<p><b>Peringatan:</b></p><ul>${peringatan.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
${tabelGerbang}
<h2>Ringkasan</h2><ul>${ringkas}</ul>
<h2>Kata per kata</h2>
<table><thead><tr><th>Letak</th><th>Gundul</th><th>Berharakat (lapis)</th><th>Status</th><th>Usulan / pembanding</th><th>Posisi mushaf</th></tr></thead><tbody>${blok}</tbody></table>
</body></html>`
}
