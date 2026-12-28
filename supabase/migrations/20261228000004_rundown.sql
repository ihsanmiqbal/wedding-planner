-- Rundown akad dan resepsi. Aman dijalankan berulang.
alter table public.events
  add column if not exists jenis text check (jenis in ('akad','resepsi')),
  add column if not exists jam_selesai time,
  add column if not exists lokasi text,
  add column if not exists catatan text,
  add column if not exists urutan integer check (urutan > 0),
  add column if not exists status text not null default 'belum'
    check (status in ('belum','berlangsung','selesai'));
