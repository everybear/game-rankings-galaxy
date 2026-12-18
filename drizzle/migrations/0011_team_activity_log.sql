create table public.team_activity (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  actor_name text not null default 'gameode',
  action text not null,
  subject text not null default '',
  details text not null default '',
  created_at timestamptz not null default now()
);
create index team_activity_created_at_idx on public.team_activity (created_at desc, id desc);
grant select on public.team_activity to authenticated;
grant all on public.team_activity to service_role;
alter table public.team_activity enable row level security;
create policy "Managers read team activity" on public.team_activity for select to authenticated
  using ((select public.has_role((select auth.uid()), 'team_manager')));

create or replace function public.record_team_activity(_action text, _subject text, _details text default '')
returns void language plpgsql security definer set search_path = public
as $$
declare actor uuid := auth.uid();
declare actor_label text;
begin
  if actor is not null then
    select nullif(btrim(display_name), '') into actor_label from public.profiles where id = actor;
  end if;
  insert into public.team_activity (actor_id, actor_name, action, subject, details)
  values (actor, coalesce(actor_label, case when actor is null then 'gameode' else 'A teammate' end), _action, _subject, coalesce(_details, ''));
end $$;
revoke execute on function public.record_team_activity(text, text, text) from public, anon, authenticated;
grant execute on function public.record_team_activity(text, text, text) to service_role;

create or replace function public.record_article_activity()
returns trigger language plpgsql security definer set search_path = public
as $$
declare activity_action text;
declare activity_subject text;
begin
  if tg_op = 'INSERT' then
    activity_action := case when new.published then 'list_published' else 'list_created' end;
    activity_subject := new.title;
  elsif tg_op = 'UPDATE' then
    activity_action := case
      when not old.published and new.published then 'list_published'
      when old.published and not new.published then 'list_unpublished'
      else 'list_updated'
    end;
    activity_subject := new.title;
  else
    activity_action := 'list_deleted';
    activity_subject := old.title;
  end if;
  perform public.record_team_activity(activity_action, coalesce(nullif(btrim(activity_subject), ''), 'Untitled list'));
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
revoke execute on function public.record_article_activity() from public, anon, authenticated;
grant execute on function public.record_article_activity() to service_role;
create trigger articles_record_activity
after insert or update or delete on public.articles
for each row execute function public.record_article_activity();

create or replace function public.record_invite_activity()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if pg_trigger_depth() = 1 then
    perform public.record_team_activity('invite_removed', old.email);
  end if;
  return old;
end $$;
revoke execute on function public.record_invite_activity() from public, anon, authenticated;
grant execute on function public.record_invite_activity() to service_role;
create trigger team_invites_record_activity
after delete on public.team_invites
for each row execute function public.record_invite_activity();

create or replace function public.set_team_permission(_user uuid, _role public.app_role, _enabled boolean)
returns void language plpgsql security definer set search_path = public
as $$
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
    perform public.record_team_activity('member_removed', coalesce(member_name, 'Former teammate'));
  else
    delete from public.user_roles where user_id = _user and role = _role;
    perform public.record_team_activity('permission_revoked', coalesce(member_name, 'Former teammate'), _role::text);
  end if;
end $$;

create or replace function public.add_team_member(_email text, _can_publish boolean, _can_manage_team boolean)
returns text language plpgsql security definer set search_path = public
as $$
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
end $$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
declare inv public.team_invites%rowtype;
declare joined boolean := false;
begin
  insert into public.profiles (id, display_name) values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  if not exists (select 1 from public.user_roles) then
    insert into public.user_roles (user_id, role) values (new.id, 'writer'), (new.id, 'publisher'), (new.id, 'team_manager') on conflict do nothing;
    joined := true;
  else
    select * into inv from public.team_invites where lower(email) = lower(new.email) limit 1;
    if found then
      insert into public.user_roles (user_id, role) values (new.id, 'writer') on conflict do nothing;
      if inv.can_publish then insert into public.user_roles (user_id, role) values (new.id, 'publisher') on conflict do nothing; end if;
      if inv.can_manage_team then insert into public.user_roles (user_id, role) values (new.id, 'team_manager') on conflict do nothing; end if;
      delete from public.team_invites where lower(email) = lower(new.email);
      joined := true;
    end if;
  end if;
  if joined then
    perform public.record_team_activity('member_joined', coalesce(nullif(btrim(new.raw_user_meta_data->>'display_name'), ''), split_part(new.email, '@', 1)));
  end if;
  return new;
end $$;

revoke execute on function public.set_team_permission(uuid, public.app_role, boolean) from public, anon;
revoke execute on function public.add_team_member(text, boolean, boolean) from public, anon;
grant execute on function public.set_team_permission(uuid, public.app_role, boolean) to authenticated, service_role;
grant execute on function public.add_team_member(text, boolean, boolean) to authenticated, service_role;