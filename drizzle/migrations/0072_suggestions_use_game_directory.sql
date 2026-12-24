ALTER TABLE public.game_suggestions ADD COLUMN game_id uuid REFERENCES public.games(id) ON DELETE SET NULL;
CREATE INDEX game_suggestions_game_idx ON public.game_suggestions (game_id) WHERE game_id IS NOT NULL;
ALTER TABLE public.game_suggestions ALTER COLUMN reason SET DEFAULT '';
COMMENT ON COLUMN public.game_suggestions.game_id IS 'The directory game this suggestion names: picked by the reader, matched by exact title when saved, or created on approval.';
COMMENT ON COLUMN public.game_suggestions.reason IS 'Readers no longer write this (empty for new rows); older suggestions keep their text.';

DROP FUNCTION public.review_game_suggestion(uuid, boolean, text, text, text, text);

CREATE FUNCTION public.review_game_suggestion(_id uuid, _approve boolean, _title text DEFAULT NULL, _platforms text DEFAULT NULL, _blurb text DEFAULT NULL, _store_url text DEFAULT NULL, _image_url text DEFAULT NULL)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  s public.game_suggestions%rowtype;
  a public.articles%rowtype;
  g public.games%rowtype;
  have_game boolean := false;
  final_title text;
  final_platforms text;
  final_blurb text;
  final_url text;
  final_image text;
  app int;
  reviewer text;
  linked uuid;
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
    if a.id is null then raise exception 'The list this suggestion was for no longer exists'; end if;
    if char_length(coalesce(_title, '')) > 120 then raise exception 'The game title is too long'; end if;
    if char_length(coalesce(_platforms, '')) > 120 then raise exception 'The platforms text is too long'; end if;
    if char_length(coalesce(_blurb, '')) > 600 then raise exception 'The description is too long'; end if;
    final_title := btrim(coalesce(nullif(btrim(_title), ''), s.title));
    final_url := btrim(coalesce(_store_url, s.store_url, ''));
    final_image := btrim(coalesce(_image_url, ''));
    if final_url <> '' and (final_url !~ '^https://[^[:space:]]+$' or char_length(final_url) > 500) then
      raise exception 'The store link must start with https://';
    end if;
    if final_image <> '' and (final_image !~ '^https://[^[:space:]]+$' or char_length(final_image) > 1000) then
      raise exception 'The image link must start with https://';
    end if;
    app := substring(final_url from '^https://store\.steampowered\.com/app/(\d{1,9})(?:[/?#]|$)')::int;

    -- The directory is the source of a game's name, store link and picture: the game the reader picked,
    -- else one with the same title, else one with the same Steam page.
    select * into g from public.games x
    where x.active and (x.id = s.game_id or lower(btrim(x.title)) = lower(final_title) or (app is not null and x.steam_app_id = app))
    order by (x.id = s.game_id) desc nulls last, (lower(btrim(x.title)) = lower(final_title)) desc, x.id
    limit 1;
    have_game := found;

    if have_game then
      final_title := g.title;
      if final_url = '' then
        final_url := coalesce(case when g.steam_app_id is not null then 'https://store.steampowered.com/app/' || g.steam_app_id || '/' else nullif(btrim(g.store_url), '') end, '');
      end if;
      if final_image = '' then final_image := coalesce(g.image_url, ''); end if;
    else
      if final_url = '' then
        raise exception '% is not in the game directory yet. Add its official store page link so it gets a directory page and pictures.', final_title;
      end if;
      if app is null and final_image = '' then
        raise exception 'Add an image link from the official store. Only Steam pages supply pictures automatically.';
      end if;
    end if;
    final_platforms := btrim(coalesce(nullif(btrim(_platforms), ''), nullif(btrim(s.platforms), ''), case when have_game then array_to_string(g.platforms, ', ') end, ''));
    final_blurb := btrim(coalesce(nullif(btrim(_blurb), ''), nullif(btrim(s.reason), ''), case when have_game then left(btrim(g.summary), 600) end, ''));
    if not have_game and final_blurb = '' then
      raise exception 'Write a short description. It becomes the game''s directory description.';
    end if;

    if exists (
      select 1 from jsonb_array_elements(a.entries) e
      where lower(btrim(e->>'title')) = lower(final_title)
         or (coalesce(g.steam_app_id, app) is not null
             and substring(e->>'store_url' from '^https://store\.steampowered\.com/app/(\d{1,9})(?:[/?#]|$)') = coalesce(g.steam_app_id, app)::text)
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
          'image_url', nullif(final_image, ''),
          'suggested_by', coalesce(nullif(btrim(s.suggested_by), ''), 'a reader')
        ))),
        updated_at = now()
    where id = a.id;
    perform set_config('app.skip_article_activity', 'off', true);

    if have_game then
      -- A publisher putting a game on a list also approves it for the directory.
      update public.games set directory_approved_at = now() where id = g.id and directory_approved_at is null;
      linked := g.id;
    else
      -- The list change above creates the directory entry (sync_list_games).
      select x.id into linked from public.games x where lower(btrim(x.title)) = lower(final_title) order by x.id limit 1;
      if linked is null and a.published then
        raise exception 'The directory entry for % could not be created. Check the title and store link.', final_title;
      end if;
    end if;

    update public.game_suggestions
    set status = 'approved', title = final_title, game_id = linked, reviewed_by = auth.uid(), reviewer_name = coalesce(reviewer, 'A teammate'), reviewed_at = now()
    where id = _id;
    perform public.record_team_activity('suggestion_approved', final_title, a.title);
    return 'approved';
  end if;

  update public.game_suggestions
  set status = 'rejected', reviewed_by = auth.uid(), reviewer_name = coalesce(reviewer, 'A teammate'), reviewed_at = now()
  where id = _id;
  perform public.record_team_activity('suggestion_rejected', s.title, a.title);
  return 'rejected';
end
$function$;

REVOKE ALL ON FUNCTION public.review_game_suggestion(uuid, boolean, text, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_game_suggestion(uuid, boolean, text, text, text, text, text) TO authenticated, service_role;