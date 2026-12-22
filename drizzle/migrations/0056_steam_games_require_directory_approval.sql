ALTER TABLE public.games
  ADD COLUMN directory_approved_at timestamptz DEFAULT now();

COMMENT ON COLUMN public.games.directory_approved_at IS 'NULL means a Steam-imported game is waiting for writer approval before joining public directory discovery.';

UPDATE public.games SET directory_approved_at = now() WHERE directory_approved_at IS NULL;

CREATE INDEX games_pending_directory_idx ON public.games (title, id)
  WHERE active AND directory_approved_at IS NULL;

CREATE OR REPLACE FUNCTION public.save_steam_library(_user uuid, _games jsonb, _wishlist integer[])
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE kept integer;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.steam_links WHERE user_id = _user) THEN RETURN 0; END IF;
  -- New Steam titles remain available to this reader's lists, but wait for a writer before public discovery.
  PERFORM pg_advisory_xact_lock(hashtextextended('gameode-directory-addition',0));
  INSERT INTO public.games (slug, title, genre, summary, steam_app_id, store_url, directory_approved_at)
  SELECT CASE WHEN n.dup = 1 AND NOT EXISTS (SELECT 1 FROM public.games s WHERE s.slug = n.base) THEN n.base ELSE n.base || '-' || n.app END,
         n.title, 'PC', '', n.app, 'https://store.steampowered.com/app/' || n.app || '/', NULL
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
REVOKE ALL ON FUNCTION public.save_steam_library(uuid, jsonb, integer[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_steam_library(uuid, jsonb, integer[]) TO service_role;

CREATE OR REPLACE FUNCTION public.games_by_genres(_genres text[], _match_all boolean DEFAULT true)
RETURNS SETOF public.games
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $function$
WITH wanted AS (
  SELECT DISTINCT lower(btrim(w)) genre FROM unnest(coalesce(_genres,'{}')) w WHERE btrim(w)<>''
), e AS (
  SELECT lower(btrim(x->>'title')) title,
         substring(x->>'store_url' from '^https://store\.steampowered\.com/app/(\d{1,9})') app,
         lower(btrim(t.genre)) genre
  FROM articles a
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(a.entries)='array' THEN a.entries ELSE '[]'::jsonb END) x
  CROSS JOIN LATERAL unnest(array[a.category]||a.genres) t(genre)
  WHERE a.published AND lower(btrim(t.genre)) IN (SELECT genre FROM wanted)
), tagged AS (
  SELECT g.id, lower(btrim(t.label)) genre
  FROM games g CROSS JOIN LATERAL unnest(array[g.genre]||g.genres) t(label)
  WHERE g.active AND g.directory_approved_at IS NOT NULL
  UNION
  SELECT g.id, e.genre FROM games g JOIN e ON e.title=lower(g.title)
  WHERE g.active AND g.directory_approved_at IS NOT NULL
  UNION
  SELECT g.id, e.genre FROM games g JOIN e ON e.app=g.steam_app_id::text
  WHERE g.active AND g.directory_approved_at IS NOT NULL AND g.steam_app_id IS NOT NULL
), hits AS (
  SELECT t.id FROM tagged t JOIN wanted w ON w.genre=t.genre
  GROUP BY t.id
  HAVING count(DISTINCT t.genre)>=CASE WHEN _match_all THEN (SELECT count(*) FROM wanted) ELSE 1 END
)
SELECT g.* FROM games g
WHERE g.active AND g.directory_approved_at IS NOT NULL
  AND (NOT EXISTS(SELECT 1 FROM wanted) OR g.id IN(SELECT id FROM hits));
$function$;

CREATE OR REPLACE FUNCTION public.game_genres()
RETURNS TABLE(genre text)
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $function$
  SELECT min(x.name) FROM (
    SELECT btrim(t.label) name
    FROM games g CROSS JOIN LATERAL unnest(array[g.genre]||g.genres) t(label)
    WHERE g.active AND g.directory_approved_at IS NOT NULL
    UNION ALL
    SELECT btrim(t.name) FROM articles a CROSS JOIN LATERAL unnest(array[a.category]||a.genres) t(name)
    WHERE a.published
  ) x
  WHERE lower(x.name) NOT IN ('','pc','general','other','unknown')
  GROUP BY lower(x.name)
  ORDER BY 1;
$function$;

CREATE OR REPLACE FUNCTION public.games_directory(_genres text[] DEFAULT '{}', _match_all boolean DEFAULT true)
RETURNS TABLE(id uuid, slug text, title text, genre text, release_year integer, summary text, active boolean, steam_app_id integer, store_url text, image_url text, cover_url text, list_count integer, reader_score numeric, reader_votes integer, genres text[])
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $function$
  SELECT b.*, g.genres
  FROM public.games_browse(_genres,_match_all) b
  JOIN public.games g ON g.id=b.id
  WHERE g.active
    AND g.directory_approved_at IS NOT NULL
    AND coalesce(g.steam_app_id,0) NOT IN (341190,2828500);
$function$;

CREATE FUNCTION public.pending_directory_games()
RETURNS TABLE(id uuid, slug text, title text, steam_app_id integer, store_url text, image_url text, genres text[])
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT coalesce(public.has_role(auth.uid(),'writer'),false) THEN
    RAISE EXCEPTION 'Writing access is required.';
  END IF;
  RETURN QUERY
    SELECT g.id, g.slug, g.title, g.steam_app_id, g.store_url, g.image_url, g.genres
    FROM public.games g
    WHERE g.active AND g.directory_approved_at IS NULL
    ORDER BY g.title, g.id;
END $function$;
REVOKE ALL ON FUNCTION public.pending_directory_games() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pending_directory_games() TO authenticated, service_role;

CREATE FUNCTION public.approve_directory_game(_game uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE actor uuid := auth.uid(); g public.games%rowtype;
BEGIN
  IF actor IS NULL OR NOT coalesce(public.has_role(actor,'writer'),false) THEN
    RAISE EXCEPTION 'Writing access is required.';
  END IF;
  UPDATE public.games SET directory_approved_at = now()
  WHERE id = _game AND active AND directory_approved_at IS NULL
  RETURNING * INTO g;
  IF NOT FOUND THEN RAISE EXCEPTION 'This game is no longer waiting for approval.'; END IF;
  PERFORM public.record_team_activity('directory_game_approved', g.title, 'Approved a Steam import for Discover games');
  RETURN jsonb_build_object('id', g.id, 'slug', g.slug, 'title', g.title);
END $function$;
REVOKE ALL ON FUNCTION public.approve_directory_game(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_directory_game(uuid) TO authenticated, service_role;