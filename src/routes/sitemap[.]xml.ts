import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import { canonicalArticleSlug } from "@/lib/article-urls";
import { topics, genreTopics } from "@/lib/topics";
import {
  isSitemapRouteIncluded,
  sitemapPathForLocation,
  sitemapStaticPaths,
  sitemapXML,
  type SitemapEntry,
} from "@/lib/sitemap";

const BASE_URL = "https://gameode.net";
const ARTICLES_ROUTE_ID = "/articles/$slug";

export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        if (!BASE_URL) {
          return new Response("Sitemap domain not configured", {
            status: 503,
            headers: { "Cache-Control": "no-store" },
          });
        }

        const router = await getRouterInstance();
        const entries: SitemapEntry[] = sitemapStaticPaths(router).map((path) => ({ path }));
        if (isSitemapRouteIncluded(router.routesById["/topics/$slug"])) {
          for (const topic of topics) {
            const location = router.buildLocation({ to: "/topics/$slug", params: { slug: topic.slug }, search: () => ({}), hash: "" });
            const path = sitemapPathForLocation(router, location, "/topics/$slug");
            if (path) entries.push({ path });
          }
        }

        if (([ARTICLES_ROUTE_ID, "/games/$slug", "/topics/$slug"] as const).some((id) => isSitemapRouteIncluded(router.routesById[id]))) {
          const { createClient } = await import("@supabase/supabase-js");
          const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
          const supabase = createClient(process.env["SUPABASE_URL"]!, key, {
            auth: { persistSession: false, autoRefreshToken: false },
            global: {
              fetch: (input, init) => {
                const headers = new Headers(init?.headers);
                // Opaque sb_ keys are not JWTs; send apikey without the default bearer.
                if (key.startsWith("sb_") && headers.get("Authorization") === "Bearer " + key) {
                  headers.delete("Authorization");
                }
                headers.set("apikey", key);
                return fetch(input, { ...init, headers });
              },
            },
          });

          const pageSize = 1000;
          if (isSitemapRouteIncluded(router.routesById["/topics/$slug"])) {
            const categories: { category: string; published: boolean }[] = [];
            for (let offset = 0; ; ) {
              const { data, error } = await supabase.from("articles").select("category,published").eq("published", true).order("id").range(offset, offset + pageSize - 1);
              if (error) throw error;
              if (!data?.length) break;
              categories.push(...data);
              offset += data.length;
            }
            for (const topic of genreTopics(categories)) {
              const location = router.buildLocation({ to: "/topics/$slug", params: { slug: topic.slug }, search: () => ({}), hash: "" });
              const path = sitemapPathForLocation(router, location, "/topics/$slug");
              if (path) entries.push({ path });
            }
          }
          const addPages = async (table: "articles" | "games", flag: "published" | "active", to: "/articles/$slug" | "/games/$slug") => {
            if (!isSitemapRouteIncluded(router.routesById[to])) return;
            for (let offset = 0; ; ) {
              let query = supabase.from(table).select("slug").eq(flag, true);
              // Pending Steam imports stay usable in personal lists, but are not public directory pages to crawl yet.
              // Imported classic titles are browsable but stay out of the sitemap: tens of thousands of bare pages would drown the curated ones.
              if (table === "games") query = query.not("directory_approved_at", "is", null).is("source", null);
              const { data, error } = await query.order("id").range(offset, offset + pageSize - 1);
              if (error) throw error;
              if (!data || data.length === 0) break;
              for (const row of data as { slug: string }[]) {
                const slug = table === "articles" ? canonicalArticleSlug(row.slug) : row.slug;
                const location = router.buildLocation({ to, params: { slug }, search: () => ({}), hash: "" });
                const path = sitemapPathForLocation(router, location, to);
                if (path) entries.push({ path });
              }
              offset += data.length;
            }
          };
          await addPages("articles", "published", ARTICLES_ROUTE_ID);
          await addPages("games", "active", "/games/$slug");
        }

        if (entries.length === 0) {
          return new Response(
            "No pages are included in this sitemap. Check route decisions and ancestor exclusions. Setting \"exclude-subtree\" on the root excludes the entire site.",
            { status: 404, headers: { "Cache-Control": "no-store" } },
          );
        }

        return new Response(sitemapXML(BASE_URL, entries), {
          headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" },
        });
      },
    },
  },
});
