import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { platformSections } from "@/lib/platforms";

export const Route = createFileRoute("/api/public/platforms")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listGamePlatforms",
        summary: "The game directory's platform sections (PC, PlayStation, Nintendo and so on) with how many games each holds.",
        public: true,
        output: z.object({
          sections: z.array(z.object({ name: z.string(), games: z.number(), platforms: z.array(z.object({ name: z.string(), games: z.number() })) })),
        }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase.rpc("game_platforms");
          if (error) throw error;
          return { sections: platformSections(data ?? []) };
        },
      }),
    ),
  },
});
