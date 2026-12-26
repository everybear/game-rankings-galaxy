import type { GetFriendStreamOutput, ListCommentsOutput } from "@/lib/api.gen";

export type StreamItem = GetFriendStreamOutput["items"][number];
export type Comment = ListCommentsOutput["comments"][number];
export type CommentTarget = { listId: string } | { logId: string };

/** What a friend did, in the words shown after their name. An update of a kind this app version does not know reads neutrally. */
export function streamAction(kind: StreamItem["kind"]): string {
  switch (kind) {
    case "list": return "shared a game list";
    case "rating": return "rated a game";
    case "favorite": return "added a favorite game";
    case "achievement": return "earned an achievement";
    default: return "shared an update";
  }
}

/** "3 comments", "1 comment", or just "Comments" while there are none or the count is not known. */
export function commentsLabel(count: number | undefined): string {
  if (!count) return "Comments";
  return `${count} ${count === 1 ? "comment" : "comments"}`;
}

/** The reasons offered when reporting a comment; the chosen words are what the editors read. */
export const reportReasons = ["Spam or advertising", "Abuse or harassment", "Something else that breaks the rules"] as const;

const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
export const shortDate = (iso: string) => day.format(new Date(iso));
