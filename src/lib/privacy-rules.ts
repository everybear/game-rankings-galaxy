import { z } from "zod";

/** One signed-in account may send at most this many privacy requests per day. */
export const DAILY_PRIVACY_REQUESTS = 3;
/**
 * Signed-out senders are known only by their network, which many people can share, so their allowance
 * is far higher: one person must not be able to use it up for everyone else on that network.
 */
export const SIGNED_OUT_DAILY_PRIVACY_REQUESTS = 20;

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

export type PrivacyRequestResult = { ok: true } | { ok: false; reason: "unavailable" | "limit" };

/** Shown beside the form to everyone, so the rule is known without any answer depending on earlier requests. */
export const privacyLimitNote = `Signed in, you can send up to ${DAILY_PRIVACY_REQUESTS} requests a day, whoever else shares your internet connection. Signed out, a busy shared connection can reach its daily allowance; if you hear nothing within a month, sign in and send it again.`;

export function privacyRequestMessage(reason: Exclude<PrivacyRequestResult, { ok: true }>["reason"]): string {
  switch (reason) {
    case "limit": return `You have sent ${DAILY_PRIVACY_REQUESTS} requests today. Wait a day before adding to them.`;
    case "unavailable": return "We couldn't take your request right now. Please try again in a little while.";
  }
}
