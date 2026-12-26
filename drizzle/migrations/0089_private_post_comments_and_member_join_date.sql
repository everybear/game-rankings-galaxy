-- Editors moderate only comments under posts that are still shared; a post made private again takes its comments out of their reach.
DROP POLICY "Read own or visible comments" ON public.comments;
CREATE POLICY "Read own or visible comments" ON public.comments FOR SELECT TO authenticated USING (
  user_id = (SELECT auth.uid())
  OR (
    private.comment_owner(list_id, log_id) IS NOT NULL
    AND (
      (SELECT public.has_role((SELECT auth.uid()), 'writer'::public.app_role))
      OR (
        NOT hidden
        AND NOT private.blocked_with(user_id)
        AND NOT private.blocked_with(private.comment_owner(list_id, log_id))
      )
    )
  )
);

DROP POLICY "Editors hide comments" ON public.comments;
CREATE POLICY "Editors hide comments" ON public.comments FOR UPDATE TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'writer'::public.app_role)) AND private.comment_owner(list_id, log_id) IS NOT NULL)
WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'writer'::public.app_role)) AND private.comment_owner(list_id, log_id) IS NOT NULL);

-- The join date is the database's: set on creation, frozen afterwards, whatever the browser sends.
CREATE FUNCTION public.stamp_member_created_at() RETURNS trigger
LANGUAGE plpgsql SET search_path TO '' AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN NEW.created_at := now(); ELSE NEW.created_at := OLD.created_at; END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.stamp_member_created_at() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER stamp_member_created_at BEFORE INSERT OR UPDATE ON public.community_members
FOR EACH ROW EXECUTE FUNCTION public.stamp_member_created_at();