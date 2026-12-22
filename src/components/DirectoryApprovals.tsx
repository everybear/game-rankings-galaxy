import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { pendingDirectoryGamesQuery } from "@/lib/directory";

const button = "inline-flex min-h-11 items-center justify-center rounded-sm border border-border px-4 py-2 text-sm font-bold disabled:opacity-50";
type ApprovalResult = { id: string; slug: string; title: string };

/** Writer-only review for titles imported from readers' Steam libraries. */
export function DirectoryApprovals({ userId, page }: { userId: string; page: number }) {
  const qc = useQueryClient();
  const pending = useQuery(pendingDirectoryGamesQuery(userId, page));
  const approve = useMutation({
    mutationFn: async (id: string): Promise<ApprovalResult> => {
      const { data, error } = await supabase.rpc("approve_directory_game", { _game: id });
      if (error) throw new Error(error.message);
      return data as unknown as ApprovalResult;
    },
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["community"] }),
        qc.invalidateQueries({ queryKey: ["team", "activity"] }),
      ]);
    },
  });
  const games = pending.data?.games ?? [];
  const total = pending.data?.total ?? 0;
  const pages = pending.data?.pages ?? 1;
  return (
    <section aria-labelledby="directory-approval-heading" className="mt-8 rounded-sm border border-border bg-card/30 p-5 sm:p-8">
      <p className="text-xs font-bold uppercase tracking-widest text-dash">Directory / Steam review</p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="directory-approval-heading" className="font-display text-3xl uppercase">Approve Steam games</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">New games stay on the reader's own lists. Approve them here before they join Discover games, search, homepage picks and genre filters.</p>
        </div>
        {total > 0 && <p className="text-sm font-bold text-dash">{total.toLocaleString("en-US")} waiting</p>}
      </div>
      {approve.data && <p role="status" className="mt-5 rounded-sm border border-primary/40 bg-primary/10 p-4 text-sm"><strong>{approve.data.title}</strong> is now approved for Discover games.</p>}
      {approve.error && <p role="alert" className="mt-5 text-sm text-destructive">{approve.error.message}</p>}
      {pending.isPending ? <p role="status" className="mt-6 text-sm text-muted-foreground">Loading Steam games waiting for review…</p>
        : pending.error ? <div role="alert" className="mt-6 text-sm text-destructive"><p>The approval queue could not be loaded.</p><button type="button" onClick={() => pending.refetch()} className="mt-2 min-h-11 underline">Try again</button></div>
        : games.length === 0 ? <p className="mt-6 rounded-sm border border-dashed border-border p-5 text-sm text-muted-foreground">No Steam games are waiting for approval{page > 1 ? " on this page" : ""}.</p>
        : <>
          <ul className="mt-6 divide-y divide-border rounded-sm border border-border">
            {games.map((game) => <li key={game.id} className="grid gap-4 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div className="min-w-0">
                <p className="break-words font-bold">{game.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{game.genres.length ? game.genres.slice(0, 4).join(" · ") : "Steam tags are being checked"}</p>
                <Link to="/games/$slug" params={{ slug: game.slug }} target="_blank" rel="noopener" className="mt-2 inline-flex min-h-11 items-center text-xs font-bold underline">Review game and store link</Link>
              </div>
              <button type="button" aria-label={`Approve ${game.title}`} disabled={approve.isPending} onClick={() => approve.mutate(game.id)} className={`${button} border-dash bg-dash text-primary-foreground`}>{approve.isPending && approve.variables === game.id ? "Approving…" : "Approve"}</button>
            </li>)}
          </ul>
          {pages > 1 && <nav aria-label="Steam approval pages" className="mt-4 flex items-center justify-between gap-3">
            {page > 1 ? <Link to="/dashboard" search={{ tab: "directory", page: page - 1 }} className={button}>Previous</Link> : <span />}
            <span className="text-xs text-muted-foreground">Page {Math.min(page, pages)} of {pages}</span>
            {page < pages ? <Link to="/dashboard" search={{ tab: "directory", page: page + 1 }} className={button}>Next</Link> : <span />}
          </nav>}
        </>}
    </section>
  );
}
