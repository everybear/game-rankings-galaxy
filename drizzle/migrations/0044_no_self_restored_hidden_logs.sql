CREATE OR REPLACE FUNCTION public.validate_game_log()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if new.played_on > current_date then raise exception 'Play date cannot be in the future'; end if;
  if tg_op = 'UPDATE' then
    if new.user_id <> old.user_id or new.game_id <> old.game_id then raise exception 'Log ownership cannot change'; end if;
    if new.hidden <> old.hidden then
      if not coalesce(public.has_role(auth.uid(), 'writer'), false) then raise exception 'Only moderators can change hidden status'; end if;
      -- A moderator's own entry is moderated by someone else, so one editor cannot undo another's decision on themselves.
      if old.user_id = auth.uid() then raise exception 'You cannot change the hidden status of your own entry'; end if;
    end if;
    if new.user_id <> auth.uid() and (new.status <> old.status or new.rating is distinct from old.rating or new.review <> old.review or new.is_public <> old.is_public or new.played_on is distinct from old.played_on) then raise exception 'Moderators can only change hidden status'; end if;
  end if;
  new.updated_at = now();
  return new;
end;
$function$;