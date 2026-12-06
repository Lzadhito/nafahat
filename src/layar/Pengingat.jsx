import { useState } from 'react';
import { repo } from '../repo.js';
import { VAPID_PUBLIK } from '../vapid-publik.js';
import { IKON, useApp } from '../ui.jsx';

const kunciBytes = (b64) => Uint8Array.from(atob(b64.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function aktifkanPengingat(me) {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    throw new Error('Peramban ini belum bisa menerima pengingat. Di iPhone: ketuk Bagikan > Tambah ke Layar Utama, lalu buka aplikasi dari ikonnya.');
  }
  if (!VAPID_PUBLIK) throw new Error('Kunci pengingat belum dibuat oleh admin.');
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Izin notifikasi ditolak. Ubah di pengaturan peramban.');
  await navigator.serviceWorker.register('/sw.js');
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: kunciBytes(VAPID_PUBLIK) }));
  const json = sub.toJSON();
  await repo.simpanLangganan(me.id, json);
  return json;
}

// Tombol lonceng di kepala halaman; pengaturan pengingat muncul sebagai popover di bawahnya.
// Panel hanya disembunyikan saat ditutup (tidak dilepas), supaya status "aktif" tetap tersimpan.
export default function Pengingat() {
  const { me } = useApp();
  const [buka, setBuka] = useState(false);
  const [json, setJson] = useState(null);
  const [galat, setGalat] = useState('');
  const [jam, setJam] = useState(me.jam ?? '18:00'); // `me` dimuat sekali; jam yang diubah disimpan di sini

  // Jam pengingat harian milik sendiri; disimpan begitu valid. Isian kosong (sedang mengetik) diabaikan.
  async function ubahJam(nilai) {
    if (!nilai) return;
    try { await repo.setJam(me.id, me.id, nilai); setJam(nilai); setGalat(''); } catch (e) { setGalat(e.message); }
  }

  async function aktifkan() {
    try {
      setJson(await aktifkanPengingat(me));
      setGalat('');
    } catch (e) {
      setGalat(e.message);
    }
  }

  return (
    <div className="relative" onKeyDown={(e) => e.key === 'Escape' && setBuka(false)}>
      <button className={`btn btn-ghost btn-circle ${buka ? 'btn-active' : ''}`} aria-label="Pengingat" aria-expanded={buka} aria-controls="panel-pengingat" onClick={() => setBuka(!buka)}>
        {IKON.lonceng}
      </button>
      {buka && <button className="fixed inset-0 cursor-default" aria-label="Tutup pengingat" tabIndex={-1} onClick={() => setBuka(false)} />}
      <div id="panel-pengingat" role="dialog" aria-label="Pengingat" hidden={!buka}
        className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-box border border-base-300 bg-base-100 shadow-lg p-4 flex flex-col gap-3">
        <div>
          <h2 className="font-semibold">Pengingat</h2>
          <p className="text-sm text-base-content/70">Notifikasi belajar tiap hari bila kuis belum kamu kerjakan, dan hari Sabtu bila rekaman minggu ini belum terkirim.</p>
        </div>
        <label className="flex items-center gap-2 text-sm">Jam pengingat ({me.zona})
          <input type="time" aria-label="Jam pengingat" className="input input-sm w-44 ml-auto" defaultValue={jam} onChange={(e) => ubahJam(e.target.value)} />
        </label>
        {json
          ? <span className="badge badge-success self-start">✓ Pengingat aktif</span>
          : <button className="btn btn-primary btn-sm" onClick={aktifkan}>Aktifkan pengingat</button>}
        {json && (
          // Mode dummy: data ada di memori halaman, jadi disalin manual ke server/pengingat.js untuk uji kirim.
          <details className="collapse collapse-arrow bg-base-200 text-sm text-base-content/60">
            <summary className="collapse-title text-sm">Data uji kirim (dummy)</summary>
            <div className="collapse-content"><textarea className="textarea w-full" readOnly rows={4} value={JSON.stringify(json)} /></div>
          </details>
        )}
        {galat && <div role="alert" className="alert alert-error alert-soft text-sm">{galat}</div>}
      </div>
    </div>
  );
}
