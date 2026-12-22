CREATE TABLE public.twitch_links (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  twitch_user_id text NOT NULL UNIQUE CHECK (twitch_user_id ~ '^[0-9]+$'),
  login text NOT NULL CHECK (login ~ '^[A-Za-z0-9_]{3,25}$'),
  display_name text NOT NULL DEFAULT '' CHECK (char_length(display_name) <= 100),
  show_on_profile boolean NOT NULL DEFAULT false,
  linked_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.twitch_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Read own Twitch link" ON public.twitch_links
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Share own Twitch badge" ON public.twitch_links
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Remove own Twitch link" ON public.twitch_links
  FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

REVOKE ALL ON public.twitch_links FROM anon;
GRANT SELECT, DELETE ON public.twitch_links TO authenticated;
GRANT UPDATE (show_on_profile) ON public.twitch_links TO authenticated;
GRANT ALL ON public.twitch_links TO service_role;

CREATE FUNCTION public.member_twitch_badge(_user uuid)
RETURNS TABLE(login text, display_name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT t.login, t.display_name
  FROM public.twitch_links t
  JOIN public.community_members m ON m.user_id = t.user_id
  WHERE t.user_id = _user AND t.show_on_profile AND m.username <> '';
$$;

REVOKE ALL ON FUNCTION public.member_twitch_badge(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.member_twitch_badge(uuid) TO anon, authenticated;

COMMENT ON TABLE public.twitch_links IS 'Twitch identity confirmed by direct OAuth. No access tokens, email, followers, chat or passwords.';