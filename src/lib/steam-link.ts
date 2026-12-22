import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { addPicks, useViewer } from "@/lib/community";
import type { SteamGame } from "@/lib/steam-link-rules";

export const steamProfileUrl = (steamId: string) => `https://steamcommunity.com/profiles/${steamId}`;
/** Valve's own Steam logo, hotlinked straight from Steam's CDN and never copied into the site. */
export const steamLogo = "https://community.fastly.steamstatic.com/public/shared/images/header/logo_steam.svg";
export const steamListTitle = "My Steam library";

export const steamLinkQuery = (userId: string) => queryOptions({
  queryKey: ["community", "steam-link", userId],
  queryFn: async () => {
    const { data, error } = await supabase.from("steam_links").select("*").eq("user_id", userId).maybeSingle();
    if (error) throw Error(error.message);
    return data;
  },
});

export const steamGamesQuery = (userId: string) => queryOptions({
  queryKey: ["community", "steam-games", userId],
  staleTime: 5 * 60 * 1000,
  queryFn: async (): Promise<SteamGame[]> => {
    const rows: SteamGame[] = [];
    for (;;) {
      const { data, error } = await supabase.from("steam_games").select("app_id,owned,wishlisted,playtime_minutes").eq("user_id", userId).order("app_id").range(rows.length, rows.length + 999);
      if (error) throw Error(error.message);
      rows.push(...(data ?? []));
      if (!data || data.length < 1000) return rows;
    }
  },
});

/** The signed-in reader's own Steam games, keyed by Steam app number; empty for visitors and unconnected readers. */
export function useSteamLibrary(): Map<number, SteamGame> {
  const viewer = useViewer();
  const id = viewer.data?.id ?? "";
  const games = useQuery({ ...steamGamesQuery(id), enabled: !!id });
  return new Map((games.data ?? []).map((g) => [g.app_id, g]));
}

export type SteamPick = { id: string; title: string; app_id: number };

/** Directory games the reader owns on Steam, most played first. */
export const steamPicksQuery = (userId: string) => queryOptions({
  queryKey: ["community", "steam-picks", userId],
  queryFn: async (): Promise<SteamPick[]> => {
    const owned: { app_id: number; playtime_minutes: number }[] = [];
    for (;;) {
      const { data, error } = await supabase.from("steam_games").select("app_id,playtime_minutes").eq("user_id", userId).eq("owned", true).order("playtime_minutes", { ascending: false }).order("app_id").range(owned.length, owned.length + 999);
      if (error) throw Error(error.message);
      owned.push(...(data ?? []));
      if (!data || data.length < 1000) break;
    }
    const apps = owned.map((g) => g.app_id);
    const found: { id: string; title: string; steam_app_id: number | null }[] = [];
    for (let i = 0; i < apps.length; i += 200) {
      const { data, error: gamesError } = await supabase.from("games").select("id,title,steam_app_id").eq("active", true).in("steam_app_id", apps.slice(i, i + 200)).order("id").limit(1000);
      if (gamesError) throw Error(gamesError.message);
      found.push(...(data ?? []));
    }
    return apps.flatMap((app) => found.filter((g) => g.steam_app_id === app).map((g) => ({ id: g.id, title: g.title, app_id: app })));
  },
});

/** The reader's own "My Steam library" list, or null before they make it. */
export const steamListQuery = (userId: string) => queryOptions({
  queryKey: ["community", "steam-list", userId],
  queryFn: async () => {
    const { data, error } = await supabase.from("community_lists").select("id,game_ids,is_public").eq("user_id", userId).eq("title", steamListTitle).order("updated_at").order("id").limit(1).maybeSingle();
    if (error) throw Error(error.message);
    return data;
  },
});

export const steamBadgeQuery = (memberId: string) => queryOptions({
  queryKey: ["community", "steam-badge", memberId],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("member_steam_badge", { _user: memberId });
    if (error) throw Error(error.message);
    return data?.[0] ?? null;
  },
});

/** Puts every owned game into the reader's "My Steam library" list, adding to it when it already exists. Private unless the reader asks to show it. */
export async function importSteamLibrary(userId: string, picks: readonly SteamPick[], isPublic: boolean): Promise<{ added: number; isPublic: boolean }> {
  const { data: existing, error } = await supabase.from("community_lists").select("id,game_ids,is_public").eq("user_id", userId).eq("title", steamListTitle).order("updated_at").order("id").limit(1).maybeSingle();
  if (error) throw new Error("Your lists could not be read. Please try again.");
  const result = addPicks((existing?.game_ids ?? []).map((id) => ({ id })), picks.map((p) => ({ id: p.id })));
  const game_ids = result.picks.map((p) => p.id);
  const saved = existing
    ? await supabase.from("community_lists").update({ game_ids, updated_at: new Date().toISOString(), ...(isPublic ? { is_public: true } : {}) }).eq("id", existing.id).eq("user_id", userId)
    : await supabase.from("community_lists").insert({ user_id: userId, title: steamListTitle, description: "Games I own on Steam, most played first.", game_ids, is_public: isPublic });
  if (saved.error) throw new Error("Your list could not be saved. Please try again.");
  return { added: result.added, isPublic: isPublic || (existing?.is_public ?? false) };
}

/** A member's newest Steam achievements: their own always, someone else's only when that member chose to share them. */
export const steamAchievementsQuery = (memberId: string) => queryOptions({
  queryKey: ["community", "steam-achievements", memberId],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("member_steam_achievements", { _user: memberId });
    if (error) throw Error(error.message);
    return data ?? [];
  },
});

/** Steam achievements counted per game for one personal list whose owner ticked the box. */
export const listSteamAchievementsQuery = (listId: string) => queryOptions({
  queryKey: ["community", "list-steam-achievements", listId],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("list_steam_achievements", { _list: listId });
    if (error) throw Error(error.message);
    return data ?? [];
  },
});
