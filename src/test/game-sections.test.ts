import { describe, expect, it } from "vitest";

import { listNotes, similarEntries } from "@/lib/game-sections";

const entry = (title: string, blurb = "", store_url?: string) => ({ title, platforms: "PC", blurb, ...(store_url ? { store_url } : {}) });
const game = { title: "Wuthering Waves", steam_app_id: 3513350 };
const lists = [
  { slug: "like-genshin", title: "Games Like Genshin Impact", article: { entries: [entry("Wuthering Waves", "Fast, parry-heavy combat."), entry("Tower of Fantasy"), entry("Honkai: Star Rail")] } },
  { slug: "gacha", title: "Best Gacha Games", article: { entries: [entry("Honkai: Star Rail"), entry("WuWa", "Great on a controller.", "https://store.steampowered.com/app/3513350/"), entry("Honkai: Star Rail")] } },
  { slug: "no-note", title: "Open Worlds", article: { entries: [entry(" wuthering waves ")] } },
  { slug: "missing", title: "Gone", article: null },
];

describe("game page sections", () => {
  it("quotes only what editors wrote about this game, matched by Steam page or title", () => {
    expect(listNotes(game, lists)).toEqual([
      { slug: "like-genshin", list: "Games Like Genshin Impact", note: "Fast, parry-heavy combat." },
      { slug: "gacha", list: "Best Gacha Games", note: "Great on a controller." },
    ]);
  });
  it("shows nothing for a game no list wrote about", () => {
    expect(listNotes({ title: "Unknown", steam_app_id: null }, lists)).toEqual([]);
  });
  it("ranks similar games by how many lists they share, never the game itself", () => {
    const similar = similarEntries(game, lists);
    expect(similar.map((s) => [s.title, s.shared])).toEqual([["Honkai: Star Rail", 2], ["Tower of Fantasy", 1]]);
  });
});
