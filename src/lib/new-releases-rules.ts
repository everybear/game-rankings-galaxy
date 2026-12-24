// "New releases to consider" in the writers' dashboard: recent games from Steam's own weekly
// best-seller and most-played charts that the game directory does not have yet.
import { steamArtwork } from "./steam-art-rules";
import { steamStoreUrl } from "./steam";

/** How far back a release still counts as new. */
export const NEW_RELEASE_DAYS = 365;
/** How many games the dashboard offers at once. */
export const NEW_RELEASES_SHOWN = 30;
/** How many chart games one lookup asks Steam about. */
export const NEW_RELEASE_LOOKUP = 200;

/** One game offered to writers. Everything here is Steam's own public store data. */
export type NewRelease = {
  appId: number;
  title: string;
  /** Release day as YYYY-MM-DD. */
  released: string;
  storeUrl: string;
  /** Wide picture on Steam's picture server, empty when Steam reports none. */
  image: string;
  /** Share of positive Steam reviews, when Steam reports one. */
  positive: number | null;
  earlyAccess: boolean;
};

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

/** The games named by a Steam chart answer (best sellers or most played), in chart order, each once. */
export function chartAppIds(...charts: unknown[]): number[] {
  const ids = new Set<number>();
  for (const chart of charts) {
    const ranks = record(record(chart)?.["response"])?.["ranks"];
    if (!Array.isArray(ranks)) continue;
    for (const rank of ranks) {
      const id = record(rank)?.["appid"];
      if (typeof id === "number" && Number.isInteger(id) && id > 0) ids.add(id);
    }
  }
  return [...ids].slice(0, NEW_RELEASE_LOOKUP);
}

/** The question for Steam's store service: names, release dates, review summaries and pictures. */
export function newReleasesQuery(appIds: readonly number[]): string {
  return JSON.stringify({
    ids: appIds.map((appid) => ({ appid })),
    context: { language: "english", country_code: "US" },
    data_request: { include_assets: true, include_release: true, include_basic_info: true, include_reviews: true },
  });
}

const notAGame = /\b(demo|playtest|soundtrack|dedicated server)\b/i;

/**
 * Picks what to offer from Steam's answer: released games only (no hardware, add-ons, demos or
 * unreleased titles), out within the last year, and not already in the directory. Newest first.
 */
export function releasesToConsider(payload: unknown, asked: readonly number[], known: ReadonlySet<number>, now: Date): NewRelease[] {
  const items = record(record(payload)?.["response"])?.["store_items"];
  if (!Array.isArray(items)) return [];
  const pictures = new Map((steamArtwork(payload, asked) ?? []).map((art) => [art.a, art.w]));
  const oldest = now.getTime() - NEW_RELEASE_DAYS * 24 * 60 * 60 * 1000;
  const found = new Map<number, NewRelease>();
  for (const raw of items) {
    const item = record(raw);
    const appId = item?.["appid"];
    const title = item?.["name"];
    const release = record(item?.["release"]);
    if (!item || !release || typeof appId !== "number" || typeof title !== "string" || !title.trim()) continue;
    // Steam marks games with type 0; hardware, add-ons and software carry other numbers.
    if (item["success"] !== 1 || item["type"] !== 0 || known.has(appId) || found.has(appId)) continue;
    if (release["is_coming_soon"] === true || notAGame.test(title)) continue;
    const stamp = [release["original_release_date"], release["steam_release_date"]].find((v): v is number => typeof v === "number" && v > 0);
    if (stamp === undefined) continue;
    const at = stamp * 1000;
    if (at < oldest || at > now.getTime()) continue;
    const positive = record(record(item["reviews"])?.["summary_filtered"])?.["percent_positive"];
    found.set(appId, {
      appId,
      title: title.trim().slice(0, 120),
      released: new Date(at).toISOString().slice(0, 10),
      storeUrl: steamStoreUrl(appId),
      image: pictures.get(appId) ?? "",
      positive: typeof positive === "number" && positive >= 0 && positive <= 100 ? Math.round(positive) : null,
      earlyAccess: release["is_early_access"] === true,
    });
  }
  return [...found.values()].sort((a, b) => b.released.localeCompare(a.released) || a.title.localeCompare(b.title)).slice(0, NEW_RELEASES_SHOWN);
}
