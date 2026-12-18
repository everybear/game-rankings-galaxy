import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type TeamPermissions = { isWriter: boolean; canPublish: boolean; canManageTeam: boolean };

/** Team permissions are separate: writing drafts, publishing, and managing the team. */
export function permissionsFromRoles(roles: readonly string[]): TeamPermissions {
  const isWriter = roles.includes("writer");
  return {
    isWriter,
    canPublish: isWriter && roles.includes("publisher"),
    canManageTeam: isWriter && roles.includes("team_manager"),
  };
}

/** Writers work on drafts; only publishers may change a list that is already published. */
export function canChangeList(p: TeamPermissions, published: boolean): boolean {
  return p.isWriter && (!published || p.canPublish);
}

export const myAccessQuery = (userId: string) =>
  queryOptions({
    queryKey: ["me", userId],
    queryFn: async () => {
      const [{ data: roles }, { data: profile }] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", userId),
        supabase.from("profiles").select("display_name").eq("id", userId).maybeSingle(),
      ]);
      return { ...permissionsFromRoles((roles ?? []).map((r) => r.role)), displayName: profile?.display_name ?? "" };
    },
  });

export const teamQuery = () =>
  queryOptions({
    queryKey: ["team", "members"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("team_members");
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });

export const invitesQuery = () =>
  queryOptions({
    queryKey: ["team", "invites"],
    queryFn: async () => {
      const { data, error } = await supabase.from("team_invites").select("email, can_publish, can_manage_team").order("created_at");
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });
