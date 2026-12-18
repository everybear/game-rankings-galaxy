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

export type TeamActivityEntry = {
  id: string;
  actor_name: string;
  action: string;
  subject: string;
  details: string;
  created_at: string;
};

export const teamActivityQuery = () =>
  queryOptions({
    queryKey: ["team", "activity"],
    queryFn: async (): Promise<TeamActivityEntry[]> => {
      const { data, error } = await supabase
        .from("team_activity")
        .select("id, actor_name, action, subject, details, created_at")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(50);
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });

function permissionLabel(role: string): string {
  if (role === "publisher") return "publishing access";
  if (role === "team_manager") return "team management access";
  if (role === "writer") return "writing access";
  return "team access";
}

/** Turns the private audit event into a clear dashboard sentence. */
export function formatTeamActivity(entry: Pick<TeamActivityEntry, "actor_name" | "action" | "subject" | "details">): string {
  const actor = entry.actor_name || "A teammate";
  const subject = entry.subject || "Untitled list";
  const details = entry.details ? ` (${entry.details})` : "";
  switch (entry.action) {
    case "list_created": return `${actor} created draft “${subject}”`;
    case "list_updated": return `${actor} updated “${subject}”`;
    case "list_published": return `${actor} published “${subject}”`;
    case "list_unpublished": return `${actor} moved “${subject}” back to drafts`;
    case "list_deleted": return `${actor} deleted “${subject}”`;
    case "permission_granted": return `${actor} gave ${subject} ${permissionLabel(entry.details)}`;
    case "permission_revoked": return `${actor} removed ${permissionLabel(entry.details)} from ${subject}`;
    case "member_added": return `${actor} added ${subject} to the team${details}`;
    case "member_access_updated": return `${actor} updated ${subject}’s team access`;
    case "member_invited": return `${actor} invited ${subject}${details}`;
    case "member_joined": return `${subject} joined the team`;
    case "member_removed": return `${actor} removed ${subject} from the team`;
    case "invite_removed": return `${actor} removed the invitation for ${subject}`;
    default: return `${actor} recorded team activity${entry.subject ? `: ${subject}` : ""}`;
  }
}
