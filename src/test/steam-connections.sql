-- Rollback-only check of who can read and write Steam connections. Run with: psql -v ON_ERROR_STOP=1 -f src/test/steam-connections.sql
BEGIN;
DO $$
BEGIN
  IF has_table_privilege('anon','public.steam_links','SELECT') OR has_table_privilege('anon','public.steam_games','SELECT') THEN RAISE EXCEPTION 'visitors can read Steam data'; END IF;
  IF has_table_privilege('authenticated','public.steam_links','INSERT') OR has_table_privilege('authenticated','public.steam_games','INSERT') THEN RAISE EXCEPTION 'browsers can create Steam data'; END IF;
  IF has_column_privilege('authenticated','public.steam_links','steam_id','UPDATE') THEN RAISE EXCEPTION 'browsers can change the Steam account number'; END IF;
  IF NOT has_column_privilege('authenticated','public.steam_links','show_on_profile','UPDATE') THEN RAISE EXCEPTION 'readers cannot switch their badge'; END IF;
  IF has_function_privilege('authenticated','public.save_steam_library(uuid,jsonb,integer[])','EXECUTE') OR has_function_privilege('anon','public.save_steam_library(uuid,jsonb,integer[])','EXECUTE') THEN RAISE EXCEPTION 'browsers can save Steam games'; END IF;
  IF has_table_privilege('anon','public.steam_achievements','SELECT') OR has_table_privilege('authenticated','public.steam_achievements','INSERT') OR has_table_privilege('authenticated','public.steam_achievements','UPDATE') THEN RAISE EXCEPTION 'Steam achievements are not private and server-written'; END IF;
  IF has_column_privilege('authenticated','public.steam_links','achievements_mode','UPDATE') OR has_column_privilege('authenticated','public.steam_links','achievement_apps','UPDATE') THEN RAISE EXCEPTION 'browsers can change the achievement import choice'; END IF;
  IF NOT has_column_privilege('authenticated','public.steam_links','achievements_public','UPDATE') THEN RAISE EXCEPTION 'readers cannot switch achievement sharing'; END IF;
  IF has_function_privilege('authenticated','public.save_steam_achievements(uuid,text,integer[],text,jsonb)','EXECUTE') OR has_function_privilege('anon','public.save_steam_achievements(uuid,text,integer[],text,jsonb)','EXECUTE') THEN RAISE EXCEPTION 'browsers can save Steam achievements'; END IF;
  RAISE NOTICE 'PASS: Steam data is private and server-written';
END $$;
ROLLBACK;
