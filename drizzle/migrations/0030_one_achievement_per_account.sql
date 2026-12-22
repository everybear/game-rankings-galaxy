DELETE FROM public.achievements a
USING public.achievements b
WHERE a.user_id = b.user_id AND a.key = b.key
  AND (a.created_at, a.id) > (b.created_at, b.id);

CREATE UNIQUE INDEX achievements_user_key_unique ON public.achievements (user_id, key);