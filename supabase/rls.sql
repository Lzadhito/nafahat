-- DRAFT USANG: Supabase tidak dipakai; digantikan skema D1 oleh `worker-d1-backend` (folder ini akan dihapus di sana).
-- Isi di bawah hanya diperbarui agar seed produksi dan uji lamanya tetap konsisten. DRAFT, diuji pada Postgres sementara (seed-produksi), belum dijalankan di proyek Supabase produksi. Mencerminkan src/lib/akses.js (bolehDengar).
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
  -- Jadwal kelas nahwu (awal minggu tugas rekaman): hari 0-6 (0 = Minggu), jam 'HH:MM', zona IANA. Awal: Selasa 05:15 WIB.
  kelas_hari int not null default 2 check (kelas_hari between 0 and 6),
  kelas_jam text not null default '05:15' check (kelas_jam ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  kelas_zona text not null default 'Asia/Jakarta'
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

alter table orang enable row level security;
alter table pengaturan enable row level security;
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

-- Storage: bucket audio juga harus memakai aturan yang sama (belum ditulis, perlu keputusan soal pemetaan path).
