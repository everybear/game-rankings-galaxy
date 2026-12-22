CREATE OR REPLACE FUNCTION public.set_team_permission(_user uuid, _role app_role, _enabled boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare member_name text;
begin
  if not public.has_role(auth.uid(), 'team_manager') then
    raise exception 'Only team managers can change permissions';
  end if;
  -- Nobody approves their own extra access: a second manager has to grant it.
  if _enabled and _user = auth.uid() then
    raise exception 'You cannot give yourself a permission. Ask another team manager.';
  end if;
  if not exists (select 1 from public.user_roles where user_id = _user and role = 'writer') then
    raise exception 'This person is not on the team';
  end if;
  select coalesce(nullif(btrim(p.display_name), ''), u.email::text, 'Former teammate') into member_name
  from auth.users u left join public.profiles p on p.id = u.id where u.id = _user;
  if _enabled then
    if not exists (select 1 from public.user_roles where user_id = _user and role = _role) then
      insert into public.user_roles (user_id, role) values (_user, _role);
      perform public.record_team_activity('permission_granted', coalesce(member_name, 'Former teammate'), _role::text);
    end if;
    return;
  end if;
  if _role in ('team_manager', 'writer')
     and exists (select 1 from public.user_roles where user_id = _user and role = 'team_manager')
     and (select count(*) from public.user_roles where role = 'team_manager') <= 1 then
    raise exception 'At least one person must be able to manage the team';
  end if;
  if _role = 'writer' then
    delete from public.user_roles where user_id = _user;
    delete from public.team_invite_links where token is not null;
    perform public.record_team_activity('member_removed', coalesce(member_name, 'Former teammate'));
  else
    delete from public.user_roles where user_id = _user and role = _role;
    if _role = 'publisher' then
      delete from public.team_invite_links where can_publish;
    end if;
    if _role = 'team_manager' then
      delete from public.team_invite_links where created_by = _user;
    end if;
    perform public.record_team_activity('permission_revoked', coalesce(member_name, 'Former teammate'), _role::text);
  end if;
end $function$;

DROP POLICY "Resolve reports as writer" ON public.community_reports;
CREATE POLICY "Resolve reports about others as writer" ON public.community_reports
  FOR UPDATE TO authenticated
  USING (
    (SELECT public.has_role((SELECT auth.uid()), 'writer'::public.app_role))
    AND NOT EXISTS (SELECT 1 FROM public.game_logs l WHERE l.id = community_reports.log_id AND l.user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    (SELECT public.has_role((SELECT auth.uid()), 'writer'::public.app_role))
    AND NOT EXISTS (SELECT 1 FROM public.game_logs l WHERE l.id = community_reports.log_id AND l.user_id = (SELECT auth.uid()))
  );