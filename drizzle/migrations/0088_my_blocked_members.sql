CREATE OR REPLACE FUNCTION public.my_blocked_members()
RETURNS TABLE(user_id uuid, username text)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT m.user_id, m.username
  FROM public.member_blocks b
  JOIN public.community_members m ON m.user_id = b.blocked_id
  WHERE b.user_id = (SELECT auth.uid())
  ORDER BY m.username, m.user_id
  LIMIT 500
$$;
REVOKE EXECUTE ON FUNCTION public.my_blocked_members() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_blocked_members() TO authenticated, service_role;