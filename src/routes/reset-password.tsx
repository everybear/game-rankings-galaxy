import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Reset password — gameode" },
    { name: "description", content: "Set a new password for your gameode account." },
    { property: "og:title", content: "Reset password — gameode" },
    { property: "og:description", content: "Set a new password for your gameode account." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: ResetPassword,
});

function ResetPassword() {
  const [state, setState] = useState<"checking" | "ready" | "invalid" | "saved">("checking");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function checkRecovery() {
      // The auth client consumes type=recovery and its tokens from the hash.
      // getSession waits for that initialization before we validate the user.
      const hash = new URLSearchParams(window.location.hash.slice(1));
      const query = new URLSearchParams(window.location.search);
      const recovery = hash.get("type") === "recovery";
      if (hash.has("error") || query.has("error") || (hash.has("type") && !recovery)) {
        if (active) setState("invalid");
        return;
      }
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error || !data.session) { if (active) setState("invalid"); return; }
        const { data: verified, error: verifyError } = await supabase.auth.getUser();
        if (active) setState(!verifyError && verified.user ? "ready" : "invalid");
      } catch {
        if (active) setState("invalid");
      }
    }
    void checkRecovery();
    return () => { active = false; };
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || state !== "ready") return;
    if (password !== confirmation) { setMessage("Passwords don’t match."); return; }
    if (password.length < 6) { setMessage("Use at least 6 characters."); return; }
    setBusy(true);
    setMessage("");
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setMessage("Could not reset your password. The link may have expired, or the password may not meet security requirements. Request a fresh link or try a different password.");
      } else {
        setPassword("");
        setConfirmation("");
        setState("saved");
      }
    } catch {
      setMessage("Could not save your password. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const input = "mt-1 w-full rounded-sm border border-input bg-background px-3 py-2";
  return <div className="mx-auto max-w-sm px-6 py-20">
    <h1 className="font-display text-4xl uppercase">Reset password</h1>
    {state === "checking" && <p role="status" className="mt-6 text-sm">Checking your reset link…</p>}
    {state === "invalid" && <p role="alert" className="mt-6 text-sm">This reset link is missing, expired or invalid. Return to sign in and choose “Forgot password?” to request a new link.</p>}
    {state === "saved" && <p role="status" className="mt-6 text-sm">Your password has been updated. Use your new password next time you sign in.</p>}
    {state === "ready" && <form onSubmit={submit} className="mt-8 space-y-4">
      <label className="block text-sm">New password<input type="password" autoComplete="new-password" minLength={6} required className={input} value={password} onChange={e => setPassword(e.target.value)} /></label>
      <label className="block text-sm">Confirm new password<input type="password" autoComplete="new-password" minLength={6} required className={input} value={confirmation} onChange={e => setConfirmation(e.target.value)} /></label>
      {message && <p role="alert" className="text-sm text-secondary">{message}</p>}
      <button disabled={busy} className="w-full rounded-sm bg-primary px-4 py-2 font-bold text-primary-foreground disabled:opacity-50">{busy ? "Saving…" : "Save new password"}</button>
    </form>}
    <Link to="/auth" className="mt-6 inline-block text-sm underline">Back to sign in</Link>
  </div>;
}