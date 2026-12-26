import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { friendStateOf } from "@/lib/phone-friends";
import { gameCover, gameImage } from "@/lib/stores";

export const Route = createFileRoute("/api/public/members/$username")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMember",
        summary: "A gamer's shared profile: their shared game lists and shared ratings, and where the caller stands with them.",
        input: z.object({ username: z.string().trim().min(1).max(40) }),
        output: z.object({
          userId: z.uuid(),
          username: z.string(),
          bio: z.string(),
          isMe: z.boolean(),
          friendState: z.enum(["none", "sent", "received", "friends"]),
          lists: z.array(z.object({ id: z.uuid(), title: z.string(), gameCount: z.number(), /** Up to three covers from the top of the list. */ covers: z.array(z.string()) })),
          ratings: z.array(z.object({ id: z.uuid(), gameTitle: z.string(), gameSlug: z.string(), rating: z.number(), review: z.string(), at: z.iso.datetime({ offset: true }) })),
        }),
        handler: async ({ input, supabase, userId }) => {
          // A gamer the caller blocked, or who blocked the caller, is not readable and answers as not found.
          const member = await supabase.from("community_members").select("user_id, username, bio").eq("username", input.username.toLowerCase()).neq("username", "").maybeSingle();
          if (member.error) throw member.error;
          if (!member.data) throw apiError(404, "Gamer not found");
          const other = member.data.user_id;
          const [links, lists, logs] = await Promise.all([
            supabase.from("friendships").select("requester_id, addressee_id, status").or(`and(requester_id.eq.${userId},addressee_id.eq.${other}),and(requester_id.eq.${other},addressee_id.eq.${userId})`),
            supabase.from("community_lists").select("id, title, game_ids").eq("user_id", other).eq("is_public", true).order("updated_at", { ascending: false }).order("id").limit(50),
            supabase.from("game_logs").select("id, rating, review, updated_at, games(title, slug, active)").eq("user_id", other).eq("is_public", true).eq("hidden", false).not("rating", "is", null).order("updated_at", { ascending: false }).order("id").limit(20),
          ]);
          if (links.error) throw links.error;
          if (lists.error) throw lists.error;
          if (logs.error) throw logs.error;

          // One lookup for the first three covers of every list.
          const coverIds = [...new Set(lists.data.flatMap((l) => l.game_ids.slice(0, 3)))];
          const art = new Map<string, string>();
          for (let i = 0; i < coverIds.length; i += 100) {
            const batch = await supabase.from("games").select("id, steam_app_id, image_url, cover_url").in("id", coverIds.slice(i, i + 100));
            if (batch.error) throw batch.error;
            for (const g of batch.data) { const src = gameCover(g) ?? gameImage(g); if (src) art.set(g.id, src); }
          }
          return {
            userId: other, username: member.data.username, bio: member.data.bio, isMe: other === userId,
            friendState: friendStateOf(links.data, userId, other),
            lists: lists.data.map((l) => ({ id: l.id, title: l.title, gameCount: l.game_ids.length, covers: l.game_ids.slice(0, 3).flatMap((id) => art.get(id) ?? []) })),
            ratings: logs.data.flatMap((r) => (r.games?.active && r.rating ? [{ id: r.id, gameTitle: r.games.title, gameSlug: r.games.slug, rating: r.rating, review: r.review, at: new Date(r.updated_at).toISOString() }] : [])),
          };
        },
      }),
    ),
  },
});
