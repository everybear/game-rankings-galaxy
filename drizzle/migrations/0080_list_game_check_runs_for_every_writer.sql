ALTER FUNCTION public.check_list_games() SECURITY DEFINER;
REVOKE EXECUTE ON FUNCTION public.check_list_games() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.stamp_report_created_at() FROM public, anon, authenticated;