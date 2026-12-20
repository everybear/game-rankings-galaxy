import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const DASHBOARD_PAGE_SIZE = 12;
export type DashboardFilters = { q?: string | undefined; tab?: string | undefined; sort?: string | undefined; page?: number | undefined };

export function dashboardFilters(raw: DashboardFilters) {
  return {
    q: (raw.q ?? "").trim(),
    tab: ["drafts", "published", "mine"].includes(raw.tab ?? "") ? raw.tab! : "all",
    sort: raw.sort === "title" ? "title" : "recent",
    page: Math.max(1, Math.floor(Number.isFinite(raw.page) ? raw.page! : 1)),
  };
}

export const dashboardStatsQuery = (userId: string) => queryOptions({
  queryKey: ["articles", "dashboard-stats", userId],
  queryFn: async () => {
    const count = () => supabase.from("articles").select("id", { count: "exact", head: true });
    const [all, drafts, published, mine] = await Promise.all([
      count(), count().eq("published", false), count().eq("published", true), count().eq("author_id", userId),
    ]);
    const error = all.error ?? drafts.error ?? published.error ?? mine.error;
    if (error) throw new Error(error.message);
    return { all: all.count ?? 0, drafts: drafts.count ?? 0, published: published.count ?? 0, mine: mine.count ?? 0 };
  },
});

export const dashboardListsQuery = (userId: string, raw: DashboardFilters) => {
  const f = dashboardFilters(raw);
  return queryOptions({
    queryKey: ["articles", "dashboard-lists", userId, f],
    queryFn: async () => {
      let query = supabase.from("articles").select("id,slug,title,byline,category,published,updated_at", { count: "exact" });
      if (f.q) query = query.ilike("title", `%${f.q.replace(/[\\%_]/g, "\\$&")}%`);
      if (f.tab === "drafts") query = query.eq("published", false);
      if (f.tab === "published") query = query.eq("published", true);
      if (f.tab === "mine") query = query.eq("author_id", userId);
      const from = (f.page - 1) * DASHBOARD_PAGE_SIZE;
      const sortBy = f.sort === "title" ? "title" : "updated_at";
      query = query.order(sortBy, { ascending: f.sort === "title" }).order("id");
      const rows: { id: string; slug: string; title: string; byline: string; category: string; published: boolean; updated_at: string }[] = [];
      let total = 0;
      // Keep filling this screen if the service's per-response cap is lower than our page size.
      while (rows.length < DASHBOARD_PAGE_SIZE) {
        const { data, error, count } = await query.range(from + rows.length, from + DASHBOARD_PAGE_SIZE - 1);
        if (error) throw new Error(error.message);
        total = count ?? 0;
        if (!data?.length) break;
        rows.push(...data);
        if (from + rows.length >= total) break;
      }
      return { rows, total, pages: Math.max(1, Math.ceil(total / DASHBOARD_PAGE_SIZE)) };
    },
  });
};
