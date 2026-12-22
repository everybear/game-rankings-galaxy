create table public.team_invite_links (
  token text primary key default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  created_by uuid not null,
  can_publish boolean not null default false,
  expires_at timestamptz not null default now() + interval '7 days',
  created_at timestamptz not null default now()
);
grant select, delete on public.team_invite_links to authenticated;
grant all on public.team_invite_links to service_role;
alter table public.team_invite_links enable row level security;
create policy "Managers read invite links" on public.team_invite_links for select to authenticated
  using ((select public.has_role((select auth.uid()), 'team_manager')));
create policy "Managers turn off invite links" on public.team_invite_links for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'team_manager')));

create function public.create_team_invite_link(_can_publish boolean)
returns text language plpgsql security definer set search_path = public as $$
declare new_token text;
begin
  if not public.has_role(auth.uid(), 'team_manager') then
    raise exception 'Only team managers can create invite links';
  end if;
  delete from public.team_invite_links where true;
  insert into public.team_invite_links (created_by, can_publish) values (auth.uid(), coalesce(_can_publish, false)) returning token into new_token;
  perform public.record_team_activity('invite_link_created', case when coalesce(_can_publish, false) then 'Can publish' else 'Drafts only' end);
  return new_token;
end $$;
revoke execute on function public.create_team_invite_link(boolean) from public, anon;
grant execute on function public.create_team_invite_link(boolean) to authenticated, service_role;

create function public.accept_team_invite_link(_token text)
returns text language plpgsql security definer set search_path = public as $$
declare link public.team_invite_links%rowtype;
declare uid uuid := auth.uid();
declare member_name text;
begin
  if uid is null then raise exception 'Sign in to accept the invitation'; end if;
  select * into link from public.team_invite_links where token = _token and expires_at > now();
  if not found then raise exception 'This invite link is no longer valid. Ask for a new one.'; end if;
  if exists (select 1 from public.user_roles where user_id = uid and role = 'writer') then return 'already'; end if;
  insert into public.user_roles (user_id, role) values (uid, 'writer') on conflict do nothing;
  if link.can_publish then insert into public.user_roles (user_id, role) values (uid, 'publisher') on conflict do nothing; end if;
  select coalesce(nullif(btrim(p.display_name), ''), 'A new teammate') into member_name from public.profiles p where p.id = uid;
  perform public.record_team_activity('member_joined', coalesce(member_name, 'A new teammate'), 'Invite link');
  return 'joined';
end $$;
revoke execute on function public.accept_team_invite_link(text) from public, anon;
grant execute on function public.accept_team_invite_link(text) to authenticated, service_role;