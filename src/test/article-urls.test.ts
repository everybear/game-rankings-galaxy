import { describe, expect, it } from "vitest";
import { canonicalArticleSlug, legacyArticleSlug } from "@/lib/article-urls";

describe("existing article URL redirects", () => {
  it("redirects the old Best Spy Games slug to its clean URL", () => {
    expect(canonicalArticleSlug("best-spy-games-mxt1u9e8")).toBe("best-spy-games");
  });
  it("does not redirect the clean URL again", () => {
    expect(canonicalArticleSlug("best-spy-games")).toBe("best-spy-games");
  });
  it("keeps unrelated existing URLs unchanged", () => {
    expect(canonicalArticleSlug("another-list-mxt1u9e8")).toBe("another-list-mxt1u9e8");
    expect(legacyArticleSlug("another-list")).toBeUndefined();
  });
  it("can still load the same article before its stored slug changes", () => {
    expect(legacyArticleSlug("best-spy-games")).toBe("best-spy-games-mxt1u9e8");
  });
  it("sends a renamed list's old address to its new one", () => {
    expect(canonicalArticleSlug("best-games-for-when-you-are-emotionally-attached-to-a-fictional-dog")).toBe("best-games-where-you-will-get-too-attached-to-the-dog");
    expect(legacyArticleSlug("best-games-where-you-will-get-too-attached-to-the-dog")).toBeUndefined();
  });
});
