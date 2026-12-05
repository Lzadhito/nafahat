import { Kartu, Kepala } from '../ui.jsx';

const Tautan = ({ href, children }) => <a className="link link-primary" href={href} target="_blank" rel="noopener noreferrer">{children}</a>;

// Atribusi sumber data (syarat lisensi). Bisa dibuka semua anggota kelas.
export default function Sumber() {
  return (
    <>
      <Kepala judul="Sumber" ket="Dari mana teks, tata bahasa, dan arti kata berasal." />
      <Kartu>
        <h3 className="font-semibold">Teks dan tata bahasa</h3>
        <p>Teks Al-Qur'an berharakat dan analisis tiap kata (akar kata, jenis kata, i'rab, bentuk) berasal dari <b>Quranic Arabic Corpus</b> v0.4, hak cipta Kais Dukes, University of Leeds, berlisensi GNU General Public License. Lihat <Tautan href="https://corpus.quran.com">corpus.quran.com</Tautan> untuk pembaruan dan koreksi.</p>
        <p>Corpus itu dibangun di atas teks Qur'an terverifikasi dari <Tautan href="https://tanzil.net">Tanzil</Tautan>.</p>
      </Kartu>
      <Kartu>
        <h3 className="font-semibold">Arti kata</h3>
        <p>Arti kata bahasa Indonesia awalnya berasal dari <Tautan href="https://quran.gtaf.org">Greentech Apps Foundation (GTAF)</Tautan>, lewat dataset <Tautan href="https://github.com/rmrashahriar/QuranicWords">QuranicWords</Tautan> (GPLv3). Itu hanya arti awal: ustadz memeriksa dan bisa menyuntingnya sebelum sebuah ayat dipakai.</p>
        <p className="text-sm text-base-content/60">Terjemahan ayat lengkap tidak dipakai.</p>
      </Kartu>
      <Kartu>
        <h3 className="font-semibold">Aplikasi</h3>
        <p>Kode aplikasi ini berlisensi GNU GPL v3 dan terbuka di <Tautan href="https://github.com/Lzadhito/nafahat">github.com/Lzadhito/nafahat</Tautan>.</p>
      </Kartu>
    </>
  );
}
