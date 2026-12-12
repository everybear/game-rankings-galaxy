create type public.app_role as enum ('writer');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create table public.team_invites (email text primary key, created_at timestamptz not null default now());
grant select, insert, delete on public.team_invites to authenticated;
grant all on public.team_invites to service_role;
alter table public.team_invites enable row level security;
create policy "Writers read invites" on public.team_invites for select to authenticated using ((select public.has_role((select auth.uid()), 'writer')));
create policy "Writers add invites" on public.team_invites for insert to authenticated with check ((select public.has_role((select auth.uid()), 'writer')));
create policy "Writers remove invites" on public.team_invites for delete to authenticated using ((select public.has_role((select auth.uid()), 'writer')));

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role_title text not null default 'Writer',
  bio text not null default '',
  created_at timestamptz not null default now()
);
grant select on public.profiles to anon, authenticated;
grant update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Anyone reads profiles" on public.profiles for select to anon, authenticated using (true);
create policy "Users update own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name) values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  if exists (select 1 from public.team_invites where lower(email) = lower(new.email))
     or not exists (select 1 from public.user_roles) then
    insert into public.user_roles (user_id, role) values (new.id, 'writer') on conflict do nothing;
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  dek text not null default '',
  category text not null default 'General',
  image_url text not null default '',
  author_id uuid,
  byline text not null default '',
  entries jsonb not null default '[]'::jsonb,
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index articles_author_id_idx on public.articles (author_id);
create index articles_published_idx on public.articles (published, published_at desc);
grant select on public.articles to anon;
grant select, insert, update, delete on public.articles to authenticated;
grant all on public.articles to service_role;
alter table public.articles enable row level security;
create policy "Public reads published" on public.articles for select to anon using (published);
create policy "Auth reads published or writer" on public.articles for select to authenticated
  using (published or (select public.has_role((select auth.uid()), 'writer')));
create policy "Writers create" on public.articles for insert to authenticated
  with check (author_id = (select auth.uid()) and (select public.has_role((select auth.uid()), 'writer')));
create policy "Writers update" on public.articles for update to authenticated
  using ((select public.has_role((select auth.uid()), 'writer')))
  with check ((select public.has_role((select auth.uid()), 'writer')));
create policy "Writers delete" on public.articles for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'writer')));

insert into public.articles (slug, title, dek, category, image_url, byline, entries, published, published_at) values
('best-rpgs-of-all-time','The 10 Best RPGs of All Time','Sprawling worlds, unforgettable parties, and the stories we still talk about.','RPG','/__l5e/assets-v1/ef4d844f-90d5-488e-baab-27eca1ce76d9/rpg.jpg','Maya Okafor',
 '[{"title":"The Witcher 3: Wild Hunt","platforms":"PC, PS5, Xbox, Switch","blurb":"The benchmark for side quests that feel like main stories."},{"title":"Elden Ring","platforms":"PC, PS5, Xbox","blurb":"An open world that rewards curiosity with genuine awe."},{"title":"Baldur''s Gate 3","platforms":"PC, PS5, Xbox","blurb":"Tabletop freedom brought to life with absurd depth."},{"title":"Chrono Trigger","platforms":"SNES, PC, Mobile","blurb":"Still the gold standard for time-travel storytelling."},{"title":"Mass Effect Legendary Edition","platforms":"PC, PS4, Xbox","blurb":"A trilogy where your choices genuinely stick."}]',true,'2026-12-10'),
('best-indie-games-2026','12 Indie Games You Can''t Miss This Year','Small teams, big ideas. Our favorite indies of 2026 so far.','Indie','/__l5e/assets-v1/27623e2a-87f8-481d-9935-9af3256a619d/indie.jpg','Sana Ruiz',
 '[{"title":"Hades II","platforms":"PC, Switch","blurb":"Supergiant does it again with a sharper, deeper roguelike."},{"title":"Hollow Knight: Silksong","platforms":"PC, Switch, PS5, Xbox","blurb":"Worth every year of the wait."},{"title":"Balatro","platforms":"PC, Switch, Mobile","blurb":"Poker meets roguelike; you will lose your weekend."},{"title":"Animal Well","platforms":"PC, PS5, Switch","blurb":"A puzzle box hiding secrets inside secrets."}]',true,'2026-12-08'),
('scariest-horror-games','The 8 Scariest Horror Games to Play With the Lights Off','Ranked by how many times we had to pause and take a breath.','Horror','/__l5e/assets-v1/cba7705d-2528-48c0-b106-9033278700c0/horror.jpg','Jonah Kim',
 '[{"title":"Resident Evil 4 (2023)","platforms":"PC, PS5, Xbox","blurb":"A remake that improves on a legend."},{"title":"Silent Hill 2 (2024)","platforms":"PC, PS5","blurb":"Psychological dread that lingers for days."},{"title":"Alien: Isolation","platforms":"PC, PS4, Xbox, Switch","blurb":"One alien. No escape. Perfect tension."},{"title":"Amnesia: The Bunker","platforms":"PC, PS4, Xbox","blurb":"Run, hide, and ration every match."}]',true,'2026-12-05'),
('best-couch-coop-games','The Best Couch Co-op Games for Game Night','Grab a friend, grab a controller. These are the ones that never get old.','Co-op','/__l5e/assets-v1/d1723dcb-803f-40cc-bad1-ca7a12982db4/coop.jpg','Leo Brandt',
 '[{"title":"It Takes Two","platforms":"PC, PS5, Xbox, Switch","blurb":"Every level is a new game. Pure joy for two."},{"title":"Overcooked! 2","platforms":"All platforms","blurb":"Friendships will be tested. Kitchens will burn."},{"title":"Split Fiction","platforms":"PC, PS5, Xbox","blurb":"A wild genre-hopping follow-up from Hazelight."},{"title":"Mario Kart 8 Deluxe","platforms":"Switch","blurb":"The forever party game."}]',true,'2026-12-01');