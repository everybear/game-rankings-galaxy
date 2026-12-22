create or replace function public.games_browse(_genres text[] default '{}'::text[], _match_all boolean default true)
returns table(id uuid, slug text, title text, genre text, release_year integer, summary text, active boolean, steam_app_id integer, store_url text, image_url text, cover_url text, list_count integer, reader_score numeric, reader_votes integer)
language sql
stable
security definer
set search_path to 'public'
as $function$
  with g as materialized (
    select b.* from public.games_by_genres(_genres, _match_all) b
  ), e as (
    select a.id as article_id, x->>'title' as entry_title, lower(btrim(x->>'title')) as entry_key,
           substring(x->>'store_url' from '^https://store\.steampowered\.com/app/(\d{1,9})') as app
    from public.articles a
    cross join lateral jsonb_array_elements(case when jsonb_typeof(a.entries)='array' then a.entries else '[]'::jsonb end) x
    where a.published
  ), m as (
    select g.id as game_id, e.article_id, e.entry_title from g join e on e.entry_key = lower(g.title)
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
  )
  select g.id, g.slug, g.title, g.genre, g.release_year, g.summary, g.active, g.steam_app_id, g.store_url, g.image_url, g.cover_url,
         coalesce(s.list_count, 0),
         case when s.votes > 0 then round(s.total / s.votes, 1) end,
         coalesce(s.votes, 0)
  from g left join s on s.game_id = g.id;
$function$;

revoke all on function public.games_browse(text[], boolean) from public;
grant execute on function public.games_browse(text[], boolean) to anon, authenticated, service_role;