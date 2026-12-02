-- DRAFT, belum dijalankan di mana pun. Mencerminkan fase1/akses.mjs (bolehDengar, pasanganMinggu).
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

create table pasangan (
  minggu int not null,
  a uuid not null references orang(id),
  b uuid not null references orang(id),
  primary key (minggu, a)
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

create function pasangan_saya(p_tanggal date) returns uuid language sql stable security definer as $$
  select case when a = auth.uid() then b else a end
  from pasangan
  where minggu = floor((p_tanggal - date '1970-01-05') / 7)  -- Senin sebagai awal minggu
    and auth.uid() in (a, b)
$$;

-- Aturan inti: pemilik, ustadz, atau pasangan minggu itu (ikhwan saja).
create function boleh_dengar(p_pemilik uuid, p_tanggal date) returns boolean language sql stable security definer as $$
  select
    'ustadz' = any(peran_saya())
    or auth.uid() = p_pemilik
    or (
      exists (select 1 from orang where id = p_pemilik and gender = 'ikhwan')
      and pasangan_saya(p_tanggal) = p_pemilik
    )
$$;

alter table setoran enable row level security;
alter table koreksi enable row level security;

create policy setoran_baca on setoran for select
  using (boleh_dengar(pemilik, tanggal));

create policy setoran_tulis on setoran for insert
  with check (pemilik = auth.uid());

create policy koreksi_baca on koreksi for select
  using (exists (select 1 from setoran s where s.id = setoran_id and boleh_dengar(s.pemilik, s.tanggal)));

create policy koreksi_tulis on koreksi for insert
  with check ('ustadz' = any(peran_saya()));

-- Storage: bucket audio juga harus memakai aturan yang sama (belum ditulis, perlu keputusan soal pemetaan path).
