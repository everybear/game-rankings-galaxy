-- Rollback-only check of friend and comment rules: every change is undone by the final exception "FRIEND_RULES_OK".
DO $$
DECLARE
  a uuid; b uuid; c uuid; lst uuid; cm uuid; n int; failed boolean;
BEGIN
  SELECT user_id INTO a FROM public.community_members WHERE username <> '' ORDER BY created_at LIMIT 1;
  SELECT user_id INTO b FROM public.community_members WHERE username <> '' ORDER BY created_at OFFSET 1 LIMIT 1;
  SELECT user_id INTO c FROM public.community_members WHERE username <> '' ORDER BY created_at OFFSET 2 LIMIT 1;
  IF c IS NULL THEN RAISE EXCEPTION 'needs three public members'; END IF;
  DELETE FROM public.friendships WHERE requester_id IN (a,b,c) OR addressee_id IN (a,b,c);
  DELETE FROM public.member_blocks WHERE user_id IN (a,b,c) OR blocked_id IN (a,b,c);
  IF has_table_privilege('anon', 'public.comments', 'SELECT') OR has_table_privilege('anon', 'public.friendships', 'SELECT') THEN RAISE EXCEPTION 'visitors can read comments or friendships'; END IF;

  -- B shares a list.
  PERFORM set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  INSERT INTO public.community_lists (user_id, title, is_public) VALUES (b, 'Friend rules check', true) RETURNING id INTO lst;

  -- A may not comment before being friends, and may not create an accepted friendship alone.
  PERFORM set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  failed := false; BEGIN INSERT INTO public.comments (user_id, list_id, body) VALUES (a, lst, 'hi'); EXCEPTION WHEN insufficient_privilege THEN failed := true; END;
  IF NOT failed THEN RAISE EXCEPTION 'a stranger could comment'; END IF;
  failed := false; BEGIN INSERT INTO public.friendships (requester_id, addressee_id, status) VALUES (a, b, 'accepted'); EXCEPTION WHEN insufficient_privilege THEN failed := true; END;
  IF NOT failed THEN RAISE EXCEPTION 'a member could befriend someone without their agreement'; END IF;
  INSERT INTO public.friendships (requester_id, addressee_id, created_at) VALUES (a, b, '2000-01-01');
  IF (SELECT created_at FROM public.friendships WHERE requester_id = a AND addressee_id = b) < now() - interval '1 minute' THEN RAISE EXCEPTION 'the browser chose the request time'; END IF;
  UPDATE public.friendships SET status = 'accepted' WHERE requester_id = a AND addressee_id = b; GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'the sender accepted their own request'; END IF;
  IF (SELECT count(*) FROM public.friend_stream(40) fs WHERE fs.user_id = b) <> 0 THEN RAISE EXCEPTION 'the stream shows someone before they accept'; END IF;

  -- C sees nothing of it.
  PERFORM set_config('request.jwt.claims', json_build_object('sub', c, 'role', 'authenticated')::text, true);
  IF (SELECT count(*) FROM public.friendships) <> 0 THEN RAISE EXCEPTION 'a third member can read the friendship'; END IF;

  -- B accepts; A may now comment and sees B's list in the stream.
  PERFORM set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  UPDATE public.friendships SET status = 'accepted' WHERE requester_id = a AND addressee_id = b; GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 1 THEN RAISE EXCEPTION 'the person asked could not accept'; END IF;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  INSERT INTO public.comments (user_id, list_id, body) VALUES (a, lst, 'Nice list') RETURNING id INTO cm;
  IF (SELECT count(*) FROM public.friend_stream(40) fs WHERE fs.kind = 'list' AND fs.ref_id = lst AND fs.comment_count = 1) <> 1 THEN RAISE EXCEPTION 'the stream misses a friend''s shared list'; END IF;
  failed := false; BEGIN UPDATE public.comments SET body = 'changed' WHERE id = cm; EXCEPTION WHEN insufficient_privilege THEN failed := true; END;
  IF NOT failed THEN RAISE EXCEPTION 'a comment''s text could be changed after posting'; END IF;

  -- C can read the comment under the shared list, but not write, hide or delete it.
  PERFORM set_config('request.jwt.claims', json_build_object('sub', c, 'role', 'authenticated')::text, true);
  IF (SELECT count(*) FROM public.comments WHERE id = cm) <> 1 THEN RAISE EXCEPTION 'a member cannot read comments under a shared list'; END IF;
  failed := false; BEGIN INSERT INTO public.comments (user_id, list_id, body) VALUES (c, lst, 'me too'); EXCEPTION WHEN insufficient_privilege THEN failed := true; END;
  IF NOT failed THEN RAISE EXCEPTION 'a non-friend could comment'; END IF;
  DELETE FROM public.comments WHERE id = cm; GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'a third member deleted a comment'; END IF;
  INSERT INTO public.comment_reports (user_id, comment_id, reason) VALUES (c, cm, 'check');

  -- B unshares the list: its comments disappear for others. Then B blocks A: the friendship ends.
  PERFORM set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  UPDATE public.community_lists SET is_public = false WHERE id = lst;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', c, 'role', 'authenticated')::text, true);
  IF (SELECT count(*) FROM public.comments WHERE id = cm) <> 0 THEN RAISE EXCEPTION 'comments under a private list are still readable'; END IF;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  INSERT INTO public.member_blocks (user_id, blocked_id) VALUES (b, a);
  RESET ROLE;
  IF EXISTS (SELECT 1 FROM public.friendships WHERE requester_id = a AND addressee_id = b) THEN RAISE EXCEPTION 'blocking left the friendship in place'; END IF;
  RAISE EXCEPTION 'FRIEND_RULES_OK';
END $$;
