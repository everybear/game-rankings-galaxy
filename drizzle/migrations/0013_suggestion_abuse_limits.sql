alter table public.game_suggestions add column requester_hash text;
alter table public.article_ratings add column rater_hash text;
create index game_suggestions_requester_idx on public.game_suggestions (requester_hash, created_at desc);
create index game_suggestions_created_idx on public.game_suggestions (created_at desc);
create index article_ratings_rater_idx on public.article_ratings (rater_hash, article_id, created_at desc);

create or replace function public.record_article_activity()
returns trigger language plpgsql security definer set search_path = public
as $$
declare activity_action text;
declare activity_subject text;
begin
  if current_setting('app.skip_article_activity', true) = 'on' then
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    activity_action := case when new.published then 'list_published' else 'list_created' end;
    activity_subject := new.title;
  elsif tg_op = 'UPDATE' then
    activity_action := case
      when not old.published and new.published then 'list_published'
      when old.published and not new.published then 'list_unpublished'
      else 'list_updated'
    end;
    activity_subject := new.title;
  else
    activity_action := 'list_deleted';
    activity_subject := old.title;
  end if;
  perform public.record_team_activity(activity_action, coalesce(nullif(btrim(activity_subject), ''), 'Untitled list'));
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;

create or replace function public.review_game_suggestion(
  _id uuid, _approve boolean, _title text default null, _platforms text default null, _blurb text default null, _store_url text default null
) returns text language plpgsql security definer set search_path = public
as $$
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
end $$;
