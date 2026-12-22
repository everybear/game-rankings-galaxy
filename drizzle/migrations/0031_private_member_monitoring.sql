CREATE OR REPLACE FUNCTION public.member_report(_search text DEFAULT '', _page integer DEFAULT 1)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE report jsonb; term text := lower(left(trim(coalesce(_search,'')),200)); page_no integer := greatest(1,least(coalesce(_page,1),1000000));
BEGIN
 IF NOT public.has_role(auth.uid(), 'team_manager') THEN RAISE EXCEPTION 'Only team managers can view members' USING ERRCODE='42501'; END IF;
 WITH accounts AS (
 SELECT u.id, u.email, u.created_at, u.last_sign_in_at, u.email_confirmed_at IS NOT NULL AS confirmed, cm.username,
 EXISTS(SELECT 1 FROM public.user_roles r WHERE r.user_id=u.id AND r.role='writer') AS is_team
 FROM auth.users u LEFT JOIN public.community_members cm ON cm.user_id=u.id
 ), matching AS (
 SELECT * FROM accounts WHERE term='' OR strpos(lower(coalesce(email,'')),term)>0 OR strpos(lower(coalesce(username,'')),term)>0
 ), paged AS (
 SELECT * FROM matching ORDER BY created_at DESC,id DESC LIMIT 20 OFFSET (page_no-1)*20
 )
 SELECT jsonb_build_object(
 'total',(SELECT count(*) FROM accounts),
 'readers',(SELECT count(*) FROM accounts WHERE NOT is_team),
 'team',(SELECT count(*) FROM accounts WHERE is_team),
 'recent',(SELECT count(*) FROM accounts WHERE created_at >= now()-interval '7 days'),
 'matched',(SELECT count(*) FROM matching),
 'rows',coalesce((SELECT jsonb_agg(jsonb_build_object(
 'id',p.id,'email',p.email,'username',p.username,'joined',p.created_at,'lastSignIn',p.last_sign_in_at,'confirmed',p.confirmed,'isTeam',p.is_team,
 'favoriteGames',(SELECT count(*) FROM public.favorite_games f WHERE f.user_id=p.id),
 'favoriteLists',(SELECT count(*) FROM public.favorite_lists f WHERE f.user_id=p.id),
 'lists',(SELECT count(*) FROM public.community_lists l WHERE l.user_id=p.id),
 'achievements',(SELECT count(*) FROM public.achievements a WHERE a.user_id=p.id)
 ) ORDER BY p.created_at DESC,p.id DESC) FROM paged p),'[]'::jsonb)) INTO report;
 RETURN report;
END $$;
REVOKE ALL ON FUNCTION public.member_report(text,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.member_report(text,integer) TO authenticated;