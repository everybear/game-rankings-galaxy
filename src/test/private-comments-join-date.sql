-- Rollback-only check: editors read and hide only comments under shared posts, and a member's join date is the database's.
-- Every change is undone by the final exception "PRIVATE_COMMENT_RULES_OK".
DO $$
DECLARE
  w uuid; b uuid; p uuid; lst uuid; cm uuid; n int; joined timestamptz;
BEGIN
  SELECT r.user_id INTO w FROM public.user_roles r WHERE r.role = 'writer' LIMIT 1;
  SELECT m.user_id INTO b FROM public.community_members m WHERE m.username <> '' AND m.user_id <> w
    AND NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = m.user_id) LIMIT 1;
  IF w IS NULL OR b IS NULL THEN RAISE EXCEPTION 'needs an editor and a public member who is not one'; END IF;
  DELETE FROM public.member_blocks WHERE user_id IN (w,b) OR blocked_id IN (w,b);
  SELECT created_at INTO joined FROM public.community_members WHERE user_id = b;

  -- B shares a list and comments under it.
  PERFORM set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  INSERT INTO public.community_lists (user_id, title, is_public) VALUES (b, 'Private comment check', true) RETURNING id INTO lst;
  INSERT INTO public.comments (user_id, list_id, body) VALUES (b, lst, 'hello') RETURNING id INTO cm;

  -- The editor moderates it while the list is shared.
  PERFORM set_config('request.jwt.claims', json_build_object('sub', w, 'role', 'authenticated')::text, true);
  IF (SELECT count(*) FROM public.comments WHERE id = cm) <> 1 THEN RAISE EXCEPTION 'an editor cannot read a comment under a shared list'; END IF;

  -- B makes the list private: the editor can neither read nor hide the comment, B still reads it.
  PERFORM set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  UPDATE public.community_lists SET is_public = false WHERE id = lst;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', w, 'role', 'authenticated')::text, true);
  IF (SELECT count(*) FROM public.comments WHERE id = cm) <> 0 THEN RAISE EXCEPTION 'an editor read a comment under a private list'; END IF;
  UPDATE public.comments SET hidden = true WHERE id = cm; GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'an editor changed a comment under a private list'; END IF;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  IF (SELECT count(*) FROM public.comments WHERE id = cm) <> 1 THEN RAISE EXCEPTION 'the author lost their own comment'; END IF;

  -- B cannot move their join date.
  UPDATE public.community_members SET created_at = '2000-01-01' WHERE user_id = b;
  IF (SELECT created_at FROM public.community_members WHERE user_id = b) <> joined THEN RAISE EXCEPTION 'a member changed their join date'; END IF;

  -- A new profile cannot pick its join date either.
  RESET ROLE;
  SELECT pr.id INTO p FROM public.profiles pr WHERE NOT EXISTS (SELECT 1 FROM public.community_members m WHERE m.user_id = pr.id) LIMIT 1;
  IF p IS NOT NULL THEN
    PERFORM set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    INSERT INTO public.community_members (user_id, username, created_at) VALUES (p, 'join_date_check', '2099-01-01');
    IF (SELECT created_at FROM public.community_members WHERE user_id = p) > now() + interval '1 minute' THEN RAISE EXCEPTION 'a new member chose their join date'; END IF;
    RESET ROLE;
  END IF;
  RAISE EXCEPTION 'PRIVATE_COMMENT_RULES_OK (new profile checked: %)', p IS NOT NULL;
END $$;
