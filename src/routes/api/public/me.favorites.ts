import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPut } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/me/favorites")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMyFavoriteIds",
        summary: "Ids of every game and best-of list the member has hearted.",
        output: z.object({ games: z.array(z.uuid()), lists: z.array(z.uuid()) }),
        handler: async ({ supabase, userId }) => {
          const games: string[] = [];
          for (;;) {
            const { data, error } = await supabase.from("favorite_games").select("game_id").eq("user_id", userId).order("game_id").range(games.length, games.length + 999);
            if (error) throw error;
            games.push(...data.map((r) => r.game_id));
            if (data.length < 1000) break;
          }
          const lists: string[] = [];
          for (;;) {
            const { data, error } = await supabase.from("favorite_lists").select("article_id").eq("user_id", userId).order("article_id").range(lists.length, lists.length + 999);
            if (error) throw error;
            lists.push(...data.map((r) => r.article_id));
            if (data.length < 1000) break;
          }
          return { games, lists };
        },
      }),
      apiPut({
        name: "setFavorite",
        summary: "Hearts or un-hearts a game or a best-of list for the member.",
        input: z.object({ kind: z.enum(["game", "list"]), id: z.uuid(), on: z.boolean() }),
        output: z.object({ on: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const result = input.kind === "game"
            ? input.on
              ? await supabase.from("favorite_games").insert({ user_id: userId, game_id: input.id })
              : await supabase.from("favorite_games").delete().eq("user_id", userId).eq("game_id", input.id)
            : input.on
              ? await supabase.from("favorite_lists").insert({ user_id: userId, article_id: input.id })
              : await supabase.from("favorite_lists").delete().eq("user_id", userId).eq("article_id", input.id);
          // Already hearted from another device: the wanted state holds.
          if (result.error && result.error.code !== "23505") throw result.error;
          return { on: input.on };
        },
      }),
    ),
  },
});
