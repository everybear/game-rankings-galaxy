import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { canonicalArticleSlug, legacyArticleSlug } from "@/lib/article-urls";
import { entryImage } from "@/lib/stores";
import { isStoreLink } from "@/lib/rating-rules";
import { steamAppId } from "@/lib/steam";
import { rankByReaders } from "@/lib/ranking";
import { entriesOf, matchEntryGame, plainText, siteUrl, storeButton } from "@/lib/phone-api";

const Entry = z.object({
  rank: z.number(),
  title: z.string(),
  platforms: z.string(),
  blurb: z.string(),
  image: z.string().nullable(),
  storeUrl: z.string().nullable(),
  storeLabel: z.string().nullable(),
  affiliate: z.boolean(),
  /** The game's own page in the directory, when it has one. */
  gameId: z.uuid().nullable(),
  gameSlug: z.string().nullable(),
  /** Readers' average for this game on this list; null while nobody has rated it. */
  score: z.object({ average: z.number(), votes: z.number() }).nullable().optional(),
  /** The signed-in reader's own stars for it, 1 to 5; null when they have not rated it or are signed out. */
  myRating: z.number().nullable().optional(),
});

const columns = "id, slug, title, dek, category, byline, entries, published_at";

export const Route = createFileRoute("/api/public/lists/$slug")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getBestOfList",
        summary: "One published best-of list with its games in readers' order.",
        public: true,
        input: z.object({ slug: z.string().min(1).max(200) }),
        output: z.object({
          id: z.uuid(), slug: z.string(), title: z.string(), dek: z.string(), category: z.string(), byline: z.string(),
          webUrl: z.string(), entries: z.array(Entry),
          /** Readers' average for the whole list; null while nobody has rated it. */
          listScore: z.object({ average: z.number(), votes: z.number() }).nullable().optional(),
          /** The signed-in reader's own stars for the whole list; null when they have not rated it or are signed out. */
          myListRating: z.number().nullable().optional(),
        }),
        handler: async ({ input, supabase, request, userId }) => {
          const slug = canonicalArticleSlug(input.slug);
          let found = await supabase.from("articles").select(columns).eq("published", true).eq("slug", slug).maybeSingle();
          if (found.error) throw found.error;
          const legacy = legacyArticleSlug(slug);
          if (!found.data && legacy) {
            found = await supabase.from("articles").select(columns).eq("published", true).eq("slug", legacy).maybeSingle();
            if (found.error) throw found.error;
          }
          const row = found.data;
          if (!row) throw apiError(404, "List not found");
          const entries = entriesOf(row.entries);

          const scores = await supabase.rpc("article_scores", { _article: row.id });
          if (scores.error) throw scores.error;
          const readerScores = (scores.data ?? []).map((s) => ({ title: s.entry_title, average: Number(s.average), votes: Number(s.votes) }));
          const ranked = rankByReaders(entries, readerScores);
          const scoreOf = new Map(readerScores.map((s) => [s.title, { average: s.average, votes: s.votes }]));
          // Only the caller's own stars; the function answers nothing for anyone else.
          const mine = new Map<string, number>();
          if (userId) {
            const own = await supabase.rpc("my_list_ratings", { _article: row.id });
            if (own.error) throw own.error;
            for (const r of own.data ?? []) mine.set(r.entry_title, r.rating);
          }

          const apps = [...new Set(entries.flatMap((e) => { const id = steamAppId(e.store_url); return id === null ? [] : [id]; }))];
          const titles = [...new Set(entries.map((e) => e.title.trim()).filter(Boolean))];
          const base = () => supabase.from("games").select("id, slug, title, steam_app_id").eq("active", true).limit(1000);
          const [byApp, byTitle] = await Promise.all([apps.length ? base().in("steam_app_id", apps) : null, titles.length ? base().in("title", titles) : null]);
          if (byApp?.error) throw byApp.error;
          if (byTitle?.error) throw byTitle.error;
          const games = [...(byApp?.data ?? []), ...(byTitle?.data ?? [])];

          const whole = await supabase.rpc("list_score", { _article: row.id });
          if (whole.error) throw whole.error;
          const wholeVotes = Number(whole.data?.[0]?.votes ?? 0);
          let myListRating: number | null = null;
          if (userId) {
            const own = await supabase.from("list_ratings").select("rating").eq("article_id", row.id).eq("user_id", userId).maybeSingle();
            if (own.error) throw own.error;
            myListRating = own.data?.rating ?? null;
          }

          const canonical = canonicalArticleSlug(row.slug);
          return {
            listScore: wholeVotes ? { average: Number(whole.data?.[0]?.average), votes: wholeVotes } : null, myListRating,
            id: row.id, slug: canonical, title: row.title, dek: plainText(row.dek), category: row.category, byline: row.byline,
            webUrl: `${siteUrl(request)}/articles/${canonical}`,
            entries: ranked.map(({ game: entry, rank }) => {
              const storeUrl = isStoreLink(entry.store_url) ? entry.store_url.trim() : null;
              const store = storeButton(storeUrl);
              const game = matchEntryGame(games, entry);
              return {
                rank, title: entry.title, platforms: entry.platforms ?? "", blurb: plainText(entry.blurb ?? ""), image: entryImage(entry),
                storeUrl, storeLabel: store.label, affiliate: store.affiliate, gameId: game?.id ?? null, gameSlug: game?.slug ?? null,
                score: scoreOf.get(entry.title) ?? null, myRating: mine.get(entry.title) ?? null,
              };
            }),
          };
        },
      }),
    ),
  },
});
