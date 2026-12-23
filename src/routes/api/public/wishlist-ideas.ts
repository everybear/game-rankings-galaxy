import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { PhoneGame } from "@/lib/api-schemas/phone";
import { toPhoneGame } from "@/lib/phone-api";
import { fillIdeas, WISHLIST_IDEAS } from "@/lib/wishlist-ideas";

export const Route = createFileRoute("/api/public/wishlist-ideas")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listWishlistIdeas",
        summary: "Games to tick onto a Christmas wishlist: what is trending, topped up with the games on the most lists.",
        public: true,
        input: z.object({ limit: z.number().int().min(1).max(24).optional() }),
        output: z.object({ games: z.array(PhoneGame) }),
        handler: async ({ input, supabase }) => {
          const limit = input.limit ?? WISHLIST_IDEAS;
          const trending = await supabase.rpc("trending_games", { _limit: limit });
          if (trending.error) throw trending.error;
          const hot = (trending.data ?? []).map(toPhoneGame);
          if (hot.length >= limit) return { games: hot };
          const popular = await supabase.rpc("games_directory", { _genres: [], _match_all: false }).order("list_count", { ascending: false }).order("title").order("id").range(0, limit * 2 - 1);
          if (popular.error) throw popular.error;
          return { games: fillIdeas(hot, (popular.data ?? []).map(toPhoneGame), limit) };
        },
      }),
    ),
  },
});
