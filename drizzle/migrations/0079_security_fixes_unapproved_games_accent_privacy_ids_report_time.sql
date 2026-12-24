-- 1. A member may hold (favorite or list) only a game that is approved, or one they can already see for another reason.
CREATE OR REPLACE FUNCTION private.may_hold_game(_game uuid, _except_list uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.games g
    WHERE g.id = _game AND (
      g.directory_approved_at IS NOT NULL
      OR public.has_role((SELECT auth.uid()), 'writer')
      OR EXISTS (SELECT 1 FROM public.steam_games s WHERE s.user_id = (SELECT auth.uid()) AND s.app_id = g.steam_app_id)
      OR EXISTS (SELECT 1 FROM public.favorite_games f WHERE f.user_id = (SELECT auth.uid()) AND f.game_id = g.id)
      OR EXISTS (SELECT 1 FROM public.community_lists l WHERE l.user_id = (SELECT auth.uid())
                 AND l.id IS DISTINCT FROM _except_list AND g.id = ANY (l.game_ids))
    )
  )
$$;
REVOKE EXECUTE ON FUNCTION private.may_hold_game(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION private.may_hold_game(uuid, uuid) TO authenticated, service_role;

DROP POLICY "Add own favorite" ON public.favorite_games;
CREATE POLICY "Add own favorite" ON public.favorite_games FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND private.may_hold_game(game_id, NULL));

CREATE OR REPLACE FUNCTION public.check_list_games() RETURNS trigger
LANGUAGE plpgsql SET search_path TO '' AS $$
DECLARE
  before uuid[] := '{}';
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' THEN before := coalesce(OLD.game_ids, '{}'); END IF;
  IF EXISTS (
    SELECT 1 FROM unnest(NEW.game_ids) AS added(id)
    WHERE NOT added.id = ANY (before) AND NOT private.may_hold_game(added.id, NEW.id)
  ) THEN
    RAISE EXCEPTION 'That game cannot be added to a list yet' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER community_lists_check_games BEFORE INSERT OR UPDATE OF game_ids ON public.community_lists
FOR EACH ROW EXECUTE FUNCTION public.check_list_games();

-- 2. The dashboard color belongs to the writing team.
DROP POLICY "Create own settings" ON public.profile_settings;
DROP POLICY "Change own settings" ON public.profile_settings;
CREATE POLICY "Writers create own settings" ON public.profile_settings FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'writer')));
CREATE POLICY "Writers change own settings" ON public.profile_settings FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'writer')))
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'writer')));

-- 3. Privacy requests are read only through privacy_requests_for_team(), which withholds browser identifiers.
DROP POLICY "Managers read privacy requests" ON public.privacy_requests;
REVOKE SELECT ON public.privacy_requests FROM anon, authenticated;

-- 4. A report carries the time the database received it.
CREATE OR REPLACE FUNCTION public.stamp_report_created_at() RETURNS trigger
LANGUAGE plpgsql SET search_path TO '' AS $$
BEGIN NEW.created_at := now(); RETURN NEW; END $$;
CREATE TRIGGER community_reports_stamp_created_at BEFORE INSERT ON public.community_reports
FOR EACH ROW EXECUTE FUNCTION public.stamp_report_created_at();