import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { canonicalArticleSlug } from "@/lib/article-urls";
import { PhoneGame } from "@/lib/api-schemas/phone";
import { gameColumns, plainText, siteUrl, toPhoneGame } from "@/lib/phone-api";

export const Route = createFileRoute("/api/public/games/$slug")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getGame",
        summary: "One game with the best-of lists it is on and its shared community score.",
        public: true,
        input: z.object({ slug: z.string().min(1).max(200) }),
        output: z.object({
          game: PhoneGame,
          webUrl: z.string(),
          lists: z.array(z.object({ slug: z.string(), title: z.string(), category: z.string() })),
          /** Average of the ratings members chose to share; null while there are none. */
          score: z.object({ average: z.number().nullable(), ratings: z.number() }),
        }),
        handler: async ({ input, supabase, request }) => {
          const { data: row, error } = await supabase.from("games").select(gameColumns).eq("slug", input.slug).eq("active", true).maybeSingle();
          if (error) throw error;
          if (!row) throw apiError(404, "Game not found");
          const [lists, score] = await Promise.all([supabase.rpc("game_lists", { _game: row.id }), supabase.rpc("game_community_rating", { _game: row.id })]);
          if (lists.error) throw lists.error;
          if (score.error) throw score.error;
          const rating = score.data?.[0];
          return {
            game: { ...toPhoneGame(row), summary: plainText(row.summary) },
            webUrl: `${siteUrl(request)}/games/${row.slug}`,
            lists: (lists.data ?? []).map((l) => ({ slug: canonicalArticleSlug(l.slug), title: l.title, category: l.category })),
            score: { average: rating?.ratings ? Number(rating.average) : null, ratings: Number(rating?.ratings ?? 0) },
          };
        },
      }),
    ),
  },
});
