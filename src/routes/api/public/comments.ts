import { createFileRoute } from "@tanstack/react-router";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod/v4";

import type { Database } from "@/integrations/supabase/types";
import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { commentTarget, PhoneComment } from "@/lib/api-schemas/friends";

type Target = { listId?: string | undefined; logId?: string | undefined };

/** The owner of the shared list or shared rating a comment sits under; anything else answers as not found. */
async function ownerOf(supabase: SupabaseClient<Database>, target: Target): Promise<string> {
  if ((target.listId === undefined) === (target.logId === undefined)) throw apiError(400, "Name one list or one rating.");
  if (target.listId !== undefined) {
    const { data, error } = await supabase.from("community_lists").select("user_id").eq("id", target.listId).eq("is_public", true).maybeSingle();
    if (error) throw error;
    if (!data) throw apiError(404, "List not found");
    return data.user_id;
  }
  const { data, error } = await supabase.from("game_logs").select("user_id").eq("id", target.logId ?? "").eq("is_public", true).eq("hidden", false).maybeSingle();
  if (error) throw error;
  if (!data) throw apiError(404, "Rating not found");
  return data.user_id;
}

export const Route = createFileRoute("/api/public/comments")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listComments",
        summary: "Comments under a shared game list or a shared rating, oldest first, and whether the caller may add one.",
        input: z.object(commentTarget),
        output: z.object({
          comments: z.array(PhoneComment),
          /** True for the owner and their accepted friends, once the caller has a gamer username. */
          canComment: z.boolean(),
          /** False until the caller picks a gamer username. */
          hasUsername: z.boolean(),
        }),
        handler: async ({ input, supabase, userId }) => {
          const owner = await ownerOf(supabase, input);
          const base = supabase.from("comments").select("id, user_id, body, created_at, community_members(username)").eq("hidden", false);
          const [rows, me, link] = await Promise.all([
            (input.listId !== undefined ? base.eq("list_id", input.listId) : base.eq("log_id", input.logId ?? "")).order("created_at").order("id").limit(200),
            supabase.from("community_members").select("username").eq("user_id", userId).maybeSingle(),
            owner === userId ? null : supabase.from("friendships").select("status").eq("status", "accepted").or(`and(requester_id.eq.${userId},addressee_id.eq.${owner}),and(requester_id.eq.${owner},addressee_id.eq.${userId})`).limit(1),
          ]);
          if (rows.error) throw rows.error;
          if (me.error) throw me.error;
          if (link?.error) throw link.error;
          const hasUsername = Boolean(me.data?.username);
          return {
            comments: rows.data.map((c) => ({
              id: c.id, userId: c.user_id, username: c.community_members?.username || "gamer", body: c.body, createdAt: new Date(c.created_at).toISOString(),
              mine: c.user_id === userId, canDelete: c.user_id === userId || owner === userId,
            })),
            canComment: hasUsername && (owner === userId || (link?.data?.length ?? 0) > 0),
            hasUsername,
          };
        },
      }),
      apiPost({
        name: "addComment",
        summary: "Adds a comment under a shared list or rating; only its owner and their accepted friends may (403 otherwise).",
        // Same rule as the website's commentSchema: 1 to 1,000 characters once surrounding spaces are removed.
        input: z.object({ ...commentTarget, body: z.string().trim().min(1).max(1000) }),
        output: PhoneComment,
        handler: async ({ input, supabase, userId }) => {
          await ownerOf(supabase, input);
          // The database decides who may comment (owner or accepted friend); a refusal reaches the phone as 403.
          const { data, error } = await supabase
            .from("comments")
            .insert({ user_id: userId, body: input.body, ...(input.listId !== undefined ? { list_id: input.listId } : { log_id: input.logId ?? null }) })
            .select("id, user_id, body, created_at, community_members(username)")
            .single();
          if (error?.code === "23503") throw apiError(409, "Choose a gamer username first.");
          if (error) throw error;
          return { id: data.id, userId: data.user_id, username: data.community_members?.username || "gamer", body: data.body, createdAt: new Date(data.created_at).toISOString(), mine: true, canDelete: true };
        },
      }),
    ),
  },
});
