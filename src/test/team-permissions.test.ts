import { describe, expect, it } from "vitest";
import { canChangeList, permissionsFromRoles } from "@/lib/writer";

describe("team permissions", () => {
  it("keeps publishing and team management separate", () => {
    expect(permissionsFromRoles(["writer"])).toEqual({ isWriter: true, canPublish: false, canManageTeam: false });
    expect(permissionsFromRoles(["writer", "publisher"])).toEqual({ isWriter: true, canPublish: true, canManageTeam: false });
    expect(permissionsFromRoles(["writer", "team_manager"])).toEqual({ isWriter: true, canPublish: false, canManageTeam: true });
  });
  it("gives nothing to someone who is not on the team", () => {
    expect(permissionsFromRoles(["publisher", "team_manager"])).toEqual({ isWriter: false, canPublish: false, canManageTeam: false });
  });
  it("lets writers change drafts but only publishers change published lists", () => {
    const writer = permissionsFromRoles(["writer"]);
    const publisher = permissionsFromRoles(["writer", "publisher"]);
    expect(canChangeList(writer, false)).toBe(true);
    expect(canChangeList(writer, true)).toBe(false);
    expect(canChangeList(publisher, true)).toBe(true);
  });
});
