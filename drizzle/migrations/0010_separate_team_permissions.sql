alter table public.team_invites add column can_publish boolean not null default true;
alter table public.team_invites add column can_manage_team boolean not null default false;

-- Existing writers keep publishing; the first team member manages the team.
insert into public.user_roles (user_id, role)
select r.user_id, 'publisher'::public.app_role from public.user_roles r
where r.role = 'writer'
  and not exists (select 1 from public.user_roles x where x.user_id = r.user_id and x.role = 'publisher');

insert into public.user_roles (user_id, role)
select u.id, 'team_manager'::public.app_role
from auth.users u join public.user_roles r on r.user_id = u.id and r.role = 'writer'
where not exists (select 1 from public.user_roles x where x.role = 'team_manager')
order by u.created_at limit 1;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
declare inv public.team_invites%rowtype;
begin
  insert into public.profiles (id, display_name) values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  if not exists (select 1 from public.user_roles) then
    insert into public.user_roles (user_id, role) values (new.id, 'writer'), (new.id, 'publisher'), (new.id, 'team_manager') on conflict do nothing;
  else
    select * into inv from public.team_invites where lower(email) = lower(new.email) limit 1;
    if found then
      insert into public.user_roles (user_id, role) values (new.id, 'writer') on conflict do nothing;
      if inv.can_publish then insert into public.user_roles (user_id, role) values (new.id, 'publisher') on conflict do nothing; end if;
      if inv.can_manage_team then insert into public.user_roles (user_id, role) values (new.id, 'team_manager') on conflict do nothing; end if;
      delete from public.team_invites where lower(email) = lower(new.email);
    end if;
  end if;
  return new;
end $$;

-- Lists: writers work on drafts; publishing and touching published lists needs the publisher permission.
drop policy "Writers create" on public.articles;
drop policy "Writers update" on public.articles;
drop policy "Writers delete" on public.articles;
create policy "Writers create" on public.articles for insert to authenticated
  with check (author_id = (select auth.uid())
    and (select public.has_role((select auth.uid()), 'writer'))
    and (not published or (select public.has_role((select auth.uid()), 'publisher'))));
create policy "Writers update" on public.articles for update to authenticated
  using ((select public.has_role((select auth.uid()), 'writer'))
    and (not published or (select public.has_role((select auth.uid()), 'publisher'))))
  with check ((select public.has_role((select auth.uid()), 'writer'))
    and (not published or (select public.has_role((select auth.uid()), 'publisher'))));
create policy "Writers delete" on public.articles for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'writer'))
    and (not published or (select public.has_role((select auth.uid()), 'publisher'))));

-- Invites: only team managers.
drop policy "Writers add invites" on public.team_invites;
drop policy "Writers read invites" on public.team_invites;
drop policy "Writers remove invites" on public.team_invites;
create policy "Managers add invites" on public.team_invites for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'team_manager')));
create policy "Managers read invites" on public.team_invites for select to authenticated
  using ((select public.has_role((select auth.uid()), 'team_manager')));
create policy "Managers remove invites" on public.team_invites for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'team_manager')));

create or replace function public.team_members()
returns table(user_id uuid, email text, display_name text, can_publish boolean, can_manage_team boolean)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.has_role(auth.uid(), 'team_manager') then
    raise exception 'Only team managers can see the team';
  end if;
  return query
    select u.id, u.email::text, coalesce(p.display_name, ''),
      exists (select 1 from public.user_roles r where r.user_id = u.id and r.role = 'publisher'),
      exists (select 1 from public.user_roles r where r.user_id = u.id and r.role = 'team_manager')
    from auth.users u left join public.profiles p on p.id = u.id
    where exists (select 1 from public.user_roles r where r.user_id = u.id and r.role = 'writer')
    order by u.created_at;
end $$;

create or replace function public.set_team_permission(_user uuid, _role public.app_role, _enabled boolean)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not public.has_role(auth.uid(), 'team_manager') then
    raise exception 'Only team managers can change permissions';
  end if;
  if not exists (select 1 from public.user_roles where user_id = _user and role = 'writer') then
    raise exception 'This person is not on the team';
  end if;
  if _enabled then
    insert into public.user_roles (user_id, role)
    select _user, _role where not exists (select 1 from public.user_roles where user_id = _user and role = _role);
    return;
  end if;
  if _role in ('team_manager', 'writer')
     and exists (select 1 from public.user_roles where user_id = _user and role = 'team_manager')
     and (select count(*) from public.user_roles where role = 'team_manager') <= 1 then
    raise exception 'At least one person must be able to manage the team';
  end if;
  if _role = 'writer' then
    delete from public.user_roles where user_id = _user;
  else
    delete from public.user_roles where user_id = _user and role = _role;
  end if;
end $$;

create or replace function public.add_team_member(_email text, _can_publish boolean, _can_manage_team boolean)
returns text language plpgsql security definer set search_path = public
as $$
declare uid uuid; clean text := lower(btrim(_email));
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
    return 'invited';
  end if;
  insert into public.user_roles (user_id, role)
  select uid, x.role from (values ('writer'::public.app_role, true), ('publisher'::public.app_role, _can_publish), ('team_manager'::public.app_role, _can_manage_team)) as x(role, wanted)
  where x.wanted and not exists (select 1 from public.user_roles r where r.user_id = uid and r.role = x.role);
  return 'added';
end $$;

revoke execute on function public.team_members() from public, anon;
revoke execute on function public.set_team_permission(uuid, public.app_role, boolean) from public, anon;
revoke execute on function public.add_team_member(text, boolean, boolean) from public, anon;
grant execute on function public.team_members() to authenticated, service_role;
grant execute on function public.set_team_permission(uuid, public.app_role, boolean) to authenticated, service_role;
grant execute on function public.add_team_member(text, boolean, boolean) to authenticated, service_role;