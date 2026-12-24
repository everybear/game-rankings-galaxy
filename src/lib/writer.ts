import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { ImageUse } from "./image-check-rules";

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
      // The dashboard color is a private preference, kept apart from the profile other people can read.
      const [{ data: roles }, { data: profile }, { data: settings }] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", userId),
        supabase.from("profiles").select("display_name").eq("id", userId).maybeSingle(),
        supabase.from("profile_settings").select("dashboard_accent").eq("user_id", userId).maybeSingle(),
      ]);
      return { ...permissionsFromRoles((roles ?? []).map((r) => r.role)), displayName: profile?.display_name ?? "", dashboardAccent: settings?.dashboard_accent ?? "green" };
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

export type ReaderSuggestion = {
  id: string;
  title: string;
  platforms: string;
  reason: string;
  store_url: string;
  suggested_by: string;
  status: string;
  reviewer_name: string;
  reviewed_at: string | null;
  created_at: string;
  list: { title: string; slug: string } | null;
  /** The directory game the suggestion names; null when approving it has to create one. */
  game: { id: string; title: string; slug: string; steam_app_id: number | null; store_url: string | null; image_url: string | null; platforms: string[]; summary: string } | null;
};

/** Reader suggestions for the team: everything still waiting, plus the latest decisions. */
export const suggestionsQuery = () =>
  queryOptions({
    queryKey: ["team", "suggestions"],
    queryFn: async (): Promise<ReaderSuggestion[]> => {
      const columns = "id, title, platforms, reason, store_url, suggested_by, status, reviewer_name, reviewed_at, created_at, list:articles(title, slug), game:games(id, title, slug, steam_app_id, store_url, image_url, platforms, summary)";
      // Declined suggestions are read on their own so one stays restorable after newer approvals push it out of the latest ten.
      const [waiting, approved, declined] = await Promise.all([
        supabase.from("game_suggestions").select(columns).eq("status", "pending").order("created_at").order("id").limit(200),
        supabase.from("game_suggestions").select(columns).eq("status", "approved").order("reviewed_at", { ascending: false }).order("id").limit(10),
        supabase.from("game_suggestions").select(columns).eq("status", "rejected").order("reviewed_at", { ascending: false }).order("id").limit(50),
      ]);
      const error = waiting.error ?? approved.error ?? declined.error;
      if (error) throw new Error(error.message);
      const reviewed = [...(approved.data ?? []), ...(declined.data ?? [])].sort((x, y) => (y.reviewed_at ?? "").localeCompare(x.reviewed_at ?? ""));
      return [...(waiting.data ?? []), ...reviewed];
    },
  });

export type TeamPrivacyRequest = {
  id: string;
  kind: string;
  message: string;
  reply_to: string;
  has_device: boolean;
  rating_count: number;
  suggestion_count: number;
  status: string;
  resolver_name: string;
  resolved_at: string | null;
  erased_at: string | null;
  created_at: string;
};

/** Privacy requests from readers, for team managers only: everything open, plus the latest handled ones. */
export const privacyRequestsQuery = () =>
  queryOptions({
    queryKey: ["team", "privacy"],
    queryFn: async (): Promise<TeamPrivacyRequest[]> => {
      const { data, error } = await supabase.rpc("privacy_requests_for_team");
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
    case "directory_game_approved": return `${actor} approved “${subject}” for Discover games`;
    case "suggestion_approved": return `${actor} approved the reader suggestion “${subject}”${entry.details ? ` for “${entry.details}”` : ""}`;
    case "suggestion_rejected": return `${actor} declined the reader suggestion “${subject}”${entry.details ? ` for “${entry.details}”` : ""}`;
    case "suggestion_restored": return `${actor} put the declined reader suggestion “${subject}” back in the queue${entry.details ? ` for “${entry.details}”` : ""}`;
    case "privacy_request_resolved": return `${actor} marked a privacy request (${subject}) as handled`;
    case "privacy_request_reopened": return `${actor} reopened a privacy request (${subject})`;
    case "privacy_request_deleted": return `${actor} removed a privacy request (${subject})`;
    case "privacy_data_erased": return `${actor} deleted a reader's data on request (${subject})`;
    case "invite_link_created": return `${actor} created a private writer invite link (${subject})`;
    case "invite_removed": return `${actor} removed the invitation for ${subject}`;
    default: return `${actor} recorded team activity${entry.subject ? `: ${subject}` : ""}`;
  }
}

export type BrokenImage = { url: string; result: string; http_status: number | null; failing_since: string | null; uses: ImageUse[] };

/** The broken-image report for the writing team: flagged images (longest-broken first) and how far the check has got. */
export const imageHealthQuery = () =>
  queryOptions({
    queryKey: ["team", "images"],
    queryFn: async () => {
      const count = () => supabase.from("image_checks").select("url", { count: "exact", head: true });
      const [problems, flagged, total, waiting, latest] = await Promise.all([
        supabase.from("image_checks").select("url, result, http_status, failing_since, uses").eq("flagged", true).order("failing_since").order("url").limit(100),
        count().eq("flagged", true),
        count(),
        count().is("checked_at", null),
        supabase.from("image_checks").select("checked_at").not("checked_at", "is", null).order("checked_at", { ascending: false }).limit(1),
      ]);
      const error = problems.error ?? flagged.error ?? total.error ?? waiting.error ?? latest.error;
      if (error) throw new Error(error.message);
      return {
        problems: (problems.data ?? []).map((p): BrokenImage => ({ ...p, uses: Array.isArray(p.uses) ? (p.uses as unknown as ImageUse[]) : [] })),
        flagged: flagged.count ?? 0,
        total: total.count ?? 0,
        waiting: waiting.count ?? 0,
        lastChecked: latest.data?.[0]?.checked_at ?? null,
      };
    },
  });
