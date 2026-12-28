-- Cabut hak yang tidak dipakai aplikasi. Aman dijalankan berulang.
revoke truncate, references, trigger on public.members, public.wedding, public.tasks, public.guests, public.events, public.vendors, public.budget_items
  from anon, authenticated;

revoke execute on function private.peran() from public;
grant execute on function private.peran() to authenticated;
