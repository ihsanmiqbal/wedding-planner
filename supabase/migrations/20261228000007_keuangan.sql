-- Kontrak, tagihan, dan pembayaran dipisah. Hanya admin. Aman dijalankan berulang.
create table if not exists public.kontrak (
  id bigint generated always as identity primary key,
  vendor_id bigint references public.vendors(id) on delete set null,
  nama text not null,
  kategori text not null,
  nilai bigint not null check (nilai >= 0)
);
create table if not exists public.tagihan (
  id bigint generated always as identity primary key,
  kontrak_id bigint not null references public.kontrak(id) on delete cascade,
  jenis text not null check (jenis in ('dp','termin','pelunasan')),
  nominal bigint not null check (nominal > 0),
  jatuh_tempo date,
  unique (id, kontrak_id)
);
create table if not exists public.pembayaran (
  id bigint generated always as identity primary key,
  kontrak_id bigint not null references public.kontrak(id) on delete restrict,
  tagihan_id bigint,
  tanggal date not null default current_date,
  nominal bigint not null check (nominal > 0),
  sumber_dana text,
  catatan text,
  foreign key (tagihan_id, kontrak_id) references public.tagihan(id, kontrak_id)
    on delete set null (tagihan_id)
);

alter table public.kontrak enable row level security;
alter table public.tagihan enable row level security;
alter table public.pembayaran enable row level security;
revoke all on public.kontrak, public.tagihan, public.pembayaran from anon, authenticated;
grant select, insert, update, delete on public.kontrak, public.tagihan, public.pembayaran
  to authenticated;
drop policy if exists admin_semua on public.kontrak;
drop policy if exists admin_semua on public.tagihan;
drop policy if exists admin_semua on public.pembayaran;
create policy admin_semua on public.kontrak for all to authenticated
  using (private.peran() = 'admin') with check (private.peran() = 'admin');
create policy admin_semua on public.tagihan for all to authenticated
  using (private.peran() = 'admin') with check (private.peran() = 'admin');
create policy admin_semua on public.pembayaran for all to authenticated
  using (private.peran() = 'admin') with check (private.peran() = 'admin');

-- Angka "sudah dibayar" yang lama dipindahkan menjadi pembayaran (sekali saja).
do $$
declare b record; k bigint;
begin
  for b in select * from public.budget_items where realisasi > 0 loop
    insert into public.kontrak (nama, kategori, nilai)
      values ('Data lama: ' || b.kategori, b.kategori, b.realisasi) returning id into k;
    insert into public.pembayaran (kontrak_id, nominal, catatan)
      values (k, b.realisasi, 'Dipindahkan dari anggaran lama');
    update public.budget_items set realisasi = 0 where id = b.id;
  end loop;
end $$;
