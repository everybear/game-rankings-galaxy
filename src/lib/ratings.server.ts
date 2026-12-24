import { optionalAccountId } from "./achievement-account.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { DAILY_RATINGS_PER_LIST, type QuickRating } from "./rating-rules";

/**
 * Saves a rating for the signed-in reader. Ratings need an account the auth service has verified:
 * without one nothing is read or written, and every lookup below is limited to that account's own rows.
 */
export async function saveQuickRating(input: QuickRating): Promise<{ ok: boolean; reason?: "signin" }> {
  const account = await optionalAccountId();
  if (!account) return { ok: false, reason: "signin" };
  return saveRatingFor(account, input);
}

/** The same save for a caller whose account is already verified (the phone app's operation). `account` must come from the auth service, never from the request body. */
export async function saveRatingFor(account: string, input: QuickRating): Promise<{ ok: boolean }> {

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

  const mine = () => supabaseAdmin.from("article_ratings").update({ rating: input.rating }, { count: "exact" }).eq("article_id", input.articleId).eq("entry_title", input.entryTitle).eq("user_id", account);
  const { count: changed, error: changeError } = await mine();
  if (changeError) {
    console.error("rating save failed", changeError.message);
    return { ok: false };
  }
  if ((changed ?? 0) > 0) return { ok: true };

  // New ratings from one account are capped per list per day.
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count, error: countError } = await supabaseAdmin
    .from("article_ratings")
    .select("voter", { count: "exact", head: true })
    .eq("article_id", input.articleId)
    .eq("user_id", account)
    .gte("created_at", dayAgo);
  if (countError) {
    console.error("rating limit check failed", countError.message);
    return { ok: false };
  }
  if ((count ?? 0) >= DAILY_RATINGS_PER_LIST) return { ok: false };

  // The database keeps one rating per account for each game, so two requests at once cannot both land.
  const row = { article_id: input.articleId, entry_title: input.entryTitle, rating: input.rating, rater_hash: null, user_id: account };
  let { error: saveError } = await supabaseAdmin.from("article_ratings").insert({ ...row, voter: input.voter });
  // A browser id that is already taken gets a fresh one, so the answer never shows whether an id was used before.
  if (saveError?.code === "23505") ({ error: saveError } = await supabaseAdmin.from("article_ratings").insert({ ...row, voter: crypto.randomUUID() }));
  // Still taken: this account's own rating landed a moment ago, so change that one.
  if (saveError?.code === "23505") ({ error: saveError } = await mine());
  if (saveError) {
    console.error("rating save failed", saveError.message);
    return { ok: false };
  }
  return { ok: true };
}
