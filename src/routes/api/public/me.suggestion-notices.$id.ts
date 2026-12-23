import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/me/suggestion-notices/$id")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "closeSuggestionNotice",
        summary: "Marks the member's own approved-suggestion notice as seen, so it is not shown again.",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.literal(true) }),
        handler: async ({ input, supabase }) => {
          // The database closes only a notice that belongs to the caller.
          const { error } = await supabase.rpc("dismiss_suggestion_notice", { _id: input.id });
          if (error) throw error;
          return { ok: true as const };
        },
      }),
    ),
  },
});
