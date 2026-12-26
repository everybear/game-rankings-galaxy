import { describe, expect, it } from "vitest";
import { friendStateOf, splitFriendships, toStreamItems, usernameTerm } from "@/lib/phone-friends";

const me = "00000000-0000-4000-8000-000000000001";
const ann = "00000000-0000-4000-8000-000000000002";
const bob = "00000000-0000-4000-8000-000000000003";

describe("phone friends", () => {
  it("makes two gamers friends only once a request is accepted", () => {
    expect(friendStateOf([], me, ann)).toBe("none");
    expect(friendStateOf([{ requester_id: me, addressee_id: ann, status: "pending" }], me, ann)).toBe("sent");
    expect(friendStateOf([{ requester_id: ann, addressee_id: me, status: "pending" }], me, ann)).toBe("received");
    expect(friendStateOf([{ requester_id: ann, addressee_id: me, status: "accepted" }], me, ann)).toBe("friends");
  });

  it("sorts requests to answer, friends and requests sent, naming the other gamer", () => {
    const rows = [
      { requester_id: ann, addressee_id: me, status: "pending", requester: { username: "ann" }, addressee: { username: "me" } },
      { requester_id: me, addressee_id: bob, status: "accepted", requester: { username: "me" }, addressee: { username: "bob" } },
      { requester_id: me, addressee_id: ann, status: "pending", requester: { username: "me" }, addressee: null },
    ];
    expect(splitFriendships(rows, me)).toEqual({ requests: [{ userId: ann, username: "ann" }], friends: [{ userId: bob, username: "bob" }], sent: [] });
  });

  it("shows an achievement by its title and allows comments only on lists and ratings", () => {
    const base = { at: "2026-12-26T10:00:00+00:00", user_id: ann, username: "ann", ref_id: bob, slug: null, rating: null, body: "", game_ids: null };
    const items = toStreamItems([
      { ...base, kind: "achievement", title: "list_public", comment_count: 4 },
      { ...base, kind: "list", title: "Cozy nights", game_ids: [me, bob], comment_count: 2 },
      { ...base, kind: "mystery", title: "?", comment_count: 0 },
    ]);
    expect(items.map((i) => [i.kind, i.title, i.commentCount, i.gameCount])).toEqual([["achievement", "Going Public", 0, null], ["list", "Cozy nights", 2, 2]]);
  });

  it("keeps only username characters in a gamer search", () => {
    expect(usernameTerm("  Pixel%_Riley,() ")).toBe("pixel\\_riley");
  });
});
