import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { accountHome } from "@/lib/community";

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  validateSearch: (s: Record<string, unknown>): { invite?: string; mode?: "signup" } => ({
    ...(typeof s["invite"] === "string" && /^[a-f0-9]{64}$/.test(s["invite"]) ? { invite: s["invite"] } : {}),
    ...(s["mode"] === "signup" ? { mode: "signup" as const } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Join gameode" },
      { name: "description", content: "Jump back in or create a free gameode account to save favorite games and lists and make your own." },
      { property: "og:title", content: "Join gameode" },
      { property: "og:description", content: "Join gameode to save favorite games and lists and make your own." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  component: AuthPage,
});

const input = "w-full min-h-11 rounded-sm border border-input bg-background px-3 py-2 outline-hidden focus:border-primary";

function AuthPage() {
  const navigate = useNavigate();
  const { invite, mode: initialMode } = Route.useSearch();
  const [mode, setMode] = useState<"signin" | "signup" | "recovery">(initialMode ?? "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Invited writers land in their workspace, everyone else on their own page.
  const goHome = useCallback(async () => {
    try {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return false;
      const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id);
      if (invite) navigate({ to: "/join/$token", params: { token: invite }, replace: true });
      else navigate({ to: accountHome((roles ?? []).some((r) => r.role === "writer")), replace: true });
      return true;
    } catch {
      return false;
    }
  }, [navigate, invite]);
  // Already signed in, or arriving from the confirmation email: skip the form.
  useEffect(() => { void goHome(); }, [goHome]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    if (mode === "recovery") {
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        setMsg(error ? "Could not request a reset link. Please try again shortly." : "If an account exists for this email, you’ll receive a password-reset link. Check your spam folder too.");
      } catch {
        setMsg("Could not request a reset link. Check your connection and try again.");
      } finally {
        setBusy(false);
      }
      return;
    }
    try {
    if (mode === "signin") {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) { setBusy(false); return setMsg(error.message); }
      const went = await goHome();
      setBusy(false);
      if (!went) setMsg("You're signed in, but your page could not be opened. Please refresh.");
    } else {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { emailRedirectTo: `${window.location.origin}/auth${invite ? `?invite=${invite}` : ""}`, data: { display_name: name.trim() } },
      });
      if (error) { setBusy(false); return setMsg(error.message); }
      if (data.session) await goHome();
      else setMsg("Check your email to confirm your account, then sign in.");
      setBusy(false);
    }
    } catch {
      setMsg("Could not connect. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm px-6 py-20">
      <div aria-label="Account options" className="mb-8 grid grid-cols-2 border-b border-border text-sm">
        {(["signin", "signup"] as const).map((option) => <button key={option} type="button" disabled={busy} aria-pressed={mode === option}
          onClick={() => { setMode(option); setMsg(null); }}
          className={`min-h-11 border-b-2 px-2 font-bold ${mode === option ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
          {option === "signin" ? "Welcome back" : "Create account"}
        </button>)}
      </div>
      <h1 className="font-display text-4xl uppercase">{mode === "recovery" ? "Forgot password?" : mode === "signin" ? "Welcome back" : "Join gameode"}</h1>
      <p className="mt-3 text-sm text-muted-foreground">{mode === "recovery" ? "Enter your account email to request a link to set a new password." : mode === "signin" ? "Jump back in to heart your favorite games and lists, and to make your own." : "A free account lets you heart your favorite games and lists, and post your own game lists on your profile."}</p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        {mode === "signup" && (
          <label className="block text-sm">Gamer username
            <input autoComplete="nickname" className={input + " mt-1"} value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
        )}
        {mode === "signup" && <p className="text-xs text-muted-foreground">Choose a custom username, not your real name. We use your email only to sign you in; see our privacy policy.</p>}
        <label className="block text-sm">Email
          <input type="email" autoComplete="email" className={input + " mt-1"} value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        {mode !== "recovery" && <label className="block text-sm">Password
          <input type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={6} className={input + " mt-1"} value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>}
        {mode === "signup" && <p className="text-xs text-muted-foreground">Use at least 6 characters. We’ll email you a link to confirm your account.</p>}
        {mode === "signin" && <button type="button" disabled={busy} onClick={() => { setMode("recovery"); setMsg(null); setPassword(""); }} className="text-sm text-link underline">Forgot password?</button>}
        {msg && <p role="status" className="text-sm text-secondary">{msg}</p>}
        <button disabled={busy} className="min-h-11 w-full rounded-sm bg-primary px-4 py-2 font-bold text-primary-foreground disabled:opacity-50">
          {busy ? "Please wait…" : mode === "recovery" ? "Send reset link" : mode === "signin" ? "Jump in" : "Sign up"}
        </button>
      </form>
      <button disabled={busy} onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setMsg(null); }} className="mt-4 text-sm text-link underline">
        {mode === "recovery" ? "Back to login" : mode === "signin" ? "New here? Create an account" : "Already have an account? Jump in"}
      </button>
      <p className="mt-8 border-t border-border pt-4 text-xs text-muted-foreground">Anyone can create a reader account. Writing for gameode is by invitation only.</p>
    </div>
  );
}
