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
  order by (p.status = 'open') desc, p.created_at, p.id
  limit 1000;
end $$;