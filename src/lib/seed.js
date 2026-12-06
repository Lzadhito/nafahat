// Data dummy untuk uji. Nama, token, dan teks semuanya buatan; tidak ada teks ABY di sini.
// 7 peserta (6 ikhwan termasuk admin, 1 akhwat) + 1 ustadz. Satu ikhwan di KST, sisanya WIB.
export const dummy = {
  orang: [
    { id: 'ust', nama: 'Ustadz (dummy)', peran: ['ustadz'], gender: null, zona: 'Asia/Jakarta', token: 'tok-ust' },
    { id: 'adm', nama: 'Admin (dummy)', peran: ['peserta', 'admin'], gender: 'ikhwan', zona: 'Asia/Jakarta', jam: '18:00', token: 'tok-adm' },
    { id: 'i1', nama: 'Peserta 1', peran: ['peserta'], gender: 'ikhwan', zona: 'Asia/Jakarta', jam: '18:00', token: 'tok-i1' },
    { id: 'i2', nama: 'Peserta 2', peran: ['peserta'], gender: 'ikhwan', zona: 'Asia/Jakarta', jam: '18:00', token: 'tok-i2' },
    { id: 'i3', nama: 'Peserta 3', peran: ['peserta'], gender: 'ikhwan', zona: 'Asia/Jakarta', jam: '18:00', token: 'tok-i3' },
    { id: 'i4', nama: 'Peserta 4', peran: ['peserta'], gender: 'ikhwan', zona: 'Asia/Jakarta', jam: '18:00', token: 'tok-i4' },
    { id: 'i5', nama: 'Peserta 5 (KST)', peran: ['peserta'], gender: 'ikhwan', zona: 'Asia/Seoul', jam: '18:00', token: 'tok-i5' },
    { id: 'a1', nama: 'Peserta 6 (akhwat)', peran: ['peserta'], gender: 'akhwat', zona: 'Asia/Jakarta', jam: '18:00', token: 'tok-a1' },
  ],
  // Rekaman minggu kelas 1 Des 2026 (Selasa 05:15 WIB = 30 Nov 22:15Z), ayat 55:2.
  rekaman: [
    { id: 'r-a1', pemilik: 'a1', pekan: '2026-11-30T22:15:00.000Z', ayat: { surah: 55, ayat: 2 }, audio: 'audio/dummy-a1.m4a', waktu: '2026-12-01T03:00:00Z' },
    { id: 'r-i1', pemilik: 'i1', pekan: '2026-11-30T22:15:00.000Z', ayat: { surah: 55, ayat: 2 }, audio: 'audio/dummy-i1.m4a', waktu: '2026-12-01T03:00:00Z' },
    { id: 'r-adm', pemilik: 'adm', pekan: '2026-11-30T22:15:00.000Z', ayat: { surah: 55, ayat: 2 }, audio: 'audio/dummy-adm.m4a', waktu: '2026-12-01T03:00:00Z' },
  ],
};
