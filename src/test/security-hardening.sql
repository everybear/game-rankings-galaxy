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

-- An invite link stops working once its creator can no longer manage the team.
DO $$
DECLARE revoke_body text := pg_get_functiondef('public.set_team_permission(uuid, public.app_role, boolean)'::regprocedure);
DECLARE accept_body text := pg_get_functiondef('public.accept_team_invite_link(text)'::regprocedure);
BEGIN
  IF revoke_body NOT LIKE '%delete from public.team_invite_links where created_by = _user%' THEN
    RAISE EXCEPTION 'removing a manager no longer turns off the invite links they created';
  END IF;
  IF accept_body NOT LIKE '%user_id = link.created_by and role = ''team_manager''%' THEN
    RAISE EXCEPTION 'invite links are accepted without checking that their creator still manages the team';
  END IF;
END $$;

-- A manager cannot give their own account a permission, and an editor cannot close reports about their own entries.
DO $$
DECLARE body text := pg_get_functiondef('public.set_team_permission(uuid, public.app_role, boolean)'::regprocedure);
DECLARE resolve record;
BEGIN
  IF body NOT LIKE '%if _enabled and _user = auth.uid() then%' THEN
    RAISE EXCEPTION 'a team manager can give themselves a permission';
  END IF;
  FOR resolve IN SELECT policyname, qual, with_check FROM pg_policies WHERE schemaname='public' AND tablename='community_reports' AND cmd='UPDATE' LOOP
    IF resolve.qual NOT LIKE '%l.user_id = ( SELECT auth.uid()%' OR resolve.with_check NOT LIKE '%l.user_id = ( SELECT auth.uid()%' THEN
      RAISE EXCEPTION 'policy % lets an editor close reports about their own entries', resolve.policyname;
    END IF;
  END LOOP;
END $$;
ROLLBACK;

-- A manager cannot add their own email as a teammate or use their own invite link.
DO $$
BEGIN
  IF pg_get_functiondef('public.add_team_member(text,boolean,boolean)'::regprocedure) NOT LIKE '%uid = auth.uid()%' THEN
    RAISE EXCEPTION 'a team manager can add themselves with extra permissions';
  END IF;
  IF pg_get_functiondef('public.accept_team_invite_link(text)'::regprocedure) NOT LIKE '%link.created_by = uid%' THEN
    RAISE EXCEPTION 'a team manager can accept their own invite link';
  END IF;
END $$;

-- A five-game list earns its achievement only with real games, and Santa hits need a started run.
BEGIN;
DO $$
DECLARE
  actor uuid := (SELECT m.user_id FROM public.community_members m WHERE NOT EXISTS (SELECT 1 FROM public.achievements a WHERE a.user_id=m.user_id AND a.key='list_five') ORDER BY m.created_at LIMIT 1);
  fakes uuid[] := ARRAY[gen_random_uuid(),gen_random_uuid(),gen_random_uuid(),gen_random_uuid(),gen_random_uuid()];
  body text := pg_get_functiondef('public.record_santa_hit()'::regprocedure);
BEGIN
  IF actor IS NULL THEN RAISE EXCEPTION 'No member without the five-game achievement to check with'; END IF;
  INSERT INTO public.community_lists(user_id,title,game_ids) VALUES (actor,'__check__',fakes);
  IF EXISTS (SELECT 1 FROM public.achievements WHERE user_id=actor AND key='list_five') THEN RAISE EXCEPTION 'made-up game ids earned the five-game achievement'; END IF;
  INSERT INTO public.community_lists(user_id,title,game_ids) SELECT actor,'__check_real__',array_agg(id) FROM (SELECT id FROM public.games ORDER BY id LIMIT 5) g;
  IF NOT EXISTS (SELECT 1 FROM public.achievements WHERE user_id=actor AND key='list_five') THEN RAISE EXCEPTION 'five real games did not earn the achievement'; END IF;
  IF body NOT LIKE '%DELETE FROM public.santa_runs%' THEN RAISE EXCEPTION 'record_santa_hit no longer needs a started run'; END IF;
  IF has_table_privilege('authenticated','public.santa_runs','INSERT') OR has_table_privilege('authenticated','public.santa_runs','UPDATE') THEN RAISE EXCEPTION 'browsers can write santa_runs'; END IF;
  IF has_function_privilege('anon','public.start_santa_run()','EXECUTE') THEN RAISE EXCEPTION 'visitors can call start_santa_run'; END IF;
  -- Santa badges cannot be verified, so only their owner may read them.
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='achievements' AND cmd='SELECT' AND qual NOT LIKE '%santa%') THEN RAISE EXCEPTION 'a read policy shows Santa badges to other people'; END IF;
END $$;
DO $$
BEGIN
  -- Readers can favorite or list only games they are allowed to see.
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='favorite_games' AND cmd='INSERT' AND with_check LIKE '%may_hold_game%') THEN RAISE EXCEPTION 'favorites accept games awaiting approval'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.community_lists'::regclass AND tgname='community_lists_check_games' AND tgenabled='O') THEN RAISE EXCEPTION 'reader lists accept games awaiting approval'; END IF;
  -- Only writers save a dashboard color.
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='profile_settings' AND cmd IN ('INSERT','UPDATE') AND with_check NOT LIKE '%has_role%') THEN RAISE EXCEPTION 'readers can save a dashboard color'; END IF;
  -- Privacy requests are read only through privacy_requests_for_team().
  IF has_table_privilege('authenticated', 'public.privacy_requests', 'SELECT') THEN RAISE EXCEPTION 'signed-in users can read raw privacy requests'; END IF;
  -- Reports carry the time the database received them.
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.community_reports'::regclass AND tgname='community_reports_stamp_created_at' AND tgenabled='O') THEN RAISE EXCEPTION 'reports can be backdated'; END IF;
END $$;
-- Dates readers see or that feed rankings are stamped by the database, not the browser.
DO $$
DECLARE
  actor uuid := (SELECT id FROM public.profiles ORDER BY created_at LIMIT 1);
  game uuid := (SELECT g.id FROM public.games g WHERE g.active AND g.directory_approved_at IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM public.favorite_games f WHERE f.game_id = g.id) ORDER BY g.id LIMIT 1);
  list uuid;
  stamped timestamptz;
BEGIN
  PERFORM set_config('app.skip_article_activity', 'on', true);
  INSERT INTO public.articles(slug, title, author_id) VALUES ('__check_dates__', '__check_dates__', actor) RETURNING id INTO list;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', actor, 'role', 'authenticated')::text, true);
  UPDATE public.articles SET published_at = '2020-01-01' WHERE id = list RETURNING published_at INTO stamped;
  IF stamped IS NOT NULL THEN RAISE EXCEPTION 'a draft kept a made-up publication date'; END IF;
  UPDATE public.articles SET published = true, published_at = '2020-01-01' WHERE id = list RETURNING published_at INTO stamped;
  IF stamped IS DISTINCT FROM now() THEN RAISE EXCEPTION 'publishing kept a made-up publication date: %', stamped; END IF;
  UPDATE public.articles SET title = '__check_dates_2__', published_at = '2030-01-01' WHERE id = list RETURNING published_at INTO stamped;
  IF stamped IS DISTINCT FROM now() THEN RAISE EXCEPTION 'a published list had its date changed: %', stamped; END IF;
  INSERT INTO public.favorite_games(user_id, game_id, created_at) VALUES (actor, game, now() + interval '5 years') RETURNING created_at INTO stamped;
  IF stamped IS DISTINCT FROM now() THEN RAISE EXCEPTION 'a favorite kept a made-up date: %', stamped; END IF;
  INSERT INTO public.favorite_lists(user_id, article_id, created_at) VALUES (actor, list, now() + interval '5 years') RETURNING created_at INTO stamped;
  IF stamped IS DISTINCT FROM now() THEN RAISE EXCEPTION 'a favorite list kept a made-up date: %', stamped; END IF;
  PERFORM set_config('request.jwt.claims', '', true);
END $$;
ROLLBACK;
