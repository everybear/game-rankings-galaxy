import { describe, expect, it, vi, beforeEach } from "vitest";
const mocks = vi.hoisted(() => ({ header: vi.fn(), getUser: vi.fn() }));
vi.mock("@tanstack/react-start/server", () => ({ getRequestHeader: mocks.header }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { auth: { getUser: mocks.getUser } } }));
import { optionalAccountId } from "@/lib/achievement-account.server";

describe("achievement account attribution", () => {
  beforeEach(() => vi.resetAllMocks());
  it("keeps anonymous participation anonymous", async () => {
    expect(await optionalAccountId()).toBeNull();
    expect(mocks.getUser).not.toHaveBeenCalled();
  });
  it("uses only the account verified by the auth service", async () => {
    mocks.header.mockReturnValue("Bearer test-token");
    mocks.getUser.mockResolvedValue({ data: { user: { id: "verified-account" } }, error: null });
    expect(await optionalAccountId()).toBe("verified-account");
    expect(mocks.getUser).toHaveBeenCalledWith("test-token");
  });
  it("never attaches an invalid token to an account", async () => {
    mocks.header.mockReturnValue("Bearer invalid-token");
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: { message: "Invalid" } });
    expect(await optionalAccountId()).toBeNull();
  });
});