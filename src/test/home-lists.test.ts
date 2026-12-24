import { describe, expect, it } from "vitest";
import { christmasPicks, christmasRow, homeLists } from "@/lib/home-lists";

const list = (slug: string) => ({ slug });

describe("home page lists", () => {
  it("shows the weird Christmas lists and skips the search-keyword ones", () => {
    const newest = [
      "best-christmas-video-games",
      "best-games-for-people-who-secretly-root-for-the-grinch",
      "best-christmas-horror-games",
      "best-games-where-santa-is-having-a-terrible-year",
      "best-games-to-make-friends",
    ].map(list);
    expect(homeLists(newest).map((a) => a.slug)).toEqual([
      "best-games-for-people-who-secretly-root-for-the-grinch",
      "best-games-where-santa-is-having-a-terrible-year",
      "best-games-to-make-friends",
    ]);
  });

  it("still fills six places from older lists", () => {
    const many = ["best-games-with-christmas-events", ...Array.from({ length: 8 }, (_, i) => `list-${i}`)].map(list);
    expect(homeLists(many)).toHaveLength(6);
  });

  it("keeps all nine weird Christmas lists pinned however many newer lists exist", () => {
    const newer = Array.from({ length: 12 }, (_, i) => `new-list-${i}`);
    const all = [...newer, ...christmasPicks, "best-christmas-video-games"].map(list);
    expect(christmasRow(all).map((a) => a.slug)).toEqual([...christmasPicks]);
    expect(christmasPicks).toHaveLength(9);
  });

  it("orders the Christmas row by most recently published, like every other list of lists", () => {
    // Lists arrive newest first; the row must not fall back to the order they were pinned in.
    const newestFirst = [christmasPicks[8], "list-a", christmasPicks[0], christmasPicks[5]].map((slug) => list(String(slug)));
    expect(christmasRow(newestFirst).map((a) => a.slug)).toEqual([christmasPicks[8], christmasPicks[0], christmasPicks[5]]);
  });

  it("does not repeat a pinned Christmas list under the latest lists", () => {
    const all = [...christmasPicks, "list-a", "list-b"].map(list);
    expect(homeLists(all, 6, true).map((a) => a.slug)).toEqual(["list-a", "list-b"]);
    expect(homeLists(all, 6, false)).toHaveLength(6);
  });

  it("keeps the new search-keyword lists out of the latest lists", () => {
    const all = ["best-indie-games", "best-retro-games", "best-card-games", "best-crossplay-games", "best-low-end-pc-games", "list-a"].map(list);
    expect(homeLists(all).map((a) => a.slug)).toEqual(["list-a"]);
  });
});
