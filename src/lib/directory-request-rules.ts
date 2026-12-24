import { z } from "zod";

/** At most this many directory requests per day from one account. */
export const DAILY_DIRECTORY_REQUESTS = 5;

/** What a reader may send to ask for a game in the directory: its name and nothing else. The server verifies the account. */
export const directoryRequestSchema = z.object({
  title: z.string().trim().min(2, "Enter the game's name").max(120).regex(/^[^\n\r]*$/, "Keep this on one line"),
  /** Hidden field real readers never fill in. */
  website: z.string().max(200).default(""),
});
export type DirectoryRequest = z.infer<typeof directoryRequestSchema>;

export type DirectoryRequestResult =
  | { ok: true }
  | { ok: false; reason: "exists"; slug: string; title: string }
  | { ok: false; reason: "limit" | "unavailable" | "signin" };

export function directoryRequestMessage(reason: "limit" | "unavailable" | "signin"): string {
  switch (reason) {
    case "limit": return `You've asked for ${DAILY_DIRECTORY_REQUESTS} games today. Come back tomorrow for more.`;
    case "signin": return "Sign in to your free gameode account to suggest a game.";
    case "unavailable": return "We couldn't take your suggestion right now. Please try again later.";
  }
}
