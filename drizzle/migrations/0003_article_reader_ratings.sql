create table public.article_ratings (
  article_id uuid not null references public.articles(id) on delete cascade,
  entry_title text not null check (char_length(entry_title) between 1 and 200),
  voter uuid not null,
  rating smallint not null check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  primary key (article_id, entry_title, voter)
);
grant all on public.article_ratings to service_role;
alter table public.article_ratings enable row level security;

create function public.article_scores(_article uuid)
returns table(entry_title text, average numeric, votes bigint)
language sql stable security definer set search_path = public as $$
  select r.entry_title, round(avg(r.rating), 1), count(*)
  from public.article_ratings r
  join public.articles a on a.id = r.article_id
  where r.article_id = _article and a.published
  group by r.entry_title
$$;
revoke all on function public.article_scores(uuid) from public;
grant execute on function public.article_scores(uuid) to anon, authenticated, service_role;