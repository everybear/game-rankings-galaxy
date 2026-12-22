ALTER TABLE public.article_ratings ADD COLUMN user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.game_suggestions ADD COLUMN user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;
CREATE INDEX article_ratings_user_idx ON public.article_ratings(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX game_suggestions_user_idx ON public.game_suggestions(user_id) WHERE user_id IS NOT NULL;
CREATE OR REPLACE FUNCTION public.award_profile_achievements(actor uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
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
 UNION ALL SELECT 'list_five' WHERE EXISTS(SELECT 1 FROM public.community_lists WHERE user_id=actor AND (SELECT count(DISTINCT g) FROM unnest(game_ids) g)>=5)
 UNION ALL SELECT 'list_public' WHERE EXISTS(SELECT 1 FROM public.community_lists l JOIN public.community_members m ON m.user_id=l.user_id WHERE l.user_id=actor AND l.is_public AND btrim(m.username)<>'')
 UNION ALL SELECT 'suggestion_first' WHERE EXISTS(SELECT 1 FROM public.game_suggestions WHERE user_id=actor)
 UNION ALL SELECT 'rating_three' WHERE (SELECT count(DISTINCT lower(btrim(entry_title))) FROM public.article_ratings WHERE user_id=actor)>=3
 ) earned ON CONFLICT(user_id,key) DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public.award_profile_achievements(uuid) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.profile_achievement_trigger() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN PERFORM public.award_profile_achievements(NEW.user_id); RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.profile_achievement_trigger() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER member_achievements AFTER INSERT OR UPDATE ON public.community_members FOR EACH ROW EXECUTE FUNCTION public.profile_achievement_trigger();
CREATE TRIGGER favorite_game_achievements AFTER INSERT ON public.favorite_games FOR EACH ROW EXECUTE FUNCTION public.profile_achievement_trigger();
CREATE TRIGGER favorite_list_achievements AFTER INSERT ON public.favorite_lists FOR EACH ROW EXECUTE FUNCTION public.profile_achievement_trigger();
CREATE TRIGGER personal_list_achievements AFTER INSERT OR UPDATE ON public.community_lists FOR EACH ROW EXECUTE FUNCTION public.profile_achievement_trigger();
CREATE TRIGGER suggestion_achievements AFTER INSERT ON public.game_suggestions FOR EACH ROW EXECUTE FUNCTION public.profile_achievement_trigger();
CREATE TRIGGER rating_achievements AFTER INSERT OR UPDATE ON public.article_ratings FOR EACH ROW EXECUTE FUNCTION public.profile_achievement_trigger();
CREATE FUNCTION public.sync_profile_achievements() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN PERFORM public.award_profile_achievements(auth.uid()); END $$;
REVOKE ALL ON FUNCTION public.sync_profile_achievements() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.sync_profile_achievements() TO authenticated;
ALTER POLICY "Earn own achievement" ON public.achievements WITH CHECK(user_id=(SELECT auth.uid()) AND key IN ('santa_hit','santa_again','santa_third'));
DO $$ DECLARE actor uuid; BEGIN FOR actor IN SELECT id FROM public.profiles LOOP PERFORM public.award_profile_achievements(actor); END LOOP; END $$;