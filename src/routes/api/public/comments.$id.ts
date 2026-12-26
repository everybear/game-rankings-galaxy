import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiHandlers, apiPost } from "@/lib/api-route";

const ok = z.object({ ok: z.literal(true) });

export const Route = createFileRoute("/api/public/comments/$id")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "deleteComment",
        summary: "Deletes the caller's own comment, or one under the caller's own list or rating.",
        input: z.object({ id: z.uuid() }),
        output: ok,
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.from("comments").delete().eq("id", input.id).select("id");
          if (error) throw error;
          if (!data.length) throw apiError(404, "Comment not found");
          return { ok: true as const };
        },
      }),
      apiPost({
        name: "reportComment",
        summary: "Reports someone else's comment to the editors; reporting the same comment twice changes nothing.",
        input: z.object({ id: z.uuid(), reason: z.string().trim().min(1).max(1000) }),
        output: ok,
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase.from("comment_reports").insert({ user_id: userId, comment_id: input.id, reason: input.reason });
          if (error?.code === "23503") throw apiError(409, "Choose a gamer username first.");
          if (error && error.code !== "23505") throw error;
          return { ok: true as const };
        },
      }),
    ),
  },
});
