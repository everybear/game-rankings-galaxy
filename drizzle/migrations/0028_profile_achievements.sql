create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  key text not null check (key ~ '^[a-z][a-z0-9_]{2,39}$'),
  created_at timestamptz not null default now()
);
create index achievements_user_created_idx on public.achievements (user_id, created_at desc);

grant select, insert, delete on public.achievements to authenticated;
grant all on public.achievements to service_role;

alter table public.achievements enable row level security;

create policy "Read own achievements" on public.achievements for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Earn own achievement" on public.achievements for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Delete own achievements" on public.achievements for delete to authenticated
  using (user_id = (select auth.uid()));