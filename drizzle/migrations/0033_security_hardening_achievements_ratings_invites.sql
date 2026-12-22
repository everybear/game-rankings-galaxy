-- Santa achievements: awarded by the database, never inserted by the browser.
CREATE OR REPLACE FUNCTION public.record_santa_hit()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  actor uuid := auth.uid();
  today date := (now() AT TIME ZONE 'UTC')::date;
  next_key text;
BEGIN
  IF actor IS NULL THEN RETURN NULL; END IF;
  -- Santa runs Dec 20 to 27 in the visitor's own calendar; one day of slack covers every time zone.
  IF extract(month FROM today) <> 12 OR extract(day FROM today) NOT BETWEEN 19 AND 28 THEN RETURN NULL; END IF;
  SELECT k.key INTO next_key
  FROM unnest(ARRAY['santa_hit','santa_again','santa_third']) WITH ORDINALITY AS k(key, step)
  WHERE NOT EXISTS (SELECT 1 FROM public.achievements a WHERE a.user_id = actor AND a.key = k.key)
  ORDER BY k.step LIMIT 1;
  IF next_key IS NULL THEN RETURN NULL; END IF;
  INSERT INTO public.achievements(user_id, key) VALUES (actor, next_key) ON CONFLICT (user_id, key) DO NOTHING;
  RETURN next_key;
END $function$;

REVOKE ALL ON FUNCTION public.record_santa_hit() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_santa_hit() TO authenticated;

DROP POLICY IF EXISTS "Earn own achievement" ON public.achievements;
REVOKE INSERT ON public.achievements FROM authenticated, anon;

-- One rating per account, or per anonymous sender, for each game in a list.
CREATE UNIQUE INDEX IF NOT EXISTS article_ratings_one_per_account
  ON public.article_ratings (article_id, entry_title, user_id) WHERE user_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS article_ratings_one_per_sender
  ON public.article_ratings (article_id, entry_title, rater_hash) WHERE user_id IS NULL AND rater_hash IS NOT NULL;

-- Removing a teammate also turns off outstanding invite links, so a saved link cannot bring them back.
CREATE OR REPLACE FUNCTION public.set_team_permission(_user uuid, _role app_role, _enabled boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare member_name text;
begin
  if not public.has_role(auth.uid(), 'team_manager') then
    raise exception 'Only team managers can change permissions';
  end if;
  if not exists (select 1 from public.user_roles where user_id = _user and role = 'writer') then
    raise exception 'This person is not on the team';
  end if;
  select coalesce(nullif(btrim(p.display_name), ''), u.email::text, 'Former teammate') into member_name
  from auth.users u left join public.profiles p on p.id = u.id where u.id = _user;
  if _enabled then
    if not exists (select 1 from public.user_roles where user_id = _user and role = _role) then
      insert into public.user_roles (user_id, role) values (_user, _role);
      perform public.record_team_activity('permission_granted', coalesce(member_name, 'Former teammate'), _role::text);
    end if;
    return;
  end if;
  if _role in ('team_manager', 'writer')
     and exists (select 1 from public.user_roles where user_id = _user and role = 'team_manager')
     and (select count(*) from public.user_roles where role = 'team_manager') <= 1 then
    raise exception 'At least one person must be able to manage the team';
  end if;
  if _role = 'writer' then
    delete from public.user_roles where user_id = _user;
    delete from public.team_invite_links where token is not null;
    perform public.record_team_activity('member_removed', coalesce(member_name, 'Former teammate'));
  else
    delete from public.user_roles where user_id = _user and role = _role;
    if _role = 'publisher' then
      delete from public.team_invite_links where can_publish;
    end if;
    perform public.record_team_activity('permission_revoked', coalesce(member_name, 'Former teammate'), _role::text);
  end if;
end $function$;