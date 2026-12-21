CREATE OR REPLACE FUNCTION public.directory_list_candidates(_game jsonb, _search text DEFAULT '')
RETURNS TABLE(id uuid, title text, slug text, category text, published boolean, updated_at timestamptz, score int, already_added boolean)
LANGUAGE plpgsql STABLE SET search_path = public AS $$
BEGIN
  IF NOT coalesce(public.has_role(auth.uid(), 'writer'), false) THEN RAISE EXCEPTION 'Writing access is required.'; END IF;
  RETURN QUERY
  WITH ranked AS (
    SELECT a.id, a.title, a.slug, a.category, a.published, a.updated_at,
      (CASE WHEN lower(a.category) = lower(btrim(_game->>'genre')) THEN 10 ELSE 0 END +
       (SELECT count(*)::int * 3 FROM (SELECT DISTINCT lower(btrim(value)) term FROM regexp_split_to_table(left(coalesce(_game->>'keywords',''),300), ',') value) k
        WHERE length(k.term) >= 3 AND strpos(lower(a.title || ' ' || a.dek || ' ' || a.category), k.term) > 0)) points,
      EXISTS (SELECT 1 FROM jsonb_array_elements(a.entries) e WHERE lower(btrim(e->>'title')) = lower(btrim(_game->>'title'))
        OR (substring(_game->>'store_url' from '^https://store\.steampowered\.com/app/(\d{1,9})(?:[/?#]|$)') IS NOT NULL AND
            substring(e->>'store_url' from '^https://store\.steampowered\.com/app/(\d{1,9})(?:[/?#]|$)') = substring(_game->>'store_url' from '^https://store\.steampowered\.com/app/(\d{1,9})(?:[/?#]|$)'))) present
    FROM public.articles a
    WHERE length(btrim(_search)) = 0 OR strpos(lower(a.title), lower(left(btrim(_search),120))) > 0
  ) SELECT r.id, r.title, r.slug, r.category, r.published, r.updated_at, r.points, r.present FROM ranked r
    WHERE r.points > 0 OR length(btrim(_search)) > 0
    ORDER BY r.points DESC, r.title, r.id LIMIT 30;
END $$;
REVOKE ALL ON FUNCTION public.directory_list_candidates(jsonb,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.directory_list_candidates(jsonb,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.add_directory_game(_game jsonb, _lists jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  actor uuid := auth.uid(); g public.games%rowtype; a public.articles%rowtype;
  item jsonb; app int; base text; added int := 0; skipped int := 0; reused boolean := false;
  game_title text := btrim(coalesce(_game->>'title',''));
  game_summary text := btrim(coalesce(_game->>'summary',''));
  game_genre text := btrim(coalesce(_game->>'genre',''));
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
  IF app IS NOT NULL AND app<=0 THEN RAISE EXCEPTION 'Use a valid Steam store page.'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('gameode-directory-addition',0));
  SELECT * INTO g FROM public.games WHERE lower(btrim(title))=lower(game_title) OR (app IS NOT NULL AND steam_app_id=app) ORDER BY id LIMIT 1 FOR UPDATE;
  IF FOUND THEN
    reused := true;
    IF NOT g.active THEN RAISE EXCEPTION 'This game is inactive. Ask a team manager to review it.'; END IF;
  ELSE
    base := trim(both '-' from left(regexp_replace(lower(game_title),'[^a-z0-9]+','-','g'),80));
    IF base='' THEN base := 'game'; END IF;
    IF EXISTS (SELECT 1 FROM public.games WHERE slug=base) THEN base := base || '-' || substr(gen_random_uuid()::text,1,8); END IF;
    INSERT INTO public.games(slug,title,genre,summary,steam_app_id,store_url,image_url)
      VALUES(base,game_title,game_genre,game_summary,app,game_store,nullif(game_image,'')) RETURNING * INTO g;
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
  RETURN jsonb_build_object('id',g.id,'slug',g.slug,'title',g.title,'added',added,'skipped',skipped,'reused',reused);
END $$;
REVOKE ALL ON FUNCTION public.add_directory_game(jsonb,jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.add_directory_game(jsonb,jsonb) TO authenticated;