DROP FUNCTION public.games_catalog(text[], boolean, text, text, text);

-- The directory with platform sections. Filtering, sorting and paging all happen here, on narrow rows,
-- so only the requested page is read in full. `total` repeats the number of matching games on every row.
CREATE FUNCTION public.games_catalog(_genres text[] DEFAULT '{}'::text[], _match_all boolean DEFAULT false, _family text DEFAULT NULL, _platform text DEFAULT NULL, _q text DEFAULT NULL, _sort text DEFAULT 'lists', _limit integer DEFAULT 60, _offset integer DEFAULT 0)
RETURNS TABLE(id uuid, slug text, title text, genre text, release_year integer, summary text, active boolean, steam_app_id integer, store_url text, image_url text, cover_url text, list_count integer, reader_score numeric, reader_votes integer, genres text[], platforms text[], total integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
  with term as (
    select replace(replace(replace(btrim(coalesce(_q, '')), '\', '\\'), '%', '\%'), '_', '\_') as t
  ), fam as (
    select coalesce(array_agg(p.name), '{}'::text[]) as names from public.platforms p where p.family = _family
  ), wanted as materialized (
    select distinct lower(btrim(w)) as genre from unnest(coalesce(_genres, '{}'::text[])) w where btrim(w) <> ''
  ), g0 as materialized (
    select x.id, lower(x.title) as tkey, x.title, x.genre, x.genres, x.steam_app_id, x.release_year
    from public.games x cross join term cross join fam
    where x.active and x.directory_approved_at is not null and coalesce(x.steam_app_id, 0) not in (341190, 2828500)
      and (nullif(btrim(coalesce(_platform, '')), '') is null or x.platforms @> array[_platform])
      and (nullif(btrim(coalesce(_family, '')), '') is null or x.platforms && fam.names)
      and (term.t = '' or x.title ilike '%' || term.t || '%')
  ), e as materialized (
    select a.id as article_id, x->>'title' as entry_title, lower(btrim(x->>'title')) as entry_key,
           substring(x->>'store_url' from '^https://store\.steampowered\.com/app/(\d{1,9})') as app,
           array[a.category] || a.genres as labels
    from public.articles a
    cross join lateral jsonb_array_elements(case when jsonb_typeof(a.entries)='array' then a.entries else '[]'::jsonb end) x
    where a.published
  ), eg as (
    select e.entry_key, e.app, lower(btrim(l)) as genre from e cross join lateral unnest(e.labels) l
    where lower(btrim(l)) in (select genre from wanted)
  ), gl as (
    select g0.id, lower(btrim(l)) as genre from g0 cross join lateral unnest(array[g0.genre] || g0.genres) l
    where lower(btrim(l)) in (select genre from wanted)
    union
    select g0.id, eg.genre from g0 join eg on eg.entry_key = g0.tkey
    union
    select g0.id, eg.genre from g0 join eg on eg.app = g0.steam_app_id::text where g0.steam_app_id is not null
  ), hits as (
    select gl.id from gl group by gl.id
    having count(distinct gl.genre) >= case when _match_all then (select count(*) from wanted) else 1 end
  ), g as materialized (
    select g0.id, g0.tkey, g0.title, g0.steam_app_id, g0.release_year from g0
    where not exists (select 1 from wanted) or g0.id in (select hits.id from hits)
  ), m as (
    select g.id as game_id, e.article_id, e.entry_title from g join e on e.entry_key = g.tkey
    union
    select g.id, e.article_id, e.entry_title from g join e on e.app = g.steam_app_id::text where g.steam_app_id is not null
  ), r as (
    select ar.article_id, ar.entry_title, sum(ar.rating)::numeric as total, count(*) as votes
    from public.article_ratings ar group by ar.article_id, ar.entry_title
  ), s as (
    select m.game_id, count(distinct m.article_id)::integer as list_count,
           coalesce(sum(r.votes), 0)::integer as votes, coalesce(sum(r.total), 0) as total
    from m left join r on r.article_id = m.article_id and r.entry_title = m.entry_title
    group by m.game_id
  ), scored as (
    select g.id, g.title, g.release_year, coalesce(s.list_count, 0) as list_count,
           case when s.votes > 0 then round(s.total / s.votes, 1) end as score, coalesce(s.votes, 0) as votes
    from g left join s on s.game_id = g.id
  ), ranked as (
    select k.*, count(*) over () as total,
           row_number() over (order by
             case when _sort = 'lists' then k.list_count end desc nulls last,
             case when _sort = 'rated' then k.score end desc nulls last,
             case when _sort = 'rated' then k.votes end desc nulls last,
             case when _sort = 'newest' then k.release_year end desc nulls last,
             k.title, k.id) as rn
    from scored k
  )
  select x.id, x.slug, x.title, x.genre, x.release_year, x.summary, x.active, x.steam_app_id, x.store_url, x.image_url, x.cover_url,
         k.list_count, k.score, k.votes, x.genres, x.platforms, k.total::integer
  from ranked k join public.games x on x.id = k.id
  where k.rn > greatest(coalesce(_offset, 0), 0)
    and k.rn <= greatest(coalesce(_offset, 0), 0) + least(greatest(coalesce(_limit, 60), 1), 100)
  order by k.rn;
$f$;
REVOKE ALL ON FUNCTION public.games_catalog(text[], boolean, text, text, text, text, integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.games_catalog(text[], boolean, text, text, text, text, integer, integer) TO anon, authenticated, service_role;

COMMENT ON TABLE public.classic_games_import_stage IS 'DEPRECATED: import staging for the December 2026 libretro-database import; no app access.';