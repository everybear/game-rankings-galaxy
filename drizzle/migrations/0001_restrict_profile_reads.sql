create or replace function public.is_writer(_user_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = 'writer') $$;
revoke execute on function public.is_writer(uuid) from public;
grant execute on function public.is_writer(uuid) to anon, authenticated, service_role;

drop policy "Anyone reads profiles" on public.profiles;
create policy "Visitors read writer profiles" on public.profiles for select to anon using (public.is_writer(id));
create policy "Read writer or own profile" on public.profiles for select to authenticated using (id = (select auth.uid()) or public.is_writer(id));