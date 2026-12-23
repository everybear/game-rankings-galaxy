import { describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { achievementThread, santaAchievementKey } from "@/lib/achievements";

describe("achievements", () => {
  it("earns the Bullseye first, the repeat second, the third-hit achievement third, and nothing after that", () => {
    expect(santaAchievementKey([])).toBe("santa_hit");
    expect(santaAchievementKey(["santa_hit"])).toBe("santa_again");
    expect(santaAchievementKey(["santa_hit", "santa_again"])).toBe("santa_third");
    expect(santaAchievementKey(["santa_hit", "santa_again", "santa_third"])).toBeNull();
  });
  it("has an achievement for an approved suggestion", () => {
    const thread = achievementThread([{ id: "s", key: "suggestion_approved", created_at: "2026-12-23T12:00:00Z" }]);
    expect(thread.map((post) => post.title)).toEqual(["Front Seat Curator"]);
  });
  it("has an achievement for preparing a Christmas wishlist", () => {
    const thread = achievementThread([{ id: "w", key: "wishlist_ready", created_at: "2026-12-23T12:00:00Z" }]);
    expect(thread.map((post) => post.title)).toEqual(["Nice List Material"]);
  });
  it("shows each achievement once in the thread, newest first", () => {
    const thread = achievementThread([
      { id: "c", key: "santa_again", created_at: "2026-12-23T10:00:00Z" },
      { id: "a", key: "santa_hit", created_at: "2026-12-21T10:00:00Z" },
      { id: "x", key: "retired_badge", created_at: "2026-12-22T09:00:00Z" },
      { id: "b", key: "santa_again", created_at: "2026-12-22T10:00:00Z" },
    ]);
    expect(thread.map((post) => [post.id, post.title])).toEqual([
      ["b", "You got Santa again."],
      ["a", "Bullseye! You got Santa."],
    ]);
  });
});
