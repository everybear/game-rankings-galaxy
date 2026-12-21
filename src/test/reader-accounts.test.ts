import { describe, expect, it } from "vitest";
import { accountHome, suggestUsername, usernameSchema } from "@/lib/community";
import { permissionsFromRoles } from "@/lib/writer";

describe("reader accounts", () => {
  it("gives a newly registered account no writer access: writing is by invitation only", () => {
    const reader = permissionsFromRoles([]);
    expect(reader).toEqual({ isWriter: false, canPublish: false, canManageTeam: false });
    expect(accountHome(reader.isWriter)).toBe("/me");
  });

  it("sends invited writers to the writer dashboard", () => {
    expect(accountHome(permissionsFromRoles(["writer"]).isWriter)).toBe("/dashboard");
  });

  it("suggests a username that fits the username rule, or nothing", () => {
    expect(suggestUsername("Pixel Nomad!")).toBe("pixel_nomad");
    expect(usernameSchema.safeParse(suggestUsername("Pixel Nomad!")).success).toBe(true);
    expect(suggestUsername("é")).toBe("");
  });
});
