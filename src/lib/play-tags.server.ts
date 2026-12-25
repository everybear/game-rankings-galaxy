import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { steamPlayTags, type PlayTag } from "./play-tags";

/** An unavailable or malformed store answer stays unchecked, not an empty set of facts. */
export function storePlayTags(body: unknown, appId: number): PlayTag[] | null {
  if (!body || typeof body !== "object") return null;
  const item = (body as Record<string, unknown>)[String(appId)];
  if (!item || typeof item !== "object") return null;
  const result = item as Record<string, unknown>;
  if (result["success"] !== true || !result["data"] || typeof result["data"] !== "object") return null;
  const categories = (result["data"] as Record<string, unknown>)["categories"];
  if (!Array.isArray(categories)) return null;
  const ids: number[] = [];
  for (const category of categories) {
    if (!category || typeof category !== "object" || typeof category["id"] !== "number") return null;
    ids.push(category["id"]);
  }
  return steamPlayTags(ids);
}

/** Bounded public metadata lookup, alongside existing Steam checks; never blocks them on failure. */
export async function fillPlayTags(limit = 18): Promise<number> {
  try {
    const pending = await supabaseAdmin.from("games").select("id,steam_app_id")
      .eq("active", true).not("steam_app_id", "is", null).is("play_checked_at", null)
      .order("steam_app_id").order("id").limit(Math.max(1, Math.min(limit, 18)));
    if (pending.error || !pending.data?.length) return 0;
    let saved = 0;
    for (let i = 0; i < pending.data.length; i += 6) {
      const counts = await Promise.all(pending.data.slice(i, i + 6).map(async (game) => {
        try {
          const appId = game.steam_app_id;
          if (!appId || !Number.isSafeInteger(appId) || appId < 1) return 0;
          const response = await fetch(`https://store.steampowered.com/api/appdetails?appids=${appId}&filters=categories&l=english&cc=us`, {
            signal: AbortSignal.timeout(3000),
          });
          if (!response.ok) return 0;
          const tags = storePlayTags(await response.json(), appId);
          if (tags === null) return 0;
          const update = await supabaseAdmin.from("games").update({ play_tags: tags, play_checked_at: new Date().toISOString() })
            .eq("id", game.id).is("play_checked_at", null).select("id");
          return update.error ? 0 : (update.data?.length ?? 0);
        } catch {
          return 0;
        }
      }));
      saved += counts.reduce((sum, count) => sum + count, 0);
    }
    return saved;
  } catch {
    return 0;
  }
}