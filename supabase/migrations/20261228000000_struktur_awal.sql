-- Struktur awal wedding planner (per 28 Desember 2026).
-- Hanya untuk proyek Supabase BARU. Jangan dijalankan di database yang sudah berisi.

create table public.members (
  email text primary key check (email = lower(email)),
  nama text,
  role text not null check (role in ('admin', 'keluarga', 'lihat'))
);

create table public.wedding (
  id integer primary key default 1 check (id = 1),
  nama_pasangan text,
  tanggal date,
  lokasi text
);

create table public.tasks (
  id bigint generated always as identity primary key,
  judul text not null,
  tenggat date,
  penanggung_jawab text,
  selesai boolean not null default false
);

create table public.guests (
  id bigint generated always as identity primary key,
  nama text not null,
  kelompok text,
  jumlah integer not null default 1,
  status_rsvp text default 'belum'
);

create table public.events (
  id bigint generated always as identity primary key,
  jam time,
  kegiatan text not null,
  petugas text
);

create table public.vendors (
  id bigint generated always as identity primary key,
  nama text not null,
  jenis text,
  kontak text,
  harga bigint,
  status text
);

create table public.budget_items (
  id bigint generated always as identity primary key,
  kategori text not null,
  rencana bigint default 0,
  realisasi bigint default 0,
  jatuh_tempo date
);

create schema if not exists private;
grant usage on schema private to authenticated;

create or replace function private.peran()
returns text
language sql
stable
security definer
set search_path to ''
as $$
  select role from public.members
  where email = lower(auth.jwt() ->> 'email')
$$;

revoke execute on function private.peran() from public;
grant execute on function private.peran() to authenticated;

alter table public.members enable row level security;
alter table public.wedding enable row level security;
alter table public.tasks enable row level security;
alter table public.guests enable row level security;
alter table public.events enable row level security;
alter table public.vendors enable row level security;
alter table public.budget_items enable row level security;

revoke all on public.members, public.wedding, public.tasks, public.guests, public.events, public.vendors, public.budget_items
  from anon, authenticated;
grant select, insert, update, delete on public.members, public.wedding, public.tasks, public.guests, public.events, public.vendors, public.budget_items
  to authenticated;

create policy lihat_diri on public.members for select to authenticated
  using (email = lower(auth.jwt() ->> 'email'));
create policy admin_semua on public.members for all to authenticated
  using (private.peran() = 'admin')
  with check (private.peran() = 'admin');
create policy admin_semua on public.wedding for all to authenticated
  using (private.peran() = 'admin')
  with check (private.peran() = 'admin');
create policy admin_semua on public.tasks for all to authenticated
  using (private.peran() = 'admin')
  with check (private.peran() = 'admin');
create policy admin_semua on public.guests for all to authenticated
  using (private.peran() = 'admin')
  with check (private.peran() = 'admin');
create policy admin_semua on public.events for all to authenticated
  using (private.peran() = 'admin')
  with check (private.peran() = 'admin');
create policy admin_semua on public.vendors for all to authenticated
  using (private.peran() = 'admin')
  with check (private.peran() = 'admin');
create policy admin_semua on public.budget_items for all to authenticated
  using (private.peran() = 'admin')
  with check (private.peran() = 'admin');
create policy anggota_lihat on public.wedding for select to authenticated
  using (private.peran() is not null);
create policy anggota_lihat on public.tasks for select to authenticated
  using (private.peran() is not null);
create policy anggota_lihat on public.guests for select to authenticated
  using (private.peran() is not null);
create policy anggota_lihat on public.events for select to authenticated
  using (private.peran() is not null);
create policy keluarga_ubah on public.tasks for all to authenticated
  using (private.peran() = 'keluarga')
  with check (private.peran() = 'keluarga');
create policy keluarga_ubah on public.guests for all to authenticated
  using (private.peran() = 'keluarga')
  with check (private.peran() = 'keluarga');
create policy keluarga_ubah on public.events for all to authenticated
  using (private.peran() = 'keluarga')
  with check (private.peran() = 'keluarga');

-- Setelah dijalankan, tambahkan admin pertama secara manual (jangan simpan email di repo).
