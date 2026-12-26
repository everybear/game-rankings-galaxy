import { achievements } from "@/lib/achievements";

// Pure helpers behind the phone app's friends, stream and comments operations.

export type FriendRow = { requester_id: string; addressee_id: string; status: string };
export type FriendState = "none" | "sent" | "received" | "friends";

/** Where the caller stands with another member: no link, a request they sent, one sent to them, or accepted friends. */
export function friendStateOf(rows: readonly FriendRow[], me: string, other: string): FriendState {
  const row = rows.find((r) => (r.requester_id === me && r.addressee_id === other) || (r.requester_id === other && r.addressee_id === me));
  if (!row) return "none";
  if (row.status === "accepted") return "friends";
  return row.requester_id === me ? "sent" : "received";
}

/** Friend requests, friends and sent requests, each naming the other person; rows without a username are left out. */
export function splitFriendships(rows: readonly (FriendRow & { requester: { username: string } | null; addressee: { username: string } | null })[], me: string) {
  const out = { requests: [] as { userId: string; username: string }[], friends: [] as { userId: string; username: string }[], sent: [] as { userId: string; username: string }[] };
  for (const r of rows) {
    const mineSent = r.requester_id === me;
    const username = (mineSent ? r.addressee?.username : r.requester?.username) ?? "";
    if (!username) continue;
    const member = { userId: mineSent ? r.addressee_id : r.requester_id, username };
    if (r.status === "accepted") out.friends.push(member);
    else if (mineSent) out.sent.push(member);
    else out.requests.push(member);
  }
  return out;
}

type StreamRow = { kind: string; at: string; user_id: string; username: string; ref_id: string; title: string; slug: string | null; rating: number | null; body: string; game_ids: string[] | null; comment_count: number };
const kinds = ["list", "rating", "favorite", "achievement"] as const;

/** Stream rows as the app shows them: achievements carry their title, and kinds the app does not know are dropped. */
export function toStreamItems(rows: readonly StreamRow[]) {
  return rows.flatMap((r) => {
    const kind = kinds.find((k) => k === r.kind);
    if (!kind) return [];
    const award = kind === "achievement" ? (achievements as Record<string, { title: string } | undefined>)[r.title] : undefined;
    return [{
      key: `${r.kind}-${r.ref_id}-${r.user_id}`, kind, at: new Date(r.at).toISOString(), userId: r.user_id, username: r.username, refId: r.ref_id,
      title: kind === "achievement" ? award?.title ?? "A new achievement" : r.title,
      gameSlug: r.slug, rating: r.rating, body: kind === "achievement" ? "" : r.body,
      gameCount: kind === "list" ? r.game_ids?.length ?? 0 : null,
      commentCount: kind === "list" || kind === "rating" ? r.comment_count : 0,
    }];
  });
}

/** Username search text: only the characters a username can hold, with the database wildcard escaped. */
export function usernameTerm(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 24).replace(/_/g, "\\_");
}
