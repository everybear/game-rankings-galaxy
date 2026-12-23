CREATE TABLE IF NOT EXISTS private.game_art_import (id uuid PRIMARY KEY, url text NOT NULL);
ALTER TABLE private.game_art_import ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.game_art_import FROM anon, authenticated, public;
COMMENT ON TABLE private.game_art_import IS 'Import staging for classic game box art links; not read by the app.';