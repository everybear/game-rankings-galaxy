create or replace function public.handle_new_user()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare inv public.team_invites%rowtype;
begin
  insert into public.profiles (id, display_name) values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  select * into inv from public.team_invites where lower(email) = lower(new.email) limit 1;
  if found then
    -- An invite is only as good as its sender's current permission to manage the team: otherwise it grants nothing.
    if inv.invited_by is not null and exists (select 1 from public.user_roles where user_id = inv.invited_by and role = 'team_manager') then
      insert into public.user_roles (user_id, role) values (new.id, 'writer') on conflict do nothing;
      if inv.can_publish and exists (select 1 from public.user_roles where user_id = inv.invited_by and role = 'publisher') then
        insert into public.user_roles (user_id, role) values (new.id, 'publisher') on conflict do nothing;
      end if;
      if inv.can_manage_team then
        insert into public.user_roles (user_id, role) values (new.id, 'team_manager') on conflict do nothing;
      end if;
      perform public.record_team_activity('member_joined', coalesce(nullif(btrim(new.raw_user_meta_data->>'display_name'), ''), split_part(new.email, '@', 1)));
    end if;
    delete from public.team_invites where lower(email) = lower(new.email);
  end if;
  return new;
end $function$;

create or replace function public.set_team_permission(_user uuid, _role app_role, _enabled boolean)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare member_name text;
begin
  if not public.has_role(auth.uid(), 'team_manager') then
    raise exception 'Only team managers can change permissions';
  end if;
  -- Nobody approves their own extra access: a second manager has to grant it.
  if _enabled and _user = auth.uid() then
    raise exception 'You cannot give yourself a permission. Ask another team manager.';
  end if;
  -- A manager hands out only permissions they hold.
  if _enabled and _role = 'publisher' and not public.has_role(auth.uid(), 'publisher') then
    raise exception 'Only a team manager who can publish may give publishing access.';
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
    -- Invitations a removed teammate sent end with their access.
    delete from public.team_invites where invited_by = _user;
    perform public.record_team_activity('member_removed', coalesce(member_name, 'Former teammate'));
  else
    delete from public.user_roles where user_id = _user and role = _role;
    if _role = 'publisher' then
      delete from public.team_invite_links where can_publish;
      update public.team_invites set can_publish = false where invited_by = _user and can_publish;
    end if;
    if _role = 'team_manager' then
      delete from public.team_invite_links where created_by = _user;
      delete from public.team_invites where invited_by = _user;
    end if;
    perform public.record_team_activity('permission_revoked', coalesce(member_name, 'Former teammate'), _role::text);
  end if;
end $function$;