import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { STEAM_ART_BATCH, steamArtwork, steamItemsQuery, type SteamArt } from "./steam-art-rules";

async function askSteam(appIds: number[]): Promise<SteamArt[] | null> {
  try {
    const query = new URLSearchParams({ input_json: steamItemsQuery(appIds) });
    const response = await fetch(`https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?${query.toString()}`, { headers: { accept: "application/json" } });
    if (!response.ok) {
      console.error(`Steam artwork request failed [${response.status}]`);
      return null;
    }
    return steamArtwork(await response.json(), appIds);
  } catch (error) {
    console.error("Steam artwork request failed", error instanceof Error ? error.message : error);
    return null;
  }
}

/**
 * Asks Steam's official store service where games keep their pictures and saves the answer, once per game.
 * With a reader: their Steam games; without: any Steam game in the directory. Never throws: a game that
 * could not be looked up stays waiting for the next run. Returns how many games were looked up.
 */
export async function fillSteamArtwork(userId: string | null, limit: number): Promise<number> {
  const pending = await supabaseAdmin.rpc("steam_art_pending", { _user: userId as string, _limit: limit });
  if (pending.error) {
    console.error("steam artwork queue failed", pending.error.message);
    return 0;
  }
  const ids = (pending.data ?? []).map((row) => row.app_id);
  const batches: number[][] = [];
  for (let i = 0; i < ids.length; i += STEAM_ART_BATCH) batches.push(ids.slice(i, i + STEAM_ART_BATCH));
  const rows = (await Promise.all(batches.map(askSteam))).flatMap((answer) => answer ?? []);
  if (!rows.length) return 0;
  const saved = await supabaseAdmin.rpc("save_steam_artwork", { _rows: rows });
  if (saved.error) {
    console.error("steam artwork save failed", saved.error.message);
    return 0;
  }
  return rows.length;
}
