create table public.privacy_requests (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('delete', 'copy', 'correct', 'question')),
  message text not null check (char_length(btrim(message)) between 1 and 1500),
  reply_to text not null default '' check (char_length(reply_to) <= 200),
  device uuid,
  requester_hash text,
  status text not null default 'open' check (status in ('open', 'resolved')),
  resolved_by uuid,
  resolver_name text not null default '',
  resolved_at timestamptz,
  erased_at timestamptz,
  created_at timestamptz not null default now()
);
create index privacy_requests_status_idx on public.privacy_requests (status, created_at desc);
create index privacy_requests_requester_idx on public.privacy_requests (requester_hash, created_at desc);
create index privacy_requests_created_idx on public.privacy_requests (created_at desc);
create index article_ratings_voter_idx on public.article_ratings (voter);

grant select on public.privacy_requests to authenticated;
grant all on public.privacy_requests to service_role;
alter table public.privacy_requests enable row level security;
create policy "Managers read privacy requests" on public.privacy_requests for select to authenticated
  using ((select public.has_role((select auth.uid()), 'team_manager')));

create or replace function public.privacy_requests_for_team()
returns table (
  id uuid, kind text, message text, reply_to text, has_device boolean,
  rating_count bigint, suggestion_count bigint,
  status text, resolver_name text, resolved_at timestamptz, erased_at timestamptz, created_at timestamptz
) language plpgsql security definer set search_path = public
as $$
begin
  if not public.has_role(auth.uid(), 'team_manager') then
    raise exception 'Only teammates who manage the team can see privacy requests';
  end if;
  delete from public.privacy_requests p where p.status = 'resolved' and p.resolved_at < now() - interval '1 year';
  return query
  select p.id, p.kind, p.message, p.reply_to, p.device is not null,
    case when p.device is null then 0 else (select count(*) from public.article_ratings r where r.voter = p.device) end,
    case when p.device is null then 0 else (select count(*) from public.game_suggestions s where s.device = p.device) end,
    p.status, p.resolver_name, p.resolved_at, p.erased_at, p.created_at
  from public.privacy_requests p
  where p.status = 'open' or p.id in (
    select q.id from public.privacy_requests q where q.status = 'resolved' order by q.resolved_at desc, q.id limit 20
  )
  order by (p.status = 'open') desc, p.created_at, p.id
  limit 300;
end $$;
revoke execute on function public.privacy_requests_for_team() from public, anon;
grant execute on function public.privacy_requests_for_team() to authenticated, service_role;

create or replace function public.handle_privacy_request(_id uuid, _action text)
returns text language plpgsql security definer set search_path = public
as $$
declare p public.privacy_requests%rowtype;
declare who text;
declare label text;
declare ratings_gone bigint := 0;
declare suggestions_gone bigint := 0;
begin
  if not public.has_role(auth.uid(), 'team_manager') then
    raise exception 'Only teammates who manage the team can handle privacy requests';
  end if;
  select * into p from public.privacy_requests where id = _id for update;
  if not found then raise exception 'This request no longer exists'; end if;
  select coalesce(nullif(btrim(display_name), ''), 'A teammate') into who from public.profiles where id = auth.uid();
  label := case p.kind when 'delete' then 'deletion' when 'copy' then 'copy of data' when 'correct' then 'correction' else 'question' end;

  if _action = 'resolve' then
    if p.status = 'resolved' then raise exception 'This request was already marked as handled'; end if;
    update public.privacy_requests
    set status = 'resolved', resolved_by = auth.uid(), resolver_name = coalesce(who, 'A teammate'), resolved_at = now()
    where id = _id;
    perform public.record_team_activity('privacy_request_resolved', label);
    return 'resolved';
  elsif _action = 'reopen' then
    if p.status = 'open' then raise exception 'This request is already open'; end if;
    update public.privacy_requests
    set status = 'open', resolved_by = null, resolver_name = '', resolved_at = null
    where id = _id;
    perform public.record_team_activity('privacy_request_reopened', label);
    return 'reopened';
  elsif _action = 'erase' then
    if p.device is null then raise exception 'This request has no browser number attached, so there is nothing to find'; end if;
    delete from public.article_ratings where voter = p.device;
    get diagnostics ratings_gone = row_count;
    delete from public.game_suggestions where device = p.device;
    get diagnostics suggestions_gone = row_count;
    update public.privacy_requests set device = null, erased_at = now() where id = _id;
    perform public.record_team_activity('privacy_data_erased', ratings_gone || ' ratings, ' || suggestions_gone || ' suggestions');
    return ratings_gone || ' ratings and ' || suggestions_gone || ' suggestions deleted';
  elsif _action = 'delete' then
    delete from public.privacy_requests where id = _id;
    perform public.record_team_activity('privacy_request_deleted', label);
    return 'deleted';
  end if;
  raise exception 'Unknown action';
end $$;
revoke execute on function public.handle_privacy_request(uuid, text) from public, anon;
grant execute on function public.handle_privacy_request(uuid, text) to authenticated, service_role;