ALTER TABLE public.profiles
  ADD COLUMN dashboard_accent text NOT NULL DEFAULT 'green'
  CONSTRAINT profiles_dashboard_accent_check CHECK (dashboard_accent IN ('green','pink','yellow','lilac','blue'));
GRANT UPDATE (dashboard_accent) ON public.profiles TO authenticated;