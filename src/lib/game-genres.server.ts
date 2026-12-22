import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { steamGenreRows } from "./game-genres";

/** Public store metadata only. Never reads a player's library or profile. */
export async function fillGameGenres(limit = 300): Promise<number> {
  const pending = await supabaseAdmin.from("games").select("steam_app_id").eq("active", true)
    .not("steam_app_id", "is", null).is("genres_checked_at", null).order("steam_app_id").limit(Math.min(limit, 300));
  if (pending.error || !pending.data?.length) return 0;
  try {
    const response = await fetch("https://api.steampowered.com/IStoreService/GetTagList/v1/?language=english", { signal: AbortSignal.timeout(15000) });
    if (!response.ok) return 0;
    const dictionary = await response.json() as { response?: { tags?: { tagid: number; name: string }[] } };
    if (!dictionary.response?.tags?.length) return 0;
    const tags = new Map(dictionary.response.tags.map((t) => [t.tagid, t.name]));
    const ids = [...new Set(pending.data.flatMap((g) => g.steam_app_id ? [g.steam_app_id] : []))];
    const rows: { a: number; genres: string[] }[] = [];
    for (let i = 0; i < ids.length; i += 100) {
      const batch = ids.slice(i, i + 100);
      const input = JSON.stringify({ ids: batch.map((appid) => ({ appid })), context: { language: "english", country_code: "US" }, data_request: { include_tag_count: 30 } });
      const answer = await fetch(`https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?${new URLSearchParams({ input_json: input })}`, { signal: AbortSignal.timeout(15000) });
      if (answer.ok) rows.push(...(steamGenreRows(await answer.json(), batch, tags) ?? []));
    }
    if (!rows.length) return 0;
    const saved = await supabaseAdmin.rpc("save_game_genres", { _rows: rows });
    return saved.error ? 0 : saved.data;
  } catch (error) {
    console.error("Game genre lookup failed", error instanceof Error ? error.message : error);
    return 0;
  }
}