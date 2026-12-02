import { useEffect, useRef, useState } from 'react';

export const BATAS_DETIK = 90;

// Perekam suara: idle -> merekam -> selesai. Berhenti otomatis di BATAS_DETIK.
export function useRekam() {
  const [s, setS] = useState({ status: 'idle', detik: 0 });
  const [galat, setGalat] = useState('');
  const rec = useRef(null);
  const potongan = useRef([]);
  const timer = useRef(null);

  useEffect(() => () => {
    clearInterval(timer.current);
    const r = rec.current;
    if (r?.state === 'recording') {
      r.onstop = null;
      r.stop();
      r.stream.getTracks().forEach((t) => t.stop());
    }
  }, []);

  async function mulai(peran, milik = '', untuk = null) {
    setGalat('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      potongan.current = [];
      const r = new MediaRecorder(stream);
      rec.current = r;
      r.ondataavailable = (e) => potongan.current.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        clearInterval(timer.current);
        const blob = new Blob(potongan.current, { type: r.mimeType });
        setS({ status: 'selesai', peran, milik, untuk, url: URL.createObjectURL(blob), detik: 0 });
      };
      r.start();
      const t0 = Date.now();
      setS({ status: 'merekam', peran, milik, untuk, detik: 0 });
      timer.current = setInterval(() => {
        const d = Math.floor((Date.now() - t0) / 1000);
        setS((x) => (x.status === 'merekam' && x.detik !== d ? { ...x, detik: d } : x));
        if (d >= BATAS_DETIK && r.state === 'recording') r.stop();
      }, 250);
    } catch {
      setGalat('Mikrofon tidak bisa dipakai. Periksa izin browser.');
    }
  }

  const berhenti = () => rec.current?.state === 'recording' && rec.current.stop();
  const ulang = () => setS({ status: 'idle', detik: 0 });
  return { ...s, galat, mulai, berhenti, ulang };
}
