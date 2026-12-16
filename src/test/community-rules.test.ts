import { describe, expect, it } from "vitest";
import { listSchema, logSchema, usernameSchema } from "@/lib/community";

describe("community rules", () => {
  it("keeps a diary entry private unless the gamer shares it", () => {
    const entry = logSchema.parse({ status: "completed", rating: 4, review: "", played_on: null });
    expect(entry.is_public).toBe(false);
  });

  it("keeps a game list private unless the gamer shares it", () => {
    const list = listSchema.parse({ title: "Cosy picks", description: "", game_ids: [] });
    expect(list.is_public).toBe(false);
  });

  it("only accepts ratings from 1 to 5", () => {
    const base = { status: "completed", review: "", played_on: null };
    expect(logSchema.safeParse({ ...base, rating: 0 }).success).toBe(false);
    expect(logSchema.safeParse({ ...base, rating: 6 }).success).toBe(false);
    expect(logSchema.safeParse({ ...base, rating: 5 }).success).toBe(true);
  });

  it("requires a custom username of 3 to 24 letters, numbers or underscores", () => {
    expect(usernameSchema.safeParse("Pixel_Nomad").data).toBe("pixel_nomad");
    expect(usernameSchema.safeParse("Vita Jaunberzina").success).toBe(false);
    expect(usernameSchema.safeParse("ab").success).toBe(false);
  });
});
