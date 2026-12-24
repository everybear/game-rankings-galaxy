import { fireEvent, render, screen, cleanup, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ComponentType } from "react";

const state = vi.hoisted(() => ({
  components: {} as Record<string, ComponentType>,
  search: { q: "", genre: "" },
  ensureQueryData: vi.fn(),
  navigate: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({
  useHydrated: () => true,
  createFileRoute: (path: string) => (config: { component: ComponentType }) => {
    state.components[path] = config.component;
    return { useSearch: () => state.search, useNavigate: () => state.navigate };
  },
  Link: () => null,
}));
vi.mock("@tanstack/react-query", async (original) => ({
  ...await original<typeof import("@tanstack/react-query")>(),
  useQueryClient: () => ({ ensureQueryData: state.ensureQueryData }),
  useSuspenseQuery: (options: { queryKey: string[] }) => ({
    data: options.queryKey[0] === "articles"
      ? [{ id: "1", title: "Cozy games", category: "Indie", published: true, entries: [{ title: "Stardew Valley" }] }]
      : options.queryKey[1] === "genres" || options.queryKey[1] === "platforms" ? [] : { games: [], total: 0 },
  }),
}));
vi.mock("@/components/ArticleCard", () => ({ ArticleCard: () => null }));
vi.mock("@/components/SuggestDirectoryGame", () => ({ SuggestDirectoryGame: () => null }));
vi.mock("@/lib/steam-link", () => ({ useSteamLibrary: () => new Map() }));
vi.mock("@/components/Community", () => ({
  PageHeading: () => null, GameCard: () => null, Empty: () => null, inputClass: "",
}));
import "@/routes/editorial";
import "@/routes/games/index";

const track = vi.fn((_event: string, _properties?: Record<string, unknown>): string | null => null);
beforeEach(() => {
  state.search = { q: "", genre: "" };
  state.ensureQueryData.mockReset();
  track.mockClear();
  window.__lovableEvents = { track };
});
afterEach(() => { cleanup(); delete window.__lovableEvents; });

function open(path: string) {
  const Component = state.components[path];
  if (!Component) throw new Error("Missing search route");
  render(<Component />);
  return screen.getByRole("searchbox");
}

describe("Search analytics", () => {
  it("counts no results when a matching game is excluded by the selected genre", () => {
    state.search = { q: "Stardew", genre: "Horror" };
    fireEvent.keyDown(open("/editorial"), { key: "Enter" });
    expect(track).toHaveBeenLastCalledWith("project.search_no_results", { search_area: "lists", query_length: 7, has_genre_filter: true, result_count: 0 });
    expect(screen.getByRole("status").textContent).toContain("0 lists in Horror");
  });
  it("combines genres: any of them by default, all of them when asked", () => {
    state.search = { q: "Stardew", genre: ["Horror", "Indie"] } as never;
    fireEvent.keyDown(open("/editorial"), { key: "Enter" });
    expect(track).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status").textContent).toContain("1 list in Horror or Indie");
    cleanup(); track.mockClear();
    state.search = { q: "Stardew", genre: ["Horror", "Indie"], match: "all" } as never;
    fireEvent.keyDown(open("/editorial"), { key: "Enter" });
    expect(track).toHaveBeenLastCalledWith("project.search_no_results", { search_area: "lists", query_length: 7, has_genre_filter: true, result_count: 0 });
    expect(screen.getByRole("status").textContent).toContain("0 lists in Horror + Indie");
  });
  it("does not count no-results when search and genre both match", () => {
    state.search = { q: "Stardew", genre: "indie" };
    fireEvent.keyDown(open("/editorial"), { key: "Enter" });
    expect(track.mock.calls).toEqual([["project.search_submitted", { search_area: "lists", query_length: 7, has_genre_filter: true }]]);
    expect(screen.getByRole("status").textContent).toContain("1 list in Indie");
  });
  it("counts an Enter submission with matches, without recording the search text", () => {
    state.search.q = "Stardew";
    const input = open("/editorial");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(track.mock.calls).toEqual([["project.search_submitted", { search_area: "lists", query_length: 7, has_genre_filter: false }]]);
  });
  it("counts one empty-result event per submitted list search", () => {
    state.search.q = "zzzz";
    const input = open("/editorial");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(track.mock.calls).toEqual([
      ["project.search_submitted", { search_area: "lists", query_length: 4, has_genre_filter: false }],
      ["project.search_no_results", { search_area: "lists", query_length: 4, has_genre_filter: false, result_count: 0 }],
    ]);
  });
  it("ignores typing, empty searches, repeated keys and composition", () => {
    const input = open("/editorial");
    fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.change(input, { target: { value: "test" } });
    fireEvent.keyDown(input, { key: "t" });
    fireEvent.keyDown(input, { key: "Enter", repeat: true });
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    expect(track).not.toHaveBeenCalled();
  });
  it("waits for the submitted game's result, including the active genre", async () => {
    state.search = { q: "zzzz", genre: "Indie" };
    state.ensureQueryData.mockResolvedValue({ total: 0 });
    fireEvent.keyDown(open("/games/"), { key: "Enter" });
    await waitFor(() => expect(track).toHaveBeenCalledTimes(2));
    expect(track).toHaveBeenLastCalledWith("project.search_no_results", { search_area: "games", query_length: 4, has_genre_filter: true, result_count: 0 });
    expect(state.ensureQueryData.mock.calls[0]?.[0].queryKey[2]).toEqual({ q: "zzzz", genres: ["indie"], all: false, page: 1, sort: "lists", family: "", console: "" });
  });
  it("does not classify a failed game request as no results", async () => {
    state.search.q = "game";
    state.ensureQueryData.mockRejectedValue(new Error("Unavailable"));
    fireEvent.keyDown(open("/games/"), { key: "Enter" });
    await waitFor(() => expect(state.ensureQueryData).toHaveBeenCalledTimes(1));
    expect(track).toHaveBeenCalledTimes(1);
  });
  it("does not emit no-results for a matching game search", async () => {
    state.search.q = "game";
    state.ensureQueryData.mockResolvedValue({ total: 4 });
    fireEvent.keyDown(open("/games/"), { key: "Enter" });
    await waitFor(() => expect(state.ensureQueryData).toHaveBeenCalledTimes(1));
    expect(track).toHaveBeenCalledTimes(1);
  });
  it("keeps search usable when analytics is unavailable", () => {
    delete window.__lovableEvents;
    state.search.q = "missing";
    expect(() => fireEvent.keyDown(open("/editorial"), { key: "Enter" })).not.toThrow();
  });
});