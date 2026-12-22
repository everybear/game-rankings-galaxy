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
  if exists (select 1 from public.user_roles where user_id = uid and role = 'writer') then return 'already'; end if;
  insert into public.user_roles (user_id, role) values (uid, 'writer') on conflict do nothing;
  if link.can_publish then insert into public.user_roles (user_id, role) values (uid, 'publisher') on conflict do nothing; end if;
  select coalesce(nullif(btrim(p.display_name), ''), 'A new teammate') into member_name from public.profiles p where p.id = uid;
  perform public.record_team_activity('member_joined', coalesce(member_name, 'A new teammate'), 'Invite link');
  return 'joined';
end $function$;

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