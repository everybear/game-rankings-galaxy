CREATE OR REPLACE FUNCTION public.award_profile_achievements(actor uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
 IF actor IS NULL THEN RETURN; END IF;
 INSERT INTO public.achievements(user_id,key)
 SELECT actor,key FROM (
 SELECT 'profile_handle' AS key WHERE EXISTS(SELECT 1 FROM public.community_members WHERE user_id=actor AND btrim(username)<>'')
 UNION ALL SELECT 'profile_bio' WHERE EXISTS(SELECT 1 FROM public.community_members WHERE user_id=actor AND btrim(bio)<>'')
 UNION ALL SELECT 'favorite_first' WHERE EXISTS(SELECT 1 FROM public.favorite_games WHERE user_id=actor)
 UNION ALL SELECT 'favorite_five' WHERE (SELECT count(*) FROM public.favorite_games WHERE user_id=actor)>=5
 UNION ALL SELECT 'favorite_list' WHERE EXISTS(SELECT 1 FROM public.favorite_lists f JOIN public.articles a ON a.id=f.article_id WHERE f.user_id=actor AND a.published)
 UNION ALL SELECT 'list_first' WHERE EXISTS(SELECT 1 FROM public.community_lists WHERE user_id=actor)
 -- Only ids of real games in the directory count toward a five-game list.
 UNION ALL SELECT 'list_five' WHERE EXISTS(SELECT 1 FROM public.community_lists l WHERE l.user_id=actor AND (SELECT count(*) FROM public.games g WHERE g.id = ANY(l.game_ids))>=5)
 UNION ALL SELECT 'list_public' WHERE EXISTS(SELECT 1 FROM public.community_lists l JOIN public.community_members m ON m.user_id=l.user_id WHERE l.user_id=actor AND l.is_public AND btrim(m.username)<>'')
 -- Earned once the Christmas wishlist (a list with the set wishlist name) holds at least one real game.
 UNION ALL SELECT 'wishlist_ready' WHERE EXISTS(SELECT 1 FROM public.community_lists l WHERE l.user_id=actor AND lower(btrim(l.title))='my christmas game wishlist' AND EXISTS(SELECT 1 FROM public.games g WHERE g.id = ANY(l.game_ids)))
 UNION ALL SELECT 'suggestion_first' WHERE EXISTS(SELECT 1 FROM public.game_suggestions WHERE user_id=actor)
 -- Earned when an editor approves one of the reader's suggestions.
 UNION ALL SELECT 'suggestion_approved' WHERE EXISTS(SELECT 1 FROM public.game_suggestions WHERE user_id=actor AND status='approved')
 UNION ALL SELECT 'rating_three' WHERE (SELECT count(DISTINCT lower(btrim(entry_title))) FROM public.article_ratings WHERE user_id=actor)>=3
 ) earned ON CONFLICT(user_id,key) DO NOTHING;
END $function$;