-- Detail checklist. Aman dijalankan berulang.
alter table public.tasks
  add column if not exists tahap text
    check (tahap in ('12b','10b','8b','6b','4b','3b','2b','1b','1m','h')),
  add column if not exists kategori text,
  add column if not exists prioritas text not null default 'sedang'
    check (prioritas in ('tinggi','sedang','rendah')),
  add column if not exists status text not null default 'belum'
    check (status in ('belum','dikerjakan','selesai')),
  add column if not exists catatan text;

update public.tasks set status = 'selesai' where selesai and status <> 'selesai';
