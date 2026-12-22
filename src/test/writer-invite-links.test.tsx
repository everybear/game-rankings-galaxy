import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ComponentType } from "react";
const token = "a".repeat(64);
const state = vi.hoisted(() => ({ component: null as ComponentType | null, invite: "a".repeat(64), navigate: vi.fn(), getUser: vi.fn(), signUp: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (config: { component: ComponentType }) => { state.component = config.component; return { useSearch: () => ({ invite: state.invite }) }; },
  useNavigate: () => state.navigate,
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getUser: state.getUser, signUp: state.signUp } } }));
import "@/routes/auth";
beforeEach(() => {
  vi.clearAllMocks();
  state.getUser.mockResolvedValue({ data: { user: null } });
  state.signUp.mockResolvedValue({ data: { session: null }, error: null });
});
afterEach(cleanup);
describe("writer invite signup", () => {
  it("keeps the private invite on the email confirmation URL without treating signup as signed in", async () => {
    const Component = state.component;
    if (!Component) throw new Error("Missing auth page");
    render(<Component />);
    fireEvent.click(screen.getByRole("button", { name: "New here? Create an account" }));
    fireEvent.change(screen.getByLabelText("Gamer username"), { target: { value: "pixelnomad" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "gamer@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "examplepassword" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign up", exact: true }));
    await waitFor(() => expect(state.signUp).toHaveBeenCalledWith({ email: "gamer@example.com", password: "examplepassword", options: { emailRedirectTo: `${window.location.origin}/auth?invite=${token}`, data: { display_name: "pixelnomad" } } }));
    expect(await screen.findByRole("status")).toHaveTextContent("Check your email");
    expect(state.navigate).not.toHaveBeenCalled();
  });
});
