create table public.game_suggestions (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  platforms text not null default '' check (char_length(platforms) <= 120),
  reason text not null check (char_length(btrim(reason)) between 1 and 600),
  store_url text not null default '' check (store_url = '' or (store_url ~ '^https://' and char_length(store_url) <= 500)),
  suggested_by text not null default '' check (char_length(suggested_by) <= 30),
  device uuid not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid,
  reviewer_name text not null default '',
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index game_suggestions_status_idx on public.game_suggestions (status, created_at desc);
create index game_suggestions_article_idx on public.game_suggestions (article_id);
create index game_suggestions_device_idx on public.game_suggestions (device, created_at desc);
create unique index game_suggestions_pending_unique on public.game_suggestions (article_id, lower(btrim(title))) where status = 'pending';

grant select on public.game_suggestions to authenticated;
grant all on public.game_suggestions to service_role;
alter table public.game_suggestions enable row level security;
create policy "Team reads suggestions" on public.game_suggestions for select to authenticated
  using ((select public.has_role((select auth.uid()), 'writer')));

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
revoke execute on function public.review_game_suggestion(uuid, boolean, text, text, text, text) from public, anon;
grant execute on function public.review_game_suggestion(uuid, boolean, text, text, text, text) to authenticated, service_role;