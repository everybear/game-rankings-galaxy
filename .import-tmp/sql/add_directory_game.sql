CREATE OR REPLACE FUNCTION public.add_directory_game(_game jsonb, _lists jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  actor uuid := auth.uid(); g public.games%rowtype; a public.articles%rowtype;
  item jsonb; app int; base text; added int := 0; skipped int := 0;
  game_title text := btrim(coalesce(_game->>'title',''));
  game_summary text := btrim(coalesce(_game->>'summary',''));
  game_genre text := btrim(split_part(coalesce(_game->>'genre',''), ',', 1)); game_labels text[] := array(select min(btrim(v)) from unnest(string_to_array(coalesce(_game->>'genre',''), ',')) v where length(btrim(v)) between 1 and 50 group by lower(btrim(v)));
  game_store text := btrim(coalesce(_game->>'store_url',''));
  game_image text := btrim(coalesce(_game->>'image_url',''));
  game_platforms text := btrim(coalesce(_game->>'platforms',''));
BEGIN
  IF actor IS NULL OR NOT coalesce(public.has_role(actor,'writer'),false) THEN RAISE EXCEPTION 'Writing access is required.'; END IF;
  IF length(game_title) NOT BETWEEN 1 AND 120 OR length(game_summary) NOT BETWEEN 1 AND 600 OR length(game_genre) NOT BETWEEN 1 AND 80 OR length(game_platforms) NOT BETWEEN 1 AND 120 THEN RAISE EXCEPTION 'Enter a game title, genre, platforms, and a short description.'; END IF;
  IF length(game_store)>500 OR game_store !~ '^https://[^[:space:]]+$' OR length(game_image)>1000 OR (game_image<>'' AND game_image !~ '^https://[^[:space:]]+$') THEN RAISE EXCEPTION 'Use secure https links for the store and artwork.'; END IF;
  IF jsonb_typeof(_lists) IS DISTINCT FROM 'array' OR jsonb_array_length(_lists)>30 THEN RAISE EXCEPTION 'Confirm up to 30 lists at a time.'; END IF;
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(_lists) x GROUP BY x->>'id' HAVING count(*)>1) THEN RAISE EXCEPTION 'Choose each list only once.'; END IF;
  app := substring(game_store from '^https://store\.steampowered\.com/app/(\d{1,9})(?:[/?#]|$)')::int;
  IF app IS NULL AND cardinality(game_labels)<3 THEN RAISE EXCEPTION 'Enter at least three verified genres or gameplay styles.'; END IF; IF app IS NOT NULL AND app<=0 THEN RAISE EXCEPTION 'Use a valid Steam store page.'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('gameode-directory-addition',0));
  SELECT * INTO g FROM public.games WHERE lower(btrim(title))=lower(game_title) OR (app IS NOT NULL AND steam_app_id=app) ORDER BY id LIMIT 1 FOR UPDATE;
  IF FOUND THEN
    IF NOT g.active THEN RAISE EXCEPTION 'This game is already in the directory, but it is inactive. Ask a team manager to review it.'; END IF;
    RAISE EXCEPTION '% is already in the game directory. Open the existing game instead of adding it again.', g.title;
  ELSE
    base := trim(both '-' from left(regexp_replace(lower(game_title),'[^a-z0-9]+','-','g'),80));
    IF base='' THEN base := 'game'; END IF;
    IF EXISTS (SELECT 1 FROM public.games WHERE slug=base) THEN base := base || '-' || substr(gen_random_uuid()::text,1,8); END IF;
    INSERT INTO public.games(slug,title,genre,summary,steam_app_id,store_url,image_url,genres,genres_source,genres_checked_at)
      VALUES(base,game_title,game_genre,game_summary,app,game_store,nullif(game_image,''),game_labels,case when app is null then 'Editor verified' end,case when app is null then now() end) RETURNING * INTO g;
  END IF;
  FOR item IN SELECT value FROM jsonb_array_elements(_lists) ORDER BY value->>'id' LOOP
    SELECT * INTO a FROM public.articles WHERE id=(item->>'id')::uuid FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'A selected list no longer exists. Review the choices again.'; END IF;
    IF a.published AND NOT coalesce(public.has_role(actor,'publisher'),false) THEN RAISE EXCEPTION 'Publishing access is required to add games to live lists.'; END IF;
    IF a.updated_at IS DISTINCT FROM (item->>'updated_at')::timestamptz THEN RAISE EXCEPTION 'A selected list changed. Review the choices again before confirming.'; END IF;
    IF EXISTS (SELECT 1 FROM jsonb_array_elements(a.entries) e WHERE lower(btrim(e->>'title'))=lower(btrim(g.title)) OR
      (g.steam_app_id IS NOT NULL AND substring(e->>'store_url' from '^https://store\.steampowered\.com/app/(\d{1,9})(?:[/?#]|$)')=g.steam_app_id::text)) THEN
      skipped := skipped + 1;
    ELSE
      UPDATE public.articles SET entries=entries || jsonb_build_array(jsonb_build_object('title',g.title,'platforms',game_platforms,'blurb',game_summary,
        'store_url',CASE WHEN g.steam_app_id IS NOT NULL THEN 'https://store.steampowered.com/app/' || g.steam_app_id || '/' ELSE coalesce(g.store_url,game_store) END,
        'image_url',coalesce(g.image_url,game_image))), updated_at=clock_timestamp() WHERE id=a.id;
      added := added+1;
    END IF;
  END LOOP;
  PERFORM public.record_team_activity('directory_game_added',g.title,added::text || ' confirmed lists');
  RETURN jsonb_build_object('id',g.id,'slug',g.slug,'title',g.title,'added',added,'skipped',skipped);
END $function$

