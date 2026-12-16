CREATE OR REPLACE FUNCTION public.sync_list_games() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  with e as (
    select btrim(x->>'title') as title, coalesce(x->>'blurb','') as blurb,
           substring(x->>'store_url' from '^https://store\.steampowered\.com/app/(\d{1,9})')::int as app,
           a.category
    from articles a cross join lateral jsonb_array_elements(case when jsonb_typeof(a.entries)='array' then a.entries else '[]'::jsonb end) x
    where a.published and btrim(coalesce(x->>'title','')) <> ''
  ), g as (
    select (array_agg(title order by title))[1] as title, (array_agg(blurb order by title))[1] as blurb,
           max(app) as app, mode() within group (order by category) as genre
    from e group by coalesce('s'||app, 't'||lower(title))
  ), n as (
    select g.*, coalesce(nullif(trim(both '-' from regexp_replace(lower(g.title),'[^a-z0-9]+','-','g')),''),'game') as base
    from g
    where not exists (select 1 from games x where lower(x.title)=lower(g.title) or (g.app is not null and x.steam_app_id=g.app))
  ), s as (
    select n.*, row_number() over (partition by base order by app nulls last, title) as rn from n
  )
  insert into games (slug, title, genre, summary, steam_app_id)
  select case when rn=1 and not exists (select 1 from games x where x.slug=s.base) then base
              else base||'-'||coalesce(app::text, substr(md5(title),1,6)) end,
         title, genre, blurb, app
  from s
  on conflict (slug) do nothing;
$$;
REVOKE ALL ON FUNCTION public.sync_list_games() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.sync_list_games_trigger() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN PERFORM public.sync_list_games(); RETURN NULL; END $$;
REVOKE ALL ON FUNCTION public.sync_list_games_trigger() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS articles_sync_games ON public.articles;
CREATE TRIGGER articles_sync_games AFTER INSERT OR UPDATE OF entries, published ON public.articles
FOR EACH STATEMENT EXECUTE FUNCTION public.sync_list_games_trigger();

CREATE OR REPLACE FUNCTION public.game_lists(_game uuid)
RETURNS TABLE(slug text, title text, dek text, category text)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  select a.slug, a.title, a.dek, a.category
  from articles a join games g on g.id = _game
  where a.published and exists (
    select 1 from jsonb_array_elements(case when jsonb_typeof(a.entries)='array' then a.entries else '[]'::jsonb end) x
    where lower(btrim(x->>'title')) = lower(g.title)
       or (g.steam_app_id is not null and substring(x->>'store_url' from '^https://store\.steampowered\.com/app/(\d{1,9})') = g.steam_app_id::text))
  order by a.title;
$$;
GRANT EXECUTE ON FUNCTION public.game_lists(uuid) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.game_genres() RETURNS TABLE(genre text)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  select distinct g.genre from games g where g.active order by 1;
$$;
GRANT EXECUTE ON FUNCTION public.game_genres() TO anon, authenticated;

SELECT public.sync_list_games();