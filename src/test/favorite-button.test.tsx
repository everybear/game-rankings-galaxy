import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeartButton } from "@/components/HeartButton";

const state = vi.hoisted(() => ({
  user: "user-1" as string,
  games: [] as string[],
  insert: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  useHydrated: () => true,
  Link: ({ to, children, ...props }: React.ComponentProps<"a"> & { to: string }) => <a href={to} {...props}>{children}</a>,
}));

vi.mock("@/lib/community", () => ({
  useViewer: () => ({ data: state.user ? { id: state.user } : null, isPending: false }),
  myFavoritesQuery: (userId: string) => ({
    queryKey: ["community", "my-favorites", userId],
    queryFn: async () => ({ games: [...state.games], lists: [] }),
  }),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => {
      if (table !== "favorite_games") throw new Error(`Unexpected table: ${table}`);
      return {
        insert: state.insert,
        delete: () => ({ eq: () => ({ eq: state.remove }) }),
      };
    },
  },
}));

function renderPair() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <HeartButton kind="game" id="game-1" title="Hades" compact />
      <HeartButton kind="game" id="game-1" title="Hades" compact />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  state.user = "user-1";
  state.games = [];
  state.insert.mockReset().mockImplementation(async ({ game_id }: { user_id: string; game_id: string }) => {
    state.games = [game_id];
    return { error: null };
  });
  state.remove.mockReset().mockImplementation(async () => {
    state.games = [];
    return { error: null };
  });
});

afterEach(cleanup);

describe("compact game favorites", () => {
  it("adds one favorite and keeps every appearance in sync", async () => {
    renderPair();
    const initial = await screen.findAllByRole("button", { name: "Add Hades to favorites" });
    await waitFor(() => expect(initial[0]).toBeEnabled());
    expect(initial).toHaveLength(2);

    fireEvent.click(initial[0]!);
    await waitFor(() => expect(screen.getAllByRole("button", { name: "Remove Hades from favorites" })).toHaveLength(2));
    expect(state.insert).toHaveBeenCalledWith({ user_id: "user-1", game_id: "game-1" });
  });

  it("removes an existing favorite from every appearance", async () => {
    state.games = ["game-1"];
    renderPair();
    const favorited = await screen.findAllByRole("button", { name: "Remove Hades from favorites" });
    await waitFor(() => expect(favorited[0]).toBeEnabled());
    expect(favorited).toHaveLength(2);

    fireEvent.click(favorited[0]!);
    await waitFor(() => expect(screen.getAllByRole("button", { name: "Add Hades to favorites" })).toHaveLength(2));
    expect(state.remove).toHaveBeenCalledWith("game_id", "game-1");
  });

  it("shows signed-out visitors a pop-up to join without attempting a save", async () => {
    state.user = "";
    renderPair();
    const buttons = await screen.findAllByRole("button", { name: "Add Hades to favorites" });
    expect(buttons).toHaveLength(2);
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(buttons[0]!);
    expect(await screen.findByRole("dialog", { name: "Join gameode to save favorites" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Join for free" })).toHaveAttribute("href", "/auth");
    expect(state.insert).not.toHaveBeenCalled();
    expect(state.remove).not.toHaveBeenCalled();
  });

  it("labels the full button just Favorite", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={client}><HeartButton kind="game" id="game-1" title="Hades" /></QueryClientProvider>);
    expect(await screen.findByRole("button", { name: "Favorite" })).toBeInTheDocument();
  });
});
