drop policy "Read own achievements" on public.achievements;
grant select on public.achievements to anon;
create policy "Visitors read achievements of public profiles" on public.achievements for select to anon
  using (user_id in (select m.user_id from public.community_members m where m.username <> ''));
create policy "Read own or visible achievements" on public.achievements for select to authenticated
  using (user_id = (select auth.uid()) or (user_id in (select m.user_id from public.community_members m) and not private.blocked_with(user_id)));