alter table public.game_suggestions add column notice_seen_at timestamptz;

create or replace function public.award_profile_achievements(actor uuid)
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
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
 UNION ALL SELECT 'suggestion_first' WHERE EXISTS(SELECT 1 FROM public.game_suggestions WHERE user_id=actor)
 -- Earned when an editor approves one of the reader's suggestions.
 UNION ALL SELECT 'suggestion_approved' WHERE EXISTS(SELECT 1 FROM public.game_suggestions WHERE user_id=actor AND status='approved')
 UNION ALL SELECT 'rating_three' WHERE (SELECT count(DISTINCT lower(btrim(entry_title))) FROM public.article_ratings WHERE user_id=actor)>=3
 ) earned ON CONFLICT(user_id,key) DO NOTHING;
END $function$;

drop trigger suggestion_achievements on public.game_suggestions;
create trigger suggestion_achievements after insert or update of status on public.game_suggestions
  for each row execute function public.profile_achievement_trigger();

-- A reader's own approved suggestions they have not yet been told about. Readers have no read access to the table itself.
create or replace function public.my_suggestion_notices()
 returns table(id uuid, game_title text, list_title text, list_slug text, approved_at timestamptz)
 language sql
 stable
 security definer
 set search_path to ''
as $function$
  select s.id, s.title, a.title, a.slug, s.reviewed_at
  from public.game_suggestions s
  join public.articles a on a.id = s.article_id
  where s.user_id = (select auth.uid()) and s.status = 'approved' and s.notice_seen_at is null and a.published
  order by s.reviewed_at desc
  limit 20
$function$;

create or replace function public.dismiss_suggestion_notice(_id uuid)
 returns void
 language sql
 security definer
 set search_path to ''
as $function$
  update public.game_suggestions set notice_seen_at = now()
  where id = _id and user_id = (select auth.uid()) and status = 'approved' and notice_seen_at is null
$function$;

revoke all on function public.my_suggestion_notices() from public, anon;
revoke all on function public.dismiss_suggestion_notice(uuid) from public, anon;
grant execute on function public.my_suggestion_notices() to authenticated, service_role;
grant execute on function public.dismiss_suggestion_notice(uuid) to authenticated, service_role;

create index game_suggestions_notice_idx on public.game_suggestions (user_id) where status = 'approved' and notice_seen_at is null;