CREATE OR REPLACE FUNCTION public.steam_art_pending(_user uuid, _limit integer DEFAULT 1000)
RETURNS TABLE(app_id integer)
LANGUAGE sql STABLE SET search_path TO 'public'
AS $$
  -- With a reader: their Steam games never looked up. Without one: any Steam game never looked up.
  select g.steam_app_id
  from public.games g
  where g.steam_app_id is not null and g.art_checked_at is null
    and (_user is null or exists (select 1 from public.steam_games s where s.user_id = _user and s.app_id = g.steam_app_id))
  order by g.steam_app_id
  limit greatest(1, least(_limit, 1000));
$$;