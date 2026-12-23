import { describe, expect, it } from "vitest";
import { homeLists } from "@/lib/home-lists";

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
});
