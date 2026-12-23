CREATE TABLE IF NOT EXISTS public.game_art_import (id uuid PRIMARY KEY, url text NOT NULL);
ALTER TABLE public.game_art_import ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.game_art_import FROM anon, authenticated, public;
COMMENT ON TABLE public.game_art_import IS 'Import staging for classic game box art links; not read by the app.';
COMMENT ON TABLE private.game_art_import IS 'DEPRECATED: unused import staging';