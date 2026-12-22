-- Rollback-only integration checks. Run through the Cloud data tool, never on page load.
BEGIN;
DO $$
DECLARE actor uuid := 'd9ccf632-4a2a-4897-9840-101ae637cdd4';
  first_list uuid := gen_random_uuid(); other_list uuid := gen_random_uuid();
  stamp timestamptz; game jsonb; result jsonb; game_id uuid; rejected boolean;
BEGIN
  game := jsonb_build_object('title','Directory verification ' || gen_random_uuid(), 'genre','Puzzle','platforms','PC',
    'summary','A short test description.','store_url','https://store.steampowered.com/app/999999999/','image_url','','keywords','puzzle');
  PERFORM set_config('request.jwt.claim.sub','',true);
  rejected := false;
  BEGIN PERFORM public.add_directory_game(game,'[]'); EXCEPTION WHEN OTHERS THEN rejected := true; END;
  IF NOT rejected THEN RAISE EXCEPTION 'Anonymous caller was accepted'; END IF;
  IF has_function_privilege('anon','public.add_directory_game(jsonb,jsonb)','execute') THEN RAISE EXCEPTION 'Anonymous execute grant exists'; END IF;
  PERFORM set_config('request.jwt.claim.sub',actor::text,true);
  INSERT INTO public.articles(id,slug,title,dek,category,image_url,author_id,byline,entries,published)
  VALUES(first_list,'check-'||first_list,'Directory verification puzzle list','puzzle games','Puzzle','',actor,'Test','[]',false),
    (other_list,'check-'||other_list,'Unchecked verification list','puzzle games','Puzzle','',actor,'Test','[]',false);
  IF NOT EXISTS(SELECT 1 FROM public.directory_list_candidates(game,'Directory verification') WHERE id=first_list AND score>0) THEN RAISE EXCEPTION 'Genre/keyword match missing'; END IF;

  result := public.add_directory_game(game,'[]'); game_id := (result->>'id')::uuid;
  IF (result->>'added')::int<>0 OR NOT EXISTS(SELECT 1 FROM public.games WHERE id=game_id AND active) THEN RAISE EXCEPTION 'Directory-only save failed'; END IF;

  game := jsonb_set(game,'{title}',to_jsonb(upper(game->>'title')));
  rejected := false;
  BEGIN PERFORM public.add_directory_game(game,'[]'); EXCEPTION WHEN OTHERS THEN rejected := true; END;
  IF NOT rejected THEN RAISE EXCEPTION 'Case-insensitive title duplicate was accepted'; END IF;

  game := jsonb_set(game,'{title}',to_jsonb('Different title '||gen_random_uuid()));
  rejected := false;
  BEGIN PERFORM public.add_directory_game(game,'[]'); EXCEPTION WHEN OTHERS THEN rejected := true; END;
  IF NOT rejected THEN RAISE EXCEPTION 'Matching Steam link duplicate was accepted'; END IF;

  game := jsonb_build_object('title','Selected verification '||gen_random_uuid(),'genre','Puzzle','platforms','PC',
    'summary','A short test description.','store_url','https://example.com/selected-game','image_url','','keywords','puzzle');
  SELECT updated_at INTO stamp FROM public.articles WHERE id=first_list;
  result := public.add_directory_game(game,jsonb_build_array(jsonb_build_object('id',first_list,'updated_at',stamp)));
  IF (result->>'added')::int<>1 THEN RAISE EXCEPTION 'Selected list save failed'; END IF;
  IF (SELECT jsonb_array_length(entries) FROM public.articles WHERE id=other_list)<>0 THEN RAISE EXCEPTION 'Unchecked list changed'; END IF;
  IF (SELECT jsonb_array_length(entries) FROM public.articles WHERE id=first_list)<>1 THEN RAISE EXCEPTION 'Checked list missing game'; END IF;

  rejected := false;
  BEGIN PERFORM public.add_directory_game(game,jsonb_build_array(jsonb_build_object('id',first_list,'updated_at',stamp))); EXCEPTION WHEN OTHERS THEN rejected := true; END;
  IF NOT rejected OR (SELECT jsonb_array_length(entries) FROM public.articles WHERE id=first_list)<>1 THEN RAISE EXCEPTION 'Existing directory game was reused'; END IF;

  game := jsonb_set(game,'{title}',to_jsonb('Stale verification '||gen_random_uuid()));
  rejected := false;
  BEGIN PERFORM public.add_directory_game(game,jsonb_build_array(jsonb_build_object('id',first_list,'updated_at',stamp-interval '1 second'))); EXCEPTION WHEN OTHERS THEN rejected := true; END;
  IF NOT rejected OR EXISTS(SELECT 1 FROM public.games WHERE title=game->>'title') THEN RAISE EXCEPTION 'Stale write was not atomic'; END IF;
  RAISE NOTICE 'PASS: anonymous rejection, recommendations, directory-only save, checked-only append, title and Steam duplicate rejection, stale-write rollback';
END $$;
ROLLBACK;
