import { z } from "zod/v4";

// Schemas for the phone app's friends, stream and comments. Installed app builds depend on these shapes: add fields, never rename or remove them.

const at = z.iso.datetime({ offset: true });

export const PhoneMember = z.object({ userId: z.uuid(), username: z.string() });

export const PhoneComment = z.object({
  id: z.uuid(),
  userId: z.uuid(),
  username: z.string(),
  body: z.string(),
  createdAt: at,
  /** True for the caller's own comment. */
  mine: z.boolean(),
  /** True when the caller wrote it or owns the list or rating it sits under. */
  canDelete: z.boolean(),
});

export const PhoneStreamItem = z.object({
  /** Unique within one stream answer. */
  key: z.string(),
  kind: z.enum(["list", "rating", "favorite", "achievement"]),
  at,
  userId: z.uuid(),
  username: z.string(),
  /** The shared list, the shared rating, the favorite game or the achievement. */
  refId: z.uuid(),
  /** A list's name, a game's title or the achievement's title. */
  title: z.string(),
  gameSlug: z.string().nullable(),
  rating: z.number().nullable(),
  body: z.string(),
  gameCount: z.number().nullable(),
  /** Lists and ratings can be commented on; favorites and achievements cannot. */
  commentCount: z.number(),
});

/** One of the two things a comment can sit under: a shared game list or a shared rating. */
export const commentTarget = { listId: z.uuid().optional(), logId: z.uuid().optional() };
