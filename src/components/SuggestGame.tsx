import { useEffect, useId, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link, useHydrated } from "@tanstack/react-router";
import { suggestGame } from "@/lib/suggestions.functions";
import { gameSuggestionSchema, sameGame, suggestionMessage } from "@/lib/suggestion-rules";
import { gamesPageQuery, useViewer } from "@/lib/community";

const field = "mt-2 w-full rounded-sm border border-input bg-background px-3 py-3 text-sm outline-hidden focus:border-link";
const SHOWN = 8;
type Picked = { id: string; title: string };

/** One field: the game's name, completed from the game directory as the reader types. */
export function SuggestGame({ articleId, slug, listed = [] }: { articleId: string; slug: string; listed?: readonly string[] }) {
  const send = useServerFn(suggestGame);
  const viewer = useViewer();
  // The account is known only in the browser, so the first paint matches the server's.
  const hydrated = useHydrated();
  const listId = useId();
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<Picked | null>(null);
  const [website, setWebsite] = useState("");
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [sentTitle, setSentTitle] = useState<string | null>(null);
  useEffect(() => { const t = setTimeout(() => setTerm(text.trim()), 250); return () => clearTimeout(t); }, [text]);

  const searching = term.length >= 2 && !picked;
  const found = useQuery({ ...gamesPageQuery({ q: term, genres: [], all: false, page: 1, sort: "newest" }), enabled: searching });
  const options = searching ? (found.data?.games ?? []).slice(0, SHOWN) : [];
  const onList = (title: string) => listed.some((entry) => sameGame(entry, title));
  function choose(game: Picked) {
    setPicked({ id: game.id, title: game.title });
    setText(game.title);
    setOpen(false);
    setActive(-1);
  }

  const mutation = useMutation({
    mutationFn: async () => {
      let device = localStorage.getItem("gameode-voter");
      if (!device) {
        device = crypto.randomUUID();
        localStorage.setItem("gameode-voter", device);
      }
      const parsed = gameSuggestionSchema.safeParse({ title: text, gameId: picked?.id, articleId, device, website });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Check the form and try again.");
      const result = await send({ data: parsed.data });
      if (!result.ok) throw new Error(suggestionMessage(result.reason));
      return picked?.title ?? parsed.data.title;
    },
    onSuccess: (title) => {
      setSentTitle(title);
      setText("");
      setPicked(null);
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

  const hint = picked
    ? "Found in our game directory."
    : !searching
      ? "Start typing and pick the game from the suggestions."
      : found.isPending
        ? "Searching the game directory…"
        : options.length
          ? "Pick the game from the suggestions. Not there? Send the name as you typed it."
          : "Not in our game directory yet. Send the name, and our editors will add the game if they approve it.";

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
            <div>
              <label htmlFor={`${listId}-input`} className="block text-sm font-semibold">Game</label>
              <div className="relative">
                <input
                  id={`${listId}-input`}
                  data-testid="suggest-game-input"
                  role="combobox"
                  aria-expanded={open && options.length > 0}
                  aria-controls={listId}
                  aria-autocomplete="list"
                  aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
                  aria-describedby={`${listId}-hint`}
                  autoComplete="off"
                  className={field}
                  required
                  minLength={2}
                  maxLength={120}
                  value={text}
                  placeholder="Start typing a game's name"
                  onChange={(e) => { setText(e.target.value); setPicked(null); setOpen(true); setActive(-1); }}
                  onFocus={() => setOpen(true)}
                  onBlur={() => setOpen(false)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") { setOpen(false); return; }
                    if (!options.length) return;
                    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((i) => (i + 1) % options.length); }
                    else if (e.key === "ArrowUp") { e.preventDefault(); setOpen(true); setActive((i) => (i <= 0 ? options.length - 1 : i - 1)); }
                    else if (e.key === "Enter" && open && active >= 0) {
                      const game = options[active];
                      if (game && !onList(game.title)) { e.preventDefault(); choose(game); }
                    }
                  }}
                />
                {open && options.length > 0 && (
                  <ul id={listId} role="listbox" aria-label="Games in the directory" className="absolute inset-x-0 top-full z-20 mt-1 max-h-80 overflow-y-auto rounded-sm border border-border bg-card shadow-lg">
                    {options.map((game, index) => {
                      const taken = onList(game.title);
                      return (
                        <li
                          key={game.id}
                          id={`${listId}-${index}`}
                          role="option"
                          aria-selected={index === active}
                          aria-disabled={taken}
                          // Keeps the field focused, so the list stays open until the choice lands.
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => { if (!taken) choose(game); }}
                          className={`grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-2 text-sm ${taken ? "text-muted-foreground" : "cursor-pointer hover:bg-muted"} ${index === active ? "bg-muted" : ""}`}
                        >
                          <span className="min-w-0 truncate font-semibold">{game.title}</span>
                          <span className="shrink-0 text-xs text-muted-foreground">{taken ? "Already on this list" : [game.release_year, (game.platforms ?? []).slice(0, 2).join(", ")].filter(Boolean).join(" · ")}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
              <p id={`${listId}-hint`} role="status" data-testid="suggest-game-hint" className="mt-2 text-xs text-muted-foreground">{hint}</p>
            </div>
            <div aria-hidden="true" className="hidden">
              <label>
                Leave this empty
                <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
              </label>
            </div>
            {mutation.error && <p role="alert" className="text-sm text-destructive">{mutation.error.message}</p>}
            <div className="grid gap-3 sm:flex sm:items-center sm:gap-4">
              <button type="submit" disabled={mutation.isPending} className="inline-flex items-center justify-center rounded-sm bg-primary px-5 py-3 text-sm font-bold text-primary-foreground disabled:opacity-50">
                {mutation.isPending ? "Sending…" : "Send suggestion"}
              </button>
              <p className="text-xs text-muted-foreground">If approved, your gameode username is shown next to the game, and you get a notice and an achievement. <Link to="/privacy" className="text-link underline visited:text-link-visited">What we store</Link></p>
            </div>
          </form>
        )}
    </div>
  );
}
