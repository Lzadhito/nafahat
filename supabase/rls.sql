-- DRAFT, diuji pada Postgres sementara (seed-produksi), belum dijalankan di proyek Supabase produksi. Mencerminkan src/lib/akses.js (bolehDengar).
-- Sebelum dipakai: tentukan cara tautan token dipetakan ke auth.uid() (lihat README).

create table orang (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  peran text[] not null,               -- 'peserta' | 'ustadz' | 'admin'
  gender text check (gender in ('ikhwan', 'akhwat')),  -- null untuk ustadz
  zona text not null,                  -- zona IANA, mis. 'Asia/Jakarta'
  jam_pengingat time,
  token_hash text not null unique      -- SHA-256 (hex) dari token acak 128-bit, bukan token mentah
);

-- Pengaturan kelas: satu baris saja (kolom id selalu true). Diisi oleh seed produksi.
create table pengaturan (
  id boolean primary key default true check (id),
  ukuran_potongan int not null default 8 check (ukuran_potongan between 1 and 40)  -- baris per hari; 8 = 4 pasang
);

create table setoran (
  id uuid primary key default gen_random_uuid(),
  pemilik uuid not null references orang(id),
  tanggal date not null,               -- hari lokal pemilik, dihitung saat rekam
  peran text not null,
  audio_path text not null,
  waktu timestamptz not null default now()
);

create table koreksi (
  id uuid primary key default gen_random_uuid(),
  setoran_id uuid not null references setoran(id),
  isi text,
  audio_path text,
  waktu timestamptz not null default now()
);

-- Fungsi bantu: peran orang yang sedang login.
create function peran_saya() returns text[] language sql stable security definer as $$
  select peran from orang where id = auth.uid()
$$;

-- Aturan inti: pemilik atau ustadz saja.
create function boleh_dengar(p_pemilik uuid) returns boolean language sql stable security definer as $$
  select 'ustadz' = any(peran_saya()) or auth.uid() = p_pemilik
$$;

-- Pustaka hiwar (teks dari buku, dimuat dari berkas ekstraksi yang TIDAK ada di git). Teks saja, tanpa gambar halaman.
create table hiwar (
  id text primary key,                 -- mis. 'aby2a-u1-1'
  judul text not null,
  unit int,
  urutan int,
  halaman_buku int,
  status text not null default 'belum diperiksa' check (status in ('belum diperiksa', 'diperiksa')),
  baris jsonb not null                 -- [{ no, peran, teks, ragu? }]
);

alter table orang enable row level security;
alter table pengaturan enable row level security;
alter table hiwar enable row level security;
alter table setoran enable row level security;
alter table koreksi enable row level security;

-- Daftar orang: anggota kelas membaca, kecuali token_hash (tidak pernah keluar ke klien).
-- Penulisan hanya lewat kunci service (seed produksi, admin lewat server); tanpa kebijakan tulis untuk klien.
revoke all on orang from anon, authenticated;
grant select (id, nama, peran, gender, zona, jam_pengingat) on orang to authenticated;

create policy orang_baca on orang for select
  using (auth.uid() is not null);

-- Pengaturan: anggota membaca, admin mengubah. Tidak ada insert/delete untuk klien (barisnya dibuat oleh seed).
create policy pengaturan_baca on pengaturan for select
  using (auth.uid() is not null);

create policy pengaturan_ubah on pengaturan for update
  using ('admin' = any(peran_saya()))
  with check ('admin' = any(peran_saya()));

create policy setoran_baca on setoran for select
  using (boleh_dengar(pemilik));

create policy setoran_tulis on setoran for insert
  with check (pemilik = auth.uid());

create policy koreksi_baca on koreksi for select
  using (exists (select 1 from setoran s where s.id = setoran_id and boleh_dengar(s.pemilik)));

create policy koreksi_tulis on koreksi for insert
  with check ('ustadz' = any(peran_saya()));

-- Hiwar: semua anggota kelas boleh membaca (seluruh teks, bukan hanya potongan hari ini); ustadz menyunting;
-- admin hanya memuat hiwar baru dari berkas (insert), tidak menyunting yang ada.
-- Aturan kunci struktur (jumlah dan urutan baris tidak berubah setelah dijadwalkan) ditegakkan di trigger sebelum update:
-- tolak update jika jadwal.hiwar_id merujuk hiwar ini dan jumlah/urutan baris berbeda. (Tabel jadwal belum didraf.)
create policy hiwar_baca on hiwar for select
  using (auth.uid() is not null);

create policy hiwar_muat on hiwar for insert
  with check ('admin' = any(peran_saya()));

create policy hiwar_sunting on hiwar for update
  using ('ustadz' = any(peran_saya()))
  with check ('ustadz' = any(peran_saya()));

-- Storage: bucket audio juga harus memakai aturan yang sama (belum ditulis, perlu keputusan soal pemetaan path).
