import { optionalAccountId } from "./achievement-account.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { requesterHash } from "./requester.server";
import { DAILY_SUGGESTION_LIMIT, HOURLY_SUGGESTION_CAP, WAITING_PER_LIST_LIMIT, sameGame, type GameSuggestion, type SuggestionResult } from "./suggestion-rules";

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
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const sender = await requesterHash();
  // The device id comes from the browser, so the sender marker the server works out is what counts.
  const mine = supabaseAdmin.from("game_suggestions").select("id", { count: "exact", head: true }).gte("created_at", dayAgo);
  const [today, waiting, lastHour] = await Promise.all([
    sender ? mine.or(`requester_hash.eq.${sender},device.eq.${input.device}`) : mine.eq("device", input.device),
    supabaseAdmin.from("game_suggestions").select("id", { count: "exact", head: true }).eq("article_id", input.articleId).eq("status", "pending"),
    supabaseAdmin.from("game_suggestions").select("id", { count: "exact", head: true }).gte("created_at", hourAgo),
  ]);
  const limitError = today.error ?? waiting.error ?? lastHour.error;
  if (limitError) {
    console.error("suggestion limit check failed", limitError.message);
    return { ok: false, reason: "unavailable" };
  }
  if ((today.count ?? 0) >= DAILY_SUGGESTION_LIMIT) return { ok: false, reason: "limit" };
  // A full queue answers like any other failure, so outsiders cannot read how busy the team's queue is.
  if ((lastHour.count ?? 0) >= HOURLY_SUGGESTION_CAP || (waiting.count ?? 0) >= WAITING_PER_LIST_LIMIT) return { ok: false, reason: "unavailable" };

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
