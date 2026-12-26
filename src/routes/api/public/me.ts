import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiGet, apiHandlers } from "@/lib/api-route";
import { achievementThread } from "@/lib/achievements";
import { canonicalArticleSlug } from "@/lib/article-urls";
import { PhoneGame, PhoneMyList } from "@/lib/api-schemas/phone";
import { gameColumns, toPhoneGame } from "@/lib/phone-api";
import { gameCover, gameImage } from "@/lib/stores";

export const Route = createFileRoute("/api/public/me")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMe",
        summary: "The signed-in member's profile, newest favorites and own game lists.",
        output: z.object({
          /** Null until the member picks a gamer username; lists need one. */
          username: z.string().nullable(),
          bio: z.string(),
          favoriteGames: z.array(PhoneGame),
          favoriteLists: z.array(z.object({ id: z.uuid(), slug: z.string(), title: z.string(), category: z.string() })),
          lists: z.array(PhoneMyList),
          /** Approved game suggestions the member has not closed the notice for yet. */
          suggestionNotices: z.array(z.object({ id: z.uuid(), gameTitle: z.string(), listTitle: z.string(), listSlug: z.string() })),
          /** Friend requests waiting for the member's answer. */
          friendRequests: z.number(),
          /** Earned achievements, newest first, each once, with the words to show. */
          achievements: z.array(z.object({ id: z.uuid(), kicker: z.string(), title: z.string(), message: z.string(), earnedAt: z.iso.datetime({ offset: true }) })),
        }),
        handler: async ({ supabase, userId }) => {
          const [member, games, favLists, lists, notices, earned, asks] = await Promise.all([
            supabase.from("community_members").select("username, bio").eq("user_id", userId).maybeSingle(),
            supabase.from("favorite_games").select(`created_at, games(${gameColumns}, active)`).eq("user_id", userId).order("created_at", { ascending: false }).order("game_id").limit(30),
            supabase.from("favorite_lists").select("created_at, articles(id, slug, title, category, published)").eq("user_id", userId).order("created_at", { ascending: false }).order("article_id").limit(30),
            supabase.from("community_lists").select("id, title, is_public, game_ids").eq("user_id", userId).order("updated_at", { ascending: false }).order("id").limit(200),
            supabase.rpc("my_suggestion_notices"),
            supabase.from("achievements").select("id, key, created_at").eq("user_id", userId).order("created_at", { ascending: false }).order("id").limit(200),
            supabase.from("friendships").select("requester_id", { count: "exact", head: true }).eq("addressee_id", userId).eq("status", "pending"),
          ]);
          for (const result of [member, games, favLists, lists, notices, earned, asks]) if (result.error) throw result.error;

          // One lookup for the first three covers of every list.
          const coverIds = [...new Set((lists.data ?? []).flatMap((l) => l.game_ids.slice(0, 3)))];
          const art = new Map<string, string>();
          for (let i = 0; i < coverIds.length; i += 100) {
            const batch = await supabase.from("games").select("id, steam_app_id, image_url, cover_url").in("id", coverIds.slice(i, i + 100));
            if (batch.error) throw batch.error;
            for (const g of batch.data) { const src = gameCover(g) ?? gameImage(g); if (src) art.set(g.id, src); }
          }
          return {
            username: member.data?.username ?? null,
            bio: member.data?.bio ?? "",
            favoriteGames: (games.data ?? []).flatMap((r) => (r.games && r.games.active ? [toPhoneGame(r.games)] : [])),
            favoriteLists: (favLists.data ?? []).flatMap((r) => (r.articles?.published ? [{ id: r.articles.id, slug: canonicalArticleSlug(r.articles.slug), title: r.articles.title, category: r.articles.category }] : [])),
            lists: (lists.data ?? []).map((l) => ({
              id: l.id, title: l.title, isPublic: l.is_public, gameCount: l.game_ids.length,
              covers: l.game_ids.slice(0, 3).flatMap((id) => art.get(id) ?? []),
            })),
            friendRequests: asks.count ?? 0,
            suggestionNotices: (notices.data ?? []).map((n) => ({ id: n.id, gameTitle: n.game_title, listTitle: n.list_title, listSlug: canonicalArticleSlug(n.list_slug) })),
            achievements: achievementThread(earned.data ?? []).map((a) => ({ id: a.id, kicker: a.kicker, title: a.title, message: a.message, earnedAt: new Date(a.at).toISOString() })),
          };
        },
      }),
      apiDelete({
        name: "deleteMyAccount",
        summary: "Deletes the caller's own account and everything saved with it.",
        output: z.object({ ok: z.literal(true) }),
        handler: async ({ userId }) => {
          const { deleteOwnAccount } = await import("@/lib/phone-account.server");
          await deleteOwnAccount(userId);
          return { ok: true as const };
        },
      }),
    ),
  },
});
