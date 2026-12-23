import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link, useHydrated } from "@tanstack/react-router";
import { suggestGame } from "@/lib/suggestions.functions";
import { gameSuggestionSchema, suggestionMessage } from "@/lib/suggestion-rules";
import { useViewer } from "@/lib/community";

const field = "mt-2 w-full rounded-sm border border-input bg-background px-3 py-3 text-sm outline-hidden focus:border-link";
const blank = { title: "", platforms: "", reason: "", suggestedBy: "", website: "" };

export function SuggestGame({ articleId, slug }: { articleId: string; slug: string }) {
  const send = useServerFn(suggestGame);
  const viewer = useViewer();
  // The account is known only in the browser, so the first paint matches the server's.
  const hydrated = useHydrated();
  const [form, setForm] = useState(blank);
  const [sentTitle, setSentTitle] = useState<string | null>(null);
  const set = (patch: Partial<typeof blank>) => setForm((f) => ({ ...f, ...patch }));

  const mutation = useMutation({
    mutationFn: async () => {
      let device = localStorage.getItem("gameode-voter");
      if (!device) {
        device = crypto.randomUUID();
        localStorage.setItem("gameode-voter", device);
      }
      const parsed = gameSuggestionSchema.safeParse({ ...form, articleId, device });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Check the form and try again.");
      const result = await send({ data: parsed.data });
      if (!result.ok) throw new Error(suggestionMessage(result.reason));
      return parsed.data.title;
    },
    onSuccess: (title) => {
      setSentTitle(title);
      setForm(blank);
    },
  });

  if (!hydrated || viewer.isPending) return <p role="status" className="rounded-sm border border-border p-6 text-sm text-muted-foreground">Checking your account…</p>;
  if (!viewer.data) {
    return (
      <div data-testid="suggest-signin" className="rounded-sm border border-border bg-card/60 p-6 neon-frame">
        <p className="font-bold">Sign in to suggest a game</p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Suggestions come from gameode readers with a free account. If an editor approves yours, you get a notice and an achievement. After signing in, come back to this list to send it.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link to="/auth" search={{ mode: "signup" }} className="inline-flex min-h-11 items-center justify-center rounded-sm bg-primary px-5 py-3 text-sm font-bold text-primary-foreground visited:text-primary-foreground">Create free account</Link>
          <Link to="/auth" className="inline-flex min-h-11 items-center justify-center rounded-sm border border-border px-5 py-3 text-sm font-bold text-foreground visited:text-foreground">Sign in</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-sm border border-border bg-card/60 p-6 neon-frame">
        {sentTitle ? (
          <div role="status" className="rounded-sm border border-primary p-4">
            <p className="font-bold">Thanks! “{sentTitle}” is with our editors.</p>
            <p className="mt-1 text-sm text-muted-foreground">If it's approved, it will appear on this list.</p>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3 text-sm font-bold">
              <Link to="/articles/$slug" params={{ slug }} className="text-link underline underline-offset-4 visited:text-link-visited">Back to the list</Link>
              <button type="button" onClick={() => { setSentTitle(null); mutation.reset(); }} className="text-link underline underline-offset-4">Suggest another game</button>
            </div>
          </div>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              mutation.mutate();
            }}
          >
            <label className="block text-sm font-semibold">
              Game title
              <input className={field} required maxLength={120} value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Hollow Knight" />
            </label>
            <label className="block text-sm font-semibold">
              Why does it belong on this list?
              <textarea className={field} required rows={4} minLength={20} maxLength={600} value={form.reason} onChange={(e) => set({ reason: e.target.value })} placeholder="A sentence or two is plenty." />
              <span className="mt-1 block text-xs font-normal text-muted-foreground">{form.reason.trim().length} / 600</span>
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold">
                Platforms <span className="font-normal text-muted-foreground">(optional)</span>
                <input className={field} maxLength={120} value={form.platforms} onChange={(e) => set({ platforms: e.target.value })} placeholder="PC, Switch, PS5…" />
              </label>
              <label className="block text-sm font-semibold">
                Your gamer username <span className="font-normal text-muted-foreground">(optional)</span>
                <input className={field} maxLength={30} value={form.suggestedBy} onChange={(e) => set({ suggestedBy: e.target.value })} placeholder="Not your real name" />
              </label>
            </div>
            <p className="text-xs text-muted-foreground">Suggest the game by name. Our editors will add its official store link if approved.</p>
            <div aria-hidden="true" className="hidden">
              <label>
                Leave this empty
                <input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => set({ website: e.target.value })} />
              </label>
            </div>
            {mutation.error && <p role="alert" className="text-sm text-destructive">{mutation.error.message}</p>}
            <div className="grid gap-3 sm:flex sm:items-center sm:gap-4">
              <button type="submit" disabled={mutation.isPending} className="inline-flex items-center justify-center rounded-sm bg-primary px-5 py-3 text-sm font-bold text-primary-foreground disabled:opacity-50">
                {mutation.isPending ? "Sending…" : "Send suggestion"}
              </button>
              <p className="text-xs text-muted-foreground">If approved, your username is shown next to the game, and you get a notice and an achievement. <Link to="/privacy" className="text-link underline visited:text-link-visited">What we store</Link></p>
            </div>
          </form>
        )}
    </div>
  );
}
