-- Rollback-only integration check for Steam directory approval. Run through the Cloud data tool, never on page load.
BEGIN;
DO $$
DECLARE
  actor uuid := 'd9ccf632-4a2a-4897-9840-101ae637cdd4';
  game_id uuid;
  title text := 'Steam approval verification ' || gen_random_uuid();
  app integer := 987654320;
  rejected boolean;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = actor AND role = 'writer') THEN
    RAISE EXCEPTION 'The test actor no longer has writing access';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.steam_links WHERE user_id = actor) THEN
    INSERT INTO public.steam_links(user_id, steam_id) VALUES(actor, '76561199999999999');
  END IF;

  PERFORM public.save_steam_library(actor, jsonb_build_array(jsonb_build_object('a', app, 'n', title, 'm', 1)), '{}');
  SELECT id INTO game_id FROM public.games WHERE steam_app_id = app;
  IF game_id IS NULL THEN RAISE EXCEPTION 'Steam title was not saved'; END IF;
  IF (SELECT directory_approved_at FROM public.games WHERE id = game_id) IS NOT NULL THEN
    RAISE EXCEPTION 'A new Steam title was publicly approved immediately';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.steam_games WHERE user_id = actor AND app_id = app AND owned) THEN
    RAISE EXCEPTION 'The pending game is not available to the reader';
  END IF;
  IF EXISTS (SELECT 1 FROM public.games_directory('{}', false) WHERE id = game_id) THEN
    RAISE EXCEPTION 'The pending game appears in Discover games';
  END IF;
  IF EXISTS (SELECT 1 FROM public.games_by_genres('{}', false) WHERE id = game_id) THEN
    RAISE EXCEPTION 'The pending game appears in genre discovery';
  END IF;

  PERFORM set_config('request.jwt.claim.sub', gen_random_uuid()::text, true);
  rejected := false;
  BEGIN PERFORM public.pending_directory_games(); EXCEPTION WHEN OTHERS THEN rejected := true; END;
  IF NOT rejected THEN RAISE EXCEPTION 'A non-writer could read the approval queue'; END IF;
  rejected := false;
  BEGIN PERFORM public.approve_directory_game(game_id); EXCEPTION WHEN OTHERS THEN rejected := true; END;
  IF NOT rejected THEN RAISE EXCEPTION 'A non-writer could approve a game'; END IF;
  IF (SELECT directory_approved_at FROM public.games WHERE id = game_id) IS NOT NULL THEN
    RAISE EXCEPTION 'The rejected approval changed the game';
  END IF;

  PERFORM set_config('request.jwt.claim.sub', actor::text, true);
  IF NOT EXISTS (SELECT 1 FROM public.pending_directory_games() WHERE id = game_id) THEN
    RAISE EXCEPTION 'The writer cannot see the pending game';
  END IF;
  PERFORM public.approve_directory_game(game_id);
  IF (SELECT directory_approved_at FROM public.games WHERE id = game_id) IS NULL THEN
    RAISE EXCEPTION 'The approval was not saved';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.games_directory('{}', false) WHERE id = game_id) THEN
    RAISE EXCEPTION 'The approved game did not join Discover games';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.steam_games WHERE user_id = actor AND app_id = app AND owned) THEN
    RAISE EXCEPTION 'Approval removed the game from the reader';
  END IF;
  RAISE NOTICE 'PASS: pending Steam games stay on reader lists, hidden from discovery, and only writers can approve them';
END $$;
ROLLBACK;
