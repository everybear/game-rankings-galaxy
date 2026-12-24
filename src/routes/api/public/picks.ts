import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { PhoneGame } from "@/lib/api-schemas/phone";
import { tasteLabel } from "@/lib/taste-label";
import { toPhoneGame } from "@/lib/phone-api";

const Picks = z.object({
  /** True when the picks come from the signed-in member's own favorites. */
  personal: z.boolean(),
  heading: z.string(),
  reason: z.string(),
  games: z.array(PhoneGame),
});

export const Route = createFileRoute("/api/public/picks")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getGamePicks",
        summary: "Game picks: from the genres of the member's favorites, else what the community rates and saves.",
        public: true,
        input: z.object({ limit: z.number().int().min(1).max(24).optional() }),
        output: Picks,
        handler: async ({ input, supabase, userId }) => {
          const limit = input.limit ?? 12;
          if (userId) {
            const mine = await supabase.rpc("recommended_games", { _limit: limit });
            if (mine.error) throw mine.error;
            if (mine.data?.length) {
              return { personal: true, heading: "Recommended for you", reason: `${tasteLabel(mine.data) ?? "Based on your favorite games"}.`, games: mine.data.map(toPhoneGame) };
            }
          }
          const trending = await supabase.rpc("trending_games", { _limit: limit });
          if (trending.error) throw trending.error;
          if (trending.data?.length) {
            return { personal: false, heading: "Popular with gamers", reason: "New releases and what gameode members are rating and saving right now.", games: trending.data.map(toPhoneGame) };
          }
          const favorites = await supabase.rpc("community_favorites", { _limit: limit });
          if (favorites.error) throw favorites.error;
          return { personal: false, heading: "Popular with gamers", reason: "The games gameode members rate highest.", games: (favorites.data ?? []).map(toPhoneGame) };
        },
      }),
    ),
  },
});
