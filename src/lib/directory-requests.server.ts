import { notifyOwner } from "@lovable.dev/email-js";
import { optionalAccountId } from "./achievement-account.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { exactTitlePattern } from "./suggestion-rules";
import { usernameOf } from "./suggestions.server";
import { DAILY_DIRECTORY_REQUESTS, type DirectoryRequest, type DirectoryRequestResult } from "./directory-request-rules";

/** Saves a reader's request for a game the directory lacks. Only the public directory is ever revealed in the answer. */
export async function saveDirectoryRequest(input: DirectoryRequest): Promise<DirectoryRequestResult> {
  // Automated form fillers complete the hidden field; pretend it worked and store nothing.
  if (input.website) return { ok: true };

  // Asking needs a signed-in reader account, verified here and never taken from the browser.
  const account = await optionalAccountId();
  if (!account) return { ok: false, reason: "signin" };

  const existing = await supabaseAdmin.from("games").select("slug, title").eq("active", true).not("directory_approved_at", "is", null)
    .ilike("title", exactTitlePattern(input.title)).order("id").limit(1);
  if (existing.error) {
    console.error("directory request lookup failed", existing.error.message);
    return { ok: false, reason: "unavailable" };
  }
  const game = existing.data?.[0];
  if (game) return { ok: false, reason: "exists", slug: game.slug, title: game.title };

  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  // The limit counts the caller's own account only.
  const today = await supabaseAdmin.from("directory_requests").select("id", { count: "exact", head: true }).gte("created_at", dayAgo).eq("user_id", account);
  if (today.error) {
    console.error("directory request limit check failed", today.error.message);
    return { ok: false, reason: "unavailable" };
  }
  if ((today.count ?? 0) >= DAILY_DIRECTORY_REQUESTS) return { ok: false, reason: "limit" };

  const requestedBy = await usernameOf(account);
  const requestId = crypto.randomUUID();
  const { error } = await supabaseAdmin.from("directory_requests").insert({ id: requestId, user_id: account, title: input.title, requested_by: requestedBy });
  if (error) {
    // Someone already asked for this game. The queue is for the team only, so the reader gets the usual thanks.
    if (error.code === "23505") return { ok: true };
    console.error("directory request save failed", error.message);
    return { ok: false, reason: "unavailable" };
  }
  // Notification failure must not undo the reader's request.
  await notifyOwner(
    {
      subject: "New gameode directory request",
      text: `A reader asked for a game that is not in the game directory.\n\nGame: ${input.title}\nAsked by: ${requestedBy || "a reader"}\n\nAdd it from the Directory tab of your dashboard: https://gameode.net/dashboard?tab=directory`,
    },
    { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `directory-request-${requestId}` },
  );
  return { ok: true };
}
