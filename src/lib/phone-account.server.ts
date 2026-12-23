import { apiError } from "@/lib/api-route";

/**
 * Deletes the signed-in person's own account from the phone app. Editorial team accounts are refused:
 * their lists and permissions belong to the team, so a team manager removes those first.
 */
export async function deleteOwnAccount(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const roles = await supabaseAdmin.from("user_roles").select("id").eq("user_id", userId).limit(1);
  const authored = await supabaseAdmin.from("articles").select("id").eq("author_id", userId).limit(1);
  if (roles.error || authored.error) throw new Error("Could not check the account before deleting it");
  if (roles.data?.length || authored.data?.length) throw apiError(409, "Editorial team accounts are removed by a team manager.");
  // Private profile pictures do not go with the account, so the person's own picture is removed first.
  const picture = await supabaseAdmin.storage.from("profile-pictures").remove([`${userId}/avatar`]);
  if (picture.error) throw new Error("Profile picture could not be removed");
  const gone = await supabaseAdmin.auth.admin.deleteUser(userId);
  if (gone.error) throw new Error("Account could not be deleted");
}
