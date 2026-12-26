CREATE TABLE public.friendships (
  requester_id uuid NOT NULL REFERENCES public.community_members(user_id) ON DELETE CASCADE,
  addressee_id uuid NOT NULL REFERENCES public.community_members(user_id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted')),
  created_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz,
  PRIMARY KEY (requester_id, addressee_id),
  CHECK (requester_id <> addressee_id)
);
CREATE UNIQUE INDEX friendships_pair ON public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
CREATE INDEX friendships_addressee ON public.friendships (addressee_id, status);
REVOKE ALL ON public.friendships FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.friendships TO authenticated;
GRANT UPDATE (status) ON public.friendships TO authenticated;
GRANT ALL ON public.friendships TO service_role;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION private.is_friend(target uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.friendships f
    WHERE f.status = 'accepted'
      AND ((f.requester_id = (SELECT auth.uid()) AND f.addressee_id = target)
        OR (f.addressee_id = (SELECT auth.uid()) AND f.requester_id = target))
  )
$$;
REVOKE EXECUTE ON FUNCTION private.is_friend(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION private.is_friend(uuid) TO authenticated, service_role;

CREATE POLICY "Read own friendships" ON public.friendships FOR SELECT TO authenticated
  USING (requester_id = (SELECT auth.uid()) OR addressee_id = (SELECT auth.uid()));
CREATE POLICY "Ask a public member to be friends" ON public.friendships FOR INSERT TO authenticated
  WITH CHECK (
    requester_id = (SELECT auth.uid())
    AND status = 'pending'
    AND NOT private.blocked_with(addressee_id)
    AND addressee_id IN (SELECT m.user_id FROM public.community_members m WHERE m.username <> '')
  );
CREATE POLICY "Accept a request sent to me" ON public.friendships FOR UPDATE TO authenticated
  USING (addressee_id = (SELECT auth.uid()) AND status = 'pending')
  WITH CHECK (addressee_id = (SELECT auth.uid()) AND status = 'accepted');
CREATE POLICY "Remove own friendship or request" ON public.friendships FOR DELETE TO authenticated
  USING (requester_id = (SELECT auth.uid()) OR addressee_id = (SELECT auth.uid()));

CREATE FUNCTION public.stamp_friendship() RETURNS trigger
LANGUAGE plpgsql SET search_path TO '' AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.created_at := now();
    NEW.responded_at := NULL;
  ELSE
    NEW.requester_id := OLD.requester_id;
    NEW.addressee_id := OLD.addressee_id;
    NEW.created_at := OLD.created_at;
    IF NEW.status IS DISTINCT FROM OLD.status THEN NEW.responded_at := now(); ELSE NEW.responded_at := OLD.responded_at; END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.stamp_friendship() FROM public, anon, authenticated;
CREATE TRIGGER stamp_friendship BEFORE INSERT OR UPDATE ON public.friendships FOR EACH ROW EXECUTE FUNCTION public.stamp_friendship();

CREATE FUNCTION public.end_friendship_on_block() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
  DELETE FROM public.friendships f
  WHERE (f.requester_id = NEW.user_id AND f.addressee_id = NEW.blocked_id)
     OR (f.requester_id = NEW.blocked_id AND f.addressee_id = NEW.user_id);
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.end_friendship_on_block() FROM public, anon, authenticated;
CREATE TRIGGER end_friendship_on_block AFTER INSERT ON public.member_blocks FOR EACH ROW EXECUTE FUNCTION public.end_friendship_on_block();

CREATE TABLE public.comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.community_members(user_id) ON DELETE CASCADE,
  list_id uuid REFERENCES public.community_lists(id) ON DELETE CASCADE,
  log_id uuid REFERENCES public.game_logs(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 1000),
  hidden boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(list_id, log_id) = 1)
);
CREATE INDEX comments_list ON public.comments (list_id, created_at) WHERE list_id IS NOT NULL;
CREATE INDEX comments_log ON public.comments (log_id, created_at) WHERE log_id IS NOT NULL;
CREATE INDEX comments_user ON public.comments (user_id);
REVOKE ALL ON public.comments FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.comments TO authenticated;
GRANT UPDATE (hidden) ON public.comments TO authenticated;
GRANT ALL ON public.comments TO service_role;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

-- The owner of what a comment sits under, only while that list or rating is shared.
CREATE FUNCTION private.comment_owner(_list uuid, _log uuid) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT coalesce(
    (SELECT l.user_id FROM public.community_lists l WHERE l.id = _list AND l.is_public),
    (SELECT g.user_id FROM public.game_logs g WHERE g.id = _log AND g.is_public AND NOT g.hidden)
  )
$$;
REVOKE EXECUTE ON FUNCTION private.comment_owner(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION private.comment_owner(uuid, uuid) TO authenticated, service_role;

-- Who may comment: the owner and their accepted friends, never across a block.
CREATE FUNCTION private.may_comment(_list uuid, _log uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT coalesce((
    SELECT (o.id = (SELECT auth.uid()) OR private.is_friend(o.id)) AND NOT private.blocked_with(o.id)
    FROM (SELECT private.comment_owner(_list, _log) AS id) o
    WHERE o.id IS NOT NULL
  ), false)
$$;
REVOKE EXECUTE ON FUNCTION private.may_comment(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION private.may_comment(uuid, uuid) TO authenticated, service_role;

CREATE POLICY "Read own or visible comments" ON public.comments FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR (SELECT public.has_role((SELECT auth.uid()), 'writer'))
    OR (NOT hidden
        AND NOT private.blocked_with(user_id)
        AND private.comment_owner(list_id, log_id) IS NOT NULL
        AND NOT private.blocked_with(private.comment_owner(list_id, log_id)))
  );
CREATE POLICY "Comment as owner or friend" ON public.comments FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND NOT hidden AND private.may_comment(list_id, log_id));
CREATE POLICY "Delete own comment or one under my post" ON public.comments FOR DELETE TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR list_id IN (SELECT l.id FROM public.community_lists l WHERE l.user_id = (SELECT auth.uid()))
    OR log_id IN (SELECT g.id FROM public.game_logs g WHERE g.user_id = (SELECT auth.uid()))
  );
CREATE POLICY "Editors hide comments" ON public.comments FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'writer')))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'writer')));

CREATE FUNCTION public.stamp_comment_created_at() RETURNS trigger
LANGUAGE plpgsql SET search_path TO '' AS $$
BEGIN NEW.created_at := now(); RETURN NEW; END $$;
REVOKE EXECUTE ON FUNCTION public.stamp_comment_created_at() FROM public, anon, authenticated;
CREATE TRIGGER stamp_comment_created_at BEFORE INSERT ON public.comments FOR EACH ROW EXECUTE FUNCTION public.stamp_comment_created_at();

CREATE TABLE public.comment_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.community_members(user_id) ON DELETE CASCADE,
  comment_id uuid NOT NULL REFERENCES public.comments(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (char_length(btrim(reason)) BETWEEN 1 AND 1000),
  resolved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, comment_id)
);
CREATE INDEX comment_reports_comment ON public.comment_reports (comment_id);
REVOKE ALL ON public.comment_reports FROM anon, authenticated;
GRANT SELECT, INSERT ON public.comment_reports TO authenticated;
GRANT UPDATE (resolved) ON public.comment_reports TO authenticated;
GRANT ALL ON public.comment_reports TO service_role;
ALTER TABLE public.comment_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Report a visible comment" ON public.comment_reports FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid()) AND NOT resolved
    AND comment_id IN (SELECT c.id FROM public.comments c WHERE c.user_id <> (SELECT auth.uid()) AND NOT c.hidden)
  );
CREATE POLICY "Read own comment reports or moderate" ON public.comment_reports FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'writer')));
CREATE POLICY "Editors close comment reports about others" ON public.comment_reports FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'writer'))
    AND comment_id NOT IN (SELECT c.id FROM public.comments c WHERE c.user_id = (SELECT auth.uid())))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'writer'))
    AND comment_id NOT IN (SELECT c.id FROM public.comments c WHERE c.user_id = (SELECT auth.uid())));
CREATE TRIGGER stamp_comment_report_created_at BEFORE INSERT ON public.comment_reports FOR EACH ROW EXECUTE FUNCTION public.stamp_comment_created_at();

-- What the caller's accepted friends share, newest first. Runs as the caller, so every table's own visibility rules apply.
CREATE FUNCTION public.friend_stream(_limit integer DEFAULT 40)
RETURNS TABLE(kind text, at timestamptz, user_id uuid, username text, ref_id uuid, title text, slug text, rating integer, body text, game_ids uuid[], comment_count integer)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO 'public' AS $$
  WITH f AS (
    SELECT CASE WHEN fr.requester_id = (SELECT auth.uid()) THEN fr.addressee_id ELSE fr.requester_id END AS id
    FROM friendships fr
    WHERE fr.status = 'accepted' AND (fr.requester_id = (SELECT auth.uid()) OR fr.addressee_id = (SELECT auth.uid()))
  ), items AS (
    SELECT 'list'::text AS kind, l.updated_at AS at, l.user_id, l.id AS ref_id, l.title, NULL::text AS slug, NULL::integer AS rating, l.description AS body, l.game_ids
    FROM community_lists l WHERE l.is_public AND l.user_id IN (SELECT id FROM f)
    UNION ALL
    SELECT 'rating', g.updated_at, g.user_id, g.id, ga.title, ga.slug, g.rating, g.review, NULL::uuid[]
    FROM game_logs g JOIN games ga ON ga.id = g.game_id
    WHERE g.is_public AND NOT g.hidden AND g.user_id IN (SELECT id FROM f)
    UNION ALL
    SELECT 'favorite', fg.created_at, fg.user_id, fg.game_id, ga.title, ga.slug, NULL::integer, ''::text, NULL::uuid[]
    FROM favorite_games fg JOIN games ga ON ga.id = fg.game_id
    WHERE fg.user_id IN (SELECT id FROM f)
    UNION ALL
    SELECT 'achievement', a.created_at, a.user_id, a.id, a.key, NULL::text, NULL::integer, ''::text, NULL::uuid[]
    FROM achievements a WHERE a.key NOT LIKE 'santa\_%' AND a.user_id IN (SELECT id FROM f)
  )
  SELECT i.kind, i.at, i.user_id, m.username, i.ref_id, i.title, i.slug, i.rating, i.body, i.game_ids,
    CASE i.kind
      WHEN 'list' THEN (SELECT count(*)::integer FROM comments c WHERE c.list_id = i.ref_id)
      WHEN 'rating' THEN (SELECT count(*)::integer FROM comments c WHERE c.log_id = i.ref_id)
      ELSE 0 END
  FROM items i JOIN community_members m ON m.user_id = i.user_id
  WHERE m.username <> ''
  ORDER BY i.at DESC, i.ref_id
  LIMIT least(greatest(coalesce(_limit, 40), 1), 100)
$$;
REVOKE EXECUTE ON FUNCTION public.friend_stream(integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.friend_stream(integer) TO authenticated, service_role;