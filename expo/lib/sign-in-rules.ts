/** What the sign-in screen checks before asking the server, and how it words the server's answers. Same rules as the website's /auth page. */

export type SignInMode = "signin" | "signup";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD = 6;

/** The first thing the person still has to fix, or null when the form can be sent. */
export function signInProblem(mode: SignInMode, fields: { username: string; email: string; password: string }): string | null {
  const email = fields.email.trim();
  if (mode === "signup" && !fields.username.trim()) return "Choose a gamer username. Use a custom name, not your real one.";
  if (!email || !fields.password) return "Enter your email and password.";
  if (!EMAIL.test(email)) return "That email address does not look right. Check it and try again.";
  if (mode === "signup" && fields.password.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters for your password.`;
  return null;
}

/** A plain sentence for a failed sign-in or sign-up; never the server's own wording. */
export function signInFailure(mode: SignInMode, error: unknown): string {
  const e = (error ?? {}) as { code?: unknown; status?: unknown; message?: unknown };
  const code = typeof e.code === "string" ? e.code : "";
  const text = typeof e.message === "string" ? e.message.toLowerCase() : "";
  if (code === "invalid_credentials" || text.includes("invalid login")) return "That email and password do not match. Try again, or ask for a reset link.";
  if (code === "email_not_confirmed" || text.includes("not confirmed")) return "Confirm your account with the link we emailed you, then sign in here.";
  if (code === "weak_password" || text.includes("weak") || text.includes("password should")) return "That password is too easy to guess. Choose a longer or less common one.";
  if (code === "user_already_exists" || text.includes("already registered")) return "An account with this email already exists. Sign in instead.";
  if (code === "email_address_invalid" || code === "validation_failed") return "That email address does not look right. Check it and try again.";
  if (code === "signup_disabled") return "New accounts are closed right now. Please try again later.";
  if (e.status === 429 || code.includes("rate_limit")) return "Too many tries in a row. Wait a minute and try again.";
  return mode === "signin" ? "Could not sign you in. Check your connection and try again." : "Could not create your account. Check your connection and try again.";
}
