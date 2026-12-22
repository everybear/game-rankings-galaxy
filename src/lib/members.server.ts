import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { deleteMemberSchema } from "./members";

export async function deleteMemberAccount(caller: SupabaseClient<Database>, callerId: string, input: unknown) {
  const data = deleteMemberSchema.parse(input);
  const permission = await caller.rpc("has_role", { _user_id: callerId, _role: "team_manager" });
  if (permission.error || permission.data !== true) throw new Error("Only team managers can delete member accounts.");
  if (data.memberId === callerId) throw new Error("You cannot delete your own account here.");

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const roles = await supabaseAdmin.from("user_roles").select("id").eq("user_id", data.memberId).limit(1);
  if (roles.error) throw new Error("Could not check this member's team access. Try again.");
  if (roles.data?.length) throw new Error("Editorial team accounts cannot be deleted here. Remove their team access first.");
  const authored = await supabaseAdmin.from("articles").select("id").eq("author_id", data.memberId).limit(1);
  if (authored.error) throw new Error("Could not check this member's articles. Try again.");
  if (authored.data?.length) throw new Error("This account has editorial articles and cannot be deleted here.");
  const account = await supabaseAdmin.auth.admin.getUserById(data.memberId);
  if (account.error || !account.data.user) throw new Error("This account could not be found. Refresh members and try again.");
  if (account.data.user.email?.toLowerCase() !== data.confirmationEmail.toLowerCase()) {
    throw new Error("Type the member's exact email address to confirm deletion.");
  }
  // Private profile pictures do not cascade with the account, so remove the member's own object first.
  const picture = await supabaseAdmin.storage.from("profile-pictures").remove([`${data.memberId}/avatar`]);
  if (picture.error) throw new Error("The member's profile picture could not be removed. Please try again.");
  // Auth's supported deletion API removes the account and its cascading personal data together.
  // Ratings and suggestions keep their existing SET NULL retention behavior.
  const result = await supabaseAdmin.auth.admin.deleteUser(data.memberId);
  if (result.error) throw new Error("The account could not be deleted. Please try again.");
  return { ok: true as const };
}