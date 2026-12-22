create table public.game_genres_import_stage (steam_app_id integer primary key, genres text[] not null);
grant all on public.game_genres_import_stage to service_role;
alter table public.game_genres_import_stage enable row level security;