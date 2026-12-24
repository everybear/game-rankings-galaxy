-- Rollback-only integration check for member game ratings, the community charts and recommendations. Run through the Cloud data tool, never on page load.
BEGIN;
DO $$
DECLARE
  member uuid;
  moderator uuid;
  game uuid;
  pending uuid;
  score record;
  rejected boolean;
BEGIN
  SELECT m.user_id INTO member FROM public.community_members m WHERE btrim(m.username) <> '' ORDER BY m.created_at LIMIT 1;
  IF member IS NULL THEN RAISE EXCEPTION 'No member with a username to test with'; END IF;
  SELECT r.user_id INTO moderator FROM public.user_roles r WHERE r.role = 'writer' AND r.user_id <> member LIMIT 1;
  IF moderator IS NULL THEN RAISE EXCEPTION 'No second writer to moderate with'; END IF;
  SELECT g.id INTO game FROM public.games g WHERE g.active AND g.directory_approved_at IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.game_logs l WHERE l.game_id = g.id) ORDER BY g.id LIMIT 1;
  SELECT g.id INTO pending FROM public.games g WHERE g.active AND g.directory_approved_at IS NOT NULL AND g.id <> game AND NOT EXISTS (SELECT 1 FROM public.game_logs l WHERE l.game_id = g.id) ORDER BY g.id DESC LIMIT 1;

  PERFORM set_config('request.jwt.claim.sub', member::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', member)::text, true);

  -- A private rating is never counted or listed.
  INSERT INTO public.game_logs(user_id, game_id, status, rating, review, is_public) VALUES (member, game, 'played', 5, 'Private note', false);
  SELECT * INTO score FROM public.game_community_rating(game);
  IF score.ratings <> 0 THEN RAISE EXCEPTION 'A private rating was counted'; END IF;
  IF EXISTS (SELECT 1 FROM public.community_favorites(100) WHERE id = game) THEN RAISE EXCEPTION 'A private rating reached Community Favorites'; END IF;

  -- One rating per member per game, and only 1 to 5.
  rejected := false;
  BEGIN INSERT INTO public.game_logs(user_id, game_id, status, rating) VALUES (member, game, 'played', 3); EXCEPTION WHEN unique_violation THEN rejected := true; END;
  IF NOT rejected THEN RAISE EXCEPTION 'A member could rate the same game twice'; END IF;
  rejected := false;
  BEGIN UPDATE public.game_logs SET rating = 6 WHERE user_id = member AND game_id = game; EXCEPTION WHEN check_violation THEN rejected := true; END;
  IF NOT rejected THEN RAISE EXCEPTION 'A rating above 5 was saved'; END IF;

  -- Sharing it makes it count everywhere.
  UPDATE public.game_logs SET is_public = true WHERE user_id = member AND game_id = game;
  SELECT * INTO score FROM public.game_community_rating(game);
  IF score.ratings <> 1 OR score.average <> 5.0 THEN RAISE EXCEPTION 'A shared rating was not counted'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.community_favorites(100) WHERE id = game AND ratings = 1) THEN RAISE EXCEPTION 'A shared rating is missing from Community Favorites'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.trending_games(100) WHERE id = game) THEN RAISE EXCEPTION 'A shared rating is missing from Trending Now'; END IF;

  -- A game still waiting for editor approval stays out of both charts.
  INSERT INTO public.game_logs(user_id, game_id, status, rating, is_public) VALUES (member, pending, 'played', 5, true);
  UPDATE public.games SET directory_approved_at = NULL WHERE id = pending;
  IF EXISTS (SELECT 1 FROM public.community_favorites(100) WHERE id = pending) OR EXISTS (SELECT 1 FROM public.trending_games(100) WHERE id = pending) THEN RAISE EXCEPTION 'An unapproved game reached a community chart'; END IF;

  -- This year's releases share Trending Now with member activity; demos and playtests never do.
  IF EXISTS (SELECT 1 FROM public.games g WHERE g.active AND g.directory_approved_at IS NOT NULL AND g.release_year >= extract(year FROM now() - interval '6 months')::integer AND g.title !~* '\m(demo|playtest)\M')
     AND NOT EXISTS (SELECT 1 FROM public.trending_games(2) t WHERE t.release_year >= extract(year FROM now() - interval '6 months')::integer) THEN RAISE EXCEPTION 'No new release in the first two places of Trending Now'; END IF;
  -- Editor pins lead the chart; member activity follows straight after them.
  IF EXISTS (SELECT 1 FROM public.games g WHERE g.trending_pin IS NOT NULL AND g.active AND g.directory_approved_at IS NOT NULL)
     AND NOT EXISTS (SELECT 1 FROM public.trending_games(1) t JOIN public.games g ON g.id = t.id WHERE g.trending_pin IS NOT NULL) THEN RAISE EXCEPTION 'A pinned game is not first in Trending Now'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.trending_games((SELECT count(*)::integer + 1 FROM public.games g WHERE g.trending_pin IS NOT NULL AND g.active AND g.directory_approved_at IS NOT NULL)) WHERE id = game) THEN RAISE EXCEPTION 'Member activity is not first after the pins in Trending Now'; END IF;
  IF EXISTS (SELECT 1 FROM public.trending_games(100) t WHERE t.title ~* '\m(demo|playtest)\M' AND NOT EXISTS (SELECT 1 FROM public.game_logs l WHERE l.game_id = t.id) AND NOT EXISTS (SELECT 1 FROM public.favorite_games f WHERE f.game_id = t.id)) THEN RAISE EXCEPTION 'A demo or playtest reached Trending Now as a new release'; END IF;

  -- Recommendations never repeat a favorite or include an unapproved game.
  IF EXISTS (SELECT 1 FROM public.recommended_games(48) r JOIN public.favorite_games f ON f.game_id = r.id AND f.user_id = member) THEN RAISE EXCEPTION 'A favorite was recommended again'; END IF;
  IF EXISTS (SELECT 1 FROM public.recommended_games(48) r JOIN public.games g ON g.id = r.id WHERE g.directory_approved_at IS NULL OR NOT g.active) THEN RAISE EXCEPTION 'An unapproved game was recommended'; END IF;
  INSERT INTO public.favorite_games(user_id, game_id) VALUES (member, game) ON CONFLICT DO NOTHING;
  IF NOT EXISTS (SELECT 1 FROM public.recommended_games(12)) THEN RAISE EXCEPTION 'A member with a favorite got no recommendations'; END IF;

  -- A rating hidden by a moderator stops counting.
  PERFORM set_config('request.jwt.claim.sub', moderator::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', moderator)::text, true);
  UPDATE public.game_logs SET hidden = true WHERE user_id = member AND game_id = game;
  SELECT * INTO score FROM public.game_community_rating(game);
  IF score.ratings <> 0 THEN RAISE EXCEPTION 'A hidden rating was still counted'; END IF;
  IF EXISTS (SELECT 1 FROM public.community_favorites(100) WHERE id = game) THEN RAISE EXCEPTION 'A hidden rating stayed in Community Favorites'; END IF;
END $$;
ROLLBACK;
