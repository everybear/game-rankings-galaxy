-- Games that share the most genres with the caller's own favorites. Runs with the caller's access and stores nothing.
CREATE OR REPLACE FUNCTION public.recommended_games(_limit integer DEFAULT 12)
RETURNS TABLE(id uuid, slug text, title text, genre text, release_year integer, summary text, active boolean, steam_app_id integer, store_url text, image_url text, cover_url text, genres text[], matched text[])
LANGUAGE sql STABLE SET search_path = ''
AS $$
  WITH liked AS (
    SELECT f.game_id FROM public.favorite_games f WHERE f.user_id = (SELECT auth.uid())
  ), taste AS (
    SELECT t.genre, count(DISTINCT g.id) AS weight
    FROM liked JOIN public.games g ON g.id = liked.game_id
    CROSS JOIN LATERAL unnest(g.genres) AS t(genre)
    GROUP BY t.genre
    ORDER BY count(DISTINCT g.id) DESC, t.genre
    LIMIT 6
  ), scored AS (
    SELECT g.id, sum(taste.weight) AS score, array_agg(DISTINCT taste.genre) AS matched
    FROM public.games g
    CROSS JOIN LATERAL (SELECT DISTINCT u.genre FROM unnest(g.genres) AS u(genre)) t
    JOIN taste ON taste.genre = t.genre
    WHERE g.active AND g.directory_approved_at IS NOT NULL AND coalesce(g.steam_app_id, 0) NOT IN (341190, 2828500)
      AND g.id NOT IN (SELECT liked.game_id FROM liked)
    GROUP BY g.id
  )
  SELECT g.id, g.slug, g.title, g.genre, g.release_year, g.summary, g.active, g.steam_app_id, g.store_url, g.image_url, g.cover_url, g.genres, s.matched
  FROM scored s JOIN public.games g ON g.id = s.id
  ORDER BY s.score DESC, g.release_year DESC NULLS LAST, g.title, g.id
  LIMIT least(greatest(coalesce(_limit, 12), 1), 48);
$$;

REVOKE ALL ON FUNCTION public.recommended_games(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.recommended_games(integer) TO authenticated, service_role;