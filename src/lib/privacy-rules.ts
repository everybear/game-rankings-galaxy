import { z } from "zod";

/** One sender may send at most this many privacy requests per day. */
export const DAILY_PRIVACY_REQUESTS = 3;
/** Across the whole site, at most this many privacy requests are accepted per hour. */
export const HOURLY_PRIVACY_CAP = 20;

export const privacyKinds = ["delete", "copy", "correct", "question"] as const;
export type PrivacyKind = (typeof privacyKinds)[number];

export const privacyKindLabel: Record<PrivacyKind, string> = {
  delete: "Delete my data",
  copy: "Send me a copy of my data",
  correct: "Correct my data",
  question: "A question about my data",
};

/** What a reader may send as a privacy request. No account; a way to reply is optional. */
export const privacyRequestSchema = z.object({
  kind: z.enum(privacyKinds),
  message: z.string().trim().min(10, "Tell us in a sentence what you need").max(1500),
  replyTo: z.string().trim().max(200).regex(/^[^\n\r]*$/, "Keep this on one line").default(""),
  /** The random number this browser uses for ratings; sent only when the reader chooses to attach it. */
  device: z.string().uuid().nullable().default(null),
  /** Hidden field real readers never fill in. */
  website: z.string().max(200).default(""),
});
export type PrivacyRequestInput = z.infer<typeof privacyRequestSchema>;

export type PrivacyRequestResult = { ok: true } | { ok: false; reason: "limit" | "full" | "unavailable" };

export function privacyRequestMessage(reason: Exclude<PrivacyRequestResult, { ok: true }>["reason"]): string {
  switch (reason) {
    case "limit": return `You've sent ${DAILY_PRIVACY_REQUESTS} requests today. We'll read those first; come back tomorrow if you need to add something.`;
    case "full": return "We're receiving a lot of requests right now. Please try again in an hour.";
    case "unavailable": return "We couldn't send your request. Please try again.";
  }
}
