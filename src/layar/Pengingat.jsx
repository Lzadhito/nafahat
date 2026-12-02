import { useState } from 'react';
import { repo } from '../repo.js';
import { VAPID_PUBLIK } from '../vapid-publik.js';
import { Kartu, useApp } from '../ui.jsx';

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

export default function Pengingat() {
  const { me } = useApp();
  const [json, setJson] = useState(null);
  const [galat, setGalat] = useState('');

  async function aktifkan() {
    try {
      setJson(await aktifkanPengingat(me));
      setGalat('');
    } catch (e) {
      setGalat(e.message);
    }
  }

  return (
    <Kartu>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm">🔔 {me.jam ? <>Ingatkan saya tiap hari pukul <b>{me.jam}</b> ({me.zona})</> : 'Jam pengingat belum diatur admin'}</p>
        {json ? <span className="badge badge-success">Pengingat aktif</span> : <button className="btn btn-outline btn-sm" onClick={aktifkan}>Aktifkan</button>}
      </div>
      <div className="text-sm text-base-content/60">
        {json && (
          // Mode dummy: data ada di memori halaman, jadi disalin manual ke server/pengingat.js untuk uji kirim.
          <details className="collapse collapse-arrow bg-base-200 mt-2">
            <summary className="collapse-title text-sm">Data uji kirim (dummy)</summary>
            <div className="collapse-content"><textarea className="textarea w-full" readOnly rows={4} value={JSON.stringify(json)} /></div>
          </details>
        )}
        {galat && <div role="alert" className="alert alert-error alert-soft mt-2">{galat}</div>}
      </div>
    </Kartu>
  );
}
