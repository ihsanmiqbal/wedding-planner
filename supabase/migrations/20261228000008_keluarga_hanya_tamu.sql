-- =========================================================
-- Keluarga hanya boleh mengubah data tamu (guests).
-- Tugas (tasks) dan rundown (events) menjadi baca saja.
-- =========================================================

drop policy if exists keluarga_ubah on public.tasks;
drop policy if exists keluarga_ubah on public.events;

drop policy if exists keluarga_baca on public.tasks;
drop policy if exists keluarga_baca on public.events;

create policy keluarga_baca
  on public.tasks
  for select
  to authenticated
  using (private.peran() = 'keluarga');

create policy keluarga_baca
  on public.events
  for select
  to authenticated
  using (private.peran() = 'keluarga');

drop policy if exists keluarga_ubah on public.guests;

create policy keluarga_ubah
  on public.guests
  for all
  to authenticated
  using (private.peran() = 'keluarga')
  with check (private.peran() = 'keluarga');
