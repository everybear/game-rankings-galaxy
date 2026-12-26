import { describe, expect, it } from "vitest";
import { commentSchema, friendIds, friendState } from "@/lib/friends";

const me = "me", ann = "ann", bob = "bob", cy = "cy";
const rows = [
  { requester_id: me, addressee_id: ann, status: "pending" },
  { requester_id: bob, addressee_id: me, status: "pending" },
  { requester_id: cy, addressee_id: me, status: "accepted" },
];

describe("friend rules", () => {
  it("is a friendship only after the other person accepts", () => {
    expect(friendState(rows, me, ann)).toBe("sent");
    expect(friendState(rows, me, bob)).toBe("received");
    expect(friendState(rows, me, cy)).toBe("friends");
    expect(friendState(rows, me, "stranger")).toBe("none");
  });

  it("counts only accepted friends, whoever sent the request", () => {
    expect(friendIds(rows, me)).toEqual([cy]);
  });

  it("rejects an empty comment and one over 1,000 characters", () => {
    expect(commentSchema.safeParse("   ").success).toBe(false);
    expect(commentSchema.safeParse("x".repeat(1001)).success).toBe(false);
    expect(commentSchema.parse("  nice list  ")).toBe("nice list");
  });
});
