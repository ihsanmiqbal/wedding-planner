-- Profil pernikahan. Aman dijalankan berulang.
alter table public.wedding
  add column if not exists nama_pria text,
  add column if not exists nama_wanita text,
  add column if not exists lokasi_akad text,
  add column if not exists lokasi_resepsi text,
  add column if not exists tema text,
  add column if not exists deskripsi text;

update public.wedding set lokasi_akad = lokasi where lokasi_akad is null;

-- Total anggaran dipisah supaya hanya admin yang bisa membacanya.
create table if not exists public.wedding_anggaran (
  id integer primary key default 1 check (id = 1),
  total bigint not null default 0 check (total >= 0)
);
alter table public.wedding_anggaran enable row level security;
revoke all on public.wedding_anggaran from anon, authenticated;
grant select, insert, update, delete on public.wedding_anggaran to authenticated;
drop policy if exists admin_semua on public.wedding_anggaran;
create policy admin_semua on public.wedding_anggaran for all to authenticated
  using (private.peran() = 'admin')
  with check (private.peran() = 'admin');
