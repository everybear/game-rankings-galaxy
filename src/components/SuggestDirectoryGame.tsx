import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link, useHydrated } from "@tanstack/react-router";
import { requestDirectoryGame } from "@/lib/directory-requests.functions";
import { directoryRequestMessage, directoryRequestSchema } from "@/lib/directory-request-rules";
import { useViewer } from "@/lib/community";

type Outcome = { sent: string } | { exists: { slug: string; title: string } };

/** One field to ask the editors for a game the directory lacks; `name` starts it with what the reader just searched for. */
export function SuggestDirectoryGame({ name = "" }: { name?: string }) {
  const send = useServerFn(requestDirectoryGame);
  const viewer = useViewer();
  // The account is known only in the browser, so the first paint matches the server's.
  const hydrated = useHydrated();
  const [title, setTitle] = useState(name);
  const [website, setWebsite] = useState("");
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  // A new search replaces the name, and clears the answer about the previous one.
  useEffect(() => { setTitle(name); setOutcome(null); }, [name]);

  const mutation = useMutation({
    mutationFn: async (): Promise<Outcome> => {
      const parsed = directoryRequestSchema.safeParse({ title, website });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Check the game's name and try again.");
      const result = await send({ data: parsed.data });
      if (result.ok) return { sent: parsed.data.title };
      if (result.reason === "exists") return { exists: { slug: result.slug, title: result.title } };
      throw new Error(directoryRequestMessage(result.reason));
    },
    onSuccess: (result) => { setOutcome(result); if ("sent" in result) setTitle(""); },
  });
  const signedIn = hydrated && !!viewer.data;

  return (
    <section data-testid="suggest-directory-game" aria-labelledby="suggest-directory-heading" className="rounded-sm border border-border bg-card/60 p-5 text-left sm:p-6">
      <h2 id="suggest-directory-heading" className="font-display text-xl uppercase">Can't find a game?</h2>
      <p className="mt-1 text-sm text-muted-foreground">Tell us its name and our editors will look at adding it to the game directory.</p>
      {outcome && "sent" in outcome ? (
        <div role="status" className="mt-4 rounded-sm border border-primary p-4 text-sm">
          <p className="font-bold">Thanks! “{outcome.sent}” is with our editors.</p>
          <button type="button" onClick={() => { setOutcome(null); mutation.reset(); }} className="mt-2 min-h-11 font-bold text-link underline underline-offset-4">Suggest another game</button>
        </div>
      ) : hydrated && !viewer.isPending && !viewer.data ? (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Link to="/auth" search={{ mode: "signup" }} className="inline-flex min-h-11 items-center justify-center rounded-sm bg-primary px-5 py-2 text-sm font-bold text-primary-foreground visited:text-primary-foreground">Create free account</Link>
          <Link to="/auth" className="inline-flex min-h-11 items-center justify-center rounded-sm border border-border px-5 py-2 text-sm font-bold text-foreground visited:text-foreground">Sign in</Link>
          <p className="text-xs text-muted-foreground">Suggesting a game needs a free gameode account.</p>
        </div>
      ) : (
        <form className="mt-4" onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }}>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
            <label className="block">
              <span className="sr-only">Game name</span>
              <input data-testid="suggest-directory-input" className="min-h-11 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-link" required minLength={2} maxLength={120} value={title} onChange={(e) => { setTitle(e.target.value); setOutcome(null); }} placeholder="The game's name" />
            </label>
            <button type="submit" disabled={!signedIn || mutation.isPending} className="inline-flex min-h-11 items-center justify-center rounded-sm bg-primary px-5 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50">
              {mutation.isPending ? "Sending…" : "Suggest this game"}
            </button>
          </div>
          <div aria-hidden="true" className="hidden">
            <label>
              Leave this empty
              <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </label>
          </div>
          {outcome && "exists" in outcome && (
            <p role="status" className="mt-3 text-sm">
              Good news: <Link to="/games/$slug" params={{ slug: outcome.exists.slug }} className="font-bold text-link underline visited:text-link-visited">{outcome.exists.title}</Link> is already in the game directory.
            </p>
          )}
          {mutation.error && <p role="alert" className="mt-3 text-sm text-destructive">{mutation.error.message}</p>}
          <p className="mt-3 text-xs text-muted-foreground">We save the name with your account. <Link to="/privacy" className="text-link underline visited:text-link-visited">What we store</Link></p>
        </form>
      )}
    </section>
  );
}
