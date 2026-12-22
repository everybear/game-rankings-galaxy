ALTER TABLE public.community_members
  ADD COLUMN avatar_path text;

ALTER TABLE public.community_members
  ADD CONSTRAINT community_members_own_avatar_path
  CHECK (avatar_path IS NULL OR avatar_path = user_id::text || '/avatar');

COMMENT ON COLUMN public.community_members.avatar_path IS 'Private profile-pictures storage object, always <member uuid>/avatar.';

CREATE POLICY "Read own profile picture" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'profile-pictures' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);

CREATE POLICY "Upload own profile picture" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'profile-pictures' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);

CREATE POLICY "Replace own profile picture" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'profile-pictures' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text)
  WITH CHECK (bucket_id = 'profile-pictures' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);

CREATE POLICY "Remove own profile picture" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'profile-pictures' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);