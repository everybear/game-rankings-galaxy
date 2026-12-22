import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { optionalAccountId } from "./achievement-account.server";
import { accountMarker, requesterHash } from "./requester.server";
import { DAILY_PRIVACY_REQUESTS, SIGNED_OUT_DAILY_PRIVACY_REQUESTS, type PrivacyRequestInput, type PrivacyRequestResult } from "./privacy-rules";

export async function savePrivacyRequest(input: PrivacyRequestInput): Promise<PrivacyRequestResult> {
  // Automated form fillers complete the hidden field; pretend it worked and store nothing.
  if (input.website) return { ok: true };

  // A signed-in account is limited by its own requests only, so nobody else on its network can
  // use up its allowance. Signed-out senders share a much higher allowance per network.
  const account = await optionalAccountId();
  const sender = account ? await accountMarker(account) : await requesterHash();
  if (account && !sender) return { ok: false, reason: "unavailable" };
  if (sender) {
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const today = await supabaseAdmin.from("privacy_requests").select("id", { count: "exact", head: true }).gte("created_at", dayAgo).eq("requester_hash", sender);
    if (today.error) {
      console.error("privacy request limit check failed", today.error.message);
      return { ok: false, reason: "unavailable" };
    }
    const sentToday = today.count ?? 0;
    // Only an account hears about its own limit. A network marker is shared, so a signed-out sender
    // over the allowance gets the usual thanks and nothing is stored.
    if (account && sentToday >= DAILY_PRIVACY_REQUESTS) return { ok: false, reason: "limit" };
    if (!account && sentToday >= SIGNED_OUT_DAILY_PRIVACY_REQUESTS) return { ok: true };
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
