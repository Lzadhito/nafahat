// Data dummy untuk uji. Nama, token, dan teks semuanya buatan; tidak ada teks ABY di sini.
// 7 peserta (6 ikhwan termasuk admin, 1 akhwat) + 1 ustadz. Satu ikhwan di KST, sisanya WIB.
export const dummy = {
  orang: [
    { id: 'ust', nama: 'Ustadz (dummy)', peran: ['ustadz'], gender: null, zona: 'Asia/Jakarta', token: 'tok-ust' },
    { id: 'adm', nama: 'Admin (dummy)', peran: ['peserta', 'admin'], gender: 'ikhwan', zona: 'Asia/Jakarta', jam: '05:00', token: 'tok-adm' },
    { id: 'i1', nama: 'Peserta 1', peran: ['peserta'], gender: 'ikhwan', zona: 'Asia/Jakarta', jam: '05:00', token: 'tok-i1' },
    { id: 'i2', nama: 'Peserta 2', peran: ['peserta'], gender: 'ikhwan', zona: 'Asia/Jakarta', jam: '05:00', token: 'tok-i2' },
    { id: 'i3', nama: 'Peserta 3', peran: ['peserta'], gender: 'ikhwan', zona: 'Asia/Jakarta', jam: '05:00', token: 'tok-i3' },
    { id: 'i4', nama: 'Peserta 4', peran: ['peserta'], gender: 'ikhwan', zona: 'Asia/Jakarta', jam: '05:00', token: 'tok-i4' },
    { id: 'i5', nama: 'Peserta 5 (KST)', peran: ['peserta'], gender: 'ikhwan', zona: 'Asia/Seoul', jam: '05:00', token: 'tok-i5' },
    { id: 'a1', nama: 'Peserta 6 (akhwat)', peran: ['peserta'], gender: 'akhwat', zona: 'Asia/Jakarta', jam: '05:00', token: 'tok-a1' },
  ],
  setoran: [
    { id: 's-a1', pemilik: 'a1', tanggal: '2026-12-01', peran: 'A', audio: 'audio/dummy-a1.m4a', waktu: '2026-12-01T03:00:00Z' },
    { id: 's-i1', pemilik: 'i1', tanggal: '2026-12-01', peran: 'B', audio: 'audio/dummy-i1.m4a', waktu: '2026-12-01T03:00:00Z' },
    { id: 's-adm', pemilik: 'adm', tanggal: '2026-12-01', peran: 'A', audio: 'audio/dummy-adm.m4a', waktu: '2026-12-01T03:00:00Z' },
  ],
  hiwar: [
    {
      id: 'h-dummy',
      judul: 'Dialog contoh (dummy)',
      baris: [
        { no: 1, peran: 'Peran A', teks: 'مَرْحَبًا، كَيْفَ حالُكَ؟' },
        { no: 2, peran: 'Peran B', teks: 'أَنا بِخَيْرٍ، شُكْرًا.' },
      ],
    },
  ],
};
