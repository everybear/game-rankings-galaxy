import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { canonicalArticleSlug, legacyArticleSlug } from "@/lib/article-urls";

export type RankedGame = { title: string; platforms: string; blurb: string; store_url?: string; image_url?: string; review?: string; suggested_by?: string };

export type Article = {
  id: string;
  slug: string;
  title: string;
  dek: string;
  category: string;
  /** Extra genres beyond the main category; readers combine them when filtering. */
  genres?: string[];
  image_url: string;
  byline: string;
  entries: RankedGame[];
  published: boolean;
  published_at: string | null;
  updated_at: string;
};

export const heroImage = "/__l5e/assets-v1/f1e72858-a837-404f-8392-54a049cc674f/hero.jpg";
export const fallbackImage = heroImage;

// List views leave out the long reviews so they stay light; only a list's own page loads them.
const listColumns = "id, slug, title, dek, category, genres, image_url, byline, entries, published, published_at, updated_at";

/** Attaches each game's long review (stored per list, keyed by game title) to its entry. */
export function withReviews(entries: RankedGame[], reviews: unknown): RankedGame[] {
  if (typeof reviews !== "object" || reviews === null || Array.isArray(reviews)) return entries;
  const map = reviews as Record<string, unknown>;
  return entries.map((e) => {
    const review = map[e.title];
    return typeof review === "string" && review.trim() ? { ...e, review } : e;
  });
}

/** Splits entries back into the stored shape: entries without reviews, plus reviews keyed by title. */
export function splitReviews(entries: RankedGame[]): { entries: RankedGame[]; reviews: Record<string, string> } {
  const reviews: Record<string, string> = {};
  const plain = entries.map(({ review, ...rest }) => {
    if (review?.trim()) reviews[rest.title] = review.trim();
    return rest;
  });
  return { entries: plain, reviews };
}

/**
 * When a list changed on the server while a writer had it open, keeps the writer's edits and
 * brings in the games added meanwhile (such as an approved reader suggestion), so saving
 * cannot silently drop them.
 */
export function mergeAddedGames(mine: RankedGame[], loaded: readonly RankedGame[], latest: readonly RankedGame[]): { entries: RankedGame[]; added: string[] } {
  const norm = (t: string) => t.trim().toLowerCase();
  const known = new Set([...mine, ...loaded].map((g) => norm(g.title)));
  const incoming = latest.filter((g) => g.title.trim() && !known.has(norm(g.title)));
  return { entries: [...mine, ...incoming], added: incoming.map((g) => g.title) };
}

/** Keeps the review's opening sentence visible while the rest sits in an accordion. */
export function splitOpeningSentence(review: string): { opening: string; remainder: string } {
  const text = review.trim();
  const firstSentence = /^[\s\S]*?[.!?](?:["'”’)\]]+)?(?=\s|$)/.exec(text);
  if (!firstSentence) return { opening: text, remainder: "" };
  return { opening: firstSentence[0], remainder: text.slice(firstSentence[0].length).trim() };
}

function toArticle(row: Record<string, unknown>): Article {
  const raw = Array.isArray(row["entries"]) ? (row["entries"] as RankedGame[]) : [];
  const entries = withReviews(raw, row["reviews"]);
  const { reviews: _reviews, ...rest } = row;
  return { ...(rest as unknown as Article), slug: canonicalArticleSlug(String(row["slug"])), entries };
}

export const publishedArticlesQuery = () =>
  queryOptions({
    queryKey: ["articles", "published"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("articles")
        .select(listColumns)
        .eq("published", true)
        .order("published_at", { ascending: false })
        .order("id");
      if (error) throw new Error(error.message);
      return (data ?? []).map((r) => toArticle(r as Record<string, unknown>));
    },
  });

export const articleBySlugQuery = (slug: string) =>
  queryOptions({
    queryKey: ["articles", "slug", slug],
    queryFn: async () => {
      const canonical = canonicalArticleSlug(slug);
      const { data, error } = await supabase.from("articles").select("*").eq("slug", canonical).maybeSingle();
      if (error) throw new Error(error.message);
      if (data) return toArticle(data as Record<string, unknown>);
      // Keep the current published site working until the URL redirect is published.
      const legacy = legacyArticleSlug(canonical);
      if (!legacy) return null;
      const fallback = await supabase.from("articles").select("*").eq("slug", legacy).maybeSingle();
      if (fallback.error) throw new Error(fallback.error.message);
      return fallback.data ? toArticle(fallback.data as Record<string, unknown>) : null;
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
      const { data, error } = await supabase.from("articles").select(listColumns).order("updated_at", { ascending: false });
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
  return s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80).replace(/^-+|-+$/g, "");
}

export function formatDate(d: string | null): string {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}
