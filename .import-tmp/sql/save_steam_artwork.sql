CREATE OR REPLACE FUNCTION public.save_steam_artwork(_rows jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare changed integer;
begin
  with incoming as (
    select (r->>'a')::integer as app_id, nullif(r->>'w', '') as wide, nullif(r->>'t', '') as tall
    from jsonb_array_elements(coalesce(_rows, '[]'::jsonb)) r
    where jsonb_typeof(r->'a') = 'number'
  ), safe as (
    select app_id,
      case when wide like 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/' || app_id || '/%' and length(wide) <= 400 then wide end as wide,
      case when tall like 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/' || app_id || '/%' and length(tall) <= 400 then tall end as tall
    from incoming
  )
  update public.games g
  set image_url = coalesce(g.image_url, s.wide),
      cover_url = coalesce(g.cover_url, s.tall),
      art_checked_at = now()
  from safe s
  where g.steam_app_id = s.app_id;
  get diagnostics changed = row_count;
  return changed;
end $function$

