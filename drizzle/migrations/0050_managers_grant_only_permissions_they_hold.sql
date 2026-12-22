alter table public.team_invites add column if not exists invited_by uuid;

-- Invites are created only by add_team_member, which checks what the inviter may hand out.
drop policy if exists "Managers add invites" on public.team_invites;
revoke insert, update on public.team_invites from authenticated, anon;

create or replace function public.add_team_member(_email text, _can_publish boolean, _can_manage_team boolean)
 returns text
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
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
  -- A manager hands out only permissions they hold, so an invite cannot be a way around the publishing approval.
  if coalesce(_can_publish, false) and not public.has_role(auth.uid(), 'publisher') then
    raise exception 'Only a team manager who can publish may give publishing access.';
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
    insert into public.team_invites (email, can_publish, can_manage_team, invited_by) values (clean, coalesce(_can_publish, false), coalesce(_can_manage_team, false), auth.uid());
    perform public.record_team_activity('member_invited', clean, access_summary);
    return 'invited';
  end if;
  select coalesce(nullif(btrim(p.display_name), ''), u.email::text, clean) into member_name
  from auth.users u left join public.profiles p on p.id = u.id where u.id = uid;
  was_member := exists (select 1 from public.user_roles where user_id = uid and role = 'writer');
  insert into public.user_roles (user_id, role)
  select uid, x.role from (values ('writer'::public.app_role, true), ('publisher'::public.app_role, coalesce(_can_publish, false)), ('team_manager'::public.app_role, coalesce(_can_manage_team, false))) as x(role, wanted)
  where x.wanted and not exists (select 1 from public.user_roles r where r.user_id = uid and r.role = x.role);
  perform public.record_team_activity(case when was_member then 'member_access_updated' else 'member_added' end, coalesce(member_name, clean), access_summary);
  return 'added';
end $function$;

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
    insert into public.user_roles (user_id, role) values (new.id, 'writer') on conflict do nothing;
    -- An invite carries a permission only while the person who sent it still holds that permission.
    if inv.can_publish and exists (select 1 from public.user_roles where user_id = inv.invited_by and role = 'publisher')
       and exists (select 1 from public.user_roles where user_id = inv.invited_by and role = 'team_manager') then
      insert into public.user_roles (user_id, role) values (new.id, 'publisher') on conflict do nothing;
    end if;
    if inv.can_manage_team and exists (select 1 from public.user_roles where user_id = inv.invited_by and role = 'team_manager') then
      insert into public.user_roles (user_id, role) values (new.id, 'team_manager') on conflict do nothing;
    end if;
    delete from public.team_invites where lower(email) = lower(new.email);
    perform public.record_team_activity('member_joined', coalesce(nullif(btrim(new.raw_user_meta_data->>'display_name'), ''), split_part(new.email, '@', 1)));
  end if;
  return new;
end $function$;

create or replace function public.create_team_invite_link(_can_publish boolean)
 returns text
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare new_token text;
begin
  if not public.has_role(auth.uid(), 'team_manager') then
    raise exception 'Only team managers can create invite links';
  end if;
  if coalesce(_can_publish, false) and not public.has_role(auth.uid(), 'publisher') then
    raise exception 'Only a team manager who can publish may give publishing access.';
  end if;
  delete from public.team_invite_links where true;
  insert into public.team_invite_links (created_by, can_publish) values (auth.uid(), coalesce(_can_publish, false)) returning token into new_token;
  perform public.record_team_activity('invite_link_created', case when coalesce(_can_publish, false) then 'Can publish' else 'Drafts only' end);
  return new_token;
end $function$;

create or replace function public.accept_team_invite_link(_token text)
 returns text
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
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
  -- Publishing comes with the link only while its creator can publish.
  if link.can_publish and exists (select 1 from public.user_roles where user_id = link.created_by and role = 'publisher') then
    insert into public.user_roles (user_id, role) values (uid, 'publisher') on conflict do nothing;
  end if;
  select coalesce(nullif(btrim(p.display_name), ''), 'A new teammate') into member_name from public.profiles p where p.id = uid;
  perform public.record_team_activity('member_joined', coalesce(member_name, 'A new teammate'), 'Invite link');
  return 'joined';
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