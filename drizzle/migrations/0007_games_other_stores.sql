ALTER TABLE public.games ADD COLUMN store_url text, ADD COLUMN image_url text;

CREATE OR REPLACE FUNCTION public.sync_list_games() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  with e as (
    select btrim(x->>'title') as title, coalesce(x->>'blurb','') as blurb,
           substring(x->>'store_url' from '^https://store\.steampowered\.com/app/(\d{1,9})')::int as app,
           case when x->>'store_url' ~ '^https://' and x->>'store_url' !~ '^https://store\.steampowered\.com/' then x->>'store_url' end as store,
           case when x->>'image_url' ~ '^https://' then x->>'image_url' end as image,
           a.category
    from articles a cross join lateral jsonb_array_elements(case when jsonb_typeof(a.entries)='array' then a.entries else '[]'::jsonb end) x
    where a.published and btrim(coalesce(x->>'title','')) <> ''
  ), g as (
    select (array_agg(title order by title))[1] as title, (array_agg(blurb order by title))[1] as blurb,
           max(app) as app, max(store) as store, max(image) as image, mode() within group (order by category) as genre
    from e group by lower(title)
  ), upd as (
    update games x set steam_app_id = coalesce(x.steam_app_id, g.app),
                       store_url = case when coalesce(x.steam_app_id, g.app) is null then coalesce(g.store, x.store_url) end,
                       image_url = case when coalesce(x.steam_app_id, g.app) is null then coalesce(g.image, x.image_url) end
    from g where lower(x.title) = lower(g.title)
      and (x.steam_app_id is distinct from coalesce(x.steam_app_id, g.app)
        or x.store_url is distinct from case when coalesce(x.steam_app_id, g.app) is null then coalesce(g.store, x.store_url) end
        or x.image_url is distinct from case when coalesce(x.steam_app_id, g.app) is null then coalesce(g.image, x.image_url) end)
      and not exists (select 1 from games y where y.id <> x.id and g.app is not null and y.steam_app_id = g.app)
    returning 1
  ), n as (
    select g.*, coalesce(nullif(trim(both '-' from regexp_replace(lower(g.title),'[^a-z0-9]+','-','g')),''),'game') as base
    from g
    where not exists (select 1 from games x where lower(x.title)=lower(g.title) or (g.app is not null and x.steam_app_id=g.app))
  ), s as (
    select n.*, row_number() over (partition by base order by app nulls last, title) as rn,
           row_number() over (partition by app order by title) as app_rn from n
  )
  insert into games (slug, title, genre, summary, steam_app_id, store_url, image_url)
  select case when rn=1 and not exists (select 1 from games x where x.slug=s.base) then base
              else base||'-'||coalesce(app::text, substr(md5(title),1,6)) end,
         title, genre, blurb, app, case when app is null then store end, case when app is null then image end
  from s where app is null or app_rn = 1
  on conflict (slug) do nothing;
$$;
REVOKE ALL ON FUNCTION public.sync_list_games() FROM PUBLIC, anon, authenticated;