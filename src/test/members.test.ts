import { beforeEach, describe, expect, it, vi } from "vitest";
import { membersQuery } from "@/lib/members";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));

describe("private member monitoring", () => {
  beforeEach(() => rpc.mockReset());
  it("keeps full signup totals separate from the searched page", async () => {
    const report = { total: 26, readers: 24, team: 2, recent: 5, matched: 1, rows: [] };
    rpc.mockResolvedValueOnce({ data: report, error: null });
    const query = membersQuery("owner", "gamer", 2);
    expect(await query.queryFn!({} as never)).toEqual(report);
    expect(rpc).toHaveBeenCalledWith("member_report", { _search: "gamer", _page: 2 });
    expect(query.queryKey).toEqual(["team", "members", "owner", "gamer", 2]);
  });
  it("never turns an access refusal into an empty member list", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { code: "42501" } });
    await expect(membersQuery("reader", "", 1).queryFn!({} as never)).rejects.toThrow("Only team managers");
  });
  it("does not show zero signups when the report is unavailable", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: null });
    await expect(membersQuery("owner", "", 1).queryFn!({} as never)).rejects.toThrow();
  });
});