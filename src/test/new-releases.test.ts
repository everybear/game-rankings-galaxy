import { describe, expect, it } from "vitest";
import { chartAppIds, releasesToConsider } from "@/lib/new-releases-rules";

const now = new Date("2026-12-24T09:00:00Z");
const stamp = (date: string) => Date.parse(`${date}T00:00:00Z`) / 1000;
const item = (appid: number, name: string, released: string, extra: Record<string, unknown> = {}) => ({
  appid, success: 1, type: 0, name,
  release: { steam_release_date: stamp(released) },
  reviews: { summary_filtered: { percent_positive: 87 } },
  assets: { asset_url_format: `steam/apps/${appid}/\${FILENAME}?t=1`, header: "header.jpg" },
  ...extra,
});
const answer = (...items: unknown[]) => ({ response: { store_items: items } });

describe("new releases to consider", () => {
  it("reads each chart game once, in chart order", () => {
    const sellers = { response: { ranks: [{ appid: 10 }, { appid: 20 }] } };
    const played = { response: { ranks: [{ appid: 20 }, { appid: 30 }, { appid: "x" }] } };
    expect(chartAppIds(sellers, played, null)).toEqual([10, 20, 30]);
  });

  it("offers recent games the directory lacks, newest first", () => {
    const games = releasesToConsider(answer(item(1, "Older Hit", "2026-03-01"), item(2, "Fresh Hit", "2026-12-03"), item(3, "Already Listed", "2026-11-01")), [1, 2, 3], new Set([3]), now);
    expect(games.map((g) => g.title)).toEqual(["Fresh Hit", "Older Hit"]);
    expect(games[0]).toMatchObject({ appId: 2, released: "2026-12-03", storeUrl: "https://store.steampowered.com/app/2/", positive: 87, image: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2/header.jpg?t=1" });
  });

  it("leaves out games older than a year, unreleased games, hardware and demos", () => {
    const games = releasesToConsider(answer(
      item(1, "Old Favorite", "2025-12-01"),
      item(2, "Next Year's Game", "2026-12-20", { release: { steam_release_date: stamp("2026-12-20"), is_coming_soon: true } }),
      item(3, "Steam Deck", "2026-11-01", { type: 10 }),
      item(4, "Tiny Game Demo", "2026-11-01"),
      item(5, "Delisted", "2026-11-01", { success: 2 }),
    ), [1, 2, 3, 4, 5], new Set(), now);
    expect(games).toEqual([]);
  });

  it("offers nothing when Steam's answer is unusable", () => {
    expect(releasesToConsider({ response: {} }, [1], new Set(), now)).toEqual([]);
    expect(releasesToConsider(null, [1], new Set(), now)).toEqual([]);
  });
});
