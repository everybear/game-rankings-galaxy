import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** One row of the `game_platforms` RPC: a whole section when `platform` is null, otherwise one platform in it. */
export type PlatformRow = { family: string; family_position: number; platform: string | null; platform_position: number; games: number };
/** A directory section such as Nintendo, with the platforms that have games in it. */
export type PlatformSection = { name: string; games: number; platforms: { name: string; games: number }[] };

/** Groups the database's platform counts into sections, in the order the platform list defines. */
export function platformSections(rows: readonly PlatformRow[]): PlatformSection[] {
  const families = rows.filter((row) => row.platform === null && row.games > 0).sort((a, b) => a.family_position - b.family_position || a.family.localeCompare(b.family));
  return families.map((family) => ({
    name: family.family,
    games: family.games,
    platforms: rows
      .filter((row) => row.platform !== null && row.family === family.family && row.games > 0)
      .sort((a, b) => a.platform_position - b.platform_position)
      .map((row) => ({ name: row.platform ?? "", games: row.games })),
  }));
}

/** A short platform label for cards: the first few names, then how many more. Empty when a game has none. */
export function platformLine(platforms: readonly string[] | null | undefined, max = 2): string {
  const names = (platforms ?? []).filter(Boolean);
  if (names.length <= max) return names.join(", ");
  return `${names.slice(0, max).join(", ")} +${names.length - max}`;
}

/** The section and platform a directory address asks for; anything unknown falls back to everything. */
export function chosenPlatform(sections: readonly PlatformSection[], family: string | undefined, platform: string | undefined): { section: PlatformSection | null; platform: string | null } {
  const section = sections.find((s) => s.name.toLowerCase() === (family ?? "").trim().toLowerCase()) ?? null;
  const name = section?.platforms.find((p) => p.name.toLowerCase() === (platform ?? "").trim().toLowerCase())?.name ?? null;
  return { section, platform: name };
}

export const platformsQuery = () => queryOptions({
  queryKey: ["community", "platforms"],
  staleTime: 5 * 60 * 1000,
  queryFn: async (): Promise<PlatformSection[]> => {
    const { data, error } = await supabase.rpc("game_platforms");
    if (error) throw new Error(error.message);
    return platformSections(data ?? []);
  },
});

/** Where the classic console titles come from; shown wherever they are listed (CC BY-SA 4.0 asks for credit and a note of changes). */
export const classicSource = { name: "libretro-database", url: "https://github.com/libretro/libretro-database", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/" };
/** Where classic box art is shown from; it is linked, never copied, and belongs to each game's publisher. */
export const classicArtSource = { name: "libretro-thumbnails", url: "https://github.com/libretro-thumbnails/libretro-thumbnails" };
