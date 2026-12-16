import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { QuickRating } from "./rating-rules";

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
  const { error: saveError } = await supabaseAdmin
    .from("article_ratings")
    .upsert(
      { article_id: input.articleId, entry_title: input.entryTitle, voter: input.voter, rating: input.rating },
      { onConflict: "article_id,entry_title,voter" },
    );
  if (saveError) {
    console.error("rating save failed", saveError.message);
    return { ok: false };
  }
  return { ok: true };
}
