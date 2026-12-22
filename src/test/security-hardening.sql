-- Rollback-only check: run with psql -v ON_ERROR_STOP=1 -f src/test/security-hardening.sql
BEGIN;
DO $$
DECLARE
  actor uuid := (SELECT id FROM public.profiles ORDER BY created_at LIMIT 1);
  list uuid := (SELECT id FROM public.articles WHERE published LIMIT 1);
  blocked boolean := false;
BEGIN
  -- Browsers may not add achievements themselves.
  IF has_table_privilege('authenticated', 'public.achievements', 'INSERT') THEN RAISE EXCEPTION 'signed-in users can still insert achievements'; END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='achievements' AND cmd='INSERT') THEN RAISE EXCEPTION 'an insert policy remains on achievements'; END IF;
  IF has_function_privilege('anon', 'public.record_santa_hit()', 'EXECUTE') THEN RAISE EXCEPTION 'visitors can call record_santa_hit'; END IF;

  -- One rating per sender and per account for each game.
  INSERT INTO public.article_ratings(article_id,entry_title,voter,rating,rater_hash) VALUES (list,'__check__',gen_random_uuid(),5,'check-sender');
  BEGIN
    INSERT INTO public.article_ratings(article_id,entry_title,voter,rating,rater_hash) VALUES (list,'__check__',gen_random_uuid(),5,'check-sender');
  EXCEPTION WHEN unique_violation THEN blocked := true; END;
  IF NOT blocked THEN RAISE EXCEPTION 'one sender saved two ratings for one game'; END IF;
  blocked := false;
  INSERT INTO public.article_ratings(article_id,entry_title,voter,rating,rater_hash,user_id) VALUES (list,'__check__',gen_random_uuid(),5,'s1',actor);
  BEGIN
    INSERT INTO public.article_ratings(article_id,entry_title,voter,rating,rater_hash,user_id) VALUES (list,'__check__',gen_random_uuid(),5,'s2',actor);
  EXCEPTION WHEN unique_violation THEN blocked := true; END;
  IF NOT blocked THEN RAISE EXCEPTION 'one account saved two ratings for one game'; END IF;
END $$;

-- Removing a teammate, or their publishing permission, turns off outstanding invite links.
DO $$
DECLARE body text := pg_get_functiondef('public.set_team_permission(uuid, public.app_role, boolean)'::regprocedure);
BEGIN
  IF body NOT LIKE '%delete from public.team_invite_links where token is not null%' OR body NOT LIKE '%delete from public.team_invite_links where can_publish%' THEN
    RAISE EXCEPTION 'set_team_permission no longer turns off invite links';
  END IF;
END $$;
ROLLBACK;
