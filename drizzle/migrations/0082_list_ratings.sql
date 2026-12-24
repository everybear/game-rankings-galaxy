CREATE TABLE public.list_ratings (
  article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (article_id, user_id)
);
CREATE INDEX list_ratings_user_idx ON public.list_ratings (user_id);

ALTER TABLE public.list_ratings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.list_ratings FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.list_ratings TO authenticated;
GRANT ALL ON public.list_ratings TO service_role;

CREATE POLICY "Read own list rating" ON public.list_ratings FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Rate a published list" ON public.list_ratings FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND article_id IN (SELECT a.id FROM public.articles a WHERE a.published));
CREATE POLICY "Change own list rating" ON public.list_ratings FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND article_id IN (SELECT a.id FROM public.articles a WHERE a.published));
CREATE POLICY "Remove own list rating" ON public.list_ratings FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.stamp_list_rating()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF tg_op = 'UPDATE' THEN
    IF new.article_id <> old.article_id OR new.user_id <> old.user_id THEN
      RAISE EXCEPTION 'A list rating cannot move to another list or account';
    END IF;
    new.created_at = old.created_at;
  ELSE
    new.created_at = now();
  END IF;
  new.updated_at = now();
  RETURN new;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.stamp_list_rating() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER list_ratings_stamp BEFORE INSERT OR UPDATE ON public.list_ratings
  FOR EACH ROW EXECUTE FUNCTION public.stamp_list_rating();

CREATE OR REPLACE FUNCTION public.list_score(_article uuid)
RETURNS TABLE(average numeric, votes bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT round(avg(r.rating), 2), count(*)
  FROM public.list_ratings r
  JOIN public.articles a ON a.id = r.article_id AND a.published
  WHERE r.article_id = _article
$$;
REVOKE EXECUTE ON FUNCTION public.list_score(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_score(uuid) TO anon, authenticated, service_role;

COMMENT ON TABLE public.list_ratings IS 'One 1 to 5 star rating per account for a whole best-of list; individual rows are readable only by their owner, the average through list_score.';