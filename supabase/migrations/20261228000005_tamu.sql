-- Detail tamu dan undangan WhatsApp. Aman dijalankan berulang.
alter table public.guests
  add column if not exists pihak text check (pihak in ('pria','wanita')),
  add column if not exists whatsapp text,
  add column if not exists status_undangan text not null default 'belum'
    check (status_undangan in ('belum','terkirim')),
  add column if not exists jumlah_hadir integer check (jumlah_hadir >= 0);

alter table public.wedding
  add column if not exists link_undangan text,
  add column if not exists pesan_undangan text;
