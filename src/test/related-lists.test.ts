import { describe, expect, it } from "vitest";
import type { Article } from "@/lib/articles";
import { relatedLists, relatedListSlugs } from "@/lib/related-lists";

const list = (slug: string, titles: string[], category = "Puzzle", published = true): Article => ({
  id: slug, slug, title: slug, category, published,
  dek: "", image_url: "", byline: "gameode team", published_at: null, updated_at: "",
  entries: titles.map((title) => ({ title, platforms: "PC", blurb: "" })),
});

describe("related recommendations on the ten new lists", () => {
  it("covers exactly the ten requested pages", () => {
    expect(relatedListSlugs.size).toBe(10);
    expect(relatedListSlugs.has("best-cozy-games-without-farming-on-pc")).toBe(true);
    expect(relatedListSlugs.has("best-puzzle-games")).toBe(false);
  });

  it("prefers shared games over category alone and ignores unrelated lists", () => {
    const source = list("source", ["Gorogoa", "The Room"]);
    expect(relatedLists(source, [
      list("category-only", ["Portal"]),
      list("unrelated", ["DOOM"], "Shooter"),
      list("two-shared", ["Gorogoa", "The Room"], "Story"),
      list("one-shared", ["Gorogoa"], "Story"),
    ]).map((item) => item.slug)).toEqual(["two-shared", "one-shared", "category-only"]);
  });

  it("excludes drafts and itself, and returns at most three", () => {
    const source = list("source", ["Gorogoa"]);
    const results = relatedLists(source, [source, list("draft", ["Gorogoa"], "Puzzle", false),
      ...["a", "b", "c", "d"].map((slug) => list(slug, ["Gorogoa"]))]);
    expect(results.map((item) => item.slug)).toEqual(["a", "b", "c"]);
  });

  it("matches game titles consistently without double-counting repeats", () => {
    const source = list("source", [" Gorogoa ", "The Room"]);
    const results = relatedLists(source, [list("repeated", ["GOROGOA", "Gorogoa"]), list("distinct", ["Gorogoa", "The Room"])]);
    expect(results.map((item) => item.slug)).toEqual(["distinct", "repeated"]);
  });
});