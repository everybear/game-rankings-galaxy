create or replace function public.sync_image_uses(_rows jsonb, _seen timestamptz)
returns void language sql set search_path = public
as $$
  insert into public.image_checks as c (url, uses, seen_at)
  select r.url, r.uses, _seen from jsonb_to_recordset(_rows) as r(url text, uses jsonb)
  on conflict (url) do update set
    seen_at = greatest(c.seen_at, excluded.seen_at),
    uses = case when c.seen_at < excluded.seen_at then excluded.uses else (
      select coalesce(jsonb_agg(d.u), '[]'::jsonb) from (
        select distinct on (t.u->>'source', t.u->>'slug') t.u
        from jsonb_array_elements(c.uses || excluded.uses) with ordinality as t(u, n)
        order by t.u->>'source', t.u->>'slug', t.n
        limit 25
      ) d
    ) end;
$$;

create or replace function public.record_image_results(_rows jsonb)
returns void language sql set search_path = public
as $$
  update public.image_checks c set
    result = r.result, http_status = r.http_status, failures = r.failures,
    flagged = r.flagged, failing_since = r.failing_since, checked_at = r.checked_at
  from jsonb_to_recordset(_rows) as r(url text, result text, http_status integer, failures integer, flagged boolean, failing_since timestamptz, checked_at timestamptz)
  where c.url = r.url;
$$;

revoke all on function public.sync_image_uses(jsonb, timestamptz) from public, anon, authenticated;
revoke all on function public.record_image_results(jsonb) from public, anon, authenticated;
grant execute on function public.sync_image_uses(jsonb, timestamptz) to service_role;
grant execute on function public.record_image_results(jsonb) to service_role;