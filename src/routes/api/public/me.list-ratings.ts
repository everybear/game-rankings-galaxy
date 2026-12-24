import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost, apiPut } from "@/lib/api-route";
import { saveListRating } from "@/lib/list-ratings";

export const Route = createFileRoute("/api/public/me/list-ratings")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "rateListGame",
        summary: "Saves the member's 1 to 5 stars for one game on a published best-of list; rating again changes it.",
        input: z.object({ listId: z.uuid(), entryTitle: z.string().min(1).max(200), rating: z.number().int().min(1).max(5) }),
        output: z.object({ rating: z.number() }),
        handler: async ({ input, userId }) => {
          // Ratings are written only by the server, for the account the sign-in service verified for this call.
          const { saveRatingFor } = await import("@/lib/ratings.server");
          const saved = await saveRatingFor(userId, { articleId: input.listId, entryTitle: input.entryTitle, rating: input.rating, voter: crypto.randomUUID() });
          if (!saved.ok) throw apiError(409, "Your rating could not be saved");
          return { rating: input.rating };
        },
      }),
      apiPut({
        name: "rateList",
        summary: "Saves the member's 1 to 5 stars for a whole published best-of list; rating again changes it.",
        input: z.object({ listId: z.uuid(), rating: z.number().int().min(1).max(5) }),
        output: z.object({ rating: z.number(), score: z.object({ average: z.number(), votes: z.number() }).nullable() }),
        handler: async ({ input, supabase, userId }) => {
          try {
            await saveListRating(userId, input.listId, input.rating, supabase);
          } catch {
            throw apiError(409, "Your rating could not be saved");
          }
          const whole = await supabase.rpc("list_score", { _article: input.listId });
          if (whole.error) throw whole.error;
          const votes = Number(whole.data?.[0]?.votes ?? 0);
          return { rating: input.rating, score: votes ? { average: Number(whole.data?.[0]?.average), votes } : null };
        },
      }),
    ),
  },
});
