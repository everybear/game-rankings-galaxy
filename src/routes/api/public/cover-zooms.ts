import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/cover-zooms")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listCoverZooms",
        summary: "The games whose tall card zooms in on the title, as on the website: how far, and the horizontal point it zooms toward.",
        public: true,
        output: z.object({
          /** `zoom` is 1 to 3; `focus` is a horizontal point from 0 to 100, null for the center. */
          games: z.array(z.object({ id: z.uuid(), zoom: z.number(), focus: z.number().nullable() })),
        }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase.from("games").select("id, cover_zoom, cover_focus").not("cover_zoom", "is", null).order("id").limit(1000);
          if (error) throw error;
          return { games: data.flatMap((row) => (row.cover_zoom === null ? [] : [{ id: row.id, zoom: Number(row.cover_zoom), focus: row.cover_focus }])) };
        },
      }),
    ),
  },
});
