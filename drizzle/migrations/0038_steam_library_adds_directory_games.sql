CREATE INDEX IF NOT EXISTS games_steam_app_id_idx ON public.games (steam_app_id);

CREATE OR REPLACE FUNCTION public.save_steam_library(_user uuid, _games jsonb, _wishlist integer[])
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE kept integer;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.steam_links WHERE user_id = _user) THEN RETURN 0; END IF;
  -- Owned games the directory lacks are added by their Steam title; the same lock as add_directory_game keeps two additions from doubling a game.
  PERFORM pg_advisory_xact_lock(hashtextextended('gameode-directory-addition',0));
  INSERT INTO public.games (slug, title, genre, summary, steam_app_id, store_url)
  SELECT CASE WHEN n.dup = 1 AND NOT EXISTS (SELECT 1 FROM public.games s WHERE s.slug = n.base) THEN n.base ELSE n.base || '-' || n.app END,
         n.title, 'PC', '', n.app, 'https://store.steampowered.com/app/' || n.app || '/'
  FROM (
    SELECT t.app, t.title, t.base, row_number() OVER (PARTITION BY t.base ORDER BY t.app) AS dup
    FROM (
      SELECT DISTINCT ON (lower(d.title)) d.app, d.title,
        coalesce(nullif(trim(both '-' from left(regexp_replace(lower(d.title),'[^a-z0-9]+','-','g'),80)),''),'game') AS base
      FROM (
        SELECT DISTINCT ON (c.app) c.app, c.title
        FROM (
          SELECT (g->>'a')::integer AS app, left(btrim(regexp_replace(coalesce(g->>'n',''),'[[:cntrl:]]','','g')),120) AS title
          FROM jsonb_array_elements(coalesce(_games, '[]'::jsonb)) g
        ) c
        WHERE c.app > 0 AND c.title <> ''
        ORDER BY c.app
      ) d
      WHERE NOT EXISTS (SELECT 1 FROM public.games x WHERE x.steam_app_id = d.app)
        AND NOT EXISTS (SELECT 1 FROM public.games y WHERE lower(btrim(y.title)) = lower(d.title))
      ORDER BY lower(d.title), d.app
    ) t
  ) n
  ON CONFLICT (slug) DO NOTHING;

  DELETE FROM public.steam_games WHERE user_id = _user;
  INSERT INTO public.steam_games (user_id, app_id, owned, wishlisted, playtime_minutes)
  SELECT _user, c.app, bool_or(c.owned), bool_or(c.wish), max(c.play)
  FROM (
    SELECT (g->>'a')::integer AS app, true AS owned, false AS wish, greatest(0, coalesce((g->>'m')::integer, 0)) AS play
    FROM jsonb_array_elements(coalesce(_games, '[]'::jsonb)) g
    UNION ALL
    SELECT w, false, true, 0 FROM unnest(coalesce(_wishlist, '{}'::integer[])) w
  ) c
  WHERE c.app > 0 AND EXISTS (SELECT 1 FROM public.games x WHERE x.active AND x.steam_app_id = c.app)
  GROUP BY c.app;
  GET DIAGNOSTICS kept = ROW_COUNT;
  RETURN kept;
END $function$;