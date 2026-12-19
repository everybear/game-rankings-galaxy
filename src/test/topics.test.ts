import { describe, expect, it } from "vitest";
import type { Article } from "@/lib/articles";
import { findTopic, topicLists } from "@/lib/topics";

const list = (title: string, category = "Other", published = true): Article => ({
  id: title, slug: title, title, category, published, dek: "", image_url: "", byline: "", published_at: null, updated_at: "",
  entries: [{ title: "Cozy Puzzle Co-op", blurb: "relaxing", platforms: "PC" }],
});
describe("theme discovery", () => {
  it("groups cozy categories and peaceful themes without incidental game-name matches", () => {
    expect(topicLists(findTopic("cozy-games")!, [list("Games Like Stardew Valley", "Cozy"), list("Best Relaxing City Building Games"), list("Best Shooters")]).map(a => a.title)).toEqual(["Best Relaxing City Building Games", "Games Like Stardew Valley"]);
  });
  it("includes puzzle and escape-room lists", () => {
    expect(topicLists(findTopic("puzzle-games")!, [list("Best Escape Room Games"), list("Games Like Portal", "Puzzle"), list("Best Racing Games")])).toHaveLength(2);
  });
  it("recognizes co-op spellings and allows the same list in two themes", () => {
    const candidates = [list("Best Co-op Puzzle Games"), list("Best Coop Games"), list("Best Cooperative Games"), list("Games Like It Takes Two", "Co-op")];
    expect(topicLists(findTopic("co-op-games")!, candidates)).toHaveLength(4);
    expect(topicLists(findTopic("puzzle-games")!, candidates).map(a => a.title)).toEqual(["Best Co-op Puzzle Games"]);
  });
  it("never promotes unpublished lists and rejects unknown topics", () => {
    expect(topicLists(findTopic("cozy-games")!, [list("Best Cozy Games", "Cozy", false)])).toEqual([]);
    expect(findTopic("unknown")).toBeUndefined();
  });
});