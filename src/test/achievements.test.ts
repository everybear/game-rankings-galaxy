import { describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { achievementThread, santaAchievementKey } from "@/lib/achievements";

describe("achievements", () => {
  it("counts the first Santa hit as the Bullseye and later ones as repeats", () => {
    expect(santaAchievementKey([])).toBe("santa_hit");
    expect(santaAchievementKey(["santa_hit"])).toBe("santa_again");
    expect(santaAchievementKey(["santa_hit", "santa_again"])).toBe("santa_again");
  });
  it("shows the Santa messages as a thread, newest first, numbering repeat hits", () => {
    const thread = achievementThread([
      { id: "c", key: "santa_again", created_at: "2026-12-23T10:00:00Z" },
      { id: "a", key: "santa_hit", created_at: "2026-12-21T10:00:00Z" },
      { id: "x", key: "retired_badge", created_at: "2026-12-22T09:00:00Z" },
      { id: "b", key: "santa_again", created_at: "2026-12-22T10:00:00Z" },
    ]);
    expect(thread.map((post) => [post.id, post.title, post.times])).toEqual([
      ["c", "You got Santa again.", 2],
      ["b", "You got Santa again.", 1],
      ["a", "Bullseye! You got Santa.", 1],
    ]);
  });
});
