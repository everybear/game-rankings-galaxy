import { describe, expect, it } from "bun:test";

import { commentsLabel, streamAction } from "./friends";

describe("friends wording", () => {
  it("counts comments in plain words", () => {
    expect(commentsLabel(0)).toBe("Comments");
    expect(commentsLabel(undefined)).toBe("Comments");
    expect(commentsLabel(1)).toBe("1 comment");
    expect(commentsLabel(3)).toBe("3 comments");
  });
  it("keeps an update of an unknown kind readable", () => {
    expect(streamAction("list")).toBe("shared a game list");
    expect(streamAction("__unknown__")).toBe("shared an update");
  });
});
