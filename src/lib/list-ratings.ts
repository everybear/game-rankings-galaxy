import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

/** What a reader may give a whole best-of list, or a game on one: whole stars, 1 to 5. */
export const starsSchema = z.number().int().min(1).max(5);

/** The word shown beside the stars for each rating. */
export const starWords = ["", "Skip it", "It's okay", "Good", "Great", "Loved it"] as const;
export const starWord = (stars: number) => starWords[Math.max(0, Math.min(5, Math.round(stars)))] ?? "";

/** "4.3 / 5 from 12 readers", or null while nobody has rated. */
export function readerScoreLabel(average: number | null, votes: number): string | null {
  if (!votes || average === null) return null;
  return `${average.toFixed(1)} / 5 from ${votes} ${votes === 1 ? "reader" : "readers"}`;
}

/** Average and count of every reader's rating of the whole list. Individual ratings are never readable. */
export const listScoreQuery = (articleId: string) => queryOptions({
  queryKey: ["articles", "list-score", articleId],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("list_score", { _article: articleId });
    if (error) throw new Error(error.message);
    const row = data?.[0];
    const votes = Number(row?.votes ?? 0);
    return { average: votes ? Number(row?.average) : null, votes };
  },
});

/** The signed-in reader's own rating of the whole list; null when they have not rated it. */
export const myListRatingQuery = (articleId: string, userId: string) => queryOptions({
  queryKey: ["articles", "my-list-rating", articleId, userId],
  queryFn: async () => {
    const { data, error } = await supabase.from("list_ratings").select("rating").eq("article_id", articleId).eq("user_id", userId).maybeSingle();
    if (error) throw new Error(error.message);
    return data?.rating ?? null;
  },
});

/** The signed-in reader's own stars for the games on a list, by game title, so they show on every device. */
export const myEntryRatingsQuery = (articleId: string, userId: string) => queryOptions({
  queryKey: ["articles", "my-entry-ratings", articleId, userId],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("my_list_ratings", { _article: articleId });
    if (error) throw new Error(error.message);
    return Object.fromEntries((data ?? []).map((r) => [r.entry_title, r.rating])) as Record<string, number>;
  },
});

/** Saves the reader's one rating of a whole list; rating again changes it. The phone app's operation passes its own client. */
export async function saveListRating(userId: string, articleId: string, rating: number, client: Pick<typeof supabase, "from"> = supabase) {
  const stars = starsSchema.parse(rating);
  const { error } = await client.from("list_ratings").upsert({ article_id: articleId, user_id: userId, rating: stars }, { onConflict: "article_id,user_id" });
  if (error) throw new Error("Your rating could not be saved. Please try again.");
}
