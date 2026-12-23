import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers, apiPatch } from "@/lib/api-route";
import { PhoneGame, paging } from "@/lib/api-schemas/phone";
import { toggleListGame } from "@/lib/list-games";
import { gameColumns, toPhoneGame } from "@/lib/phone-api";

const Summary = z.object({ id: z.uuid(), title: z.string(), isPublic: z.boolean(), gameCount: z.number() });

export const Route = createFileRoute("/api/public/me/lists/$id")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMyList",
        summary: "One of the member's own game lists, with a page of its games in list order.",
        input: z.object({ id: z.uuid(), ...paging }),
        output: Summary.extend({ description: z.string(), games: z.array(PhoneGame), nextOffset: z.number().nullable() }),
        handler: async ({ input, supabase, userId }) => {
          const { data: list, error } = await supabase.from("community_lists").select("id, title, description, is_public, game_ids").eq("id", input.id).eq("user_id", userId).maybeSingle();
          if (error) throw error;
          if (!list) throw apiError(404, "List not found");
          const offset = input.offset ?? 0;
          const ids = list.game_ids.slice(offset, offset + (input.limit ?? 40));
          const rows = ids.length ? await supabase.from("games").select(gameColumns).in("id", ids) : null;
          if (rows?.error) throw rows.error;
          const byId = new Map((rows?.data ?? []).map((g) => [g.id, g]));
          const end = offset + ids.length;
          return {
            id: list.id, title: list.title, description: list.description, isPublic: list.is_public, gameCount: list.game_ids.length,
            games: ids.flatMap((id) => { const g = byId.get(id); return g ? [toPhoneGame(g)] : []; }),
            nextOffset: end < list.game_ids.length ? end : null,
          };
        },
      }),
      apiPatch({
        name: "updateMyList",
        summary: "Renames a list, shares or hides it, or adds or removes one game.",
        input: z.object({
          id: z.uuid(),
          title: z.string().trim().min(1).max(120).optional(),
          isPublic: z.boolean().optional(),
          addGameId: z.uuid().optional(),
          removeGameId: z.uuid().optional(),
        }),
        output: Summary.extend({ /** False when the game to add was already on the list. */ added: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { data: list, error } = await supabase.from("community_lists").select("id, game_ids").eq("id", input.id).eq("user_id", userId).maybeSingle();
          if (error) throw error;
          if (!list) throw apiError(404, "List not found");
          let ids = list.game_ids;
          let added = false;
          if (input.addGameId && !ids.includes(input.addGameId)) ({ ids, added } = toggleListGame(ids, input.addGameId));
          if (input.removeGameId && ids.includes(input.removeGameId)) ({ ids } = toggleListGame(ids, input.removeGameId));
          const saved = await supabase
            .from("community_lists")
            .update({ game_ids: ids, updated_at: new Date().toISOString(), ...(input.title === undefined ? {} : { title: input.title }), ...(input.isPublic === undefined ? {} : { is_public: input.isPublic }) })
            .eq("id", input.id).eq("user_id", userId)
            .select("id, title, is_public, game_ids").single();
          if (saved.error) throw saved.error;
          return { id: saved.data.id, title: saved.data.title, isPublic: saved.data.is_public, gameCount: saved.data.game_ids.length, added };
        },
      }),
      apiDelete({
        name: "deleteMyList",
        summary: "Deletes one of the member's own game lists.",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.literal(true) }),
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase.from("community_lists").delete().eq("id", input.id).eq("user_id", userId);
          if (error) throw error;
          return { ok: true as const };
        },
      }),
    ),
  },
});
