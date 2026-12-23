CREATE OR REPLACE FUNCTION public.image_check_sources(_limit integer, _offset integer)
 RETURNS TABLE(source text, page_slug text, page_title text, game_title text, store_url text, image_url text, steam_app_id bigint, place bigint)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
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
    -- Classic box art (libretro-thumbnails) is outside the checked store hosts, so those rows are not listed at all.
    where g.steam_app_id is not null
      or (g.image_url is not null and g.image_url not like 'https://raw.githubusercontent.com/libretro-thumbnails/%')
  ) s
  order by s.source, s.page_slug, s.place
  limit least(greatest(_limit, 1), 1000) offset greatest(_offset, 0);
$function$;
COMMENT ON TABLE public.game_art_import IS 'DEPRECATED: import staging for classic game box art links, already merged into games.image_url';