REVOKE ALL ON public.profile_settings FROM anon, public;
REVOKE DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.profile_settings FROM authenticated;