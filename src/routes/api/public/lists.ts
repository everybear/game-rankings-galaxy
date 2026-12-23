import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { PhoneListCard, paging } from "@/lib/api-schemas/phone";
import { listCardColumns, searchTerm, toListCard } from "@/lib/phone-api";

export const Route = createFileRoute("/api/public/lists")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listBestOfLists",
        summary: "Published best-of lists, newest first, optionally searched by title, genre or description.",
        public: true,
        input: z.object({ q: z.string().max(200).optional(), ...paging }),
        output: z.object({ lists: z.array(PhoneListCard), nextOffset: z.number().nullable() }),
        handler: async ({ input, supabase }) => {
          const offset = input.offset ?? 0;
          const limit = input.limit ?? 20;
          let query = supabase.from("articles").select(listCardColumns).eq("published", true);
          const term = searchTerm(input.q);
          if (term) query = query.or(`title.ilike.%${term}%,category.ilike.%${term}%,dek.ilike.%${term}%`);
          const { data, error } = await query.order("published_at", { ascending: false }).order("id").range(offset, offset + limit - 1);
          if (error) throw error;
          return { lists: data.map(toListCard), nextOffset: data.length === limit ? offset + data.length : null };
        },
      }),
    ),
  },
});
