import { describe, expect, it } from "vitest";
import { signInFailure, signInProblem } from "../../expo/lib/sign-in-rules";

const ok = { username: "pixelriley", email: "riley@example.com", password: "secret1" };

describe("phone sign-in form", () => {
  it("needs a gamer username to create an account, as the website does", () => {
    expect(signInProblem("signup", { ...ok, username: "  " })).toMatch(/username/i);
    expect(signInProblem("signin", { ...ok, username: "" })).toBeNull();
  });
  it("needs at least 6 password characters for a new account only", () => {
    expect(signInProblem("signup", { ...ok, password: "12345" })).toMatch(/at least 6/);
    expect(signInProblem("signup", ok)).toBeNull();
    expect(signInProblem("signin", { ...ok, password: "12345" })).toBeNull();
  });
  it("stops an empty form and a malformed email before asking the server", () => {
    expect(signInProblem("signin", { ...ok, password: "" })).toBe("Enter your email and password.");
    expect(signInProblem("signin", { ...ok, email: "not-an-email" })).toMatch(/email address/);
    expect(signInProblem("signin", { ...ok, email: "  riley@example.com " })).toBeNull();
  });
  it("words server answers plainly and never passes them through", () => {
    expect(signInFailure("signin", { code: "invalid_credentials", message: "Invalid login credentials" })).toMatch(/do not match/);
    expect(signInFailure("signin", { code: "email_not_confirmed", message: "Email not confirmed" })).toMatch(/Confirm your account/);
    expect(signInFailure("signup", { code: "weak_password", message: "Password is known to be weak and easy to guess" })).toMatch(/too easy to guess/);
    expect(signInFailure("signup", { status: 429, message: "email rate limit exceeded" })).toMatch(/Wait a minute/);
    expect(signInFailure("signin", new TypeError("Network request failed"))).toBe("Could not sign you in. Check your connection and try again.");
  });
});
