import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Article } from "@/lib/articles";
import { searchArticles } from "@/lib/site-search";
import { SiteSearchForm } from "@/components/SiteSearchForm";

const state = vi.hoisted(() => ({ navigate: vi.fn(), ensureQueryData: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({
  useHydrated: () => true,
  useNavigate: () => state.navigate,
}));
vi.mock("@tanstack/react-query", async (original) => ({
  ...await original<typeof import("@tanstack/react-query")>(),
  useQueryClient: () => ({ ensureQueryData: state.ensureQueryData }),
  useSuspenseQuery: () => ({ data: [article] }),
}));

vi.mock("@/components/SearchSuggestions", () => ({ SearchSuggestions: () => null }));

const article: Article = {
  id: "1",
  slug: "best-cozy-games",
  title: "Best Cozy Games",
  dek: "Quiet games for a calm evening.",
  category: "Cozy",
  genres: ["Puzzle"],
  image_url: "",
  byline: "gameode team",
  entries: [{ title: "Stardew Valley", platforms: "PC", blurb: "A farming favorite." }],
  published: true,
  published_at: null,
  updated_at: "2026-01-01",
};
const track = vi.fn((_event: string, _properties?: Record<string, unknown>): string | null => null);

beforeEach(() => {
  state.navigate.mockReset().mockResolvedValue(undefined);
  state.ensureQueryData.mockReset().mockResolvedValue({ games: [], total: 0 });
  track.mockClear();
  window.__lovableEvents = { track };
});
afterEach(() => {
  cleanup();
  delete window.__lovableEvents;
});

describe("site-wide list search", () => {
  it("finds a list by an included game, ignoring case and surrounding spaces", () => {
    expect(searchArticles([article], "  stardew  ")).toEqual([article]);
  });
  it("finds lists by genre and excludes unpublished lists", () => {
    expect(searchArticles([article, { ...article, id: "2", published: false }], "puzzle")).toEqual([article]);
  });
  it("returns no lists until there is a search term", () => {
    expect(searchArticles([article], "  ")).toEqual([]);
  });
});

describe("homepage search submission", () => {
  it("opens combined results and records a search without recording its text", async () => {
    state.ensureQueryData.mockResolvedValue({ games: [], total: 1 });
    render(<SiteSearchForm />);
    fireEvent.change(screen.getByRole("searchbox", { name: "Search games and lists" }), { target: { value: "Stardew" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => expect(state.navigate).toHaveBeenCalledWith({ to: "/search", search: { q: "Stardew" } }));
    expect(track.mock.calls).toEqual([["project.search_submitted", { search_area: "all", query_length: 7, has_genre_filter: false }]]);
  });
  it("records one no-results event only when both lists and games are empty", async () => {
    render(<SiteSearchForm />);
    fireEvent.change(screen.getByRole("searchbox", { name: "Search games and lists" }), { target: { value: "missing" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => expect(track).toHaveBeenCalledTimes(2));
    expect(track).toHaveBeenLastCalledWith("project.search_no_results", { search_area: "all", query_length: 7, has_genre_filter: false, result_count: 0 });
  });
  it("still opens results when measurement or the preliminary game request fails", async () => {
    delete window.__lovableEvents;
    state.ensureQueryData.mockRejectedValue(new Error("Unavailable"));
    render(<SiteSearchForm />);
    fireEvent.change(screen.getByRole("searchbox", { name: "Search games and lists" }), { target: { value: "Stardew" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => expect(state.navigate).toHaveBeenCalledWith({ to: "/search", search: { q: "Stardew" } }));
  });
});
