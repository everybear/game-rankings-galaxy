CREATE OR REPLACE FUNCTION public.add_team_member(_email text, _can_publish boolean, _can_manage_team boolean)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare uid uuid;
declare clean text := lower(btrim(_email));
declare member_name text;
declare was_member boolean := false;
declare access_summary text := case
  when _can_publish and _can_manage_team then 'Can publish and manage the team'
  when _can_publish then 'Can publish'
  when _can_manage_team then 'Can manage the team'
  else 'Drafts only'
end;
begin
  if not public.has_role(auth.uid(), 'team_manager') then
    raise exception 'Only team managers can add teammates';
  end if;
  if clean !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Enter a valid email address';
  end if;
  select id into uid from auth.users where lower(email) = clean limit 1;
  -- Nobody approves their own extra access: a second manager has to grant it.
  if uid = auth.uid() then
    raise exception 'You cannot give yourself a permission. Ask another team manager.';
  end if;
  if uid is null then
    delete from public.team_invites where lower(email) = clean;
    insert into public.team_invites (email, can_publish, can_manage_team) values (clean, _can_publish, _can_manage_team);
    perform public.record_team_activity('member_invited', clean, access_summary);
    return 'invited';
  end if;
  select coalesce(nullif(btrim(p.display_name), ''), u.email::text, clean) into member_name
  from auth.users u left join public.profiles p on p.id = u.id where u.id = uid;
  was_member := exists (select 1 from public.user_roles where user_id = uid and role = 'writer');
  insert into public.user_roles (user_id, role)
  select uid, x.role from (values ('writer'::public.app_role, true), ('publisher'::public.app_role, _can_publish), ('team_manager'::public.app_role, _can_manage_team)) as x(role, wanted)
  where x.wanted and not exists (select 1 from public.user_roles r where r.user_id = uid and r.role = x.role);
  perform public.record_team_activity(case when was_member then 'member_access_updated' else 'member_added' end, coalesce(member_name, clean), access_summary);
  return 'added';
end $function$;

CREATE OR REPLACE FUNCTION public.accept_team_invite_link(_token text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare link public.team_invite_links%rowtype;
declare uid uuid := auth.uid();
declare member_name text;
begin
  if uid is null then raise exception 'Sign in to accept the invitation'; end if;
  select * into link from public.team_invite_links where token = _token and expires_at > now();
  if not found then raise exception 'This invite link is no longer valid. Ask for a new one.'; end if;
  -- A link is only as good as its creator's current permission to manage the team.
  if not exists (select 1 from public.user_roles where user_id = link.created_by and role = 'team_manager') then
    raise exception 'This invite link is no longer valid. Ask for a new one.';
  end if;
  -- A link is for inviting other people, never for raising its creator's own access.
  if link.created_by = uid then
    raise exception 'You cannot use an invite link you created yourself.';
  end if;
  if exists (select 1 from public.user_roles where user_id = uid and role = 'writer') then return 'already'; end if;
  insert into public.user_roles (user_id, role) values (uid, 'writer') on conflict do nothing;
  if link.can_publish then insert into public.user_roles (user_id, role) values (uid, 'publisher') on conflict do nothing; end if;
  select coalesce(nullif(btrim(p.display_name), ''), 'A new teammate') into member_name from public.profiles p where p.id = uid;
  perform public.record_team_activity('member_joined', coalesce(member_name, 'A new teammate'), 'Invite link');
  return 'joined';
end $function$;