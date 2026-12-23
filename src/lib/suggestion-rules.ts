import { z } from "zod";

/** At most this many suggestions per day from one account. */
export const DAILY_SUGGESTION_LIMIT = 5;

const oneLine = (max: number) => z.string().trim().max(max).regex(/^[^\n\r]*$/, "Keep this on one line");

/** What a reader may send when suggesting a game for a published list. Sending needs a signed-in reader account, which the server verifies. */
export const gameSuggestionSchema = z.object({
  articleId: z.string().uuid(),
  device: z.string().uuid(),
  title: oneLine(120).min(2, "Enter the game's title"),
  platforms: oneLine(120).default(""),
  reason: z.string().trim().min(20, "Tell us in a sentence or two why it belongs").max(600),
  // Reader submissions cannot supply store links, even through a handcrafted request.
  storeUrl: z.literal("").default(""),
  suggestedBy: oneLine(30).default(""),
  /** Hidden field real readers never fill in. */
  website: z.string().max(200).default(""),
});
export type GameSuggestion = z.infer<typeof gameSuggestionSchema>;

export type SuggestionResult =
  | { ok: true }
  | { ok: false; reason: "listed" | "limit" | "unavailable" | "signin" };

export function suggestionMessage(reason: Exclude<SuggestionResult, { ok: true }>["reason"]): string {
  switch (reason) {
    case "listed": return "That game is already on this list. You can rate it above.";
    case "limit": return `You've sent ${DAILY_SUGGESTION_LIMIT} suggestions today. Come back tomorrow for more.`;
    case "signin": return "Sign in to your free gameode account to suggest a game.";
    case "unavailable": return "We couldn't take your suggestion right now. Please try again later.";
  }
}

export function sameGame(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}
