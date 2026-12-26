import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

/** A comment is 1 to 1,000 characters once surrounding spaces are removed. */
export const commentSchema = z.string().trim().min(1, "Write something first.").max(1000, "Keep it under 1,000 characters.");

export type Friendship = { requester_id: string; addressee_id: string; status: string };
export type FriendState = "none" | "sent" | "received" | "friends";

/** Where two members stand: no link, a request I sent, a request sent to me, or accepted friends. */
export function friendState(rows: readonly Friendship[], me: string, other: string): FriendState {
  const row = rows.find((r) => (r.requester_id === me && r.addressee_id === other) || (r.requester_id === other && r.addressee_id === me));
  if (!row) return "none";
  if (row.status === "accepted") return "friends";
  return row.requester_id === me ? "sent" : "received";
}

/** The ids of my accepted friends. */
export function friendIds(rows: readonly Friendship[], me: string): string[] {
  return rows.filter((r) => r.status === "accepted").map((r) => (r.requester_id === me ? r.addressee_id : r.requester_id));
}

/** Everyone I am friends with or have an open request with, each with the other person's username. */
export const friendshipsQuery = (userId: string) => queryOptions({
  queryKey: ["community", "friendships", userId],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("friendships")
      .select("requester_id, addressee_id, status, created_at, requester:community_members!friendships_requester_id_fkey(username), addressee:community_members!friendships_addressee_id_fkey(username)")
      .order("created_at", { ascending: false }).order("requester_id").limit(1000);
    if (error) throw new Error("Your friends could not be loaded. Please refresh.");
    return (data ?? []).map((r) => ({
      requester_id: r.requester_id, addressee_id: r.addressee_id, status: r.status, created_at: r.created_at,
      otherId: r.requester_id === userId ? r.addressee_id : r.requester_id,
      username: (r.requester_id === userId ? r.addressee?.username : r.requester?.username) ?? "",
    }));
  },
});

export type StreamItem = { kind: string; at: string; user_id: string; username: string; ref_id: string; title: string; slug: string | null; rating: number | null; body: string; game_ids: string[] | null; comment_count: number };

/** The newest things my accepted friends share: lists, ratings, favorite games and achievements. */
export const friendStreamQuery = (userId: string) => queryOptions({
  queryKey: ["community", "friend-stream", userId],
  queryFn: async (): Promise<StreamItem[]> => {
    const { data, error } = await supabase.rpc("friend_stream", { _limit: 40 });
    if (error) throw new Error("The stream could not be loaded. Please refresh.");
    return (data ?? []) as StreamItem[];
  },
});

export type CommentTarget = { listId: string } | { logId: string };
const targetKey = (t: CommentTarget) => ("listId" in t ? `list:${t.listId}` : `log:${t.logId}`);

export const commentsQuery = (target: CommentTarget) => queryOptions({
  queryKey: ["community", "comments", targetKey(target)],
  queryFn: async () => {
    const base = supabase.from("comments").select("id, user_id, body, hidden, created_at, community_members(username)");
    const { data, error } = await ("listId" in target ? base.eq("list_id", target.listId) : base.eq("log_id", target.logId))
      .order("created_at").order("id").limit(200);
    if (error) throw new Error("Comments could not be loaded.");
    return data ?? [];
  },
});

/** Public profiles whose username contains the typed text. */
export const findMembersQuery = (text: string) => queryOptions({
  queryKey: ["community", "find-members", text],
  queryFn: async () => {
    const clean = text.trim().toLowerCase().replace(/[^a-z0-9_]/g, "").replace(/_/g, "\\_");
    if (clean.length < 2) return [];
    const { data, error } = await supabase.from("community_members").select("user_id, username").neq("username", "").ilike("username", `%${clean}%`).order("username").limit(20);
    if (error) throw new Error("Search did not work. Please try again.");
    return data ?? [];
  },
});

const fail = (error: { message: string } | null, message: string) => { if (error) throw new Error(message); };

export async function requestFriend(me: string, other: string) {
  const { error } = await supabase.from("friendships").insert({ requester_id: me, addressee_id: other });
  fail(error, "The friend request could not be sent. Please try again.");
}
export async function acceptFriend(me: string, other: string) {
  const { error } = await supabase.from("friendships").update({ status: "accepted" }).eq("requester_id", other).eq("addressee_id", me);
  fail(error, "The request could not be accepted. Please try again.");
}
/** Declines or cancels a request, or ends a friendship, whoever started it. */
export async function removeFriend(me: string, other: string) {
  const a = await supabase.from("friendships").delete().eq("requester_id", me).eq("addressee_id", other);
  const b = await supabase.from("friendships").delete().eq("requester_id", other).eq("addressee_id", me);
  fail(a.error ?? b.error, "That could not be removed. Please try again.");
}
export async function blockMember(me: string, other: string) {
  const { error } = await supabase.from("member_blocks").insert({ user_id: me, blocked_id: other });
  fail(error, "This gamer could not be blocked. Please try again.");
}
export async function unblockMember(me: string, other: string) {
  const { error } = await supabase.from("member_blocks").delete().eq("user_id", me).eq("blocked_id", other);
  fail(error, "This gamer could not be unblocked. Please try again.");
}
export async function addComment(me: string, target: CommentTarget, text: string) {
  const body = commentSchema.parse(text);
  const { error } = await supabase.from("comments").insert({ user_id: me, body, ...("listId" in target ? { list_id: target.listId } : { log_id: target.logId }) });
  fail(error, "Your comment could not be posted. Only friends can comment here.");
}
export async function deleteComment(id: string) {
  const { error } = await supabase.from("comments").delete().eq("id", id);
  fail(error, "The comment could not be deleted. Please try again.");
}
export async function reportComment(me: string, id: string, reason: string) {
  const { error } = await supabase.from("comment_reports").insert({ user_id: me, comment_id: id, reason: reason.trim() });
  if (error && error.code !== "23505") throw new Error("Your report could not be sent. Please try again.");
}
