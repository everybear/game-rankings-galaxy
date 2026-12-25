CREATE TABLE public.steam_play_import (steam_app_id integer PRIMARY KEY, play_tags text[] NOT NULL);
REVOKE ALL ON public.steam_play_import FROM anon, authenticated;
GRANT ALL ON public.steam_play_import TO service_role;
ALTER TABLE public.steam_play_import ENABLE ROW LEVEL SECURITY;