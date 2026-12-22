ALTER TABLE public.games ADD COLUMN art_checked_at timestamptz;
COMMENT ON COLUMN public.games.art_checked_at IS 'When Steam was last asked where this game keeps its artwork; null means never.';

-- Steam games of one reader whose artwork addresses were never looked up.
CREATE FUNCTION public.steam_art_pending(_user uuid, _limit integer DEFAULT 1000)
RETURNS TABLE(app_id integer)
LANGUAGE sql STABLE SET search_path TO 'public'
AS $$
  select g.steam_app_id
  from public.steam_games s
  join public.games g on g.steam_app_id = s.app_id
  where s.user_id = _user and g.art_checked_at is null
  order by g.steam_app_id
  limit greatest(1, least(_limit, 1000));
$$;

-- Saves the artwork addresses Steam reported, never replacing a picture a game already has,
-- and only addresses under that game's own folder on Steam's picture server.
CREATE FUNCTION public.save_steam_artwork(_rows jsonb)
RETURNS integer
LANGUAGE plpgsql SET search_path TO 'public'
AS $$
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
end $$;

REVOKE ALL ON FUNCTION public.steam_art_pending(uuid, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.save_steam_artwork(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.steam_art_pending(uuid, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.save_steam_artwork(jsonb) TO service_role;