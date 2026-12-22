ALTER TABLE public.steam_links
  ADD COLUMN achievements_mode text NOT NULL DEFAULT 'off',
  ADD COLUMN achievement_apps integer[] NOT NULL DEFAULT '{}',
  ADD COLUMN achievements_public boolean NOT NULL DEFAULT false,
  ADD COLUMN achievements_status text NOT NULL DEFAULT 'none',
  ADD COLUMN achievements_synced_at timestamptz;
ALTER TABLE public.steam_links
  ADD CONSTRAINT steam_links_achievements_mode_check CHECK (achievements_mode IN ('off','recent','picked')),
  ADD CONSTRAINT steam_links_achievements_status_check CHECK (achievements_status IN ('none','ok','private')),
  ADD CONSTRAINT steam_links_achievement_apps_check CHECK (cardinality(achievement_apps) <= 25);
GRANT UPDATE (achievements_public) ON public.steam_links TO authenticated;

ALTER TABLE public.community_lists ADD COLUMN show_steam_achievements boolean NOT NULL DEFAULT false;

CREATE TABLE public.steam_achievements (
  user_id uuid NOT NULL REFERENCES public.steam_links(user_id) ON DELETE CASCADE,
  app_id integer NOT NULL CHECK (app_id > 0),
  api_name text NOT NULL CHECK (length(api_name) BETWEEN 1 AND 200),
  game_title text NOT NULL DEFAULT '' CHECK (length(game_title) <= 120),
  title text NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
  description text NOT NULL DEFAULT '' CHECK (length(description) <= 500),
  unlocked_at timestamptz NOT NULL,
  PRIMARY KEY (user_id, app_id, api_name)
);
CREATE INDEX steam_achievements_user_recent_idx ON public.steam_achievements (user_id, unlocked_at DESC);
GRANT SELECT ON public.steam_achievements TO authenticated;
GRANT ALL ON public.steam_achievements TO service_role;
ALTER TABLE public.steam_achievements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own Steam achievements" ON public.steam_achievements FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

-- Server only: replaces a reader's imported Steam achievements and records their choice.
CREATE FUNCTION public.save_steam_achievements(_user uuid, _mode text, _apps integer[], _status text, _rows jsonb)
RETURNS integer LANGUAGE plpgsql SET search_path = public AS $$
DECLARE n integer := 0;
BEGIN
  DELETE FROM public.steam_achievements WHERE user_id = _user;
  IF _mode <> 'off' THEN
    INSERT INTO public.steam_achievements (user_id, app_id, api_name, game_title, title, description, unlocked_at)
    SELECT _user, (r->>'a')::integer, left(r->>'k', 200), left(coalesce(r->>'g', ''), 120), left(r->>'t', 200), left(coalesce(r->>'d', ''), 500), to_timestamp((r->>'u')::bigint)
    FROM jsonb_array_elements(coalesce(_rows, '[]'::jsonb)) r
    WHERE (r->>'a')::integer = ANY(_apps) AND coalesce(r->>'k', '') <> '' AND coalesce(r->>'t', '') <> '' AND (r->>'u')::bigint > 0
    ON CONFLICT DO NOTHING;
    GET DIAGNOSTICS n = ROW_COUNT;
  END IF;
  UPDATE public.steam_links SET
    achievements_mode = _mode,
    achievement_apps = CASE WHEN _mode = 'off' THEN '{}'::integer[] ELSE _apps END,
    achievements_status = CASE WHEN _mode = 'off' THEN 'none' ELSE _status END,
    achievements_public = CASE WHEN _mode = 'off' THEN false ELSE achievements_public END,
    achievements_synced_at = now()
  WHERE user_id = _user;
  RETURN n;
END $$;
REVOKE EXECUTE ON FUNCTION public.save_steam_achievements(uuid, text, integer[], text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_steam_achievements(uuid, text, integer[], text, jsonb) TO service_role;

-- A member's newest Steam achievements: always for themselves, for others only when they chose to share them on a public profile.
CREATE FUNCTION public.member_steam_achievements(_user uuid)
RETURNS TABLE(app_id integer, api_name text, game_title text, title text, description text, unlocked_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT a.app_id, a.api_name, a.game_title, a.title, a.description, a.unlocked_at
  FROM public.steam_achievements a
  JOIN public.steam_links s ON s.user_id = a.user_id
  WHERE a.user_id = _user
    AND ((SELECT auth.uid()) = _user
      OR (s.achievements_public
        AND EXISTS (SELECT 1 FROM public.community_members m WHERE m.user_id = _user AND m.username <> '')
        AND ((SELECT auth.uid()) IS NULL OR NOT private.blocked_with(_user))))
  ORDER BY a.unlocked_at DESC, a.app_id, a.api_name
  LIMIT 100;
$$;
REVOKE EXECUTE ON FUNCTION public.member_steam_achievements(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.member_steam_achievements(uuid) TO anon, authenticated, service_role;

-- Steam achievements for the games on one personal list, counted per game: for the list's owner, or for anyone who may see a public list whose owner ticked the box.
CREATE FUNCTION public.list_steam_achievements(_list uuid)
RETURNS TABLE(game_id uuid, unlocked integer, latest text[])
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT g.id, count(*)::integer, (array_agg(a.title ORDER BY a.unlocked_at DESC, a.api_name))[1:3]
  FROM public.community_lists l
  JOIN public.games g ON g.id = ANY(l.game_ids) AND g.steam_app_id IS NOT NULL
  JOIN public.steam_achievements a ON a.user_id = l.user_id AND a.app_id = g.steam_app_id
  WHERE l.id = _list AND l.show_steam_achievements
    AND (l.user_id = (SELECT auth.uid())
      OR (l.is_public AND ((SELECT auth.uid()) IS NULL OR NOT private.blocked_with(l.user_id))))
  GROUP BY g.id;
$$;
REVOKE EXECUTE ON FUNCTION public.list_steam_achievements(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_steam_achievements(uuid) TO anon, authenticated, service_role;