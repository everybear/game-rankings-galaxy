import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiHandlers, apiPut } from "@/lib/api-route";

const ok = z.object({ ok: z.literal(true) });

export const Route = createFileRoute("/api/public/blocks/$userId")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPut({
        name: "blockMember",
        summary: "Blocks a gamer: their profile, lists, ratings and comments are hidden from the member, and any friendship ends.",
        input: z.object({ userId: z.uuid() }),
        output: ok,
        handler: async ({ input, supabase, userId }) => {
          if (input.userId === userId) throw apiError(400, "You cannot block yourself.");
          const { error } = await supabase.from("member_blocks").insert({ user_id: userId, blocked_id: input.userId });
          if (error?.code === "23503") throw apiError(409, "Choose a gamer username first.");
          if (error && error.code !== "23505") throw error;
          return { ok: true as const };
        },
      }),
      apiDelete({
        name: "unblockMember",
        summary: "Removes the member's block on a gamer.",
        input: z.object({ userId: z.uuid() }),
        output: ok,
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase.from("member_blocks").delete().eq("user_id", userId).eq("blocked_id", input.userId);
          if (error) throw error;
          return { ok: true as const };
        },
      }),
    ),
  },
});
