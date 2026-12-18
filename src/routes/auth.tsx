import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { communityOpen } from "@/lib/launch";

const home = communityOpen ? "/diary" : "/dashboard";

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Sign in — gameode" },
      { name: "description", content: "Sign in to gameode." },
      { property: "og:title", content: "Sign in — gameode" },
      { property: "og:description", content: "Sign in to gameode." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

const input = "w-full rounded-sm border border-input bg-background px-3 py-2 outline-hidden focus:border-primary";

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup" | "recovery">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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
    if (mode === "signin") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return setMsg(error.message);
      navigate({ to: home });
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin + home, data: { display_name: name } },
      });
      setBusy(false);
      if (error) return setMsg(error.message);
      if (data.session) navigate({ to: home });
      else setMsg("Check your email to confirm your account, then sign in.");
    }
  }

  return (
    <div className="mx-auto max-w-sm px-6 py-20">
      <h1 className="font-display text-4xl uppercase">{mode === "recovery" ? "Forgot password?" : communityOpen ? (mode === "signin" ? "Welcome back, gamer" : "Join gameode") : (mode === "signin" ? "Writer sign in" : "Create a writer account")}</h1>
      <p className="mt-3 text-sm text-muted-foreground">{mode === "recovery" ? "Enter your account email to request a link to set a new password." : communityOpen ? "Your diary, your lists, your gaming community. Writers use the same account." : "For the gameode team. Sign in to write and publish game lists."}</p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        {mode === "signup" && (
          <label className="block text-sm">Gamer username
            <input className={input + " mt-1"} value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
        )}
        {mode === "signup" && <p className="text-xs text-muted-foreground">Choose a custom username, not your real name. It will appear on your game lists.</p>}
        <label className="block text-sm">Email
          <input type="email" className={input + " mt-1"} value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        {mode !== "recovery" && <label className="block text-sm">Password
          <input type="password" minLength={6} className={input + " mt-1"} value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>}
        {mode === "signin" && <button type="button" disabled={busy} onClick={() => { setMode("recovery"); setMsg(null); setPassword(""); }} className="text-sm text-link underline">Forgot password?</button>}
        {msg && <p role="status" className="text-sm text-secondary">{msg}</p>}
        <button disabled={busy} className="w-full rounded-sm bg-primary px-4 py-2 font-bold text-primary-foreground disabled:opacity-50">
          {busy ? "Please wait…" : mode === "recovery" ? "Send reset link" : mode === "signin" ? "Sign in" : "Sign up"}
        </button>
      </form>
      <button disabled={busy} onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setMsg(null); }} className="mt-4 text-sm text-link underline">
        {mode === "recovery" ? "Back to sign in" : mode === "signin" ? "New here? Create an account" : "Already have an account? Sign in"}
      </button>
    </div>
  );
}
