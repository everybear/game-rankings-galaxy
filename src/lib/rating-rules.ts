import { z } from "zod";

/** A reader's quick rating of one game inside a published list: whole stars, 1 to 5. */
export const quickRatingSchema = z.object({
  articleId: z.string().uuid(),
  entryTitle: z.string().min(1).max(200),
  voter: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
});
export type QuickRating = z.infer<typeof quickRatingSchema>;

/** One sender may add at most this many new ratings to a single list per day. */
export const DAILY_RATINGS_PER_LIST = 40;

export type SavedRating = { voter: string; rater_hash: string | null; user_id: string | null };
export type RatingDecision = { action: "insert" } | { action: "update"; voter: string } | { action: "refuse" } | { action: "shared" };

/**
 * Who a rating belongs to is decided by the server: the signed-in account, or else the sender marker.
 * Each of them holds one rating per game, so sending new browser ids adds nothing. A signed-out rating can be
 * changed only when both the sender and the browser id match it: readers who share a network cannot change each
 * other's rating ("shared"), and a browser id alone never unlocks a rating.
 */
export function decideRating(saved: readonly SavedRating[], who: { voter: string; sender: string | null; account: string | null }): RatingDecision {
  if (!who.sender && !who.account) return { action: "refuse" };
  if (who.account) {
    const mine = saved.find((r) => r.user_id === who.account);
    if (mine) return { action: "update", voter: mine.voter };
    // A rating this browser gave from this sender before signing in moves to the account.
    const earlier = saved.find((r) => r.voter === who.voter && r.user_id === null && r.rater_hash !== null && r.rater_hash === who.sender);
    if (earlier) return { action: "update", voter: earlier.voter };
  } else {
    const mine = saved.find((r) => r.user_id === null && r.rater_hash !== null && r.rater_hash === who.sender);
    if (mine) return mine.voter === who.voter ? { action: "update", voter: mine.voter } : { action: "shared" };
  }
  return saved.some((r) => r.voter === who.voter) ? { action: "refuse" } : { action: "insert" };
}

/** Store links shown to readers must be secure web addresses. */
export function isStoreLink(value: string | undefined): value is string {
  if (!value) return false;
  try {
    return new URL(value.trim()).protocol === "https:";
  } catch {
    return false;
  }
}
