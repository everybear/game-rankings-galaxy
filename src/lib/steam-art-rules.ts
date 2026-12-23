// Where Steam keeps a game's pictures. Older games use fixed file names; newer ones use names
// that only Steam's official store service reports, so the fixed addresses in steam.ts miss them.

/** Steam's own picture server; saved artwork addresses always start here. */
export const STEAM_ASSETS = "https://shared.akamai.steamstatic.com/store_item_assets/";
/** How many games one request to Steam asks about. */
export const STEAM_ART_BATCH = 100;

/** One game's saved artwork: wide picture and tall cover, each empty when Steam has none, plus its release year when Steam reports one. */
export type SteamArt = { a: number; w: string; t: string; y?: number };

/** The question for Steam's store service: only artwork and the release date, for these games. */
export function steamItemsQuery(appIds: readonly number[]): string {
  return JSON.stringify({
    ids: appIds.map((appid) => ({ appid })),
    context: { language: "english", country_code: "US" },
    data_request: { include_assets: true, include_release: true },
  });
}

/** The year a game first came out, from Steam's release block; undefined for unreleased games and unusable dates. */
export function steamReleaseYear(release: unknown): number | undefined {
  const block = record(release);
  if (!block || block["is_coming_soon"] === true) return undefined;
  const stamp = [block["original_release_date"], block["steam_release_date"]].find((v): v is number => typeof v === "number" && v > 0);
  if (stamp === undefined) return undefined;
  const year = new Date(stamp * 1000).getUTCFullYear();
  return year >= 1970 && year <= new Date().getUTCFullYear() + 1 ? year : undefined;
}

const fileName = /^[\w.-]+(?:\/[\w.-]+)*$/;
function record(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

/**
 * Reads Steam's answer into one row per game that was asked about, so a game Steam no longer
 * sells is still marked as looked up (with no pictures). Null when the answer is unusable.
 * An address is kept only when it sits in that game's own folder on Steam's picture server.
 */
export function steamArtwork(payload: unknown, asked: readonly number[]): SteamArt[] | null {
  const items = record(record(payload)?.["response"])?.["store_items"];
  if (!Array.isArray(items)) return null;
  const found = new Map<number, SteamArt>();
  for (const raw of items) {
    const item = record(raw);
    const assets = record(item?.["assets"]);
    const appId = item?.["appid"];
    const format = assets?.["asset_url_format"];
    if (!assets || item?.["success"] !== 1 || typeof appId !== "number" || typeof format !== "string") continue;
    if (!format.startsWith(`steam/apps/${appId}/`) || !format.includes("${FILENAME}")) continue;
    const address = (name: unknown) =>
      typeof name === "string" && fileName.test(name) && !name.includes("..") ? STEAM_ASSETS + format.replace("${FILENAME}", name) : "";
    const year = steamReleaseYear(item?.["release"]);
    found.set(appId, { a: appId, w: address(assets["header"]), t: address(assets["library_capsule_2x"]) || address(assets["library_capsule"]), ...(year ? { y: year } : {}) });
  }
  return asked.map((a) => found.get(a) ?? { a, w: "", t: "" });
}
