import { describe, expect, it } from "vitest";
import { dashboardFilters } from "@/lib/dashboard";

describe("writer dashboard views", () => {
  it("uses the whole team's latest lists by default", () => {
    expect(dashboardFilters({})).toEqual({ q: "", tab: "all", sort: "recent", page: 1 });
  });
  it("keeps chosen list views, title search, sorting and page", () => {
    expect(dashboardFilters({ q: " spy ", tab: "drafts", sort: "title", page: 2 })).toEqual({ q: "spy", tab: "drafts", sort: "title", page: 2 });
    expect(dashboardFilters({ tab: "mine" }).tab).toBe("mine");
    expect(dashboardFilters({ tab: "published" }).tab).toBe("published");
  });
  it("recovers from unknown views and invalid page numbers", () => {
    expect(dashboardFilters({ tab: "missing", sort: "missing", page: -1 })).toEqual({ q: "", tab: "all", sort: "recent", page: 1 });
    expect(dashboardFilters({ page: Infinity }).page).toBe(1);
  });
});
