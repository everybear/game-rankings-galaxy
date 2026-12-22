import { z } from "zod";
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { isStoreLink } from "./rating-rules";
import { steamAppId } from "./steam";

export const directoryGameSchema = z.object({
  title: z.string().trim().min(1, "Enter the game title.").max(120),
  genre: z.string().trim().min(1, "Enter a genre.").max(80),
  platforms: z.string().trim().min(1, "Enter the platforms.").max(120),
  summary: z.string().trim().min(1, "Write a short description.").max(600),
  store_url: z.string().trim().max(500).refine(isStoreLink, "Enter a secure https store link."),
  image_url: z.string().trim().max(1000).refine((s) => !s || isStoreLink(s), "Use a secure https artwork link."),
  keywords: z.string().trim().max(300),
}).superRefine((game, ctx) => {
  if (steamAppId(game.store_url) === null && new Set(game.genre.split(",").map((g) => g.trim().toLowerCase()).filter(Boolean)).size < 3) {
    ctx.addIssue({ code: "custom", path: ["genre"], message: "Enter at least three verified genres or gameplay styles, separated by commas." });
  }
});
export type DirectoryGame = z.infer<typeof directoryGameSchema>;
export type DirectoryDuplicate = { slug: string; title: string; active: boolean };

/** Finds the same directory title case-insensitively, or the same Steam game under another title. */
export async function findDirectoryDuplicate(game: DirectoryGame): Promise<DirectoryDuplicate | null> {
  const title = game.title.trim().replace(/[\\%_]/g, "\\$&");
  const appId = steamAppId(game.store_url);
  const titleRequest = supabase.from("games").select("slug, title, active").ilike("title", title).order("id").limit(1);
  const steamRequest = appId !== null && appId > 0
    ? supabase.from("games").select("slug, title, active").eq("steam_app_id", appId).order("id").limit(1)
    : null;
  const [titleResult, steamResult] = await Promise.all([titleRequest, steamRequest]);
  if (titleResult.error || steamResult?.error) {
    throw new Error("Could not check whether this game is already in the directory. Nothing was saved. Please try again.");
  }
  return steamResult?.data?.[0] ?? titleResult.data[0] ?? null;
}

export type DirectoryCandidate = { id: string; title: string; slug: string; category: string; published: boolean; updated_at: string; score: number; already_added: boolean };
export type DirectoryChoice = Pick<DirectoryCandidate, "id" | "title" | "updated_at">;
export function canSelectDirectoryList(list: DirectoryCandidate, canPublish: boolean) {
  return !list.already_added && (!list.published || canPublish);
}
export function confirmedDirectoryLists(choices: readonly DirectoryChoice[]) {
  return [...new Map(choices.map((c) => [c.id, { id: c.id, updated_at: c.updated_at }])).values()];
}
export const DIRECTORY_APPROVAL_PAGE_SIZE = 50;
export type PendingDirectoryGame = { id: string; slug: string; title: string; steam_app_id: number; store_url: string; image_url: string; genres: string[] };

/** Steam-imported games waiting for this writer's review; public discovery only includes approved games. */
export const pendingDirectoryGamesQuery = (userId: string, requestedPage: number) => queryOptions({
  queryKey: ["community", "directory-pending", userId, requestedPage],
  queryFn: async () => {
    const page = Math.max(1, Math.floor(requestedPage));
    const from = (page - 1) * DIRECTORY_APPROVAL_PAGE_SIZE;
    const { data, error, count } = await supabase.rpc("pending_directory_games", {}, { count: "exact" })
      .order("title").order("id").range(from, from + DIRECTORY_APPROVAL_PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    const total = count ?? data?.length ?? 0;
    return { games: (data ?? []) as PendingDirectoryGame[], total, pages: Math.max(1, Math.ceil(total / DIRECTORY_APPROVAL_PAGE_SIZE)) };
  },
});

export const directoryCandidatesQuery = (game: DirectoryGame | null, search: string, userId: string) => queryOptions({
  queryKey: ["articles", "directory-candidates", userId, game, search],
  enabled: game !== null,
  queryFn: async (): Promise<DirectoryCandidate[]> => {
    if (!game) return [];
    const { data, error } = await supabase.rpc("directory_list_candidates", { _game: { ...game, genre: game.genre.split(",")[0]?.trim() ?? game.genre }, _search: search });
    if (error) throw new Error(error.message);
    return data ?? [];
  },
});
