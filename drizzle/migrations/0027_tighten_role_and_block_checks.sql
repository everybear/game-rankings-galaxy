-- 1. A role check answers only for the caller.
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(_user_id = auth.uid(), false)
    and exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$function$;

-- 2. The block check stays usable by access policies but is no longer callable through the API.
CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;
ALTER FUNCTION public.blocked_with(uuid) SET SCHEMA private;
REVOKE EXECUTE ON FUNCTION private.blocked_with(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION private.blocked_with(uuid) TO authenticated, service_role;

-- 3. Nobody becomes a team manager just by signing up first; teammates join by invitation only.
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare inv public.team_invites%rowtype;
begin
  insert into public.profiles (id, display_name) values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  select * into inv from public.team_invites where lower(email) = lower(new.email) limit 1;
  if found then
    insert into public.user_roles (user_id, role) values (new.id, 'writer') on conflict do nothing;
    if inv.can_publish then insert into public.user_roles (user_id, role) values (new.id, 'publisher') on conflict do nothing; end if;
    if inv.can_manage_team then insert into public.user_roles (user_id, role) values (new.id, 'team_manager') on conflict do nothing; end if;
    delete from public.team_invites where lower(email) = lower(new.email);
    perform public.record_team_activity('member_joined', coalesce(nullif(btrim(new.raw_user_meta_data->>'display_name'), ''), split_part(new.email, '@', 1)));
  end if;
  return new;
end $function$;