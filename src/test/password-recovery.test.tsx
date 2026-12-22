import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ComponentType } from "react";

const state = vi.hoisted(() => ({
  components: {} as Record<string, ComponentType>,
  resetPasswordForEmail: vi.fn(), getSession: vi.fn(), getUser: vi.fn(), updateUser: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: (path: string) => (config: { component: ComponentType }) => {
    state.components[path] = config.component;
    return { useSearch: () => ({}) };
  },
  useNavigate: () => vi.fn(),
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: state } }));
import "@/routes/auth";
import "@/routes/reset-password";

function open(path: string) {
  const Component = state.components[path];
  if (!Component) throw new Error("Missing recovery route");
  render(<Component />);
}
beforeEach(() => {
  vi.clearAllMocks();
  window.history.replaceState({}, "", "/");
  state.getSession.mockResolvedValue({ data: { session: { user: { id: "test" } } }, error: null });
  state.getUser.mockResolvedValue({ data: { user: { id: "test" } }, error: null });
  state.resetPasswordForEmail.mockResolvedValue({ error: null });
  state.updateUser.mockResolvedValue({ error: null });
});
afterEach(cleanup);

describe("Writer password recovery", () => {
  it("requests an email reset from the writer login without needing a password", async () => {
    open("/auth");
    fireEvent.click(screen.getByRole("button", { name: "Forgot password?" }));
    expect(screen.queryByLabelText("Password")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "writer@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));
    await waitFor(() => expect(state.resetPasswordForEmail).toHaveBeenCalledWith("writer@example.com", { redirectTo: `${window.location.origin}/reset-password` }));
    expect(await screen.findByRole("status")).toHaveTextContent("If an account exists");
  });
  it("reports request errors and allows retrying", async () => {
    state.resetPasswordForEmail.mockRejectedValue(new Error("Offline"));
    open("/auth");
    fireEvent.click(screen.getByRole("button", { name: "Forgot password?" }));
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "writer@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Check your connection");
    expect(screen.getByRole("button", { name: "Send reset link" })).toBeEnabled();
  });
  it("rejects missing recovery sessions", async () => {
    state.getSession.mockResolvedValue({ data: { session: null }, error: null });
    open("/reset-password");
    expect(await screen.findByRole("alert")).toHaveTextContent("missing, expired or invalid");
    expect(screen.queryByLabelText("New password")).not.toBeInTheDocument();
  });
  it("rejects expired links even when another session exists", async () => {
    window.history.replaceState({}, "", "/reset-password#error=access_denied&type=recovery");
    open("/reset-password");
    expect(await screen.findByRole("alert")).toHaveTextContent("expired");
    expect(state.updateUser).not.toHaveBeenCalled();
  });
  it("requires matching passwords before updating", async () => {
    open("/reset-password");
    fireEvent.change(await screen.findByLabelText("New password"), { target: { value: "new-password-a" } });
    fireEvent.change(screen.getByLabelText("Confirm new password"), { target: { value: "new-password-b" } });
    fireEvent.click(screen.getByRole("button", { name: "Save new password" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("don’t match");
    expect(state.updateUser).not.toHaveBeenCalled();
  });
  it("saves the recovery password without requiring the forgotten password", async () => {
    window.history.replaceState({}, "", "/reset-password#type=recovery");
    open("/reset-password");
    fireEvent.change(await screen.findByLabelText("New password"), { target: { value: "new-password-a" } });
    fireEvent.change(screen.getByLabelText("Confirm new password"), { target: { value: "new-password-a" } });
    fireEvent.click(screen.getByRole("button", { name: "Save new password" }));
    await waitFor(() => expect(state.updateUser).toHaveBeenCalledWith({ password: "new-password-a" }));
    expect(await screen.findByRole("status")).toHaveTextContent("has been updated");
  });
  it("does not accept an unverified session", async () => {
    state.getUser.mockResolvedValue({ data: { user: null }, error: { message: "Invalid" } });
    open("/reset-password");
    expect(await screen.findByRole("alert")).toHaveTextContent("invalid");
    expect(screen.queryByLabelText("New password")).not.toBeInTheDocument();
  });
  it("shows update failures rather than a false success", async () => {
    state.updateUser.mockResolvedValue({ error: { message: "Expired" } });
    open("/reset-password");
    fireEvent.change(await screen.findByLabelText("New password"), { target: { value: "new-password-a" } });
    fireEvent.change(screen.getByLabelText("Confirm new password"), { target: { value: "new-password-a" } });
    fireEvent.click(screen.getByRole("button", { name: "Save new password" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not reset");
    expect(screen.queryByText(/has been updated/)).not.toBeInTheDocument();
  });
});