-- Rollback-only integration check for automatic profile achievements. Run through the Cloud data tool.
BEGIN;
DO $$
DECLARE actor uuid; list uuid; games uuid[]; got text[];
BEGIN
  SELECT p.id INTO actor FROM public.profiles p WHERE NOT EXISTS (SELECT 1 FROM public.community_members m WHERE m.user_id=p.id) LIMIT 1;
  IF actor IS NULL THEN RAISE EXCEPTION 'No profile available for the check'; END IF;
  DELETE FROM public.achievements WHERE user_id=actor AND key NOT LIKE 'santa_%';
  SELECT array_agg(id) INTO games FROM (SELECT id FROM public.games WHERE active ORDER BY id LIMIT 5) g;
  SELECT id INTO list FROM public.articles WHERE published LIMIT 1;
  INSERT INTO public.community_members(user_id,username,bio) VALUES(actor,'achievement_check_'||substr(md5(actor::text),1,6),'');
  IF EXISTS(SELECT 1 FROM public.achievements WHERE user_id=actor AND key='profile_bio') THEN RAISE EXCEPTION 'Empty bio earned The Manifesto'; END IF;
  UPDATE public.community_members SET bio='I rate camera controls.' WHERE user_id=actor;
  INSERT INTO public.favorite_games(user_id,game_id) SELECT actor, unnest(games[1:4]);
  IF EXISTS(SELECT 1 FROM public.achievements WHERE user_id=actor AND key='favorite_five') THEN RAISE EXCEPTION 'Four favorites earned Hoarder'; END IF;
  INSERT INTO public.favorite_games(user_id,game_id) VALUES(actor,games[5]);
  INSERT INTO public.favorite_lists(user_id,article_id) VALUES(actor,list);
  INSERT INTO public.community_lists(user_id,title,game_ids,is_public) VALUES(actor,'Check',games[1:4],false);
  IF EXISTS(SELECT 1 FROM public.achievements WHERE user_id=actor AND key IN ('list_five','list_public')) THEN RAISE EXCEPTION 'Small private list earned list achievements'; END IF;
  UPDATE public.community_lists SET game_ids=games, is_public=true WHERE user_id=actor;
  INSERT INTO public.community_lists(user_id,title,game_ids,is_public) VALUES(actor,' my christmas GAME wishlist ','{}',false);
  IF EXISTS(SELECT 1 FROM public.achievements WHERE user_id=actor AND key='wishlist_ready') THEN RAISE EXCEPTION 'An empty wishlist earned Nice List Material'; END IF;
  UPDATE public.community_lists SET game_ids=games[1:1] WHERE user_id=actor AND title LIKE '%wishlist%';
  INSERT INTO public.game_suggestions(article_id,title,reason,device,user_id) VALUES(list,'Achievement check game','A reason long enough to save.',gen_random_uuid(),actor);
  INSERT INTO public.article_ratings(article_id,entry_title,voter,rating,user_id) VALUES(list,'One',gen_random_uuid(),4,actor),(list,'Two',gen_random_uuid(),4,actor);
  IF EXISTS(SELECT 1 FROM public.achievements WHERE user_id=actor AND key='rating_three') THEN RAISE EXCEPTION 'Two ratings earned Taste Critic'; END IF;
  INSERT INTO public.article_ratings(article_id,entry_title,voter,rating,user_id) VALUES(list,'Three',gen_random_uuid(),4,actor);
  IF EXISTS(SELECT 1 FROM public.achievements WHERE user_id=actor AND key='suggestion_approved') THEN RAISE EXCEPTION 'A waiting suggestion earned Front Seat Curator'; END IF;
  UPDATE public.game_suggestions SET status='approved', reviewed_at=now() WHERE user_id=actor AND title='Achievement check game';
  PERFORM public.award_profile_achievements(actor);
  SELECT array_agg(key ORDER BY key) INTO got FROM public.achievements WHERE user_id=actor AND key NOT LIKE 'santa_%';
  IF NOT (got @> ARRAY['favorite_five','favorite_first','favorite_list','list_first','list_five','list_public','profile_bio','profile_handle','rating_three','suggestion_approved','suggestion_first','wishlist_ready'] AND cardinality(got)=12) THEN RAISE EXCEPTION 'Unexpected achievements: %', got; END IF;
  IF has_function_privilege('anon','public.sync_profile_achievements()','execute') THEN RAISE EXCEPTION 'Signed-out visitors can sync achievements'; END IF;
  RAISE NOTICE 'PASS: twelve profile achievements, thresholds and no duplicates';
END $$;
ROLLBACK;
