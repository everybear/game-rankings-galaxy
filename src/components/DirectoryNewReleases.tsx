import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { newReleasesToConsider } from "@/lib/new-releases.functions";
import type { NewRelease } from "@/lib/new-releases-rules";

const day = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const button = "inline-flex min-h-11 items-center justify-center rounded-sm border border-border px-4 py-2 text-sm font-bold disabled:opacity-50";

/** Recent games from Steam's weekly charts that the directory lacks. `onUse` starts the add-a-game form with one. */
export function DirectoryNewReleases({ userId, onUse }: { userId: string; onUse: (game: NewRelease) => void }) {
  const ask = useServerFn(newReleasesToConsider);
  const releases = useQuery({ queryKey: ["team", "new-releases", userId], queryFn: () => ask(), staleTime: 30 * 60 * 1000, retry: false });
  const games = releases.data?.ok ? releases.data.games : [];
  const failed = releases.isError || releases.data?.ok === false;

  return (
    <section aria-labelledby="new-releases-heading" className="mt-8 rounded-sm border border-border bg-card/30 p-5 sm:p-8">
      <p className="text-xs font-bold uppercase tracking-widest text-dash">Directory / new on Steam</p>
      <h2 id="new-releases-heading" className="mt-2 font-display text-3xl uppercase">New releases to consider</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">Games from the last 12 months on Steam's weekly best-seller and most-played charts that the game directory does not have yet. Nothing is added until you fill in the form and confirm.</p>
      {releases.isPending && <p role="status" className="mt-5 text-sm text-muted-foreground">Asking Steam for this week's charts…</p>}
      {failed && <div role="alert" className="mt-5 text-sm text-destructive"><p>Steam's charts could not be loaded right now.</p><button type="button" className={`${button} mt-3 text-foreground`} disabled={releases.isFetching} onClick={() => releases.refetch()}>Try again</button></div>}
      {releases.data?.ok && !games.length && <p role="status" className="mt-5 text-sm text-muted-foreground">You're up to date: every recent game on this week's charts is already in the directory.</p>}
      {games.length > 0 && (
        <ul className="mt-5 divide-y divide-border rounded-sm border border-border">
          {games.map((game) => (
            <li key={game.appId} data-testid="new-release" className="grid gap-3 p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center">
              {game.image ? <img src={game.image} alt="" loading="lazy" width={460} height={215} className="h-auto w-full rounded-sm sm:w-32" /> : <span className="hidden sm:block sm:w-32" />}
              <p className="min-w-0 break-words text-sm">
                <strong>{game.title}</strong>
                <span className="block text-xs text-muted-foreground">
                  Released {day.format(new Date(`${game.released}T00:00:00Z`))}{game.earlyAccess ? " · Early access" : ""}{game.positive !== null ? ` · ${game.positive}% positive on Steam` : ""}
                </span>
              </p>
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={() => onUse(game)} className={`${button} border-dash text-dash`} aria-label={`Add ${game.title}`}>Add this game</button>
                <a href={game.storeUrl} target="_blank" rel="noreferrer" className={button} aria-label={`${game.title} on Steam`}>Steam page ↗</a>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-xs text-muted-foreground">Names, dates, pictures and review shares come from Steam's public store. Pictures are shown from Steam and belong to each game's publisher.</p>
    </section>
  );
}
