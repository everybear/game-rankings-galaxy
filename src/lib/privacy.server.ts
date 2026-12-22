import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { requesterHash } from "./requester.server";
import { DAILY_PRIVACY_REQUESTS, type PrivacyRequestInput, type PrivacyRequestResult } from "./privacy-rules";

export async function savePrivacyRequest(input: PrivacyRequestInput): Promise<PrivacyRequestResult> {
  // Automated form fillers complete the hidden field; pretend it worked and store nothing.
  if (input.website) return { ok: true };

  const sender = await requesterHash();
  // Only the sender's own earlier requests are counted; nothing about the team's queue decides the answer.
  if (sender) {
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const today = await supabaseAdmin.from("privacy_requests").select("id", { count: "exact", head: true }).gte("created_at", dayAgo).eq("requester_hash", sender);
    if (today.error) {
      console.error("privacy request limit check failed", today.error.message);
      return { ok: false, reason: "unavailable" };
    }
    if ((today.count ?? 0) >= DAILY_PRIVACY_REQUESTS) return { ok: false, reason: "limit" };
  }

  const { error } = await supabaseAdmin.from("privacy_requests").insert({
    kind: input.kind,
    message: input.message,
    reply_to: input.replyTo,
    device: input.device,
    requester_hash: sender,
  });
  if (error) {
    console.error("privacy request save failed", error.message);
    return { ok: false, reason: "unavailable" };
  }
  return { ok: true };
}
