import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { PROFILE_PICTURE_BUCKET } from "./profile-picture";

const avatarPath = (userId: string) => `${userId}/avatar`;

/** A public username is the only lookup visitors can make; private storage is never listed or addressed directly. */
export async function publicProfilePicture(username: string): Promise<{ url: string | null }> {
  const profile = await supabaseAdmin.from("community_members").select("user_id, avatar_path").eq("username", username).maybeSingle();
  if (profile.error || !profile.data?.avatar_path || profile.data.avatar_path !== avatarPath(profile.data.user_id)) return { url: null };
  const signed = await supabaseAdmin.storage.from(PROFILE_PICTURE_BUCKET).createSignedUrl(profile.data.avatar_path, 300);
  return { url: signed.error ? null : signed.data.signedUrl };
}

/** Called only after this reader uploaded to their own storage folder, or when they remove the picture. */
export async function saveProfilePicture(userId: string, enabled: boolean): Promise<{ ok: true }> {
  const path = avatarPath(userId);
  if (enabled) {
    const files = await supabaseAdmin.storage.from(PROFILE_PICTURE_BUCKET).list(userId, { limit: 100 });
    if (files.error || !files.data.some((file) => file.name === "avatar")) throw new Error("Upload your picture first, then try again.");
  } else {
    const removed = await supabaseAdmin.storage.from(PROFILE_PICTURE_BUCKET).remove([path]);
    if (removed.error) throw new Error("Your picture could not be removed. Please try again.");
  }
  const saved = await supabaseAdmin.from("community_members").update({ avatar_path: enabled ? path : null }).eq("user_id", userId);
  if (saved.error) throw new Error("Your profile picture could not be saved. Please try again.");
  return { ok: true };
}
