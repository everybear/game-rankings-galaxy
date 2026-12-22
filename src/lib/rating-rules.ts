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

/**
 * A saved rating may be changed only by the sender who made it. The voter id comes from the browser,
 * so on its own it proves nothing; ratings saved before senders were recorded stay changeable.
 */
export function mayChangeRating(savedSender: string | null, sender: string | null): boolean {
  return savedSender === null || savedSender === sender;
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
