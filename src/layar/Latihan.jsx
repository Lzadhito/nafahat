import { Kartu, Kepala } from '../ui.jsx';
import Pengingat from './Pengingat.jsx';

// Sementara: kuis harian dibangun di tugas 6 (perubahan quran-understanding).
export default function Latihan() {
  return (
    <>
      <Kepala judul="Latihan hari ini" ket="Kuis harian tentang ayat Al-Qur'an." />
      <Kartu><p>Kuis harian belum siap. Cek lagi nanti.</p></Kartu>
      <Pengingat />
    </>
  );
}
