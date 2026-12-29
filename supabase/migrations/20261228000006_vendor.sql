-- Detail vendor. Kolom "harga" tetap dipakai sebagai harga penawaran.
alter table public.vendors
  add column if not exists telepon text,
  add column if not exists alamat text,
  add column if not exists harga_deal bigint check (harga_deal >= 0),
  add column if not exists catatan text;
