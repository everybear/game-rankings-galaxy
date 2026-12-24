import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiHandlers, apiPut } from "@/lib/api-route";
import { RATING_COMMENT_LENGTH, removeGameRating, saveGameRating } from "@/lib/game-ratings";

const Mine = z.object({ rating: z.number(), comment: z.string(), isPublic: z.boolean() });

export const Route = createFileRoute("/api/public/me/game-ratings/$gameId")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPut({
        name: "saveMyGameRating",
        summary: "Saves the member's one rating of a game: 1 to 5 stars, an optional comment, private unless shared.",
        input: z.object({
          gameId: z.uuid(),
          rating: z.number().int().min(1).max(5),
          comment: z.string().trim().max(RATING_COMMENT_LENGTH).optional(),
          isPublic: z.boolean().optional(),
        }),
        output: Mine,
        handler: async ({ input, supabase, userId }) => {
          // Ratings are kept under the member's profile, so they need a gamer username first.
          const member = await supabase.from("community_members").select("user_id").eq("user_id", userId).maybeSingle();
          if (member.error) throw member.error;
          if (!member.data) throw apiError(409, "Choose a gamer username first");
          const values = { rating: input.rating, comment: input.comment ?? "", is_public: input.isPublic ?? false };
          try {
            await saveGameRating(userId, input.gameId, values, supabase);
          } catch {
            throw apiError(409, "Your rating could not be saved");
          }
          return { rating: values.rating, comment: values.comment, isPublic: values.is_public };
        },
      }),
      apiDelete({
        name: "removeMyGameRating",
        summary: "Removes the member's rating and comment for a game.",
        input: z.object({ gameId: z.uuid() }),
        output: z.object({ removed: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const own = await supabase.from("game_logs").select("status").eq("user_id", userId).eq("game_id", input.gameId).maybeSingle();
          if (own.error) throw own.error;
          if (!own.data) return { removed: false };
          try {
            await removeGameRating(userId, input.gameId, own.data.status, supabase);
          } catch {
            throw apiError(409, "Your rating could not be removed");
          }
          return { removed: true };
        },
      }),
    ),
  },
});
