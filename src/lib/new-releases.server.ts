import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { chartAppIds, newReleasesQuery, releasesToConsider, type NewRelease } from "./new-releases-rules";

export type NewReleasesResult = { ok: true; games: NewRelease[] } | { ok: false };

async function steamJson(url: string): Promise<unknown | null> {
  try {
    const response = await fetch(url, { headers: { accept: "application/json" } });
    if (!response.ok) {
      console.error(`Steam charts request failed [${response.status}]`);
      return null;
    }
    return await response.json();
  } catch (error) {
    console.error("Steam charts request failed", error instanceof Error ? error.message : error);
    return null;
  }
}

/**
 * Recent games from Steam's public weekly charts that the directory lacks. Reads only Steam's store
 * catalog (no player data) and the directory as the calling writer sees it; saves nothing.
 */
export async function findNewReleases(caller: SupabaseClient<Database>): Promise<NewReleasesResult> {
  const sellers = new URLSearchParams({ input_json: JSON.stringify({ country_code: "US", context: { language: "english", country_code: "US" }, page_start: 0, page_count: 100 }) });
  const [topSellers, mostPlayed] = await Promise.all([
    steamJson(`https://api.steampowered.com/IStoreTopSellersService/GetWeeklyTopSellers/v1/?${sellers.toString()}`),
    steamJson("https://api.steampowered.com/ISteamChartsService/GetMostPlayedGames/v1/"),
  ]);
  const ids = chartAppIds(topSellers, mostPlayed);
  if (!ids.length) return { ok: false };

  const details = await steamJson(`https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?${new URLSearchParams({ input_json: newReleasesQuery(ids) }).toString()}`);
  if (!details) return { ok: false };

  // Games waiting for approval count as known too; writers may read them.
  const existing = await caller.from("games").select("steam_app_id").in("steam_app_id", ids);
  if (existing.error) {
    console.error("new releases directory lookup failed", existing.error.message);
    return { ok: false };
  }
  const known = new Set((existing.data ?? []).flatMap((row) => (row.steam_app_id === null ? [] : [row.steam_app_id])));
  return { ok: true, games: releasesToConsider(details, ids, known, new Date()) };
}
