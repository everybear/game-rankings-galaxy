import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

const state = vi.hoisted(() => ({ navigate: vi.fn(), save: vi.fn() }));
vi.mock("@/lib/achievements", () => ({ saveSantaShot: state.save, startSantaRun: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({
  useHydrated: () => true,
  useNavigate: () => state.navigate,
  Link: ({ children, to: _to, params: _params, search: _search, ...props }: { children: ReactNode; to: string; params: unknown; search: unknown }) => <a {...props}>{children}</a>,
}));
vi.mock("@/lib/seasonal", () => ({ isSantaSeason: () => true }));
import { RunningSanta } from "@/components/RunningSanta";

class TestPointerEvent extends MouseEvent {
  pointerId = 1;
  pointerType = "touch";
  isPrimary = true;
}
beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  window.localStorage.clear();
  state.navigate.mockResolvedValue(undefined);
  vi.stubGlobal("PointerEvent", TestPointerEvent);
  HTMLElement.prototype.setPointerCapture = vi.fn();
  HTMLElement.prototype.getAnimations = () => [];
  window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() });
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });
const down = (target: HTMLElement) => fireEvent.pointerDown(target, { clientX: 100, clientY: 100 });

describe("Santa touch controls", () => {
  it("aims while held and opens winter games only after release and the fall", async () => {
    render(<RunningSanta />);
    const santa = screen.getByTestId("running-santa");
    const scene = screen.getByLabelText("Santa's winter picks");
    down(santa);
    expect(scene).toHaveAttribute("data-aiming", "true");
    expect(scene).toHaveAttribute("data-hit", "false");
    expect(state.navigate).not.toHaveBeenCalled();
    fireEvent.pointerUp(santa);
    expect(scene).toHaveAttribute("data-hit", "true");
    fireEvent.click(santa, { detail: 1 });
    await act(() => vi.advanceTimersByTimeAsync(1150));
    expect(state.navigate).toHaveBeenCalledExactlyOnceWith({ to: "/topics/$slug", params: { slug: "winter-games" }, search: { santa: "hit" } });
  });
  it("cancels a slide without firing or following the synthetic click", async () => {
    render(<RunningSanta />);
    const santa = screen.getByTestId("running-santa");
    down(santa);
    fireEvent.pointerMove(santa, { clientX: 150, clientY: 100 });
    expect(screen.getByLabelText("Santa's winter picks")).toHaveAttribute("data-aiming", "false");
    fireEvent.pointerUp(santa);
    fireEvent.click(santa, { detail: 1 });
    await act(() => vi.advanceTimersByTimeAsync(2000));
    expect(state.navigate).not.toHaveBeenCalled();
  });
  it("cancels an interrupted touch", () => {
    render(<RunningSanta />);
    const santa = screen.getByTestId("running-santa");
    down(santa);
    fireEvent.pointerCancel(santa);
    fireEvent.pointerUp(santa);
    expect(screen.getByLabelText("Santa's winter picks")).toHaveAttribute("data-hit", "false");
    expect(screen.getByLabelText("Santa's winter picks")).toHaveAttribute("data-aiming", "false");
    expect(state.navigate).not.toHaveBeenCalled();
  });
  it("shows the second-hit message on the second shot and the third-hit message from the third", async () => {
    render(<RunningSanta />);
    const santa = screen.getByTestId("running-santa");
    down(santa);
    fireEvent.pointerUp(santa);
    await act(() => vi.advanceTimersByTimeAsync(1150));
    expect(state.navigate).toHaveBeenNthCalledWith(1, { to: "/topics/$slug", params: { slug: "winter-games" }, search: { santa: "hit" } });
    down(santa);
    fireEvent.pointerUp(santa);
    await act(() => vi.advanceTimersByTimeAsync(1150));
    expect(state.navigate).toHaveBeenNthCalledWith(2, { to: "/topics/$slug", params: { slug: "winter-games" }, search: { santa: "again" } });
    for (const shot of [3, 4]) {
      down(santa);
      fireEvent.pointerUp(santa);
      await act(() => vi.advanceTimersByTimeAsync(1150));
      expect(state.navigate).toHaveBeenNthCalledWith(shot, { to: "/topics/$slug", params: { slug: "winter-games" }, search: { santa: "third" } });
    }
    expect(state.save).toHaveBeenCalledTimes(4);
  });
});