ALTER TABLE public.game_logs DROP CONSTRAINT game_logs_status_check;
ALTER TABLE public.game_logs ADD CONSTRAINT game_logs_status_check CHECK (status = ANY (ARRAY['want'::text, 'playing'::text, 'completed'::text, 'dropped'::text, 'played'::text]));

CREATE INDEX IF NOT EXISTS game_logs_shared_rating_idx ON public.game_logs (game_id) WHERE is_public AND NOT hidden AND rating IS NOT NULL;
CREATE INDEX IF NOT EXISTS game_logs_user_idx ON public.game_logs (user_id, game_id);
CREATE INDEX IF NOT EXISTS favorite_games_created_at_idx ON public.favorite_games (created_at);

-- Average and count of the ratings members chose to share for one game. Private and hidden ratings never count.
CREATE OR REPLACE FUNCTION public.game_community_rating(_game uuid)
RETURNS TABLE(average numeric, ratings integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT round(avg(l.rating), 1), count(*)::integer
  FROM public.game_logs l
  JOIN public.community_members m ON m.user_id = l.user_id AND btrim(m.username) <> ''
  WHERE l.game_id = _game AND l.is_public AND NOT l.hidden AND l.rating IS NOT NULL;
$$;

-- Approved games ordered by shared ratings; a small prior keeps one lone rating from deciding the order.
CREATE OR REPLACE FUNCTION public.community_favorites(_limit integer DEFAULT 24)
RETURNS TABLE(id uuid, slug text, title text, genre text, release_year integer, summary text, active boolean, steam_app_id integer, store_url text, image_url text, cover_url text, genres text[], average numeric, ratings integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT g.id, g.slug, g.title, g.genre, g.release_year, g.summary, g.active, g.steam_app_id, g.store_url, g.image_url, g.cover_url, g.genres, round(s.average, 1), s.ratings
  FROM (
    SELECT l.game_id, avg(l.rating) AS average, count(*)::integer AS ratings, sum(l.rating) AS total
    FROM public.game_logs l
    JOIN public.community_members m ON m.user_id = l.user_id AND btrim(m.username) <> ''
    WHERE l.is_public AND NOT l.hidden AND l.rating IS NOT NULL
    GROUP BY l.game_id
  ) s
  JOIN public.games g ON g.id = s.game_id
  WHERE g.active AND g.directory_approved_at IS NOT NULL AND coalesce(g.steam_app_id, 0) NOT IN (341190, 2828500)
  ORDER BY (s.total + 7.0) / (s.ratings + 2) DESC, s.ratings DESC, g.title, g.id
  LIMIT least(greatest(coalesce(_limit, 24), 1), 100);
$$;

-- Approved games ordered by recent shared activity: shared ratings and favorites saved by members with a public profile.
CREATE OR REPLACE FUNCTION public.trending_games(_limit integer DEFAULT 24)
RETURNS TABLE(id uuid, slug text, title text, genre text, release_year integer, summary text, active boolean, steam_app_id integer, store_url text, image_url text, cover_url text, genres text[], average numeric, ratings integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  WITH activity AS (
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
  )
  SELECT g.id, g.slug, g.title, g.genre, g.release_year, g.summary, g.active, g.steam_app_id, g.store_url, g.image_url, g.cover_url, g.genres, r.average, coalesce(r.ratings, 0)
  FROM recent t
  JOIN public.games g ON g.id = t.game_id
  LEFT JOIN LATERAL public.game_community_rating(g.id) r ON true
  WHERE g.active AND g.directory_approved_at IS NOT NULL AND coalesce(g.steam_app_id, 0) NOT IN (341190, 2828500)
  ORDER BY t.score DESC, t.latest DESC, g.title, g.id
  LIMIT least(greatest(coalesce(_limit, 24), 1), 100);
$$;

REVOKE ALL ON FUNCTION public.game_community_rating(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.community_favorites(integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.trending_games(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.game_community_rating(uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.community_favorites(integer) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.trending_games(integer) TO anon, authenticated, service_role;