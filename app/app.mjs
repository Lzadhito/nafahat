// Antarmuka dummy. Berjalan di browser lewat server statis di root proyek (lihat README).
// Semua data dari repo dummy di memori: refresh halaman mengulang data awal.
import { hariLokal, peranHari } from '../fase1/akses.mjs';
import { buatRepo, Ditolak } from '../fase1/repo-lokal.mjs';
import { dummy } from '../fase1/seed.mjs';
import { VAPID_PUBLIK } from './vapid-publik.mjs';

const repo = buatRepo(structuredClone(dummy));
const app = document.getElementById('app');
const nav = document.getElementById('nav');
const pilih = document.getElementById('pilih');
const BATAS_DETIK = 90;

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const peranLain = (p) => (p === 'A' ? 'B' : 'A');
const fmt = (d) => `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`;

let me = null;
let tab = 'hari';
let rekam = { status: 'idle' }; // idle | merekam | selesai
let recorder = null;
let potongan = [];
let timer = null;
let t0 = 0;

const ikon = (d) => `<svg class="size-[1.2em]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IKON = {
  hari: ikon('<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>'),
  papan: ikon('<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14a5 5 0 0 1 5 5"/>'),
  ustadz: ikon('<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
  admin: ikon('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>'),
};
const tabsFor = (o) => [
  ...(o.peran.includes('peserta') ? [['hari', 'Latihan']] : []),
  ['papan', 'Kelas'],
  ...(o.peran.includes('ustadz') ? [['ustadz', 'Koreksi']] : []),
  ...(o.peran.includes('admin') ? [['admin', 'Atur']] : []),
];

// Kepala tiap layar: judul + satu kalimat tentang fungsi layar.
const kepala = (judul, ket) => `<div class="px-1 mb-1"><h2 class="text-xl font-bold">${judul}</h2><p class="text-sm text-base-content/60">${ket}</p></div>`;
const kartu = (isi, kelas = '') => `<section class="card card-border bg-base-100 my-3 ${kelas}"><div class="card-body gap-2">${isi}</div></section>`;
// Kartu langkah bernomor. status: 'aktif' | 'selesai' | 'tunggu'.
const langkah = (no, judul, status, isi) => `<section class="card card-border bg-base-100 my-3 ${status === 'tunggu' ? 'langkah-tunggu' : status === 'aktif' ? 'border-primary border-2' : ''}"><div class="card-body gap-2">
  <h3 class="flex items-center gap-2 font-semibold"><span class="badge ${status === 'selesai' ? 'badge-success' : status === 'aktif' ? 'badge-primary' : 'badge-ghost'}">${status === 'selesai' ? '✓' : no}</span>${judul}</h3>${isi}</div></section>`;

async function masuk(token) {
  const o = await repo.masuk(token);
  if (!o) {
    app.innerHTML = '<div role="alert" class="alert alert-error alert-soft">Tautan tidak dikenal.</div>';
    return;
  }
  me = o;
  pilih.value = token;
  tab = tabsFor(o)[0][0];
  rekam = { status: 'idle' };
  await tampil();
}

async function tampil() {
  nav.innerHTML = tabsFor(me).map(([k, l]) => `<button data-tab="${k}" class="${k === tab ? 'dock-active' : ''}" ${k === tab ? 'aria-current="page"' : ''}>${IKON[k]}<span class="dock-label">${l}</span></button>`).join('');
  nav.querySelectorAll('button').forEach((b) => (b.onclick = () => { tab = b.dataset.tab; tampil(); }));
  const view = { hari: viewHari, papan: viewPapan, ustadz: viewUstadz, admin: viewAdmin }[tab];
  try {
    const { html, bind } = await view();
    app.innerHTML = html;
    bind?.();
  } catch (e) {
    app.innerHTML = `<div role="alert" class="alert alert-error alert-soft">${esc(e instanceof Ditolak ? 'Tidak diizinkan.' : e.message)}</div>`;
  }
}

// ---------- Pengingat (push) ----------
const kunciBytes = (b64) => Uint8Array.from(atob(b64.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function aktifkanPengingat() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    throw new Error('Peramban ini belum bisa menerima pengingat. Di iPhone: ketuk Bagikan > Tambah ke Layar Utama, lalu buka aplikasi dari ikonnya.');
  }
  if (!VAPID_PUBLIK) throw new Error('Kunci pengingat belum dibuat oleh admin.');
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Izin notifikasi ditolak. Ubah di pengaturan peramban.');
  await navigator.serviceWorker.register('sw.js');
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: kunciBytes(VAPID_PUBLIK) }));
  const json = sub.toJSON();
  await repo.simpanLangganan(me.id, json);
  return json;
}

function viewPengingat() {
  const jam = me.jam ? `Ingatkan saya tiap hari pukul <b>${esc(me.jam)}</b> (${esc(me.zona)})` : 'Jam pengingat belum diatur admin';
  return {
    html: kartu(`<div class="flex items-center justify-between gap-3"><p class="text-sm">🔔 ${jam}</p><button class="btn btn-outline btn-sm" id="ping">Aktifkan</button></div><p id="ping-info" class="text-sm text-base-content/60"></p>`),
    bind() {
      document.getElementById('ping').onclick = async () => {
        const info = document.getElementById('ping-info');
        try {
          const json = await aktifkanPengingat();
          document.getElementById('ping').replaceWith(Object.assign(document.createElement('span'), { className: 'badge badge-success', textContent: 'Pengingat aktif' }));
          // Mode dummy: data ada di memori halaman, jadi disalin manual ke fase5/kirim.mjs untuk uji kirim.
          info.innerHTML = `<details class="collapse collapse-arrow bg-base-200 mt-2"><summary class="collapse-title text-sm">Data uji kirim (dummy)</summary><div class="collapse-content"><textarea class="textarea w-full" readonly rows="4">${esc(JSON.stringify(json))}</textarea></div></details>`;
        } catch (e) {
          info.innerHTML = `<div role="alert" class="alert alert-error alert-soft mt-2">${esc(e.message)}</div>`;
        }
      };
    },
  };
}

// ---------- Hari ini ----------
async function viewHari() {
  const [isi, ping] = [await viewIsiHari(), viewPengingat()];
  return { html: isi.html + ping.html, bind() { ping.bind(); isi.bind?.(); } };
}

async function viewIsiHari() {
  const h = await repo.jadwalHari(me.id);
  const tgl = h.tanggal;
  if (!h.jadwal) {
    return { html: kepala('Latihan hari ini', 'Belum ada latihan untuk hari ini.') + kartu(`<p>Belum ada potongan untuk ${tgl}. Ustadz akan mengaturnya, cek lagi nanti.</p>`) };
  }
  if (h.jadwal.tahap === 2) return viewTabir(h);
  const pas = await repo.pasanganSaya(me.id, tgl);
  const peran = peranHari(tgl, me.id, pas?.id);
  const label = [...new Set(h.baris.map((b) => b.peran))];
  const milik = label[peran === 'A' ? 0 : 1];

  const semua = await repo.daftarSetoran(me.id);
  const mine = semua.find((s) => s.pemilik === me.id && s.tanggal === tgl && s.peran === peran);
  const mineAudio = mine ? (await repo.bacaSetoran(me.id, mine.id)).audio : null;

  const partnerS = pas ? semua.findLast((s) => s.pemilik === pas.id && s.peran === peranLain(peran)) : null;
  const partnerAudio = partnerS ? (await repo.bacaSetoran(me.id, partnerS.id)).audio : null;
  const koreksi = mine ? await repo.daftarKoreksi(me.id, mine.id) : [];

  const baris = h.baris.map((b) => `<p class="arab ${b.peran === milik ? 'milik' : ''}"><span class="badge ${b.peran === milik ? 'badge-primary' : 'badge-ghost'} badge-sm">${esc(b.peran)}${b.peran === milik ? ' · bagianmu' : ''}</span><br>${esc(b.teks)}</p>`).join('');

  const namaPas = pas ? esc(pas.nama) : null;
  const adaGabungan = mine && partnerS;
  const posisi = !mine ? (rekam.status === 'idle' ? 1 : 2) : 3;
  const status = mine && partnerS ? 'Selesai untuk hari ini ✓' : `Langkah ${posisi} dari 3`;

  let setor;
  if (mine) {
    setor = `<p class="text-sm text-base-content/60">Sudah terkirim.</p><audio class="w-full" controls src="${mineAudio}"></audio>`;
  } else if (rekam.status === 'merekam') {
    setor = `<p><span class="badge badge-error animate-pulse">Merekam</span> <span id="timer" class="font-mono">${fmt(0)}</span> / ${fmt(BATAS_DETIK)}</p>
      <button id="berhenti" class="btn btn-primary btn-lg">Berhenti</button>`;
  } else if (rekam.status === 'selesai') {
    setor = `<p>Dengarkan dulu sebelum dikirim:</p><audio class="w-full" controls src="${rekam.url}"></audio>
      <div class="join"><button id="kirim" class="btn btn-primary join-item">Kirim</button><button class="btn btn-outline join-item" id="ulang">Rekam ulang</button></div>`;
  } else {
    setor = `<p class="text-sm text-base-content/60">Ucapkan baris yang bertanda "bagianmu" (${esc(milik)}), tanpa melihat teks. Maksimal ${fmt(BATAS_DETIK)}.</p>
      <button id="rekam" class="btn btn-primary btn-lg">Mulai rekam</button>`;
  }
  const dengar = adaGabungan
    ? `<p class="text-sm text-base-content/60">Rekamanmu dan rekaman ${namaPas} diputar berurutan seperti percakapan.</p><button id="gabung" class="btn btn-primary">Putar percakapan</button>`
    : `<p class="text-sm text-base-content/60">${pas ? `Menunggu ${namaPas} merekam. Kamu bisa memutarnya di sini setelah itu.` : 'Belum ada pasangan minggu ini.'}</p>`;

  return {
    html: `
      ${kepala('Latihan hari ini', `${status}${pas ? ` · Pasanganmu: ${namaPas}` : ''}`)}
      ${langkah(1, 'Baca &amp; hafalkan bagianmu', mine ? 'selesai' : 'aktif', `
        <p class="text-sm text-base-content/60">${esc(h.judul)} · ${tgl}</p>
        <div id="baris">${baris}</div>
        <label class="label cursor-pointer justify-start gap-3"><input type="checkbox" id="samarkan" class="toggle toggle-sm toggle-primary"> Sembunyikan teks untuk menguji hafalan</label>`)}
      ${langkah(2, 'Rekam bagianmu', mine ? 'selesai' : 'aktif', `${setor}<div id="galat" class="text-sm text-error"></div>`)}
      ${langkah(3, 'Dengarkan bersama pasangan', adaGabungan ? 'aktif' : 'tunggu', `${dengar}<audio id="a1" src="${mineAudio ?? ''}"></audio><audio id="a2" src="${partnerAudio ?? ''}"></audio>`)}
      ${koreksi.length ? kartu(`<h3 class="font-semibold">Catatan dari ustadz</h3>${koreksi.map((k) => `<div class="chat chat-start"><div class="chat-bubble">${esc(k.isi)}</div></div>`).join('')}`) : ''}`,
    bind() {
      document.getElementById('samarkan').onchange = (e) => document.getElementById('baris').classList.toggle('samar', e.target.checked);
      document.getElementById('rekam')?.addEventListener('click', () => mulaiRekam(peran, milik));
      document.getElementById('berhenti')?.addEventListener('click', () => recorder?.state === 'recording' && recorder.stop());
      document.getElementById('ulang')?.addEventListener('click', () => { rekam = { status: 'idle' }; tampil(); });
      document.getElementById('kirim')?.addEventListener('click', async () => {
        await repo.tambahSetoran(me.id, { peran: rekam.peran, audio: rekam.url, untuk: rekam.untuk, waktu: new Date() });
        rekam = { status: 'idle' };
        tampil();
      });
      document.getElementById('gabung')?.addEventListener('click', () => {
        const a = new Audio(mineAudio);
        a.onended = () => new Audio(partnerAudio).play();
        a.play();
      });
    },
  };
}

async function mulaiRekam(peran, milik, untuk = null) {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    potongan = [];
    recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (e) => potongan.push(e.data);
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      clearInterval(timer);
      const blob = new Blob(potongan, { type: recorder.mimeType });
      rekam = { status: 'selesai', peran, url: URL.createObjectURL(blob), milik, untuk };
      tampil();
    };
    rekam = { status: 'merekam', peran, milik, untuk };
    recorder.start();
    t0 = Date.now();
    timer = setInterval(() => {
      const d = Math.floor((Date.now() - t0) / 1000);
      const el = document.getElementById('timer');
      if (el) el.textContent = fmt(d);
      if (d >= BATAS_DETIK) recorder.stop();
    }, 250);
    tampil();
  } catch {
    document.getElementById('galat')?.replaceChildren('Mikrofon tidak bisa dipakai. Periksa izin browser.');
  }
}

// ---------- Hari ini, tahap 2 (ta'bir) ----------
// Dua setoran: 'T' (ta'bir sendiri) lalu 'R' (balasan untuk ta'bir pasangan). Akhwat hanya 'T': pasangannya ustadz, yang mendengar di antrean.
function blokRekam(peran, label, sudah, audio, untuk) {
  if (sudah) return `<p class="text-sm text-base-content/60">Sudah terkirim.</p><audio class="w-full my-2" controls src="${audio}"></audio>`;
  if (rekam.peran === peran && rekam.status === 'merekam') {
    return `<p><span class="badge badge-error animate-pulse">Merekam</span> ${label} <span id="timer" class="font-mono">${fmt(0)}</span> / ${fmt(BATAS_DETIK)}</p><button id="berhenti" class="btn btn-primary btn-lg">Berhenti</button>`;
  }
  if (rekam.peran === peran && rekam.status === 'selesai') {
    return `<p>Dengarkan dulu sebelum dikirim:</p><audio class="w-full my-2" controls src="${rekam.url}"></audio>
      <div class="join"><button id="kirim" class="btn btn-primary join-item">Kirim</button><button class="btn btn-outline join-item" id="ulang">Rekam ulang</button></div>`;
  }
  return `<button data-rekam="${peran}" data-untuk="${untuk ?? ''}" class="btn btn-primary btn-lg">Mulai rekam ${label}</button>`;
}

async function viewTabir(h) {
  const { tanggal: tgl, jadwal: j } = h;
  const semua = await repo.daftarSetoran(me.id);
  const pas = await repo.pasanganSaya(me.id, tgl);
  const ambilAudio = async (s) => (s ? (await repo.bacaSetoran(me.id, s.id)).audio : null);
  const mineT = semua.find((s) => s.pemilik === me.id && s.tanggal === tgl && s.peran === 'T');
  const mineR = semua.find((s) => s.pemilik === me.id && s.tanggal === tgl && s.peran === 'R');
  const asalT = pas ? semua.findLast((s) => s.pemilik === pas.id && s.peran === 'T' && s.tanggal === tgl) : null;
  const koreksi = (await Promise.all([mineT, mineR].filter(Boolean).map((s) => repo.daftarKoreksi(me.id, s.id)))).flat();

  const balas = !pas
    ? '<p class="text-sm text-base-content/60">Kamu berpasangan dengan ustadz: beliau mendengar ta\'birmu langsung di layar Koreksi, jadi tidak ada balasan.</p>'
    : !asalT
      ? `<p class="text-sm text-base-content/60">Menunggu ta'bir ${esc(pas.nama)}. Setelah itu kamu bisa mendengar dan membalasnya di sini.</p>`
      : `<p>Dengarkan ta'bir ${esc(pas.nama)}, lalu balas:</p><audio class="w-full" controls src="${await ambilAudio(asalT)}"></audio>
         ${blokRekam('R', 'balasan', mineR, await ambilAudio(mineR), asalT.id)}`;
  const selesaiT = !!mineT;
  const info = !selesaiT ? 'Langkah 1 dari 2' : pas && !mineR ? 'Langkah 2 dari 2' : 'Selesai untuk hari ini ✓';
  return {
    html: `
      ${kepala('Latihan hari ini', `${info}${pas ? ` · Pasanganmu: ${esc(pas.nama)}` : ' · Pasanganmu: ustadz'}`)}
      ${kartu(`<p class="text-sm text-base-content/60">Ta'bir · ${tgl}</p><p class="text-lg">Tema: <b>${esc(j.tema)}</b></p>${j.target ? `<p class="text-sm">Target struktur: <b>${esc(j.target)}</b></p>` : ''}<p class="text-sm text-base-content/60">Ceritakan tema ini dengan kata-katamu sendiri dalam bahasa Arab.</p>`)}
      ${langkah(1, "Rekam ceritamu", selesaiT ? 'selesai' : 'aktif', `${blokRekam('T', "ceritamu", mineT, await ambilAudio(mineT))}<div id="galat" class="text-sm text-error"></div>`)}
      ${pas ? langkah(2, `Balas ${esc(pas.nama)}`, mineR ? 'selesai' : asalT ? 'aktif' : 'tunggu', balas) : kartu(balas)}
      ${koreksi.length ? kartu(`<h3 class="font-semibold">Catatan dari ustadz</h3>${koreksi.map((k) => `<div class="chat chat-start"><div class="chat-bubble">${esc(k.isi)}</div></div>`).join('')}`) : ''}`,
    bind() {
      app.querySelectorAll('[data-rekam]').forEach((b) => (b.onclick = () => mulaiRekam(b.dataset.rekam, '', b.dataset.untuk || null)));
      document.getElementById('berhenti')?.addEventListener('click', () => recorder?.state === 'recording' && recorder.stop());
      document.getElementById('ulang')?.addEventListener('click', () => { rekam = { status: 'idle' }; tampil(); });
      document.getElementById('kirim')?.addEventListener('click', async () => {
        await repo.tambahSetoran(me.id, { peran: rekam.peran, audio: rekam.url, untuk: rekam.untuk, waktu: new Date() });
        rekam = { status: 'idle' };
        tampil();
      });
    },
  };
}

// ---------- Papan ----------
async function viewPapan() {
  const rows = await repo.papan();
  return {
    html: `${kepala('Kelas', 'Siapa yang sudah latihan hari ini, dan berapa hari berturut-turut.')}
      ${kartu(`<ul class="list">${rows.map((r) => `<li class="list-row items-center ${r.id === me.id ? 'bg-primary/10 rounded-box' : ''}">
        <div class="avatar avatar-placeholder"><div class="bg-neutral text-neutral-content w-10 rounded-full"><span>${esc(r.nama.trim()[0])}</span></div></div>
        <div class="list-col-grow"><b>${esc(r.nama)}${r.id === me.id ? ' (kamu)' : ''}</b><br><span class="text-sm text-base-content/60">🔥 ${r.rangkaian} hari</span></div>
        ${r.sudahHariIni ? '<span class="badge badge-success">✓ Sudah</span>' : '<span class="badge badge-ghost">Belum</span>'}</li>`).join('')}</ul>
        <p class="text-xs text-base-content/60">Libur 1 hari tidak memutus rangkaian; libur 2 hari berturut-turut baru memutus.</p>`)}`,
  };
}

// ---------- Ustadz ----------
async function viewUstadz() {
  const antrean = await repo.antreanUstadz(me.id);
  const jadwal = await repo.daftarJadwal(me.id);
  const hiwar = await repo.daftarHiwar();
  const hariIni = hariLokal(me.zona, new Date());
  const belum = antrean.filter((x) => !x.sudahDikoreksi);
  const kartuSetoran = (x) => `<div class="card card-sm bg-base-200 mb-2"><div class="card-body gap-2">
      <div class="flex items-center justify-between"><b>${esc(x.nama)}</b><span class="text-sm text-base-content/60">bagian ${esc(x.peran)}</span></div>
      <audio class="w-full" controls src="${x.audio}"></audio>
      ${x.sudahDikoreksi ? '<span class="badge badge-success">✓ Sudah dikoreksi</span>' : `<textarea class="textarea w-full" rows="2" data-koreksi="${x.id}" placeholder="Tulis catatan untuk ${esc(x.nama)}"></textarea>
      <button class="btn btn-primary btn-sm self-start" data-kirim="${x.id}">Kirim catatan</button>`}
    </div></div>`;
  return {
    html: `${kepala('Koreksi', belum.length ? `${belum.length} setoran menunggu catatanmu hari ini.` : 'Tidak ada setoran yang menunggu.')}
      ${kartu(`<h3 class="font-semibold">Setoran hari ini</h3>${antrean.length ? [...belum, ...antrean.filter((x) => x.sudahDikoreksi)].map(kartuSetoran).join('') : '<p class="text-sm text-base-content/60">Belum ada setoran hari ini.</p>'}`)}
      ${kartu(`<h3 class="font-semibold">Atur latihan berikutnya</h3>
        <form id="jadwal">
          <div role="tablist" class="tabs tabs-box mb-2"><label class="tab flex-1"><input type="radio" name="tahap" value="1" checked>Hiwar (dialog)</label><label class="tab flex-1"><input type="radio" name="tahap" value="2">Ta'bir (bebas)</label></div>
          <fieldset class="fieldset"><legend class="fieldset-legend">Tanggal</legend><input class="input w-full" type="date" name="tanggal" value="${hariIni}" required></fieldset>
          <div data-tahap="1"><fieldset class="fieldset"><legend class="fieldset-legend">Hiwar</legend><select class="select w-full" name="hiwarId">${hiwar.map((h) => `<option value="${h.id}">${esc(h.judul)}</option>`).join('')}</select></fieldset>
            <div class="grid grid-cols-2 gap-2"><fieldset class="fieldset"><legend class="fieldset-legend">Dari baris</legend><input class="input w-full" type="number" name="dari" value="1" min="1"></fieldset>
              <fieldset class="fieldset"><legend class="fieldset-legend">Sampai baris</legend><input class="input w-full" type="number" name="sampai" min="1"></fieldset></div></div>
          <div data-tahap="2" class="hidden"><fieldset class="fieldset"><legend class="fieldset-legend">Tema</legend><input class="input w-full" name="tema"></fieldset>
            <fieldset class="fieldset"><legend class="fieldset-legend">Target struktur (opsional)</legend><input class="input w-full" name="target" placeholder="mis. pakai fi'il madhi"></fieldset></div>
          <button class="btn btn-primary mt-2">Simpan jadwal</button>
        </form>
        <p class="text-sm text-base-content/60">Sudah terjadwal:</p><div class="flex flex-wrap gap-1">${jadwal.map((j) => `<span class="badge badge-outline">${j.tanggal} · ${j.tahap === 2 ? "ta'bir" : 'hiwar'}</span>`).join('') || '<span class="text-sm">–</span>'}</div>`)}`,
    bind() {
      app.querySelectorAll('[data-kirim]').forEach((b) => (b.onclick = async () => {
        const isi = app.querySelector(`[data-koreksi="${b.dataset.kirim}"]`).value.trim();
        if (!isi) return;
        await repo.tambahKoreksi(me.id, b.dataset.kirim, { isi });
        tampil();
      }));
      const fj = document.getElementById('jadwal');
      fj.onchange = () => app.querySelectorAll('[data-tahap]').forEach((d) => d.classList.toggle('hidden', d.dataset.tahap !== fj.tahap.value));
      fj.onsubmit = async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.target));
        await repo.jadwalSimpan(me.id, { tanggal: f.tanggal, tahap: Number(f.tahap), hiwarId: f.hiwarId, dari: Number(f.dari), sampai: Number(f.sampai) || undefined, tema: f.tema, target: f.target });
        tampil();
      };
    },
  };
}

// ---------- Admin (tanpa audio) ----------
async function viewAdmin() {
  const orang = await repo.bacaOrang();
  const pasangan = await repo.pasanganTabel(me.id, hariLokal('Asia/Jakarta', new Date()));
  return {
    html: `${kepala('Atur', 'Peserta, jam pengingat, pasangan mingguan, dan teks hiwar.')}
      ${kartu(`<h3 class="font-semibold">Peserta</h3>
        <div class="divide-y divide-base-200">${orang.map((o) => `<div class="py-3 flex flex-col gap-2"><div class="flex items-center justify-between gap-2"><b>${esc(o.nama)}</b><span class="badge badge-ghost badge-sm">${esc(o.peran.join(', '))} · ${esc(o.zona)}</span></div>
          ${o.peran.includes('peserta') ? `<div class="flex items-center gap-2"><label class="text-sm text-base-content/60 flex items-center gap-2">Pengingat <input type="time" aria-label="Jam pengingat ${esc(o.nama)}" data-jam="${o.id}" value="${esc(o.jam)}" class="input input-sm w-auto"></label>
            <button class="btn btn-ghost btn-sm ml-auto" data-ulang="${o.id}">Tautan baru</button></div>` : ''}</div>`).join('')}</div><div id="tautan" class="text-sm text-base-content/60 break-all"></div>`)}
      ${kartu(`<h3 class="font-semibold">Pasangan minggu ini</h3><div class="flex flex-wrap gap-2">${pasangan.map(([a, b]) => `<span class="badge badge-lg badge-outline">${esc(a)} ↔ ${esc(b)}</span>`).join('')}</div>`)}
      ${kartu(`<h3 class="font-semibold">Tambah hiwar</h3>
        <form id="hiwar">
          <fieldset class="fieldset"><legend class="fieldset-legend">Judul</legend><input class="input w-full" name="judul" required></fieldset>
          <fieldset class="fieldset"><legend class="fieldset-legend">Isi: satu baris per ucapan, format <code>nama tokoh | teks</code></legend>
            <textarea class="textarea w-full" name="baris" rows="6" required placeholder="الرجل | السلام عليكم"></textarea></fieldset>
          <button class="btn btn-primary">Simpan hiwar</button>
        </form>`)}`,
    bind() {
      app.querySelectorAll('[data-jam]').forEach((i) => (i.onchange = async () => {
        try { await repo.setJam(me.id, i.dataset.jam, i.value); } catch (e) { alert(e.message); }
      }));
      app.querySelectorAll('[data-ulang]').forEach((b) => (b.onclick = async () => {
        const token = await repo.buatUlangToken(me.id, b.dataset.ulang);
        document.getElementById('tautan').textContent = `Tautan baru: ${location.origin}${location.pathname}?t=${token}`;
      }));
      document.getElementById('hiwar').onsubmit = async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.target));
        const baris = f.baris.split('\n').map((x) => x.trim()).filter(Boolean).map((x, i) => {
          const [peran, ...teks] = x.split('|');
          return { no: i + 1, peran: peran.trim(), teks: teks.join('|').trim() };
        });
        await repo.tambahHiwar(me.id, { judul: f.judul, baris });
        tampil();
      };
    },
  };
}

// ---------- Mulai ----------
pilih.innerHTML = dummy.orang.map((o) => `<option value="${o.token}">${esc(o.nama)}</option>`).join('');
pilih.onchange = () => masuk(pilih.value);
const url = new URL(location.href).searchParams;
const awal = url.get('t') ?? 'tok-i1';
await masuk(awal);
if (url.get('tab') && tabsFor(me).some(([k]) => k === url.get('tab'))) { tab = url.get('tab'); tampil(); }
