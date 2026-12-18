import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { suggestGame } from "@/lib/suggestions.functions";
import { gameSuggestionSchema, suggestionMessage } from "@/lib/suggestion-rules";

const field = "mt-2 w-full rounded-sm border border-input bg-background px-3 py-3 text-sm outline-hidden focus:border-link";
const blank = { title: "", platforms: "", reason: "", storeUrl: "", suggestedBy: "", website: "" };

export function SuggestGame({ articleId, slug }: { articleId: string; slug: string }) {
  const send = useServerFn(suggestGame);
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

  return (
    <div className="rounded-sm border border-border bg-card/60 p-6 neon-frame">
        {sentTitle ? (
          <div role="status" className="rounded-sm border border-primary p-4">
            <p className="font-bold">Thanks! “{sentTitle}” is with our editors.</p>
            <p className="mt-1 text-sm text-muted-foreground">If it's approved, it will appear on this list.</p>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3 text-sm font-bold">
              <Link to="/articles/$slug" params={{ slug }} className="text-link underline underline-offset-4 visited:text-link-visited">← Back to the list</Link>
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
            <label className="block text-sm font-semibold">
              Store page link <span className="font-normal text-muted-foreground">(optional)</span>
              <input className={field} type="url" inputMode="url" maxLength={500} value={form.storeUrl} onChange={(e) => set({ storeUrl: e.target.value })} placeholder="https://store.steampowered.com/app/…" />
            </label>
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
              <p className="text-xs text-muted-foreground">No email or account needed. If approved, your username is shown next to the game. <Link to="/privacy" className="text-link underline visited:text-link-visited">What we store</Link></p>
            </div>
          </form>
        )}
    </div>
  );
}
