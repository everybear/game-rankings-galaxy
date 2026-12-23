import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { gamesPageQuery, genresQuery, gamesPageSize, gameSort, gameSorts, meta } from "@/lib/community";
import { AddToListButton } from "@/components/AddToList";
import { useSteamLibrary } from "@/lib/steam-link";
import { steamNote } from "@/lib/steam-link-rules";
import { GameCard, PageHeading, Empty, inputClass } from "@/components/Community";
import { genreSummary } from "@/components/GenreChips";
import { GameGenreMenu } from "@/components/GameGenreMenu";
import { genreList } from "@/lib/topics";
import { chosenPlatform, classicSource, platformsQuery } from "@/lib/platforms";

export const Route = createFileRoute("/games/")({
  staticData: { sitemap: true },
  validateSearch: z.object({ q: z.string().optional(), genre: z.union([z.string(), z.string().array()]).optional(), match: z.string().optional(), sort: z.string().optional(), platform: z.string().optional(), console: z.string().optional(), page: z.number().optional().catch(undefined) }),
  loaderDeps: ({ search }) => ({ q: search.q ?? "", genres: genreList(search.genre), all: search.match === "all", page: search.page ?? 1, sort: gameSort(search.sort), family: search.platform?.trim() ?? "", console: search.console?.trim() ?? "" }),
  head: () => meta("Discover games", "Browse games by platform, from PC, PlayStation, Xbox and Nintendo to classic consoles, and see which gameode best-of lists each one is on."),
  loader: async ({ context, deps }) => {
    const client = context.queryClient;
    const extras = Promise.all([client.ensureQueryData(genresQuery()), client.ensureQueryData(platformsQuery())]);
    // A platform in the address is matched against the real sections first, so the page and its data agree on what was picked.
    const picked = deps.family ? chosenPlatform((await extras)[1], deps.family, deps.console) : null;
    await Promise.all([extras, client.ensureQueryData(gamesPageQuery({ ...deps, family: picked?.section?.name ?? "", console: picked?.platform ?? "" }))]);
  },
  component: Games,
  errorComponent: () => <Empty title="Could not load games">Try refreshing the page.</Empty>,
  notFoundComponent: () => <Empty title="Page not found" />,
});

const pageLink = "rounded-sm border border-border px-4 py-3 text-sm font-bold";

function Games() {
  const { q = "", genre, match, sort: sortParam, platform: familyParam, console: consoleParam, page = 1 } = Route.useSearch();
  const sort = gameSort(sortParam);
  const steam = useSteamLibrary();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const hydrated = useHydrated();
  const chosen = genreList(genre);
  const matchAll = match === "all";
  const current = Math.max(1, Math.floor(page));
  const { data: sections } = useSuspenseQuery(platformsQuery());
  const picked = chosenPlatform(sections, familyParam, consoleParam);
  const family = picked.section?.name ?? "";
  const consoleName = picked.platform ?? "";
  const { data } = useSuspenseQuery(gamesPageQuery({ q, genres: chosen, all: matchAll, page, sort, family, console: consoleName }));
  const { data: genres } = useSuspenseQuery(genresQuery());
  const [text, setText] = useState(q);
  const { games, total } = data;
  const pages = Math.max(1, Math.ceil(total / gamesPageSize));
  const options = genres.map((name) => ({ value: name.trim().toLowerCase(), label: name }));
  const typed = typeof genre === "string" ? [genre] : genre ?? [];
  const labels = chosen.map((value) => options.find((option) => option.value === value)?.label ?? typed.find((item) => item.trim().toLowerCase() === value)?.trim() ?? value);
  return (
    <div className="mx-auto max-w-6xl px-6 py-8 sm:py-12">
      <PageHeading eyebrow="Your next obsession" title="Discover games" description="Every game from our best-of lists, plus classic console games. Pick a platform to browse its section." />
      <label className="mb-3 block max-w-md text-xs font-bold uppercase tracking-widest">
        Search games
        <input
          type="search"
          className={inputClass}
          value={text}
          placeholder="Search by game title…"
          onKeyDown={async (e) => {
            if (e.key !== "Enter" || e.repeat || e.nativeEvent.isComposing) return;
            const submittedTerm = e.currentTarget.value.trim();
            if (!submittedTerm) return;
            const properties = { search_area: "games", query_length: submittedTerm.length, has_genre_filter: chosen.length > 0 };
            window.__lovableEvents?.track?.("project.search_submitted", properties);
            try {
              const result = await queryClient.ensureQueryData(gamesPageQuery({ q: submittedTerm, genres: chosen, all: matchAll, page: 1, sort, family, console: consoleName }));
              if (result.total === 0) window.__lovableEvents?.track?.("project.search_no_results", { ...properties, result_count: 0 });
            } catch {
              // A failed request is not a search with no results; the route shows its error state.
            }
          }}
          onChange={(e) => { const value = e.target.value; setText(value); void navigate({ to: ".", replace: true, search: (prev) => ({ ...prev, q: value || undefined, page: undefined }) }); }}
        />
      </label>
      <nav aria-label="Platform sections" className="-mx-6 mb-3 overflow-x-auto px-6 pb-1">
        <ul className="flex w-max gap-2">
          {[{ name: "", label: "All platforms", games: null as number | null }, ...sections.map((s) => ({ name: s.name, label: s.name, games: s.games as number | null }))].map((tab) => {
            const on = (picked.section?.name ?? "") === tab.name;
            return (
              <li key={tab.name || "all"}>
                <Link from={Route.fullPath} to="." resetScroll={false} aria-current={on ? "page" : undefined} search={(prev) => ({ ...prev, platform: tab.name || undefined, console: undefined, page: undefined })}
                  className={`inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-sm border px-4 text-sm font-bold ${on ? "border-primary bg-primary text-primary-foreground visited:text-primary-foreground" : "border-border bg-card text-foreground visited:text-foreground hover:border-primary"}`}>
                  {tab.label}{tab.games !== null && <span className={`text-xs font-normal ${on ? "text-primary-foreground/80" : "text-muted-foreground"}`}>{tab.games.toLocaleString("en-US")}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {picked.section && picked.section.platforms.length > 1 && (
        <nav aria-label={`${picked.section.name} platforms`} className="-mx-6 mb-4 overflow-x-auto px-6 pb-1">
          <ul className="flex w-max gap-2">
            {[{ name: "", label: `All ${picked.section.name}`, games: picked.section.games }, ...picked.section.platforms.map((c) => ({ name: c.name, label: c.name, games: c.games }))].map((chip) => {
              const on = (picked.platform ?? "") === chip.name;
              return (
                <li key={chip.name || "all"}>
                  <Link from={Route.fullPath} to="." resetScroll={false} aria-current={on ? "page" : undefined} search={(prev) => ({ ...prev, console: chip.name || undefined, page: undefined })}
                    className={`inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border px-3 text-xs font-bold sm:min-h-9 ${on ? "border-secondary bg-secondary text-secondary-foreground visited:text-secondary-foreground" : "border-border text-muted-foreground visited:text-muted-foreground hover:border-secondary"}`}>
                    {chip.label}<span className="font-normal opacity-80">{chip.games.toLocaleString("en-US")}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
      <GameGenreMenu
        disabled={!hydrated}
        options={options}
        selected={chosen}
        matchAll={matchAll}
        onChange={(next, all) => { void navigate({ to: ".", resetScroll: false, search: (prev) => ({ ...prev, genre: next.length ? next : undefined, match: all && next.length > 1 ? "all" : undefined, page: undefined }) }); }}
      />
      <div role="group" aria-label="Sort games" className="mb-4 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-bold uppercase tracking-widest text-muted-foreground">Sort</span>
        {gameSorts.map((option) => (
          <Link key={option.value} from={Route.fullPath} to="." resetScroll={false} search={(prev) => ({ ...prev, sort: option.value === "lists" ? undefined : option.value, page: undefined })} activeOptions={{ exact: true }}
            className={`inline-flex min-h-11 items-center rounded-sm border px-3 text-xs font-bold uppercase tracking-widest sm:min-h-9 ${sort === option.value ? "border-primary bg-primary text-primary-foreground visited:text-primary-foreground" : "border-border text-muted-foreground visited:text-muted-foreground hover:border-primary"}`}>{option.label}</Link>
        ))}
      </div>
      <div className="mb-6 flex min-h-6 items-center justify-between gap-4">
        <p role="status" aria-live="polite" className="text-xs text-muted-foreground">
          {total.toLocaleString("en-US")} {total === 1 ? "game" : "games"}{picked.section ? ` on ${picked.platform ?? picked.section.name}` : ""}{labels.length ? ` in ${genreSummary(labels, matchAll)}` : ""} · Game images come from official stores and publishers; open a game to visit its store page.
        </p>
        {(q || chosen.length > 0 || sort !== "lists" || family || consoleName) && (
          <button type="button" disabled={!hydrated} onClick={() => { setText(""); void navigate({ to: ".", search: {}, replace: true }); }} className="min-h-11 shrink-0 text-xs font-bold text-link underline underline-offset-4 disabled:opacity-50">
            Clear all
          </button>
        )}
      </div>
      {games.length ? (
        <div className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 lg:grid-cols-4">{games.map((game, i) => <GameCard key={game.id} game={game} priority={i < 4} note={sort === "lists" && game.list_count > 0 ? `On ${game.list_count} ${game.list_count === 1 ? "list" : "lists"}` : sort === "rated" && game.reader_votes > 0 ? `${Number(game.reader_score).toFixed(1)} / 5 from ${game.reader_votes} ${game.reader_votes === 1 ? "rating" : "ratings"}` : steamNote(game.steam_app_id ? steam.get(game.steam_app_id) : undefined, true) ?? undefined} action={<AddToListButton compact gameId={game.id} gameTitle={game.title} />} />)}</div>
      ) : (
        <Empty title="No games found">{matchAll && chosen.length > 1 ? "No game fits all of these genres. Switch to “Any of these” above to widen the results." : "Try another title, platform or genre."}</Empty>
      )}
      {pages > 1 && (
        <nav aria-label="Game pages" className="mt-10 flex items-center justify-between gap-4">
          {current > 1 ? <Link from={Route.fullPath} to="." search={(prev) => ({ ...prev, page: current - 1 === 1 ? undefined : current - 1 })} className={pageLink}>Previous</Link> : <span />}
          <span className="text-xs text-muted-foreground">Page {current} of {pages}</span>
          {current < pages ? <Link from={Route.fullPath} to="." search={(prev) => ({ ...prev, page: current + 1 })} className={pageLink}>Next</Link> : <span />}
        </nav>
      )}
      <p className="mt-10 border-t border-border pt-5 text-xs leading-relaxed text-muted-foreground">
        Classic console game titles, years and genres come from <a href={classicSource.url} target="_blank" rel="noopener" className="underline">{classicSource.name}</a>, used under <a href={classicSource.licenseUrl} target="_blank" rel="noopener" className="underline">{classicSource.license}</a>. gameode kept the USA and Japan releases, left out demos and hacks, and merged duplicate entries.
      </p>
    </div>
  );
}
