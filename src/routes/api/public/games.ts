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
        summary: "The approved game directory, searched by title and sorted in the database.",
        public: true,
        input: z.object({ q: z.string().max(200).optional(), sort: z.enum(["az", "newest", "lists", "rated"]).optional(), ...paging }),
        output: z.object({ games: z.array(PhoneGame), nextOffset: z.number().nullable() }),
        handler: async ({ input, supabase }) => {
          const offset = input.offset ?? 0;
          const limit = input.limit ?? 30;
          let query = supabase.rpc("games_directory", { _genres: [], _match_all: false });
          const term = searchTerm(input.q);
          if (term) query = query.ilike("title", `%${term}%`);
          if (input.sort === "newest") query = query.order("release_year", { ascending: false, nullsFirst: false });
          if (input.sort === "lists") query = query.order("list_count", { ascending: false });
          if (input.sort === "rated") query = query.order("reader_score", { ascending: false, nullsFirst: false }).order("reader_votes", { ascending: false });
          const { data, error } = await query.order("title").order("id").range(offset, offset + limit - 1);
          if (error) throw error;
          const rows = data ?? [];
          return { games: rows.map(toPhoneGame), nextOffset: rows.length === limit ? offset + rows.length : null };
        },
      }),
    ),
  },
});
