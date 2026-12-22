import { optionalAccountId } from "./achievement-account.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { DAILY_RATINGS_PER_LIST, decideRating, type QuickRating } from "./rating-rules";
import { requesterHash } from "./requester.server";

export async function saveQuickRating(input: QuickRating): Promise<{ ok: boolean; reason?: "shared" }> {
  const { data: article, error } = await supabaseAdmin
    .from("articles")
    .select("id, entries, published")
    .eq("id", input.articleId)
    .maybeSingle();
  if (error) {
    console.error("rating lookup failed", error.message);
    return { ok: false };
  }
  const entries = Array.isArray(article?.entries) ? article.entries : [];
  const listed = entries.some(
    (e) => typeof e === "object" && e !== null && !Array.isArray(e) && e["title"] === input.entryTitle,
  );
  if (!article?.published || !listed) return { ok: false };

  const [sender, account] = await Promise.all([requesterHash(), optionalAccountId()]);
  if (!sender && !account) return { ok: false };
  // Only ratings the server can tie to the caller (sender marker or signed-in account) are looked up.
  // The browser id is never used as a filter, so nobody can test whether someone else's id has rated.
  const mine = [...(sender ? [`rater_hash.eq.${sender}`] : []), ...(account ? [`user_id.eq.${account}`] : [])];
  const { data: saved, error: savedError } = await supabaseAdmin
    .from("article_ratings")
    .select("voter, rater_hash, user_id")
    .eq("article_id", input.articleId)
    .eq("entry_title", input.entryTitle)
    .or(mine.join(","))
    .limit(100);
  if (savedError) {
    console.error("rating lookup failed", savedError.message);
    return { ok: false };
  }
  const decision = decideRating(saved ?? [], { voter: input.voter, sender, account });
  if (decision.action === "shared") return { ok: false, reason: "shared" };
  if (decision.action === "refuse") return { ok: false };

  if (decision.action === "update") {
    const { error: changeError } = await supabaseAdmin
      .from("article_ratings")
      .update({ rating: input.rating, ...(account ? { user_id: account } : {}) })
      .eq("article_id", input.articleId)
      .eq("entry_title", input.entryTitle)
      .eq("voter", decision.voter);
    if (changeError) {
      console.error("rating save failed", changeError.message);
      return { ok: false };
    }
    return { ok: true };
  }

  // New ratings from one sender (or one account, when the sender is unknown) are capped per list per day.
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const recent = supabaseAdmin.from("article_ratings").select("voter", { count: "exact", head: true }).eq("article_id", input.articleId).gte("created_at", dayAgo);
  const { count, error: countError } = await (sender ? recent.eq("rater_hash", sender) : recent.eq("user_id", account ?? ""));
  if (countError) {
    console.error("rating limit check failed", countError.message);
    return { ok: false };
  }
  if ((count ?? 0) >= DAILY_RATINGS_PER_LIST) return { ok: false };
  // The database keeps one rating per account or sender for each game, so two requests at once cannot both land.
  const row = { article_id: input.articleId, entry_title: input.entryTitle, rating: input.rating, rater_hash: sender, user_id: account };
  let { error: saveError } = await supabaseAdmin.from("article_ratings").insert({ ...row, voter: input.voter });
  // A browser id that is already taken gets a fresh one, so the answer never shows whether an id was used before.
  if (saveError?.code === "23505") ({ error: saveError } = await supabaseAdmin.from("article_ratings").insert({ ...row, voter: crypto.randomUUID() }));
  if (saveError) {
    console.error("rating save failed", saveError.message);
    return { ok: false };
  }
  return { ok: true };
}
