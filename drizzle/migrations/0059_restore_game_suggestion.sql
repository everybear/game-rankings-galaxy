create or replace function public.restore_game_suggestion(_id uuid)
returns text
language plpgsql
security definer
set search_path to 'public'
as $function$
declare s public.game_suggestions%rowtype;
declare list_title text;
begin
  if not public.has_role(auth.uid(), 'publisher') then
    raise exception 'Only teammates with publishing permission can review suggestions';
  end if;
  select * into s from public.game_suggestions where id = _id for update;
  if not found then raise exception 'This suggestion no longer exists'; end if;
  if s.status = 'pending' then raise exception 'This suggestion is already waiting for review'; end if;
  if s.status <> 'rejected' then raise exception 'Only declined suggestions can be restored'; end if;
  select title into list_title from public.articles where id = s.article_id;
  update public.game_suggestions
  set status = 'pending', reviewed_by = null, reviewer_name = '', reviewed_at = null
  where id = _id;
  perform public.record_team_activity('suggestion_restored', s.title, coalesce(list_title, ''));
  return 'pending';
end $function$;

revoke all on function public.restore_game_suggestion(uuid) from public, anon;
grant execute on function public.restore_game_suggestion(uuid) to authenticated, service_role;