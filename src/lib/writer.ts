import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const myAccessQuery = (userId: string) =>
  queryOptions({
    queryKey: ["me", userId],
    queryFn: async () => {
      const [{ data: roles }, { data: profile }] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", userId),
        supabase.from("profiles").select("display_name").eq("id", userId).maybeSingle(),
      ]);
      return { isWriter: (roles ?? []).some((r) => r.role === "writer"), displayName: profile?.display_name ?? "" };
    },
  });

export const invitesQuery = () =>
  queryOptions({
    queryKey: ["invites"],
    queryFn: async () => {
      const { data, error } = await supabase.from("team_invites").select("email").order("created_at");
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });
