-- Platforms on a game are kept in the platform list's own order (PC first, then PlayStation, Xbox, Nintendo and so on), not alphabetically.
CREATE OR REPLACE FUNCTION public.merge_platforms(_a text[], _b text[]) RETURNS text[]
LANGUAGE sql STABLE SET search_path TO '' AS $f$
  SELECT coalesce(array_agg(d.u ORDER BY p.family_position NULLS LAST, p.position NULLS LAST, d.u), '{}'::text[])
  FROM (SELECT DISTINCT u FROM unnest(coalesce(_a, '{}'::text[]) || coalesce(_b, '{}'::text[])) u WHERE u IS NOT NULL AND u <> '') d
  LEFT JOIN public.platforms p ON p.name = d.u;
$f$;
UPDATE public.games SET platforms = public.merge_platforms(platforms, '{}'::text[]) WHERE source IS NULL AND cardinality(platforms) > 1;