CREATE OR REPLACE FUNCTION public.award_profile_achievements(actor uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
 IF actor IS NULL THEN RETURN; END IF;
 INSERT INTO public.achievements(user_id,key)
 SELECT actor,key FROM (
 SELECT 'profile_handle' AS key WHERE EXISTS(SELECT 1 FROM public.community_members WHERE user_id=actor AND btrim(username)<>'')
 UNION ALL SELECT 'profile_bio' WHERE EXISTS(SELECT 1 FROM public.community_members WHERE user_id=actor AND btrim(bio)<>'')
 UNION ALL SELECT 'favorite_first' WHERE EXISTS(SELECT 1 FROM public.favorite_games WHERE user_id=actor)
 UNION ALL SELECT 'favorite_five' WHERE (SELECT count(*) FROM public.favorite_games WHERE user_id=actor)>=5
 UNION ALL SELECT 'favorite_list' WHERE EXISTS(SELECT 1 FROM public.favorite_lists f JOIN public.articles a ON a.id=f.article_id WHERE f.user_id=actor AND a.published)
 UNION ALL SELECT 'list_first' WHERE EXISTS(SELECT 1 FROM public.community_lists WHERE user_id=actor)
 -- Only ids of real games in the directory count toward a five-game list.
 UNION ALL SELECT 'list_five' WHERE EXISTS(SELECT 1 FROM public.community_lists l WHERE l.user_id=actor AND (SELECT count(*) FROM public.games g WHERE g.id = ANY(l.game_ids))>=5)
 UNION ALL SELECT 'list_public' WHERE EXISTS(SELECT 1 FROM public.community_lists l JOIN public.community_members m ON m.user_id=l.user_id WHERE l.user_id=actor AND l.is_public AND btrim(m.username)<>'')
 UNION ALL SELECT 'suggestion_first' WHERE EXISTS(SELECT 1 FROM public.game_suggestions WHERE user_id=actor)
 UNION ALL SELECT 'rating_three' WHERE (SELECT count(DISTINCT lower(btrim(entry_title))) FROM public.article_ratings WHERE user_id=actor)>=3
 ) earned ON CONFLICT(user_id,key) DO NOTHING;
END $function$;

CREATE TABLE public.santa_runs (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.santa_runs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.santa_runs FROM anon, authenticated;
COMMENT ON TABLE public.santa_runs IS 'One open Santa run per signed-in reader; written only by start_santa_run and record_santa_hit.';

CREATE OR REPLACE FUNCTION public.start_santa_run()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  actor uuid := auth.uid();
  today date := (now() AT TIME ZONE 'UTC')::date;
BEGIN
  IF actor IS NULL THEN RETURN; END IF;
  IF extract(month FROM today) <> 12 OR extract(day FROM today) NOT BETWEEN 19 AND 28 THEN RETURN; END IF;
  -- A run that is still open keeps its start time, so asking again never shortens the wait.
  INSERT INTO public.santa_runs(user_id) VALUES (actor)
  ON CONFLICT (user_id) DO UPDATE SET started_at = now() WHERE public.santa_runs.started_at < now() - interval '15 minutes';
END $function$;
REVOKE ALL ON FUNCTION public.start_santa_run() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_santa_run() TO authenticated;

CREATE OR REPLACE FUNCTION public.record_santa_hit()
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  actor uuid := auth.uid();
  today date := (now() AT TIME ZONE 'UTC')::date;
  next_key text;
  used integer;
BEGIN
  IF actor IS NULL THEN RETURN NULL; END IF;
  -- Santa runs Dec 20 to 27 in the visitor's own calendar; one day of slack covers every time zone.
  IF extract(month FROM today) <> 12 OR extract(day FROM today) NOT BETWEEN 19 AND 28 THEN RETURN NULL; END IF;
  -- A hit counts only against a run the homepage started at least a second ago, and each run counts once.
  DELETE FROM public.santa_runs r WHERE r.user_id = actor
    AND r.started_at BETWEEN now() - interval '15 minutes' AND now() - interval '1 second';
  GET DIAGNOSTICS used = ROW_COUNT;
  IF used = 0 THEN RETURN NULL; END IF;
  SELECT k.key INTO next_key
  FROM unnest(ARRAY['santa_hit','santa_again','santa_third']) WITH ORDINALITY AS k(key, step)
  WHERE NOT EXISTS (SELECT 1 FROM public.achievements a WHERE a.user_id = actor AND a.key = k.key)
  ORDER BY k.step LIMIT 1;
  IF next_key IS NULL THEN RETURN NULL; END IF;
  INSERT INTO public.achievements(user_id, key) VALUES (actor, next_key) ON CONFLICT (user_id, key) DO NOTHING;
  RETURN next_key;
END $function$;