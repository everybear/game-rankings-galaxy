CREATE TABLE public.directory_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 120),
  requested_by text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'added', 'dismissed')),
  game_id uuid REFERENCES public.games(id) ON DELETE SET NULL,
  resolver_name text NOT NULL DEFAULT '',
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX directory_requests_pending_unique ON public.directory_requests (lower(btrim(title))) WHERE status = 'pending';
CREATE INDEX directory_requests_user_idx ON public.directory_requests (user_id, created_at DESC) WHERE user_id IS NOT NULL;
CREATE INDEX directory_requests_game_idx ON public.directory_requests (game_id) WHERE game_id IS NOT NULL;
CREATE INDEX directory_requests_status_idx ON public.directory_requests (status, created_at);

GRANT SELECT ON public.directory_requests TO authenticated;
GRANT ALL ON public.directory_requests TO service_role;
ALTER TABLE public.directory_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Team reads directory requests" ON public.directory_requests FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'writer')));

CREATE FUNCTION public.dismiss_directory_request(_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare reviewer text;
begin
  if auth.uid() is null or not coalesce(public.has_role(auth.uid(), 'writer'), false) then
    raise exception 'Writing access is required.';
  end if;
  select coalesce(nullif(btrim(display_name), ''), 'A teammate') into reviewer from public.profiles where id = auth.uid();
  update public.directory_requests
  set status = 'dismissed', resolver_name = coalesce(reviewer, 'A teammate'), resolved_at = now()
  where id = _id and status = 'pending';
  if not found then raise exception 'This request was already handled.'; end if;
end
$function$;
REVOKE ALL ON FUNCTION public.dismiss_directory_request(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dismiss_directory_request(uuid) TO authenticated, service_role;

-- A request is settled the moment a public directory game carries its exact name, however that game was added.
CREATE FUNCTION public.resolve_directory_requests()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.active and new.directory_approved_at is not null then
    update public.directory_requests
    set status = 'added', game_id = new.id, resolved_at = now()
    where status = 'pending' and lower(btrim(title)) = lower(btrim(new.title));
  end if;
  return null;
end
$function$;
REVOKE ALL ON FUNCTION public.resolve_directory_requests() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER games_resolve_directory_requests
  AFTER INSERT OR UPDATE OF title, active, directory_approved_at ON public.games
  FOR EACH ROW EXECUTE FUNCTION public.resolve_directory_requests();