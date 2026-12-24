-- Publication dates come from the moment a list goes live, never from the browser.
CREATE OR REPLACE FUNCTION public.stamp_article_published_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $function$
BEGIN
  IF NOT NEW.published THEN
    NEW.published_at := NULL;
  ELSIF (SELECT auth.uid()) IS NULL THEN
    -- Trusted server work (imports) may set a date; a live list always has one.
    NEW.published_at := coalesce(NEW.published_at, now());
  ELSIF TG_OP = 'UPDATE' AND OLD.published THEN
    NEW.published_at := coalesce(OLD.published_at, now());
  ELSE
    NEW.published_at := now();
  END IF;
  RETURN NEW;
END $function$;

DROP TRIGGER IF EXISTS articles_stamp_published_at ON public.articles;
CREATE TRIGGER articles_stamp_published_at
  BEFORE INSERT OR UPDATE ON public.articles
  FOR EACH ROW EXECUTE FUNCTION public.stamp_article_published_at();

-- A favorite is dated when it is saved, whatever the browser sends.
CREATE OR REPLACE FUNCTION public.stamp_favorite_created_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $function$
BEGIN
  NEW.created_at := now();
  RETURN NEW;
END $function$;

DROP TRIGGER IF EXISTS favorite_games_stamp_created_at ON public.favorite_games;
CREATE TRIGGER favorite_games_stamp_created_at
  BEFORE INSERT ON public.favorite_games
  FOR EACH ROW EXECUTE FUNCTION public.stamp_favorite_created_at();

DROP TRIGGER IF EXISTS favorite_lists_stamp_created_at ON public.favorite_lists;
CREATE TRIGGER favorite_lists_stamp_created_at
  BEFORE INSERT ON public.favorite_lists
  FOR EACH ROW EXECUTE FUNCTION public.stamp_favorite_created_at();

REVOKE EXECUTE ON FUNCTION public.stamp_article_published_at() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.stamp_favorite_created_at() FROM PUBLIC, anon, authenticated;