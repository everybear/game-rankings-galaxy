-- 1. A list's author is set when it is created and cannot be reassigned by a signed-in writer.
CREATE OR REPLACE FUNCTION public.pin_article_author() RETURNS trigger
LANGUAGE plpgsql SET search_path TO '' AS $$
BEGIN
  IF (SELECT auth.uid()) IS NOT NULL AND NEW.author_id IS DISTINCT FROM OLD.author_id THEN
    NEW.author_id := OLD.author_id;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER articles_pin_author BEFORE UPDATE ON public.articles
FOR EACH ROW EXECUTE FUNCTION public.pin_article_author();

-- 2. Editors may only mark a report handled or reopen it.
REVOKE UPDATE ON public.community_reports FROM anon, authenticated;
GRANT UPDATE (resolved) ON public.community_reports TO authenticated;

-- 3. Games waiting for approval: readable by the team and by the member who holds them.
CREATE OR REPLACE FUNCTION private.own_game_ids() RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT unnest(l.game_ids) FROM public.community_lists l WHERE l.user_id = (SELECT auth.uid())
  UNION
  SELECT f.game_id FROM public.favorite_games f WHERE f.user_id = (SELECT auth.uid())
  UNION
  SELECT g.id FROM public.steam_games s JOIN public.games g ON g.steam_app_id = s.app_id WHERE s.user_id = (SELECT auth.uid())
$$;
REVOKE EXECUTE ON FUNCTION private.own_game_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION private.own_game_ids() TO authenticated, service_role;

DROP POLICY "Read active games" ON public.games;
CREATE POLICY "Visitors read approved games" ON public.games FOR SELECT TO anon
  USING (active AND directory_approved_at IS NOT NULL);
CREATE POLICY "Read approved or own games" ON public.games FOR SELECT TO authenticated
  USING (active AND (directory_approved_at IS NOT NULL
    OR (SELECT public.has_role((SELECT auth.uid()), 'writer'))
    OR id IN (SELECT private.own_game_ids())));

-- 4. Other people see a member's favorites only while the game is listed or the list is published.
DROP POLICY "Visitors read favorites of public profiles" ON public.favorite_games;
DROP POLICY "Read own or visible favorites" ON public.favorite_games;
CREATE POLICY "Visitors read favorites of public profiles" ON public.favorite_games FOR SELECT TO anon
  USING (user_id IN (SELECT m.user_id FROM public.community_members m WHERE m.username <> '')
    AND game_id IN (SELECT g.id FROM public.games g WHERE g.active AND g.directory_approved_at IS NOT NULL));
CREATE POLICY "Read own or visible favorites" ON public.favorite_games FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid())
    OR (user_id IN (SELECT m.user_id FROM public.community_members m) AND NOT private.blocked_with(user_id)
      AND game_id IN (SELECT g.id FROM public.games g WHERE g.active AND g.directory_approved_at IS NOT NULL)));

DROP POLICY "Visitors read favorites of public profiles" ON public.favorite_lists;
DROP POLICY "Read own or visible favorites" ON public.favorite_lists;
CREATE POLICY "Visitors read favorites of public profiles" ON public.favorite_lists FOR SELECT TO anon
  USING (user_id IN (SELECT m.user_id FROM public.community_members m WHERE m.username <> '')
    AND article_id IN (SELECT a.id FROM public.articles a WHERE a.published));
CREATE POLICY "Read own or visible favorites" ON public.favorite_lists FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid())
    OR (user_id IN (SELECT m.user_id FROM public.community_members m) AND NOT private.blocked_with(user_id)
      AND article_id IN (SELECT a.id FROM public.articles a WHERE a.published)));

-- 5. A member's list always carries the time the database saved it.
CREATE OR REPLACE FUNCTION public.stamp_list_updated_at() RETURNS trigger
LANGUAGE plpgsql SET search_path TO '' AS $$
BEGIN
  IF (SELECT auth.uid()) IS NOT NULL THEN NEW.updated_at := now(); END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER community_lists_stamp_updated_at BEFORE INSERT OR UPDATE ON public.community_lists
FOR EACH ROW EXECUTE FUNCTION public.stamp_list_updated_at();

-- 6. Nobody reviews their own suggestion.
CREATE OR REPLACE FUNCTION public.review_game_suggestion(_id uuid, _approve boolean, _title text DEFAULT NULL::text, _platforms text DEFAULT NULL::text, _blurb text DEFAULT NULL::text, _store_url text DEFAULT NULL::text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare s public.game_suggestions%rowtype;
declare a public.articles%rowtype;
declare final_title text;
declare final_platforms text;
declare final_blurb text;
declare final_url text;
declare reviewer text;
begin
  if not public.has_role(auth.uid(), 'publisher') then
    raise exception 'Only teammates with publishing permission can review suggestions';
  end if;
  select * into s from public.game_suggestions where id = _id for update;
  if not found then raise exception 'This suggestion no longer exists'; end if;
  if s.status <> 'pending' then raise exception 'This suggestion was already reviewed'; end if;
  -- A suggestion is reviewed by someone other than the person who sent it.
  if s.user_id is not null and s.user_id = auth.uid() then
    raise exception 'You cannot review your own suggestion. Ask another editor.';
  end if;
  select * into a from public.articles where id = s.article_id for update;
  select coalesce(nullif(btrim(display_name), ''), 'A teammate') into reviewer from public.profiles where id = auth.uid();

  if _approve then
    final_title := btrim(coalesce(nullif(btrim(_title), ''), s.title));
    final_platforms := btrim(coalesce(_platforms, s.platforms));
    final_blurb := btrim(coalesce(nullif(btrim(_blurb), ''), s.reason));
    final_url := btrim(coalesce(_store_url, s.store_url));
    if char_length(final_title) > 120 then raise exception 'The game title is too long'; end if;
    if char_length(final_platforms) > 120 then raise exception 'The platforms text is too long'; end if;
    if char_length(final_blurb) > 600 then raise exception 'The description is too long'; end if;
    if final_url <> '' and (final_url !~ '^https://' or char_length(final_url) > 500) then
      raise exception 'The store link must start with https://';
    end if;
    if exists (
      select 1 from jsonb_array_elements(a.entries) e where lower(btrim(e->>'title')) = lower(final_title)
    ) then
      raise exception 'This game is already on the list';
    end if;
    perform set_config('app.skip_article_activity', 'on', true);
    update public.articles
    set entries = entries || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
          'title', final_title,
          'platforms', final_platforms,
          'blurb', final_blurb,
          'store_url', nullif(final_url, ''),
          'suggested_by', coalesce(nullif(btrim(s.suggested_by), ''), 'a reader')
        ))),
        updated_at = now()
    where id = a.id;
    perform set_config('app.skip_article_activity', 'off', true);
    update public.game_suggestions
    set status = 'approved', title = final_title, reviewed_by = auth.uid(), reviewer_name = coalesce(reviewer, 'A teammate'), reviewed_at = now()
    where id = _id;
    perform public.record_team_activity('suggestion_approved', final_title, a.title);
    return 'approved';
  end if;

  update public.game_suggestions
  set status = 'rejected', reviewed_by = auth.uid(), reviewer_name = coalesce(reviewer, 'A teammate'), reviewed_at = now()
  where id = _id;
  perform public.record_team_activity('suggestion_rejected', s.title, a.title);
  return 'rejected';
end $function$;

-- 7. The dashboard color is a private preference: it lives in a table only its owner can read.
CREATE TABLE public.profile_settings (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  dashboard_accent text NOT NULL DEFAULT 'green' CHECK (dashboard_accent IN ('green','pink','yellow','lilac','blue')),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profile_settings TO authenticated;
GRANT ALL ON public.profile_settings TO service_role;
ALTER TABLE public.profile_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own settings" ON public.profile_settings FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Create own settings" ON public.profile_settings FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Change own settings" ON public.profile_settings FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

INSERT INTO public.profile_settings (user_id, dashboard_accent)
SELECT id, dashboard_accent FROM public.profiles WHERE dashboard_accent <> 'green';
UPDATE public.profiles SET dashboard_accent = 'green' WHERE dashboard_accent <> 'green';

CREATE OR REPLACE FUNCTION public.freeze_profile_accent() RETURNS trigger
LANGUAGE plpgsql SET search_path TO '' AS $$
BEGIN NEW.dashboard_accent := 'green'; RETURN NEW; END $$;
CREATE TRIGGER profiles_freeze_accent BEFORE INSERT OR UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.freeze_profile_accent();
COMMENT ON COLUMN public.profiles.dashboard_accent IS 'DEPRECATED: replaced by profile_settings.dashboard_accent; always green';