import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

const mocks = vi.hoisted(() => ({ from: vi.fn(), getUser: vi.fn(), remove: vi.fn(), pictureRemove: vi.fn(), rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from, auth: { admin: { getUserById: mocks.getUser, deleteUser: mocks.remove } }, storage: { from: () => ({ remove: mocks.pictureRemove }) } } }));
import { deleteMemberAccount } from "@/lib/members.server";
const actor = "11111111-1111-4111-8111-111111111111";
const target = "22222222-2222-4222-8222-222222222222";
const input = { memberId: target, confirmationEmail: "reader@example.com" };
const caller = { rpc: mocks.rpc } as unknown as SupabaseClient<Database>;

describe("manager member deletion", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.rpc.mockResolvedValue({ data: true, error: null });
    mocks.from.mockReturnValue({ select: () => ({ eq: () => ({ limit: async () => ({ data: [], error: null }) }) }) });
    mocks.getUser.mockResolvedValue({ data: { user: { email: input.confirmationEmail } }, error: null });
    mocks.remove.mockResolvedValue({ error: null });
    mocks.pictureRemove.mockResolvedValue({ error: null });
  });
  it("refuses anyone without manager permission before privileged reads", async () => {
    mocks.rpc.mockResolvedValue({ data: false, error: null });
    await expect(deleteMemberAccount(caller, actor, input)).rejects.toThrow("Only team managers");
    expect(mocks.from).not.toHaveBeenCalled(); expect(mocks.remove).not.toHaveBeenCalled();
  });
  it("checks the signed-in manager's own role", async () => {
    await deleteMemberAccount(caller, actor, input);
    expect(mocks.rpc).toHaveBeenCalledWith("has_role", { _user_id: actor, _role: "team_manager" });
  });
  it("refuses self deletion", async () => {
    await expect(deleteMemberAccount(caller, actor, { ...input, memberId: actor })).rejects.toThrow("own account");
    expect(mocks.remove).not.toHaveBeenCalled();
  });
  it("protects editorial team accounts", async () => {
    mocks.from.mockReturnValue({ select: () => ({ eq: () => ({ limit: async () => ({ data: [{ id: "role" }], error: null }) }) }) });
    await expect(deleteMemberAccount(caller, actor, input)).rejects.toThrow("Editorial team");
    expect(mocks.remove).not.toHaveBeenCalled();
  });
  it("protects articles even after team access is removed", async () => {
    mocks.from.mockImplementation((table: string) => ({ select: () => ({ eq: () => ({ limit: async () => ({ data: table === "articles" ? [{ id: "article" }] : [], error: null }) }) }) }));
    await expect(deleteMemberAccount(caller, actor, input)).rejects.toThrow("editorial articles");
    expect(mocks.remove).not.toHaveBeenCalled();
  });
  it("requires the target account's actual email", async () => {
    await expect(deleteMemberAccount(caller, actor, { ...input, confirmationEmail: "wrong@example.com" })).rejects.toThrow("exact email");
    expect(mocks.remove).not.toHaveBeenCalled();
  });
  it("deletes only the confirmed reader with the supported Auth API", async () => {
    expect(await deleteMemberAccount(caller, actor, input)).toEqual({ ok: true });
    expect(mocks.pictureRemove).toHaveBeenCalledExactlyOnceWith([`${target}/avatar`]);
    expect(mocks.remove).toHaveBeenCalledExactlyOnceWith(target);
  });
  it("does not delete the account if picture cleanup fails", async () => {
    mocks.pictureRemove.mockResolvedValue({ error: { message: "failure" } });
    await expect(deleteMemberAccount(caller, actor, input)).rejects.toThrow("profile picture");
    expect(mocks.remove).not.toHaveBeenCalled();
  });
  it("does not report success when account deletion fails", async () => {
    mocks.remove.mockResolvedValue({ error: { message: "failure" } });
    await expect(deleteMemberAccount(caller, actor, input)).rejects.toThrow("could not be deleted");
  });
});