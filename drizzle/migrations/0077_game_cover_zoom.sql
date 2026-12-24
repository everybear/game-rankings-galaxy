ALTER TABLE public.games ADD COLUMN cover_zoom numeric(3,2) CHECK (cover_zoom >= 1 AND cover_zoom <= 3);
COMMENT ON COLUMN public.games.cover_zoom IS 'How far a wide picture is zoomed toward its center inside tall browse cards (1 = whole picture). Set by the team per game after checking no text is cut. NULL shows the whole picture.';

UPDATE public.games g SET cover_zoom = v.zoom
FROM (VALUES
  ('a90566fd-c37e-4128-90ea-835576d1c27e'::uuid, 1.8),
  ('d89421ab-3ce2-4480-ad37-07da668554a1'::uuid, 1.7),
  ('8f13b58e-c3b9-4f72-a50d-cb5268f0fc24'::uuid, 1.3),
  ('e8ef1068-1daf-47a0-9f36-eae9194449b3'::uuid, 1.5),
  ('be01c0a9-a9c7-4775-9be1-9495191e7a79'::uuid, 1.25),
  ('85651312-cd44-4802-a1d0-b84c5f30c2aa'::uuid, 2.0),
  ('bc964bf8-c7f0-4dd3-bffd-4fcaad945800'::uuid, 1.6),
  ('57d789f0-c2cf-42b5-b3fc-864ea36267e5'::uuid, 2.2),
  ('f6ddcfdd-7db7-44cb-b27e-27c3c3bf0e4c'::uuid, 1.8),
  ('996f563b-0667-4d01-aef7-c0c676b94ef7'::uuid, 1.6),
  ('65035f37-a8c8-4310-b30b-e5faacba7462'::uuid, 1.8),
  ('cf3a5aa2-f6a8-4623-b87e-b40da847d21d'::uuid, 1.6),
  ('5532e5dc-f53f-440e-9e27-16daf75577e8'::uuid, 1.8),
  ('21c1f484-4f9f-4d42-aad5-a0909cb81258'::uuid, 1.6),
  ('a74152d5-ad77-4884-a2d0-2406e9d6021e'::uuid, 1.2),
  ('e080119f-3e68-4026-96f2-12b0d1c32bf9'::uuid, 2.0),
  ('cad8dbda-fcb0-416f-964b-295e7850f251'::uuid, 1.6),
  ('43741f0c-b30e-4986-be45-9545f908cec3'::uuid, 1.4)
) AS v(id, zoom)
WHERE g.id = v.id;