import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type RankedGame = { title: string; platforms: string; blurb: string; store_url?: string };

export type Article = {
  id: string;
  slug: string;
  title: string;
  dek: string;
  category: string;
  image_url: string;
  byline: string;
  entries: RankedGame[];
  published: boolean;
  published_at: string | null;
  updated_at: string;
};

export const heroImage = "/__l5e/assets-v1/f1e72858-a837-404f-8392-54a049cc674f/hero.jpg";
export const fallbackImage = heroImage;

function toArticle(row: Record<string, unknown>): Article {
  const entries = Array.isArray(row["entries"]) ? (row["entries"] as RankedGame[]) : [];
  return { ...(row as unknown as Article), entries };
}

export const publishedArticlesQuery = () =>
  queryOptions({
    queryKey: ["articles", "published"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("articles")
        .select("*")
        .eq("published", true)
        .order("published_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((r) => toArticle(r as Record<string, unknown>));
    },
  });

export const articleBySlugQuery = (slug: string) =>
  queryOptions({
    queryKey: ["articles", "slug", slug],
    queryFn: async () => {
      const { data, error } = await supabase.from("articles").select("*").eq("slug", slug).maybeSingle();
      if (error) throw new Error(error.message);
      return data ? toArticle(data as Record<string, unknown>) : null;
    },
  });

export const articleScoresQuery = (articleId: string) =>
  queryOptions({
    queryKey: ["articles", "scores", articleId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("article_scores", { _article: articleId });
      if (error) throw new Error(error.message);
      return (data ?? []).map((r) => ({ title: r.entry_title, average: Number(r.average), votes: Number(r.votes) }));
    },
  });

export const allArticlesQuery = () =>
  queryOptions({
    queryKey: ["articles", "all"],
    queryFn: async () => {
      const { data, error } = await supabase.from("articles").select("*").order("updated_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((r) => toArticle(r as Record<string, unknown>));
    },
  });

export const writersQuery = () =>
  queryOptions({
    queryKey: ["profiles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("id, display_name, role_title, bio").order("created_at");
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });

export function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}

export function formatDate(d: string | null): string {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}
