DROP POLICY "Read own or visible achievements" ON public.achievements;
CREATE POLICY "Read own or visible achievements" ON public.achievements FOR SELECT TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR (
    key NOT LIKE 'santa\_%'
    AND user_id IN (SELECT m.user_id FROM public.community_members m)
    AND NOT private.blocked_with(user_id)
  )
);

DROP POLICY "Visitors read achievements of public profiles" ON public.achievements;
CREATE POLICY "Visitors read achievements of public profiles" ON public.achievements FOR SELECT TO anon
USING (
  key NOT LIKE 'santa\_%'
  AND user_id IN (SELECT m.user_id FROM public.community_members m WHERE m.username <> '')
);