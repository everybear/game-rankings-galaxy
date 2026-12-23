
CREATE TABLE public.platforms (
  name text PRIMARY KEY,
  family text NOT NULL,
  family_position integer NOT NULL,
  position integer NOT NULL,
  aliases text[] NOT NULL DEFAULT '{}'
);
GRANT SELECT ON public.platforms TO anon, authenticated;
GRANT ALL ON public.platforms TO service_role;
ALTER TABLE public.platforms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read platforms" ON public.platforms FOR SELECT TO anon, authenticated USING (true);
CREATE INDEX platforms_family_idx ON public.platforms (family);
INSERT INTO public.platforms(name,family,family_position,position,aliases) VALUES
('PC','PC',1,1,ARRAY['pc (steam)','pc (epic games)','pc (battle.net)','pc vr','windows','steam']::text[]),
('Mac','PC',1,2,ARRAY['apple silicon mac','macos']::text[]),
('Linux','PC',1,3,ARRAY[]::text[]),
('Web browser','PC',1,4,ARRAY['browser','web']::text[]),
('PlayStation 4 & 5','PlayStation',2,1,ARRAY['playstation']::text[]),
('PlayStation 5','PlayStation',2,2,ARRAY['ps5']::text[]),
('PlayStation VR2','PlayStation',2,3,ARRAY['ps vr2']::text[]),
('PlayStation 4','PlayStation',2,4,ARRAY['ps4']::text[]),
('PlayStation 3','PlayStation',2,5,ARRAY['ps3']::text[]),
('PlayStation 2','PlayStation',2,6,ARRAY['ps2']::text[]),
('PlayStation (PS1)','PlayStation',2,7,ARRAY['ps1','psx','ps one','playstation 1']::text[]),
('PlayStation Vita','PlayStation',2,8,ARRAY['ps vita','vita']::text[]),
('PSP','PlayStation',2,9,ARRAY['playstation portable']::text[]),
('Xbox One & Series X|S','Xbox',3,1,ARRAY['xbox']::text[]),
('Xbox Series X|S','Xbox',3,2,ARRAY['xbox series x','xbox series s','xbox series']::text[]),
('Xbox One','Xbox',3,3,ARRAY[]::text[]),
('Xbox 360','Xbox',3,4,ARRAY[]::text[]),
('Xbox (original)','Xbox',3,5,ARRAY['original xbox']::text[]),
('Nintendo Switch 2','Nintendo',4,1,ARRAY['switch 2']::text[]),
('Nintendo Switch','Nintendo',4,2,ARRAY['switch']::text[]),
('Wii U','Nintendo',4,3,ARRAY[]::text[]),
('Wii','Nintendo',4,4,ARRAY['nintendo wii']::text[]),
('GameCube','Nintendo',4,5,ARRAY['nintendo gamecube']::text[]),
('Nintendo 64','Nintendo',4,6,ARRAY['n64']::text[]),
('Nintendo 64DD','Nintendo',4,7,ARRAY[]::text[]),
('Super Nintendo','Nintendo',4,8,ARRAY['snes','super nes','super famicom']::text[]),
('Satellaview','Nintendo',4,9,ARRAY[]::text[]),
('Sufami Turbo','Nintendo',4,10,ARRAY[]::text[]),
('NES','Nintendo',4,11,ARRAY['famicom','nintendo entertainment system']::text[]),
('Famicom Disk System','Nintendo',4,12,ARRAY[]::text[]),
('Nintendo 3DS','Nintendo',4,13,ARRAY['3ds']::text[]),
('Nintendo DSi','Nintendo',4,14,ARRAY['dsi']::text[]),
('Nintendo DS','Nintendo',4,15,ARRAY['ds']::text[]),
('Game Boy Advance','Nintendo',4,16,ARRAY['gba']::text[]),
('Game Boy Color','Nintendo',4,17,ARRAY['gbc']::text[]),
('Game Boy','Nintendo',4,18,ARRAY[]::text[]),
('Virtual Boy','Nintendo',4,19,ARRAY[]::text[]),
('Pokémon Mini','Nintendo',4,20,ARRAY['pokemon mini']::text[]),
('Dreamcast','Sega',5,1,ARRAY['sega dreamcast']::text[]),
('Sega Saturn','Sega',5,2,ARRAY['saturn']::text[]),
('Sega 32X','Sega',5,3,ARRAY['32x']::text[]),
('Sega CD','Sega',5,4,ARRAY['mega-cd','mega cd']::text[]),
('Sega Genesis','Sega',5,5,ARRAY['genesis','mega drive','sega mega drive']::text[]),
('Master System','Sega',5,6,ARRAY['sega master system']::text[]),
('SG-1000','Sega',5,7,ARRAY[]::text[]),
('Game Gear','Sega',5,8,ARRAY['sega game gear']::text[]),
('Sega Pico','Sega',5,9,ARRAY[]::text[]),
('Atari Jaguar CD','Atari',6,1,ARRAY[]::text[]),
('Atari Jaguar','Atari',6,2,ARRAY['jaguar']::text[]),
('Atari Lynx','Atari',6,3,ARRAY['lynx']::text[]),
('Atari 7800','Atari',6,4,ARRAY[]::text[]),
('Atari 5200','Atari',6,5,ARRAY[]::text[]),
('Atari 2600','Atari',6,6,ARRAY[]::text[]),
('iOS','Mobile',7,1,ARRAY['iphone','ipad']::text[]),
('Android','Mobile',7,2,ARRAY[]::text[]),
('Mobile','Mobile',7,3,ARRAY[]::text[]),
('TurboGrafx-16','More consoles',8,1,ARRAY['pc engine']::text[]),
('SuperGrafx','More consoles',8,2,ARRAY[]::text[]),
('TurboGrafx-CD','More consoles',8,3,ARRAY['pc engine cd']::text[]),
('PC-FX','More consoles',8,4,ARRAY[]::text[]),
('Neo Geo CD','More consoles',8,5,ARRAY[]::text[]),
('Neo Geo Pocket Color','More consoles',8,6,ARRAY[]::text[]),
('Neo Geo Pocket','More consoles',8,7,ARRAY[]::text[]),
('3DO','More consoles',8,8,ARRAY[]::text[]),
('Philips CD-i','More consoles',8,9,ARRAY['cd-i']::text[]),
('WonderSwan Color','More consoles',8,10,ARRAY[]::text[]),
('WonderSwan','More consoles',8,11,ARRAY[]::text[]),
('ColecoVision','More consoles',8,12,ARRAY[]::text[]),
('Intellivision','More consoles',8,13,ARRAY[]::text[]),
('Odyssey 2','More consoles',8,14,ARRAY[]::text[]),
('Vectrex','More consoles',8,15,ARRAY[]::text[]),
('Channel F','More consoles',8,16,ARRAY[]::text[]),
('Arcadia 2001','More consoles',8,17,ARRAY[]::text[]),
('Adventure Vision','More consoles',8,18,ARRAY[]::text[]),
('Super Cassette Vision','More consoles',8,19,ARRAY[]::text[]),
('Casio PV-1000','More consoles',8,20,ARRAY[]::text[]),
('Casio Loopy','More consoles',8,21,ARRAY[]::text[]),
('RCA Studio II','More consoles',8,22,ARRAY[]::text[]),
('Game.com','More consoles',8,23,ARRAY[]::text[]),
('Watara Supervision','More consoles',8,24,ARRAY[]::text[]),
('V.Smile','More consoles',8,25,ARRAY[]::text[]),
('Leapster','More consoles',8,26,ARRAY[]::text[]),
('Amiga CD32','More consoles',8,27,ARRAY[]::text[]);

ALTER TABLE public.games ADD COLUMN platforms text[] NOT NULL DEFAULT '{}', ADD COLUMN source text;
COMMENT ON COLUMN public.games.platforms IS 'Platform names from public.platforms that this game was released on.';
COMMENT ON COLUMN public.games.source IS 'Where the row came from when not from a list or Steam: libretro = libretro-database (CC BY-SA 4.0).';
CREATE INDEX games_platforms_idx ON public.games USING gin (platforms);
CREATE INDEX games_title_key_idx ON public.games (lower(btrim(title)));
CREATE INDEX games_title_lower_idx ON public.games (lower(title));

CREATE FUNCTION public.merge_platforms(_a text[], _b text[]) RETURNS text[]
LANGUAGE sql IMMUTABLE SET search_path TO '' AS $f$
  SELECT coalesce(array_agg(DISTINCT u ORDER BY u), '{}'::text[]) FROM unnest(coalesce(_a, '{}'::text[]) || coalesce(_b, '{}'::text[])) u WHERE u IS NOT NULL AND u <> '';
$f$;

-- Turns the free text writers type ("PC (Steam), PlayStation, Switch") into known platform names.
CREATE FUNCTION public.platform_names(_text text) RETURNS text[]
LANGUAGE sql STABLE SET search_path TO '' AS $f$
  SELECT coalesce(array_agg(DISTINCT p.name ORDER BY p.name), '{}'::text[])
  FROM regexp_split_to_table(coalesce(_text, ''), '\s*[,/;]\s*|\s+and\s+') t(tok)
  JOIN public.platforms p ON lower(btrim(t.tok)) = lower(p.name) OR lower(btrim(t.tok)) = ANY (p.aliases);
$f$;

CREATE TABLE public.classic_games_import_stage (
  key text PRIMARY KEY, title text NOT NULL, genre text NOT NULL, genres text[] NOT NULL, year integer, platforms text[] NOT NULL, summary text NOT NULL
);
ALTER TABLE public.classic_games_import_stage ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.classic_games_import_stage IS 'Import staging for libretro-database titles; no app access.';

-- Existing games: platforms from the lists they are on, else from their store.
WITH e AS (
  SELECT lower(btrim(x->>'title')) AS title,
         substring(x->>'store_url' from '^https://store\.steampowered\.com/app/(\d{1,9})')::int AS app,
         x->>'platforms' AS plat
  FROM public.articles a
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(a.entries)='array' THEN a.entries ELSE '[]'::jsonb END) x
  WHERE a.published
), t AS (
  SELECT g.id, string_agg(e.plat, ',') AS plats
  FROM public.games g JOIN e ON e.title = lower(g.title) OR (g.steam_app_id IS NOT NULL AND e.app = g.steam_app_id)
  GROUP BY g.id
)
UPDATE public.games g
SET platforms = public.merge_platforms(public.platform_names(t.plats), CASE WHEN g.steam_app_id IS NOT NULL THEN ARRAY['PC'] ELSE '{}'::text[] END)
FROM t WHERE t.id = g.id;
UPDATE public.games
SET platforms = CASE WHEN steam_app_id IS NOT NULL THEN ARRAY['PC']
                     WHEN store_url ~ '^https://[^/]*nintendo\.com/' THEN ARRAY['Nintendo Switch']
                     WHEN store_url ~ '^https://[^/]*playstation\.com/' THEN ARRAY['PlayStation 4 & 5']
                     WHEN store_url ~ '^https://[^/]*xbox\.com/' THEN ARRAY['Xbox One & Series X|S']
                     ELSE ARRAY['PC'] END
WHERE platforms = '{}';

CREATE OR REPLACE FUNCTION public.sync_list_games()
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with e as (
    select btrim(x->>'title') as title, coalesce(x->>'blurb','') as blurb,
           substring(x->>'store_url' from '^https://store\.steampowered\.com/app/(\d{1,9})')::int as app,
           case when x->>'store_url' ~ '^https://' and x->>'store_url' !~ '^https://store\.steampowered\.com/' then x->>'store_url' end as store,
           case when x->>'image_url' ~ '^https://' then x->>'image_url' end as image,
           a.category, x->>'platforms' as plat
    from articles a cross join lateral jsonb_array_elements(case when jsonb_typeof(a.entries)='array' then a.entries else '[]'::jsonb end) x
    where a.published and btrim(coalesce(x->>'title','')) <> ''
  ), g as (
    select (array_agg(title order by title))[1] as title, (array_agg(blurb order by title))[1] as blurb,
           max(app) as app, max(store) as store, max(image) as image, mode() within group (order by category) as genre,
           public.merge_platforms(public.platform_names(string_agg(plat, ',')), case when max(app) is not null then array['PC'] else '{}'::text[] end) as plats
    from e group by lower(title)
  ), upd as (
    -- A chosen image is kept for Steam games too: newer Steam pages have no image at the standard address.
    update games x set steam_app_id = coalesce(x.steam_app_id, g.app),
                       store_url = case when coalesce(x.steam_app_id, g.app) is null then coalesce(g.store, x.store_url) end,
                       image_url = coalesce(g.image, x.image_url),
                       platforms = public.merge_platforms(x.platforms, g.plats)
    from g where lower(x.title) = lower(g.title)
      and (x.steam_app_id is distinct from coalesce(x.steam_app_id, g.app)
        or x.store_url is distinct from case when coalesce(x.steam_app_id, g.app) is null then coalesce(g.store, x.store_url) end
        or x.image_url is distinct from coalesce(g.image, x.image_url)
        or not (x.platforms @> g.plats))
      and not exists (select 1 from games y where y.id <> x.id and g.app is not null and y.steam_app_id = g.app)
    returning 1
  ), n as (
    select g.*, coalesce(nullif(trim(both '-' from regexp_replace(lower(g.title),'[^a-z0-9]+','-','g')),''),'game') as base
    from g
    where not exists (select 1 from games x where lower(x.title)=lower(g.title) or (g.app is not null and x.steam_app_id=g.app))
  ), s as (
    select n.*, row_number() over (partition by base order by app nulls last, title) as rn,
           row_number() over (partition by app order by title) as app_rn from n
  )
  insert into games (slug, title, genre, summary, steam_app_id, store_url, image_url, platforms)
  select case when rn=1 and not exists (select 1 from games x where x.slug=s.base) then base
              else base||'-'||coalesce(app::text, substr(md5(title),1,6)) end,
         title, genre, blurb, app, case when app is null then store end, image, plats
  from s where app is null or app_rn = 1
  on conflict (slug) do nothing;
$function$;

CREATE OR REPLACE FUNCTION public.save_steam_library(_user uuid, _games jsonb, _wishlist integer[])
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE kept integer;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.steam_links WHERE user_id = _user) THEN RETURN 0; END IF;
  -- New Steam titles remain available to this reader's lists, but wait for a writer before public discovery.
  PERFORM pg_advisory_xact_lock(hashtextextended('gameode-directory-addition',0));
  -- A Steam game that shares its exact title with a classic already in the directory joins that game's page.
  UPDATE public.games x
  SET steam_app_id = d.app, store_url = 'https://store.steampowered.com/app/' || d.app || '/', platforms = public.merge_platforms(x.platforms, ARRAY['PC'])
  FROM (
    SELECT DISTINCT ON (lower(c.title)) c.app, c.title
    FROM (
      SELECT (g->>'a')::integer AS app, left(btrim(regexp_replace(coalesce(g->>'n',''),'[[:cntrl:]]','','g')),120) AS title
      FROM jsonb_array_elements(coalesce(_games, '[]'::jsonb)) g
    ) c
    WHERE c.app > 0 AND c.title <> '' AND NOT EXISTS (SELECT 1 FROM public.games z WHERE z.steam_app_id = c.app)
    ORDER BY lower(c.title), c.app
  ) d
  WHERE x.source = 'libretro' AND x.steam_app_id IS NULL AND x.active AND lower(btrim(x.title)) = lower(d.title);

  INSERT INTO public.games (slug, title, genre, summary, steam_app_id, store_url, directory_approved_at, platforms)
  SELECT CASE WHEN n.dup = 1 AND NOT EXISTS (SELECT 1 FROM public.games s WHERE s.slug = n.base) THEN n.base ELSE n.base || '-' || n.app END,
         n.title, 'PC', '', n.app, 'https://store.steampowered.com/app/' || n.app || '/', NULL, ARRAY['PC']
  FROM (
    SELECT t.app, t.title, t.base, row_number() OVER (PARTITION BY t.base ORDER BY t.app) AS dup
    FROM (
      SELECT DISTINCT ON (lower(d.title)) d.app, d.title,
        coalesce(nullif(trim(both '-' from left(regexp_replace(lower(d.title),'[^a-z0-9]+','-','g'),80)),''),'game') AS base
      FROM (
        SELECT DISTINCT ON (c.app) c.app, c.title
        FROM (
          SELECT (g->>'a')::integer AS app, left(btrim(regexp_replace(coalesce(g->>'n',''),'[[:cntrl:]]','','g')),120) AS title
          FROM jsonb_array_elements(coalesce(_games, '[]'::jsonb)) g
        ) c
        WHERE c.app > 0 AND c.title <> ''
        ORDER BY c.app
      ) d
      WHERE NOT EXISTS (SELECT 1 FROM public.games x WHERE x.steam_app_id = d.app)
        AND NOT EXISTS (SELECT 1 FROM public.games y WHERE lower(btrim(y.title)) = lower(d.title))
      ORDER BY lower(d.title), d.app
    ) t
  ) n
  ON CONFLICT (slug) DO NOTHING;

  DELETE FROM public.steam_games WHERE user_id = _user;
  INSERT INTO public.steam_games (user_id, app_id, owned, wishlisted, playtime_minutes)
  SELECT _user, c.app, bool_or(c.owned), bool_or(c.wish), max(c.play)
  FROM (
    SELECT (g->>'a')::integer AS app, true AS owned, false AS wish, greatest(0, coalesce((g->>'m')::integer, 0)) AS play
    FROM jsonb_array_elements(coalesce(_games, '[]'::jsonb)) g
    UNION ALL
    SELECT w, false, true, 0 FROM unnest(coalesce(_wishlist, '{}'::integer[])) w
  ) c
  WHERE c.app > 0 AND EXISTS (SELECT 1 FROM public.games x WHERE x.active AND x.steam_app_id = c.app)
  GROUP BY c.app;
  GET DIAGNOSTICS kept = ROW_COUNT;
  RETURN kept;
END $function$;

CREATE OR REPLACE FUNCTION public.add_directory_game(_game jsonb, _lists jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  actor uuid := auth.uid(); g public.games%rowtype; a public.articles%rowtype;
  item jsonb; app int; base text; added int := 0; skipped int := 0;
  game_title text := btrim(coalesce(_game->>'title',''));
  game_summary text := btrim(coalesce(_game->>'summary',''));
  game_genre text := btrim(split_part(coalesce(_game->>'genre',''), ',', 1)); game_labels text[] := array(select min(btrim(v)) from unnest(string_to_array(coalesce(_game->>'genre',''), ',')) v where length(btrim(v)) between 1 and 50 group by lower(btrim(v)));
  game_store text := btrim(coalesce(_game->>'store_url',''));
  game_image text := btrim(coalesce(_game->>'image_url',''));
  game_platforms text := btrim(coalesce(_game->>'platforms',''));
BEGIN
  IF actor IS NULL OR NOT coalesce(public.has_role(actor,'writer'),false) THEN RAISE EXCEPTION 'Writing access is required.'; END IF;
  IF length(game_title) NOT BETWEEN 1 AND 120 OR length(game_summary) NOT BETWEEN 1 AND 600 OR length(game_genre) NOT BETWEEN 1 AND 80 OR length(game_platforms) NOT BETWEEN 1 AND 120 THEN RAISE EXCEPTION 'Enter a game title, genre, platforms, and a short description.'; END IF;
  IF length(game_store)>500 OR game_store !~ '^https://[^[:space:]]+$' OR length(game_image)>1000 OR (game_image<>'' AND game_image !~ '^https://[^[:space:]]+$') THEN RAISE EXCEPTION 'Use secure https links for the store and artwork.'; END IF;
  IF jsonb_typeof(_lists) IS DISTINCT FROM 'array' OR jsonb_array_length(_lists)>30 THEN RAISE EXCEPTION 'Confirm up to 30 lists at a time.'; END IF;
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(_lists) x GROUP BY x->>'id' HAVING count(*)>1) THEN RAISE EXCEPTION 'Choose each list only once.'; END IF;
  app := substring(game_store from '^https://store\.steampowered\.com/app/(\d{1,9})(?:[/?#]|$)')::int;
  IF app IS NULL AND cardinality(game_labels)<3 THEN RAISE EXCEPTION 'Enter at least three verified genres or gameplay styles.'; END IF; IF app IS NOT NULL AND app<=0 THEN RAISE EXCEPTION 'Use a valid Steam store page.'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('gameode-directory-addition',0));
  SELECT * INTO g FROM public.games WHERE lower(btrim(title))=lower(game_title) OR (app IS NOT NULL AND steam_app_id=app) ORDER BY id LIMIT 1 FOR UPDATE;
  IF FOUND THEN
    IF NOT g.active THEN RAISE EXCEPTION 'This game is already in the directory, but it is inactive. Ask a team manager to review it.'; END IF;
    RAISE EXCEPTION '% is already in the game directory. Open the existing game instead of adding it again.', g.title;
  ELSE
    base := trim(both '-' from left(regexp_replace(lower(game_title),'[^a-z0-9]+','-','g'),80));
    IF base='' THEN base := 'game'; END IF;
    IF EXISTS (SELECT 1 FROM public.games WHERE slug=base) THEN base := base || '-' || substr(gen_random_uuid()::text,1,8); END IF;
    INSERT INTO public.games(slug,title,genre,summary,steam_app_id,store_url,image_url,genres,genres_source,genres_checked_at,platforms)
      VALUES(base,game_title,game_genre,game_summary,app,game_store,nullif(game_image,''),game_labels,case when app is null then 'Editor verified' end,case when app is null then now() end,public.merge_platforms(public.platform_names(game_platforms),case when app is not null then array['PC'] else '{}'::text[] end)) RETURNING * INTO g;
  END IF;
  FOR item IN SELECT value FROM jsonb_array_elements(_lists) ORDER BY value->>'id' LOOP
    SELECT * INTO a FROM public.articles WHERE id=(item->>'id')::uuid FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'A selected list no longer exists. Review the choices again.'; END IF;
    IF a.published AND NOT coalesce(public.has_role(actor,'publisher'),false) THEN RAISE EXCEPTION 'Publishing access is required to add games to live lists.'; END IF;
    IF a.updated_at IS DISTINCT FROM (item->>'updated_at')::timestamptz THEN RAISE EXCEPTION 'A selected list changed. Review the choices again before confirming.'; END IF;
    IF EXISTS (SELECT 1 FROM jsonb_array_elements(a.entries) e WHERE lower(btrim(e->>'title'))=lower(btrim(g.title)) OR
      (g.steam_app_id IS NOT NULL AND substring(e->>'store_url' from '^https://store\.steampowered\.com/app/(\d{1,9})(?:[/?#]|$)')=g.steam_app_id::text)) THEN
      skipped := skipped + 1;
    ELSE
      UPDATE public.articles SET entries=entries || jsonb_build_array(jsonb_build_object('title',g.title,'platforms',game_platforms,'blurb',game_summary,
        'store_url',CASE WHEN g.steam_app_id IS NOT NULL THEN 'https://store.steampowered.com/app/' || g.steam_app_id || '/' ELSE coalesce(g.store_url,game_store) END,
        'image_url',coalesce(g.image_url,game_image))), updated_at=clock_timestamp() WHERE id=a.id;
      added := added+1;
    END IF;
  END LOOP;
  PERFORM public.record_team_activity('directory_game_added',g.title,added::text || ' confirmed lists');
  RETURN jsonb_build_object('id',g.id,'slug',g.slug,'title',g.title,'added',added,'skipped',skipped);
END $function$;

CREATE OR REPLACE FUNCTION public.save_steam_artwork(_rows jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare changed integer;
begin
  with incoming as (
    select (r->>'a')::integer as app_id, nullif(r->>'w', '') as wide, nullif(r->>'t', '') as tall,
      case when jsonb_typeof(r->'y') = 'number' and (r->>'y')::numeric between 1970 and 2100 then (r->>'y')::numeric::integer end as year
    from jsonb_array_elements(coalesce(_rows, '[]'::jsonb)) r
    where jsonb_typeof(r->'a') = 'number'
  ), safe as (
    select app_id,
      case when wide like 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/' || app_id || '/%' and length(wide) <= 400 then wide end as wide,
      case when tall like 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/' || app_id || '/%' and length(tall) <= 400 then tall end as tall,
      year
    from incoming
  )
  update public.games g
  set image_url = coalesce(g.image_url, s.wide),
      cover_url = coalesce(g.cover_url, s.tall),
      release_year = coalesce(g.release_year, s.year),
      art_checked_at = now()
  from safe s
  where g.steam_app_id = s.app_id;
  get diagnostics changed = row_count;
  return changed;
end $function$;

CREATE OR REPLACE FUNCTION public.image_check_sources(_limit integer, _offset integer)
 RETURNS TABLE(source text, page_slug text, page_title text, game_title text, store_url text, image_url text, steam_app_id bigint, place bigint)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  select s.source, s.page_slug, s.page_title, s.game_title, s.store_url, s.image_url, s.steam_app_id, s.place
  from (
    select 'list'::text as source, a.slug as page_slug, a.title as page_title,
      coalesce(e.value->>'title', '') as game_title,
      e.value->>'store_url' as store_url, e.value->>'image_url' as image_url,
      null::bigint as steam_app_id, e.n as place
    from public.articles a
    cross join lateral jsonb_array_elements(case when jsonb_typeof(a.entries) = 'array' then a.entries else '[]'::jsonb end) with ordinality as e(value, n)
    where a.published
    union all
    select 'game'::text, g.slug, g.title, g.title, g.store_url, g.image_url, g.steam_app_id::bigint, 0::bigint
    from public.games g
    where g.steam_app_id is not null or g.image_url is not null
  ) s
  order by s.source, s.page_slug, s.place
  limit least(greatest(_limit, 1), 1000) offset greatest(_offset, 0);
$function$;


-- The directory with platform sections: filters run before list counts and reader scores are worked out.
CREATE FUNCTION public.games_catalog(_genres text[] DEFAULT '{}'::text[], _match_all boolean DEFAULT false, _family text DEFAULT NULL, _platform text DEFAULT NULL, _q text DEFAULT NULL)
RETURNS TABLE(id uuid, slug text, title text, genre text, release_year integer, summary text, active boolean, steam_app_id integer, store_url text, image_url text, cover_url text, list_count integer, reader_score numeric, reader_votes integer, genres text[], platforms text[])
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
  with term as (
    select replace(replace(replace(btrim(coalesce(_q, '')), '\', '\\'), '%', '\%'), '_', '\_') as t
  ), fam as (
    select coalesce(array_agg(p.name), '{}'::text[]) as names from public.platforms p where p.family = _family
  ), g as materialized (
    select x.* from public.games x cross join term cross join fam
    where x.active and x.directory_approved_at is not null and coalesce(x.steam_app_id, 0) not in (341190, 2828500)
      and (nullif(btrim(coalesce(_platform, '')), '') is null or x.platforms @> array[_platform])
      and (nullif(btrim(coalesce(_family, '')), '') is null or x.platforms && fam.names)
      and (term.t = '' or x.title ilike '%' || term.t || '%')
      and (not exists (select 1 from unnest(coalesce(_genres, '{}'::text[])) w where btrim(w) <> '')
           or x.id in (select b.id from public.games_by_genres(_genres, _match_all) b))
  ), e as (
    select a.id as article_id, x->>'title' as entry_title, lower(btrim(x->>'title')) as entry_key,
           substring(x->>'store_url' from '^https://store\.steampowered\.com/app/(\d{1,9})') as app
    from public.articles a
    cross join lateral jsonb_array_elements(case when jsonb_typeof(a.entries)='array' then a.entries else '[]'::jsonb end) x
    where a.published
  ), m as (
    select g.id as game_id, e.article_id, e.entry_title from g join e on e.entry_key = lower(g.title)
    union
    select g.id, e.article_id, e.entry_title from g join e on e.app = g.steam_app_id::text where g.steam_app_id is not null
  ), r as (
    select ar.article_id, ar.entry_title, sum(ar.rating)::numeric as total, count(*) as votes
    from public.article_ratings ar group by ar.article_id, ar.entry_title
  ), s as (
    select m.game_id, count(distinct m.article_id)::integer as list_count,
           coalesce(sum(r.votes), 0)::integer as votes, coalesce(sum(r.total), 0) as total
    from m left join r on r.article_id = m.article_id and r.entry_title = m.entry_title
    group by m.game_id
  )
  select g.id, g.slug, g.title, g.genre, g.release_year, g.summary, g.active, g.steam_app_id, g.store_url, g.image_url, g.cover_url,
         coalesce(s.list_count, 0),
         case when s.votes > 0 then round(s.total / s.votes, 1) end,
         coalesce(s.votes, 0), g.genres, g.platforms
  from g left join s on s.game_id = g.id;
$f$;
REVOKE ALL ON FUNCTION public.games_catalog(text[], boolean, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.games_catalog(text[], boolean, text, text, text) TO anon, authenticated, service_role;

-- Section sizes for the directory: one row per platform family (platform is null) and one per platform.
CREATE FUNCTION public.game_platforms()
RETURNS TABLE(family text, family_position integer, platform text, platform_position integer, games integer)
LANGUAGE sql STABLE SET search_path TO 'public' AS $f$
  select p.family, min(p.family_position)::integer, p.name, min(p.position)::integer, count(distinct g.id)::integer
  from public.games g
  cross join lateral unnest(g.platforms) u(name)
  join public.platforms p on p.name = u.name
  where g.active and g.directory_approved_at is not null and coalesce(g.steam_app_id, 0) not in (341190, 2828500)
  group by grouping sets ((p.family), (p.family, p.name));
$f$;
REVOKE ALL ON FUNCTION public.game_platforms() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.game_platforms() TO anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.merge_platforms(text[], text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.merge_platforms(text[], text[]) TO anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.platform_names(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.platform_names(text) TO anon, authenticated, service_role;
