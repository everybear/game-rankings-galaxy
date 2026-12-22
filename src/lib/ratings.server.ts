import { optionalAccountId } from "./achievement-account.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { DAILY_RATINGS_PER_LIST, mayChangeRating, type QuickRating } from "./rating-rules";
import { requesterHash } from "./requester.server";

export async function saveQuickRating(input: QuickRating): Promise<{ ok: boolean }> {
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
  const sender = await requesterHash();
  const { data: existing, error: existingError } = await supabaseAdmin
    .from("article_ratings")
    .select("rater_hash")
    .eq("article_id", input.articleId)
    .eq("entry_title", input.entryTitle)
    .eq("voter", input.voter)
    .maybeSingle();
  if (existingError) {
    console.error("rating lookup failed", existingError.message);
    return { ok: false };
  }
  if (existing && !mayChangeRating(existing.rater_hash, sender)) return { ok: false };
  // Changing your own rating is always allowed; new ratings from one sender are capped per list per day.
  if (!existing && sender) {
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count, error: countError } = await supabaseAdmin
      .from("article_ratings")
      .select("voter", { count: "exact", head: true })
      .eq("article_id", input.articleId)
      .eq("rater_hash", sender)
      .gte("created_at", dayAgo);
    if (countError) {
      console.error("rating limit check failed", countError.message);
      return { ok: false };
    }
    if ((count ?? 0) >= DAILY_RATINGS_PER_LIST) return { ok: false };
  }
  const { error: saveError } = await supabaseAdmin
    .from("article_ratings")
    .upsert(
      { article_id: input.articleId, entry_title: input.entryTitle, voter: input.voter, rating: input.rating, rater_hash: existing?.rater_hash ?? sender, user_id: await optionalAccountId() },
      { onConflict: "article_id,entry_title,voter" },
    );
  if (saveError) {
    console.error("rating save failed", saveError.message);
    return { ok: false };
  }
  return { ok: true };
}
