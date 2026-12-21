alter table public.articles add column genres text[] not null default '{}';
alter table public.articles add constraint articles_genres_limit check (cardinality(genres) <= 8);

-- A game's genres: its own, plus the category and extra genres of every published list it is on.
create or replace function public.games_by_genres(_genres text[], _match_all boolean default true)
returns setof public.games
language sql stable
set search_path to 'public'
as $$
  with wanted as (
    select distinct lower(btrim(w)) as genre from unnest(coalesce(_genres, '{}'::text[])) w where btrim(w) <> ''
  ), e as (
    select lower(btrim(x->>'title')) as title,
           substring(x->>'store_url' from '^https://store\.steampowered\.com/app/(\d{1,9})') as app,
           lower(btrim(t.genre)) as genre
    from articles a
    cross join lateral jsonb_array_elements(case when jsonb_typeof(a.entries)='array' then a.entries else '[]'::jsonb end) x
    cross join lateral unnest(array[a.category] || a.genres) t(genre)
    where a.published and lower(btrim(t.genre)) in (select w.genre from wanted w)
  ), tagged as (
    select g.id, lower(btrim(g.genre)) as genre from games g where g.active
    union
    select g.id, e.genre from games g join e on e.title = lower(g.title) where g.active
    union
    select g.id, e.genre from games g join e on e.app = g.steam_app_id::text where g.active and g.steam_app_id is not null
  ), hits as (
    select t.id from tagged t join wanted w on w.genre = t.genre
    group by t.id
    having count(distinct t.genre) >= case when _match_all then (select count(*) from wanted) else 1 end
  )
  select g.* from games g
  where g.active and (not exists (select 1 from wanted) or g.id in (select h.id from hits h));
$$;
revoke all on function public.games_by_genres(text[], boolean) from public;
grant execute on function public.games_by_genres(text[], boolean) to anon, authenticated, service_role;

create or replace function public.game_genres()
returns table(genre text)
language sql stable
set search_path to 'public'
as $$
  select min(x.name) as genre from (
    select btrim(g.genre) as name from games g where g.active
    union all
    select btrim(t.name) from articles a cross join lateral unnest(array[a.category] || a.genres) t(name) where a.published
  ) x
  where x.name <> '' and lower(x.name) <> 'general'
  group by lower(x.name) order by 1;
$$;