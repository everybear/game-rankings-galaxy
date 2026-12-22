REVOKE ALL ON public.steam_achievements FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.steam_achievements TO authenticated;