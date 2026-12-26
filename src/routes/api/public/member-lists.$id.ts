import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { PhoneGame, paging } from "@/lib/api-schemas/phone";
import { gameColumns, toPhoneGame } from "@/lib/phone-api";

export const Route = createFileRoute("/api/public/member-lists/$id")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMemberList",
        summary: "A game list a gamer shares on their profile, with a page of its games in list order.",
        input: z.object({ id: z.uuid(), ...paging }),
        output: z.object({
          id: z.uuid(), title: z.string(), description: z.string(), userId: z.uuid(), username: z.string(), isMine: z.boolean(),
          gameCount: z.number(), games: z.array(PhoneGame), nextOffset: z.number().nullable(),
        }),
        handler: async ({ input, supabase, userId }) => {
          // Only shared lists: a private list answers as not found, also to its owner, who has their own list screen.
          const { data: list, error } = await supabase.from("community_lists").select("id, title, description, user_id, game_ids").eq("id", input.id).eq("is_public", true).maybeSingle();
          if (error) throw error;
          if (!list) throw apiError(404, "List not found");
          const owner = await supabase.from("community_members").select("username").eq("user_id", list.user_id).maybeSingle();
          if (owner.error) throw owner.error;
          if (!owner.data?.username) throw apiError(404, "List not found");
          const offset = input.offset ?? 0;
          const ids = list.game_ids.slice(offset, offset + (input.limit ?? 40));
          const rows = ids.length ? await supabase.from("games").select(gameColumns).in("id", ids) : null;
          if (rows?.error) throw rows.error;
          const byId = new Map((rows?.data ?? []).map((g) => [g.id, g]));
          const end = offset + ids.length;
          return {
            id: list.id, title: list.title, description: list.description, userId: list.user_id, username: owner.data.username, isMine: list.user_id === userId,
            gameCount: list.game_ids.length,
            games: ids.flatMap((id) => { const g = byId.get(id); return g ? [toPhoneGame(g)] : []; }),
            nextOffset: end < list.game_ids.length ? end : null,
          };
        },
      }),
    ),
  },
});
