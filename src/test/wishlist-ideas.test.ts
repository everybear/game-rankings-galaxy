import { describe, expect, it } from "vitest";

import { fillIdeas } from "@/lib/wishlist-ideas";

const g = (id: string) => ({ id });

describe("wishlist ideas", () => {
  it("offers trending games first and tops up with popular ones, never twice", () => {
    expect(fillIdeas([g("a"), g("b")], [g("b"), g("c"), g("d")], 4).map((x) => x.id)).toEqual(["a", "b", "c", "d"]);
  });
  it("stops at the limit", () => {
    expect(fillIdeas([g("a"), g("b"), g("c")], [g("d")], 2).map((x) => x.id)).toEqual(["a", "b"]);
  });
  it("is empty when nothing is trending or popular", () => {
    expect(fillIdeas([], [])).toEqual([]);
  });
});
