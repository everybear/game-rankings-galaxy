ALTER TABLE public.games ADD COLUMN trending_pin smallint;
COMMENT ON COLUMN public.games.trending_pin IS 'Editor pin for Trending Now: pinned games lead the chart, lowest number first. NULL means not pinned.';

UPDATE public.games SET trending_pin = 1 WHERE slug = 'grand-theft-auto-vi';

CREATE OR REPLACE FUNCTION public.trending_games(_limit integer DEFAULT 24)
 RETURNS TABLE(id uuid, slug text, title text, genre text, release_year integer, summary text, active boolean, steam_app_id integer, store_url text, image_url text, cover_url text, genres text[], average numeric, ratings integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  WITH pinned AS (
    -- Games the editors pinned to the top, lowest pin number first.
    SELECT g.id, row_number() OVER (ORDER BY g.trending_pin, g.title, g.id) AS place
    FROM public.games g
    WHERE g.trending_pin IS NOT NULL AND g.active AND g.directory_approved_at IS NOT NULL
  ), activity AS (
    SELECT l.game_id, 2 AS weight, l.updated_at AS at
    FROM public.game_logs l
    JOIN public.community_members m ON m.user_id = l.user_id AND btrim(m.username) <> ''
    WHERE l.is_public AND NOT l.hidden AND l.rating IS NOT NULL AND l.updated_at > now() - interval '30 days'
    UNION ALL
    SELECT f.game_id, 1, f.created_at
    FROM public.favorite_games f
    JOIN public.community_members m ON m.user_id = f.user_id AND btrim(m.username) <> ''
    WHERE f.created_at > now() - interval '30 days'
  ), recent AS (
    SELECT a.game_id, sum(a.weight) AS score, max(a.at) AS latest FROM activity a GROUP BY a.game_id
  ), community AS (
    -- Games members are rating and saving right now.
    SELECT g.id, row_number() OVER (ORDER BY t.score DESC, t.latest DESC, g.title, g.id) AS place
    FROM recent t
    JOIN public.games g ON g.id = t.game_id
    WHERE g.active AND g.directory_approved_at IS NOT NULL AND coalesce(g.steam_app_id, 0) NOT IN (341190, 2828500)
      AND NOT EXISTS (SELECT 1 FROM pinned p WHERE p.id = g.id)
  ), fresh AS (
    -- This year's releases (last year's stay until the end of June), without demos and playtests.
    SELECT g.id, g.title, g.steam_app_id
    FROM public.games g
    WHERE g.active AND g.directory_approved_at IS NOT NULL AND coalesce(g.steam_app_id, 0) NOT IN (341190, 2828500)
      AND g.release_year >= extract(year FROM now() - interval '6 months')::integer
      AND g.title !~* '\m(demo|playtest)\M'
      AND NOT EXISTS (SELECT 1 FROM community c WHERE c.id = g.id)
      AND NOT EXISTS (SELECT 1 FROM pinned p WHERE p.id = g.id)
  ), entries AS (
    SELECT a.id AS article_id, lower(btrim(x->>'title')) AS entry_key,
           substring(x->>'store_url' from '^https://store\.steampowered\.com/app/(\d{1,9})') AS app
    FROM public.articles a
    CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(a.entries) = 'array' THEN a.entries ELSE '[]'::jsonb END) x
    WHERE a.published
  ), listed AS (
    SELECT f.id, count(DISTINCT e.article_id) AS lists
    FROM fresh f
    JOIN entries e ON e.entry_key = lower(f.title) OR (f.steam_app_id IS NOT NULL AND e.app = f.steam_app_id::text)
    GROUP BY f.id
  ), releases AS (
    SELECT f.id, row_number() OVER (ORDER BY coalesce(l.lists, 0) DESC, f.title, f.id) AS place
    FROM fresh f LEFT JOIN listed l ON l.id = f.id
  ), ranked AS (
    -- Pins first, then alternate: member activity on odd places, new releases on even ones.
    SELECT p.id, 0 AS tier, p.place AS spot FROM pinned p
    UNION ALL
    SELECT c.id, 1, c.place * 2 - 1 FROM community c
    UNION ALL
    SELECT n.id, 1, n.place * 2 FROM releases n
  )
  SELECT g.id, g.slug, g.title, g.genre, g.release_year, g.summary, g.active, g.steam_app_id, g.store_url, g.image_url, g.cover_url, g.genres, r.average, coalesce(r.ratings, 0)
  FROM ranked k
  JOIN public.games g ON g.id = k.id
  LEFT JOIN LATERAL public.game_community_rating(g.id) r ON true
  ORDER BY k.tier, k.spot, g.id
  LIMIT least(greatest(coalesce(_limit, 24), 1), 100);
$function$;