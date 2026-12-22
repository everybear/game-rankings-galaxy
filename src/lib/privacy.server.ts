import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { requesterHash } from "./requester.server";
import { DAILY_PRIVACY_REQUESTS, HOURLY_PRIVACY_CAP, type PrivacyRequestInput, type PrivacyRequestResult } from "./privacy-rules";

export async function savePrivacyRequest(input: PrivacyRequestInput): Promise<PrivacyRequestResult> {
  // Automated form fillers complete the hidden field; pretend it worked and store nothing.
  if (input.website) return { ok: true };

  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const sender = await requesterHash();
  const count = () => supabaseAdmin.from("privacy_requests").select("id", { count: "exact", head: true });
  const [today, lastHour] = await Promise.all([
    // Without a sender marker nobody can be told apart, so the site-wide cap is the only limit.
    sender ? count().gte("created_at", dayAgo).eq("requester_hash", sender) : Promise.resolve({ count: 0, error: null }),
    count().gte("created_at", hourAgo),
  ]);
  const limitError = today.error ?? lastHour.error;
  if (limitError) {
    console.error("privacy request limit check failed", limitError.message);
    return { ok: false, reason: "unavailable" };
  }
  if ((today.count ?? 0) >= DAILY_PRIVACY_REQUESTS) return { ok: false, reason: "limit" };
  // A busy hour answers like any other failure, so outsiders cannot read how many requests are waiting.
  if ((lastHour.count ?? 0) >= HOURLY_PRIVACY_CAP) return { ok: false, reason: "unavailable" };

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
