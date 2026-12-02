import { useEffect, useState } from 'react';

// Menjalankan loader async saat deps berubah. Data lama tetap tampil selama data baru dimuat.
export function useData(muat, deps) {
  const [s, setS] = useState({});
  useEffect(() => {
    let aktif = true;
    muat().then((data) => aktif && setS({ data }), (error) => aktif && setS({ error }));
    return () => { aktif = false; };
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return s;
}
