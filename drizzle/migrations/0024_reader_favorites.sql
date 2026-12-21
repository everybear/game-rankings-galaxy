create table public.favorite_games (
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id uuid not null references public.games(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, game_id)
);
create index favorite_games_game_id_idx on public.favorite_games (game_id);

create table public.favorite_lists (
  user_id uuid not null references public.profiles(id) on delete cascade,
  article_id uuid not null references public.articles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, article_id)
);
create index favorite_lists_article_id_idx on public.favorite_lists (article_id);

grant select on public.favorite_games, public.favorite_lists to anon;
grant select, insert, delete on public.favorite_games, public.favorite_lists to authenticated;
grant all on public.favorite_games, public.favorite_lists to service_role;

alter table public.favorite_games enable row level security;
alter table public.favorite_lists enable row level security;

create policy "Visitors read favorites of public profiles" on public.favorite_games for select to anon
  using (user_id in (select m.user_id from public.community_members m where m.username <> ''));
create policy "Read own or visible favorites" on public.favorite_games for select to authenticated
  using (user_id = (select auth.uid()) or (user_id in (select m.user_id from public.community_members m) and not public.blocked_with(user_id)));
create policy "Add own favorite" on public.favorite_games for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Remove own favorite" on public.favorite_games for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "Visitors read favorites of public profiles" on public.favorite_lists for select to anon
  using (user_id in (select m.user_id from public.community_members m where m.username <> ''));
create policy "Read own or visible favorites" on public.favorite_lists for select to authenticated
  using (user_id = (select auth.uid()) or (user_id in (select m.user_id from public.community_members m) and not public.blocked_with(user_id)));
create policy "Add own favorite" on public.favorite_lists for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Remove own favorite" on public.favorite_lists for delete to authenticated
  using (user_id = (select auth.uid()));

alter policy "Delete own list" on public.community_lists
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'team_manager')));