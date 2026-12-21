import { z } from "zod";
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { isStoreLink } from "./rating-rules";

export const directoryGameSchema = z.object({
  title: z.string().trim().min(1, "Enter the game title.").max(120),
  genre: z.string().trim().min(1, "Enter a genre.").max(80),
  platforms: z.string().trim().min(1, "Enter the platforms.").max(120),
  summary: z.string().trim().min(1, "Write a short description.").max(600),
  store_url: z.string().trim().max(500).refine(isStoreLink, "Enter a secure https store link."),
  image_url: z.string().trim().max(1000).refine((s) => !s || isStoreLink(s), "Use a secure https artwork link."),
  keywords: z.string().trim().max(300),
});
export type DirectoryGame = z.infer<typeof directoryGameSchema>;
export type DirectoryCandidate = { id: string; title: string; slug: string; category: string; published: boolean; updated_at: string; score: number; already_added: boolean };
export type DirectoryChoice = Pick<DirectoryCandidate, "id" | "title" | "updated_at">;
export function canSelectDirectoryList(list: DirectoryCandidate, canPublish: boolean) {
  return !list.already_added && (!list.published || canPublish);
}
export function confirmedDirectoryLists(choices: readonly DirectoryChoice[]) {
  return [...new Map(choices.map((c) => [c.id, { id: c.id, updated_at: c.updated_at }])).values()];
}
export const directoryCandidatesQuery = (game: DirectoryGame | null, search: string, userId: string) => queryOptions({
  queryKey: ["articles", "directory-candidates", userId, game, search],
  enabled: game !== null,
  queryFn: async (): Promise<DirectoryCandidate[]> => {
    if (!game) return [];
    const { data, error } = await supabase.rpc("directory_list_candidates", { _game: game, _search: search });
    if (error) throw new Error(error.message);
    return data ?? [];
  },
});
