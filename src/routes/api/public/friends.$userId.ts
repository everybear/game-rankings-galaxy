import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiHandlers, apiPatch } from "@/lib/api-route";

const ok = z.object({ ok: z.literal(true) });

export const Route = createFileRoute("/api/public/friends/$userId")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "acceptFriend",
        summary: "Accepts a friend request that gamer sent to the member.",
        input: z.object({ userId: z.uuid() }),
        output: ok,
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase.from("friendships").update({ status: "accepted" }).eq("requester_id", input.userId).eq("addressee_id", userId).eq("status", "pending").select("status");
          if (error) throw error;
          if (!data.length) throw apiError(404, "That request is no longer waiting.");
          return { ok: true as const };
        },
      }),
      apiDelete({
        name: "removeFriend",
        summary: "Declines or cancels a friend request, or ends a friendship, whoever started it.",
        input: z.object({ userId: z.uuid() }),
        output: ok,
        handler: async ({ input, supabase, userId }) => {
          const mine = await supabase.from("friendships").delete().eq("requester_id", userId).eq("addressee_id", input.userId);
          if (mine.error) throw mine.error;
          const theirs = await supabase.from("friendships").delete().eq("requester_id", input.userId).eq("addressee_id", userId);
          if (theirs.error) throw theirs.error;
          return { ok: true as const };
        },
      }),
    ),
  },
});
