import { queryOptions } from "@tanstack/react-query";
import { fillIdeas, WISHLIST_IDEAS } from "@/lib/wishlist-ideas";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import type { Game } from "@/lib/community";

export const RATING_COMMENT_LENGTH = 500;

/** What a member may save when rating a game: 1 to 5, an optional short comment, private unless shared. */
export const gameRatingSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(RATING_COMMENT_LENGTH).default(""),
  is_public: z.boolean().default(false),
});
export type GameRatingInput = z.infer<typeof gameRatingSchema>;

export type MyRating = { rating: number | null; comment: string; is_public: boolean; hidden: boolean; status: string };
export type ChartGame = Game & { average: number | null; ratings: number };

/** "4.3 from 12 shared ratings", or null while nobody has shared a rating. */
export function scoreLabel(average: number | null, ratings: number): string | null {
  if (!ratings || average === null) return null;
  return `${Number(average).toFixed(1)} from ${ratings} shared ${ratings === 1 ? "rating" : "ratings"}`;
}

/** The signed-in member's own ratings by game id, private ones included; one request shared by every rating button. */
export const myRatingsQuery = (userId: string) => queryOptions({
  queryKey: ["community", "my-ratings", userId],
  queryFn: async () => {
    const mine: Record<string, MyRating> = {};
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase.from("game_logs").select("game_id,rating,review,is_public,hidden,status").eq("user_id", userId).order("game_id").range(from, from + 999);
      if (error) throw new Error(error.message);
      for (const row of data ?? []) mine[row.game_id] = { rating: row.rating, comment: row.review, is_public: row.is_public, hidden: row.hidden, status: row.status };
      if ((data?.length ?? 0) < 1000) return mine;
    }
  },
});

/** The ratings another member chose to share, by game id. Private and hidden ratings are filtered here as well as by the database. */
export const memberRatingsQuery = (memberId: string) => queryOptions({
  queryKey: ["community", "member-ratings", memberId],
  queryFn: async () => {
    const shared: Record<string, number> = {};
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase.from("game_logs").select("game_id,rating").eq("user_id", memberId).eq("is_public", true).eq("hidden", false).not("rating", "is", null).order("game_id").range(from, from + 999);
      if (error) throw new Error(error.message);
      for (const row of data ?? []) if (row.rating) shared[row.game_id] = row.rating;
      if ((data?.length ?? 0) < 1000) return shared;
    }
  },
});

/** Average and count of shared ratings for one game. */
export const gameScoreQuery = (gameId: string) => queryOptions({
  queryKey: ["community", "game-score", gameId],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("game_community_rating", { _game: gameId });
    if (error) throw new Error(error.message);
    const row = data?.[0];
    return { average: row?.average ?? null, ratings: row?.ratings ?? 0 };
  },
});

export const communityFavoritesQuery = (limit = 24) => queryOptions({
  queryKey: ["community", "chart", "favorites", limit],
  queryFn: async (): Promise<ChartGame[]> => {
    const { data, error } = await supabase.rpc("community_favorites", { _limit: limit });
    if (error) throw new Error(error.message);
    return data ?? [];
  },
});

export const trendingGamesQuery = (limit = 24) => queryOptions({
  queryKey: ["community", "chart", "trending", limit],
  queryFn: async (): Promise<ChartGame[]> => {
    const { data, error } = await supabase.rpc("trending_games", { _limit: limit });
    if (error) throw new Error(error.message);
    return data ?? [];
  },
});

/** What a wishlist idea card needs: the game and where its store pictures come from. */
export type WishlistIdea = { id: string; title: string; genre: string; steam_app_id: number | null; image_url: string | null; cover_url: string | null };
const wishlistIdea = (g: WishlistIdea): WishlistIdea => ({ id: g.id, title: g.title, genre: g.genre, steam_app_id: g.steam_app_id, image_url: g.image_url, cover_url: g.cover_url });

/** Games offered as tick boxes on a Christmas wishlist: trending first, topped up with the games on the most lists. */
export const wishlistIdeasQuery = () => queryOptions({
  queryKey: ["community", "chart", "wishlist-ideas"],
  queryFn: async (): Promise<WishlistIdea[]> => {
    const trending = await supabase.rpc("trending_games", { _limit: WISHLIST_IDEAS });
    if (trending.error) throw new Error(trending.error.message);
    const hot = (trending.data ?? []).map(wishlistIdea);
    if (hot.length >= WISHLIST_IDEAS) return hot;
    const popular = await supabase.rpc("games_catalog", { _sort: "lists", _limit: WISHLIST_IDEAS * 2 });
    if (popular.error) throw new Error(popular.error.message);
    return fillIdeas(hot, (popular.data ?? []).map(wishlistIdea));
  },
});

export type RecommendedGame = Game & { matched: string[] };

/** Games matching the genres of the signed-in member's own favorites; empty until they have favorites. */
export const recommendedGamesQuery = (userId: string, limit = 12) => queryOptions({
  queryKey: ["community", "recommended", userId, limit],
  queryFn: async (): Promise<RecommendedGame[]> => {
    const { data, error } = await supabase.rpc("recommended_games", { _limit: limit });
    if (error) throw new Error(error.message);
    return data ?? [];
  },
});

export { tasteLabel } from "@/lib/taste-label";

/** Saves the member's one rating for a game. The phone app's operation passes its own client, acting as the same member. An existing diary entry keeps its play status; a new one is marked as played. */
export async function saveGameRating(userId: string, gameId: string, input: GameRatingInput, client: Pick<typeof supabase, "from"> = supabase) {
  const values = { rating: input.rating, review: input.comment, is_public: input.is_public };
  const update = () => client.from("game_logs").update(values, { count: "exact" }).eq("user_id", userId).eq("game_id", gameId);
  const changed = await update();
  if (changed.error) throw new Error("Your rating could not be saved. Please try again.");
  if (changed.count) return;
  const added = await client.from("game_logs").insert({ ...values, user_id: userId, game_id: gameId, status: "played" });
  // Saved from another tab a moment ago: change that one instead of adding a second.
  if (added.error?.code === "23505") { const again = await update(); if (!again.error) return; }
  if (added.error) throw new Error("Your rating could not be saved. Please try again.");
}

/** Removes the member's rating and comment. A diary entry with its own play status stays, without the rating. */
export async function removeGameRating(userId: string, gameId: string, status: string, client: Pick<typeof supabase, "from"> = supabase) {
  const mine = client.from("game_logs");
  const { error } = status === "played"
    ? await mine.delete().eq("user_id", userId).eq("game_id", gameId)
    : await mine.update({ rating: null, review: "", is_public: false }).eq("user_id", userId).eq("game_id", gameId);
  if (error) throw new Error("Your rating could not be removed. Please try again.");
}
