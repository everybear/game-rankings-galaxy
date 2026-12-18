create table public.image_checks (
  url text primary key check (char_length(url) between 1 and 2000),
  uses jsonb not null default '[]'::jsonb,
  result text not null default 'pending' check (result in ('pending', 'ok', 'broken', 'unsure')),
  http_status integer,
  failures integer not null default 0,
  flagged boolean not null default false,
  failing_since timestamptz,
  checked_at timestamptz,
  seen_at timestamptz not null default now()
);
create index image_checks_stalest_idx on public.image_checks (checked_at asc nulls first, url);
create index image_checks_flagged_idx on public.image_checks (failing_since, url) where flagged;
create index image_checks_seen_idx on public.image_checks (seen_at);

grant select on public.image_checks to authenticated;
grant all on public.image_checks to service_role;
alter table public.image_checks enable row level security;
create policy "Writers read image checks" on public.image_checks for select to authenticated
  using ((select public.is_writer((select auth.uid()))));

create or replace function public.image_check_sources(_limit integer, _offset integer)
returns table (
  source text, page_slug text, page_title text, game_title text,
  store_url text, image_url text, steam_app_id bigint, place bigint
) language sql stable set search_path = public
as $$
  select s.source, s.page_slug, s.page_title, s.game_title, s.store_url, s.image_url, s.steam_app_id, s.place
  from (
    select 'list'::text as source, a.slug as page_slug, a.title as page_title,
      coalesce(e.value->>'title', '') as game_title,
      e.value->>'store_url' as store_url, e.value->>'image_url' as image_url,
      null::bigint as steam_app_id, e.n as place
    from public.articles a
    cross join lateral jsonb_array_elements(case when jsonb_typeof(a.entries) = 'array' then a.entries else '[]'::jsonb end) with ordinality as e(value, n)
    where a.published
    union all
    select 'game'::text, g.slug, g.title, g.title, g.store_url, g.image_url, g.steam_app_id::bigint, 0::bigint
    from public.games g
  ) s
  order by s.source, s.page_slug, s.place
  limit least(greatest(_limit, 1), 1000) offset greatest(_offset, 0);
$$;
revoke all on function public.image_check_sources(integer, integer) from public, anon, authenticated;
grant execute on function public.image_check_sources(integer, integer) to service_role;