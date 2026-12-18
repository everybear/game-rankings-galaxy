import { z } from "zod";

/** Readers may send at most this many suggestions per day from one device. */
export const DAILY_SUGGESTION_LIMIT = 5;
/** Across the whole site, at most this many suggestions are accepted per hour. */
export const HOURLY_SUGGESTION_CAP = 60;
/** A list stops taking suggestions while this many are waiting for an editor. */
export const WAITING_PER_LIST_LIMIT = 30;

const oneLine = (max: number) => z.string().trim().max(max).regex(/^[^\n\r]*$/, "Keep this on one line");

/** What a reader may send when suggesting a game for a published list. No account, no email. */
export const gameSuggestionSchema = z.object({
  articleId: z.string().uuid(),
  device: z.string().uuid(),
  title: oneLine(120).min(2, "Enter the game's title"),
  platforms: oneLine(120).default(""),
  reason: z.string().trim().min(20, "Tell us in a sentence or two why it belongs").max(600),
  storeUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === "" || /^https:\/\/[^\s]+$/.test(v), "Paste a link that starts with https://")
    .default(""),
  suggestedBy: oneLine(30).default(""),
  /** Hidden field real readers never fill in. */
  website: z.string().max(200).default(""),
});
export type GameSuggestion = z.infer<typeof gameSuggestionSchema>;

export type SuggestionResult =
  | { ok: true }
  | { ok: false; reason: "listed" | "duplicate" | "limit" | "full" | "unavailable" };

export function suggestionMessage(reason: Exclude<SuggestionResult, { ok: true }>["reason"]): string {
  switch (reason) {
    case "listed": return "That game is already on this list. You can rate it above.";
    case "duplicate": return "Someone already suggested that game. An editor is looking at it.";
    case "limit": return `You've sent ${DAILY_SUGGESTION_LIMIT} suggestions today. Come back tomorrow for more.`;
    case "full": return "This list has plenty of suggestions waiting. Try again once the editors catch up.";
    case "unavailable": return "We couldn't send your suggestion. Please try again.";
  }
}

export function sameGame(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}
