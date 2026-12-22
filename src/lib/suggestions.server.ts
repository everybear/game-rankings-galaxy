import { optionalAccountId } from "./achievement-account.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { requesterHash } from "./requester.server";
import { DAILY_SUGGESTION_LIMIT, sameGame, type GameSuggestion, type SuggestionResult } from "./suggestion-rules";

export async function saveGameSuggestion(input: GameSuggestion): Promise<SuggestionResult> {
  // Automated form fillers complete the hidden field; pretend it worked and store nothing.
  if (input.website) return { ok: true };

  const { data: article, error } = await supabaseAdmin
    .from("articles")
    .select("id, entries, published")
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
  const sender = await requesterHash();
  // The device id comes from the browser, so the sender marker the server works out is what counts.
  const mine = supabaseAdmin.from("game_suggestions").select("id", { count: "exact", head: true }).gte("created_at", dayAgo);
  // Only the sender's own earlier suggestions are counted; nothing about the team's queue decides the answer.
  const today = await (sender ? mine.or(`requester_hash.eq.${sender},device.eq.${input.device}`) : mine.eq("device", input.device));
  if (today.error) {
    console.error("suggestion limit check failed", today.error.message);
    return { ok: false, reason: "unavailable" };
  }
  if ((today.count ?? 0) >= DAILY_SUGGESTION_LIMIT) return { ok: false, reason: "limit" };

  const { error: saveError } = await supabaseAdmin.from("game_suggestions").insert({
    article_id: input.articleId,
    title: input.title,
    platforms: input.platforms,
    reason: input.reason,
    store_url: input.storeUrl,
    suggested_by: input.suggestedBy,
    device: input.device,
    requester_hash: sender,
    user_id: await optionalAccountId(),
  });
  if (saveError) {
    if (saveError.code === "23505") return { ok: false, reason: "duplicate" };
    console.error("suggestion save failed", saveError.message);
    return { ok: false, reason: "unavailable" };
  }
  return { ok: true };
}
