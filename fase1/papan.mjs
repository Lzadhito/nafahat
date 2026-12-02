// Rangkaian setor (rencana, "Papan"): satu hari bolong tidak memutus rangkaian; dua hari berturut-turut baru memutus.
// Hari ini yang belum disetor tidak dihitung sebagai bolong, karena harinya belum selesai.
// sudahSetor: Set berisi 'YYYY-MM-DD'; hariIni: 'YYYY-MM-DD'.

const kurang = (tanggal, n) => new Date(Date.parse(tanggal + 'T00:00:00Z') - n * 86_400_000).toISOString().slice(0, 10);

export function rangkaian(sudahSetor, hariIni) {
  let t = sudahSetor.has(hariIni) ? hariIni : kurang(hariIni, 1);
  let hitung = 0;
  let bolong = 0;
  while (bolong < 2) {
    if (sudahSetor.has(t)) {
      hitung++;
      bolong = 0;
    } else {
      bolong++;
    }
    t = kurang(t, 1);
  }
  return hitung;
}
