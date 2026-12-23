import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { PhoneGame, paging } from "@/lib/api-schemas/phone";
import { searchTerm, toPhoneGame } from "@/lib/phone-api";

export const Route = createFileRoute("/api/public/games")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listGames",
        summary: "The approved game directory, searched by title, filtered by platform section and sorted in the database.",
        public: true,
        input: z.object({ q: z.string().max(200).optional(), sort: z.enum(["az", "newest", "lists", "rated"]).optional(), platform: z.string().max(60).optional(), ...paging }),
        output: z.object({ games: z.array(PhoneGame), nextOffset: z.number().nullable() }),
        handler: async ({ input, supabase }) => {
          const offset = input.offset ?? 0;
          const limit = input.limit ?? 30;
          // `platform` is a directory section such as "Nintendo"; filtering, sorting and paging happen in the database.
          const { data, error } = await supabase.rpc("games_catalog", {
            _q: searchTerm(input.q), _sort: input.sort ?? "az", _limit: limit, _offset: offset,
            ...(input.platform?.trim() ? { _family: input.platform.trim() } : {}),
          });
          if (error) throw error;
          const rows = data ?? [];
          return { games: rows.map(toPhoneGame), nextOffset: rows.length === limit ? offset + rows.length : null };
        },
      }),
    ),
  },
});
