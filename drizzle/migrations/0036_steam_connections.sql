CREATE TABLE public.steam_links (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  steam_id text NOT NULL UNIQUE CHECK (steam_id ~ '^[0-9]{17}$'),
  persona_name text NOT NULL DEFAULT '' CHECK (length(persona_name) <= 64),
  avatar_url text CHECK (avatar_url IS NULL OR avatar_url ~ '^https://'),
  show_on_profile boolean NOT NULL DEFAULT false,
  library_status text NOT NULL DEFAULT 'pending' CHECK (library_status IN ('pending','ok','private','unavailable')),
  owned_total integer NOT NULL DEFAULT 0 CHECK (owned_total >= 0),
  linked_at timestamptz NOT NULL DEFAULT now(),
  synced_at timestamptz
);

CREATE TABLE public.steam_games (
  user_id uuid NOT NULL REFERENCES public.steam_links(user_id) ON DELETE CASCADE,
  app_id integer NOT NULL CHECK (app_id > 0),
  owned boolean NOT NULL DEFAULT false,
  wishlisted boolean NOT NULL DEFAULT false,
  playtime_minutes integer NOT NULL DEFAULT 0 CHECK (playtime_minutes >= 0),
  PRIMARY KEY (user_id, app_id)
);

REVOKE ALL ON public.steam_links, public.steam_games FROM anon, authenticated;
GRANT SELECT, DELETE ON public.steam_links TO authenticated;
GRANT UPDATE (show_on_profile) ON public.steam_links TO authenticated;
GRANT SELECT ON public.steam_games TO authenticated;
GRANT ALL ON public.steam_links, public.steam_games TO service_role;

ALTER TABLE public.steam_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.steam_games ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Read own Steam link" ON public.steam_links FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Show or hide own Steam badge" ON public.steam_links FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Disconnect own Steam" ON public.steam_links FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Read own Steam games" ON public.steam_games FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

-- Replaces a reader's saved Steam games with the ones that are in the gameode directory. Server only.
CREATE FUNCTION public.save_steam_library(_user uuid, _games jsonb, _wishlist integer[])
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE kept integer;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.steam_links WHERE user_id = _user) THEN RETURN 0; END IF;
  DELETE FROM public.steam_games WHERE user_id = _user;
  INSERT INTO public.steam_games (user_id, app_id, owned, wishlisted, playtime_minutes)
  SELECT _user, c.app, bool_or(c.owned), bool_or(c.wish), max(c.play)
  FROM (
    SELECT (g->>'a')::integer AS app, true AS owned, false AS wish, greatest(0, coalesce((g->>'m')::integer, 0)) AS play
    FROM jsonb_array_elements(coalesce(_games, '[]'::jsonb)) g
    UNION ALL
    SELECT w, false, true, 0 FROM unnest(coalesce(_wishlist, '{}'::integer[])) w
  ) c
  WHERE c.app > 0 AND EXISTS (SELECT 1 FROM public.games x WHERE x.active AND x.steam_app_id = c.app)
  GROUP BY c.app;
  GET DIAGNOSTICS kept = ROW_COUNT;
  RETURN kept;
END $$;
REVOKE ALL ON FUNCTION public.save_steam_library(uuid, jsonb, integer[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_steam_library(uuid, jsonb, integer[]) TO service_role;

-- The Steam badge a reader chose to show on their public profile; nothing unless they switched it on.
CREATE FUNCTION public.member_steam_badge(_user uuid)
RETURNS TABLE (steam_id text, persona_name text, avatar_url text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.steam_id, s.persona_name, s.avatar_url
  FROM public.steam_links s
  JOIN public.community_members m ON m.user_id = s.user_id
  WHERE s.user_id = _user AND s.show_on_profile
    AND ((SELECT auth.uid()) IS NULL OR (SELECT auth.uid()) = _user OR NOT private.blocked_with(_user));
$$;
REVOKE ALL ON FUNCTION public.member_steam_badge(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.member_steam_badge(uuid) TO anon, authenticated;