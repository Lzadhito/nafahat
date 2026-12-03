-- DRAFT, belum dijalankan di mana pun. Mencerminkan src/lib/akses.js (bolehDengar).
-- Sebelum dipakai: tentukan cara tautan token dipetakan ke auth.uid() (lihat README).

create table orang (
  id uuid primary key,
  nama text not null,
  peran text[] not null,               -- 'peserta' | 'ustadz' | 'admin'
  gender text check (gender in ('ikhwan', 'akhwat')),  -- null untuk ustadz
  zona text not null,                  -- zona IANA, mis. 'Asia/Jakarta'
  jam_pengingat time,
  token_hash text                      -- hash, bukan token mentah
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

alter table setoran enable row level security;
alter table koreksi enable row level security;

create policy setoran_baca on setoran for select
  using (boleh_dengar(pemilik));

create policy setoran_tulis on setoran for insert
  with check (pemilik = auth.uid());

create policy koreksi_baca on koreksi for select
  using (exists (select 1 from setoran s where s.id = setoran_id and boleh_dengar(s.pemilik)));

create policy koreksi_tulis on koreksi for insert
  with check ('ustadz' = any(peran_saya()));

-- Storage: bucket audio juga harus memakai aturan yang sama (belum ditulis, perlu keputusan soal pemetaan path).
