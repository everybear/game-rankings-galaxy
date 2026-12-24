CREATE OR REPLACE FUNCTION public.my_list_ratings(_article uuid)
RETURNS TABLE(entry_title text, rating smallint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT r.entry_title, r.rating
  FROM public.article_ratings r
  WHERE r.article_id = _article
    AND r.user_id = (SELECT auth.uid())
$$;

REVOKE EXECUTE ON FUNCTION public.my_list_ratings(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_list_ratings(uuid) TO authenticated, service_role;

COMMENT ON FUNCTION public.my_list_ratings(uuid) IS 'The caller''s own ratings on one list; never another reader''s.';