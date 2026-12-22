import { notifyOwner } from "@lovable.dev/email-js";
import { optionalAccountId } from "./achievement-account.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { requesterHash } from "./requester.server";
import { DAILY_SUGGESTION_LIMIT, sameGame, type GameSuggestion, type SuggestionResult } from "./suggestion-rules";

export async function saveGameSuggestion(input: GameSuggestion): Promise<SuggestionResult> {
  // Automated form fillers complete the hidden field; pretend it worked and store nothing.
  if (input.website) return { ok: true };

  const { data: article, error } = await supabaseAdmin
    .from("articles")
    .select("id, title, entries, published")
    .eq("id", input.articleId)
    .maybeSingle();
  if (error) {
    console.error("suggestion lookup failed", error.message);
    return { ok: false, reason: "unavailable" };
  }
  if (!article?.published) return { ok: false, reason: "unavailable" };
  const entries = Array.isArray(article.entries) ? article.entries : [];
  const listed = entries.some((e) => {
    if (typeof e !== "object" || e === null || Array.isArray(e)) return false;
    const title = e["title"];
    return typeof title === "string" && sameGame(title, input.title);
  });
  if (listed) return { ok: false, reason: "listed" };

  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const [sender, account] = await Promise.all([requesterHash(), optionalAccountId()]);
  // The limit counts only what the server knows about the caller (signed-in account, else sender marker).
  // The device id comes from the browser, so it is stored but never used to look anything up.
  if (!sender && !account) return { ok: false, reason: "unavailable" };
  const recent = supabaseAdmin.from("game_suggestions").select("id", { count: "exact", head: true }).gte("created_at", dayAgo);
  const today = await (account ? recent.eq("user_id", account) : recent.eq("requester_hash", sender ?? ""));
  if (today.error) {
    console.error("suggestion limit check failed", today.error.message);
    return { ok: false, reason: "unavailable" };
  }
  if ((today.count ?? 0) >= DAILY_SUGGESTION_LIMIT) {
    // Only an account may be told it reached its own limit. A sender marker is shared by everyone
    // on one network, so a signed-out reader gets the usual thanks and nothing is stored: the answer
    // must not reveal what other people on that network sent.
    return account ? { ok: false, reason: "limit" } : { ok: true };
  }

  const suggestionId = crypto.randomUUID();
  const { error: saveError } = await supabaseAdmin.from("game_suggestions").insert({
    id: suggestionId,
    article_id: input.articleId,
    title: input.title,
    platforms: input.platforms,
    reason: input.reason,
    store_url: "",
    suggested_by: input.suggestedBy,
    device: input.device,
    requester_hash: sender,
    user_id: account,
  });
  if (saveError) {
    // Someone already suggested this game for this list. Waiting suggestions are for editors only,
    // so the reader gets the usual thanks instead of learning what others sent.
    if (saveError.code === "23505") return { ok: true };
    console.error("suggestion save failed", saveError.message);
    return { ok: false, reason: "unavailable" };
  }
  // Email only a newly saved suggestion, never a honeypot, duplicate or limited request.
  // Notification failure must not undo the reader's submission.
  await notifyOwner(
    {
      subject: "New gameode game suggestion",
      text: `A reader suggested a game for ${article.title}.\n\nGame: ${input.title}\nPlatforms: ${input.platforms || "Not specified"}\nSuggested by: ${input.suggestedBy || "a reader"}\n\n${input.reason}\n\nReview in your dashboard: https://gameode.net/dashboard`,
    },
    { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `game-suggestion-${suggestionId}` },
  );
  return { ok: true };
}
