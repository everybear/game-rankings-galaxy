import { z } from "zod/v4";

// Schemas shared by the phone app's operations. Installed app builds depend on these shapes: add fields, never rename or remove them.

export const PhoneGame = z.object({
  id: z.uuid(),
  slug: z.string(),
  title: z.string(),
  /** Up to four short genre labels, main genre first. */
  genres: z.array(z.string()),
  releaseYear: z.number().nullable(),
  summary: z.string(),
  /** Tall store cover; can be missing at the store, in which case the app shows `wide`. */
  cover: z.string().nullable(),
  wide: z.string().nullable(),
  storeUrl: z.string().nullable(),
  /** Text for the store button, such as "Get it on Steam". */
  storeLabel: z.string().nullable(),
  /** True for links that may earn gameode a commission; the app shows the disclosure. */
  affiliate: z.boolean(),
  /** Platforms the game is on, such as "PC" or "Nintendo 64"; empty when unknown. */
  platforms: z.array(z.string()),
});
export type PhoneGameData = z.infer<typeof PhoneGame>;

export const PhoneListCard = z.object({
  id: z.uuid(),
  slug: z.string(),
  title: z.string(),
  dek: z.string(),
  category: z.string(),
  byline: z.string(),
  image: z.string().nullable(),
  gameCount: z.number(),
});

export const PhoneMyList = z.object({
  id: z.uuid(),
  title: z.string(),
  isPublic: z.boolean(),
  gameCount: z.number(),
  /** Up to three covers from the top of the list. */
  covers: z.array(z.string()),
});

export const paging = {
  offset: z.number().int().min(0).max(100000).optional(),
  limit: z.number().int().min(1).max(40).optional(),
};
