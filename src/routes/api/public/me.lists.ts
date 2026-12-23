import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { PhoneMyList } from "@/lib/api-schemas/phone";

export const Route = createFileRoute("/api/public/me/lists")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "createMyList",
        summary: "Starts a private game list for the member, optionally with a first game.",
        input: z.object({ title: z.string().trim().min(1).max(120), gameId: z.uuid().optional() }),
        output: PhoneMyList,
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("community_lists")
            .insert({ user_id: userId, title: input.title, description: "", is_public: false, game_ids: input.gameId ? [input.gameId] : [] })
            .select("id, title, is_public, game_ids")
            .single();
          // Lists hang off the member's profile, which exists once a gamer username is saved.
          if (error?.code === "23503") throw apiError(409, "Choose a gamer username first.");
          if (error) throw error;
          return { id: data.id, title: data.title, isPublic: data.is_public, gameCount: data.game_ids.length, covers: [] };
        },
      }),
    ),
  },
});
