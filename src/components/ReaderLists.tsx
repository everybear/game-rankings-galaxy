import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { addPicks, gamesByIdsQuery, gamesPageQuery, listSchema, myFavoritesQuery, type Game } from "@/lib/community";
import { formatDate } from "@/lib/articles";
import { GameCard, buttonClass, inputClass } from "@/components/Community";
import { steamLinkQuery, steamPicksQuery } from "@/lib/steam-link";
import { GenreStickers } from "@/components/GenreStickers";
import { listGenreStickers } from "@/lib/list-genre-stickers";

export type ReaderList = Database["public"]["Tables"]["community_lists"]["Row"];

/** Long lists start folded to two rows (three rows of three on phones) so a big library does not take over a profile. */
export const LIST_PREVIEW = 10;

/** One reader-made list shown as a post: title, date, note and its games in the reader's order. */
export function ListPost({ list, games, own = false, children }: { list: ReaderList; games: Game[]; own?: boolean; children?: React.ReactNode }) {
  const picks = list.game_ids.flatMap((id) => { const g = games.find((x) => x.id === id); return g ? [g] : []; });
  const [open, setOpen] = useState(false);
  const long = picks.length > LIST_PREVIEW;
  const visible = long && !open ? picks.slice(0, LIST_PREVIEW) : picks;
  return (
    <article className="rounded-sm border border-border bg-card p-5 sm:p-6">
      <p className="text-xs text-muted-foreground">{formatDate(list.updated_at)} · {picks.length} {picks.length === 1 ? "game" : "games"}{own ? ` · ${list.is_public ? "On your profile" : "Private"}` : ""}</p>
      <h3 className="mt-2 break-words font-display text-2xl uppercase leading-tight">{list.title}</h3>
      <div className="mt-3"><GenreStickers genres={listGenreStickers("", [], picks)} /></div>
      {list.description && <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{list.description}</p>}
      {picks.length > 0 && (
        <ol className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-5">
          {visible.map((g, index) => <li key={g.id} className={`min-w-0 ${long && !open && index === LIST_PREVIEW - 1 ? "max-sm:hidden" : ""}`}><p className="mb-1 text-xs font-bold text-primary">{index + 1}</p><GameCard game={g} /></li>)}
        </ol>
      )}
      {long && (
        <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="mt-4 inline-flex min-h-11 items-center text-sm font-bold text-link underline underline-offset-4">
          {open ? "Show fewer games" : `Show all ${picks.length} games`}
        </button>
      )}
      {children && <div className="mt-4 flex flex-wrap gap-5 text-sm">{children}</div>}
    </article>
  );
}

type Pick = { id: string; title: string };

export function ReaderListEditor({ userId, existing, onClose }: { userId: string; existing: ReaderList | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [title, setTitle] = useState(existing?.title ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [isPublic, setPublic] = useState(existing?.is_public ?? false);
  const [picks, setPicks] = useState<Pick[] | null>(existing ? null : []);
  const [text, setText] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => { const t = setTimeout(() => setTerm(text.trim()), 250); return () => clearTimeout(t); }, [text]);
  const saved = useQuery({ ...gamesByIdsQuery(existing?.game_ids ?? []), enabled: !!existing });
  useEffect(() => {
    if (!existing || picks !== null || !saved.data) return;
    setPicks(existing.game_ids.flatMap((id) => { const g = saved.data.find((x) => x.id === id); return g ? [{ id, title: g.title }] : []; }));
  }, [existing, picks, saved.data]);
  const found = useQuery({ ...gamesPageQuery({ q: term, genres: [], all: false, page: 1 }), enabled: term.length >= 2 });
  const chosen = picks ?? [];
  // Hearted games can be dropped onto the list in one tap, skipping any that are already on it.
  const favoriteIds = useQuery(myFavoritesQuery(userId));
  const favoriteGames = useQuery({ ...gamesByIdsQuery(favoriteIds.data?.games ?? []), enabled: (favoriteIds.data?.games.length ?? 0) > 0 });
  const newFavorites = (favoriteGames.data ?? []).filter((g) => g.active && !chosen.some((p) => p.id === g.id)).sort((a, b) => a.title.localeCompare(b.title));
  // Games owned on Steam can be added the same way, most played first, once Steam is connected.
  const steamLink = useQuery(steamLinkQuery(userId));
  const steamPicks = useQuery({ ...steamPicksQuery(userId), enabled: !!steamLink.data });
  const newSteam = (steamPicks.data ?? []).filter((g) => !chosen.some((p) => p.id === g.id));
  const [imported, setImported] = useState("");
  function addSteam() {
    const result = addPicks(chosen, newSteam);
    setPicks(result.picks);
    setImported(`Added ${result.added} Steam ${result.added === 1 ? "game" : "games"}.`);
  }
  function addFavorites() {
    const result = addPicks(chosen, newFavorites.map((g) => ({ id: g.id, title: g.title })));
    setPicks(result.picks);
    setImported(`Added ${result.added} favorite ${result.added === 1 ? "game" : "games"}.`);
  }
  const save = useMutation({
    mutationFn: async () => {
      const values = listSchema.parse({ title, description, game_ids: chosen.map((p) => p.id), is_public: isPublic });
      const result = existing
        ? await supabase.from("community_lists").update({ ...values, updated_at: new Date().toISOString() }).eq("id", existing.id).eq("user_id", userId)
        : await supabase.from("community_lists").insert({ ...values, user_id: userId });
      if (result.error) throw new Error("Your list could not be saved. Please try again.");
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["community"] }); onClose(); },
  });
  function move(index: number, dir: number) {
    const next = index + dir;
    setPicks((list) => {
      const copy = [...(list ?? [])];
      const a = copy[index], b = copy[next];
      if (a && b) { copy[index] = b; copy[next] = a; }
      return copy;
    });
  }
  const small = "min-h-11 min-w-11 rounded-sm border border-border px-2 text-sm disabled:opacity-30";

  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-5 rounded-sm border border-primary/40 bg-card p-5 sm:p-6">
      <h3 className="font-display text-2xl uppercase">{existing ? "Edit your Best-of list" : "New personal Best-of list"}</h3>
      <label className="block text-sm">Best-of list title<input required maxLength={120} className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. The 10 best RPGs of all time" /></label>
      <p className="-mt-3 text-xs text-muted-foreground">Rank your games in any order. The title can match one of our editorial lists; this is your personal version.</p>
      <label className="block text-sm">What is this list about? (optional)<textarea rows={3} maxLength={1000} className={inputClass} value={description} onChange={(e) => setDescription(e.target.value)} /></label>
      <div>
        <label className="block text-sm">Find a game to add<input type="search" className={inputClass} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a game title" /></label>
        {term.length >= 2 && (
          <ul aria-label="Matching games" className="mt-2 divide-y divide-border rounded-sm border border-border">
            {found.isPending ? <li className="p-3 text-sm text-muted-foreground">Searching…</li>
              : found.error ? <li role="alert" className="p-3 text-sm text-destructive">Games could not be searched. Please try again.</li>
              : found.data.games.length === 0 ? <li className="p-3 text-sm text-muted-foreground">No game with that title is in our directory yet.</li>
              : found.data.games.slice(0, 8).map((g) => {
                const added = chosen.some((p) => p.id === g.id);
                return (
                  <li key={g.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-2 pl-3 text-sm">
                    <span className="min-w-0 truncate">{g.title}{g.release_year ? <span className="text-muted-foreground"> · {g.release_year}</span> : null}</span>
                    <button type="button" disabled={added} onClick={() => setPicks((list) => [...(list ?? []), { id: g.id, title: g.title }])} className={small}>{added ? "Added" : "Add"}</button>
                  </li>
                );
              })}
          </ul>
        )}
        {picks !== null && newFavorites.length > 0 && <button type="button" onClick={addFavorites} className="mt-3 min-h-11 text-sm text-link underline disabled:opacity-50">Add my {newFavorites.length} favorite {newFavorites.length === 1 ? "game" : "games"} to this list</button>}
        {picks !== null && newSteam.length > 0 && <button type="button" onClick={addSteam} className="mt-3 block min-h-11 text-sm text-link underline disabled:opacity-50">Add my {newSteam.length} Steam {newSteam.length === 1 ? "game" : "games"} to this list</button>}
        {steamLink.data === null && <p className="mt-3 text-xs text-muted-foreground">Own these on Steam? <a href="#steam-connection" onClick={() => { const box = document.getElementById("steam-connection"); if (box instanceof HTMLDetailsElement) box.open = true; }} className="text-link underline">Connect Steam</a> to add your games in one tap.</p>}
        {imported && <p role="status" className="mt-2 text-sm text-primary">{imported}</p>}
      </div>
      <div>
        <p className="text-sm">Games on this list ({chosen.length.toLocaleString("en-US")})</p>
        {picks === null ? <p className="mt-2 text-sm text-muted-foreground">Loading your games…</p> : chosen.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Nothing added yet. Search above to add your first game.</p> : (
          <ol className="mt-2 space-y-2">
            {chosen.map((p, index) => (
              <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-sm">
                <span className="min-w-0 truncate"><span className="mr-2 font-bold text-primary">{index + 1}.</span>{p.title}</span>
                <span className="flex gap-1">
                  <button type="button" aria-label={`Move ${p.title} up`} disabled={index === 0} onClick={() => move(index, -1)} className={small}>↑</button>
                  <button type="button" aria-label={`Move ${p.title} down`} disabled={index === chosen.length - 1} onClick={() => move(index, 1)} className={small}>↓</button>
                  <button type="button" aria-label={`Remove ${p.title}`} onClick={() => setPicks((list) => (list ?? []).filter((x) => x.id !== p.id))} className={small}>Remove</button>
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
      <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={isPublic} onChange={(e) => setPublic(e.target.checked)} className="size-5" />Show this list on my public profile</label>
      <p className="text-xs text-muted-foreground">Private unless you tick the box. A shown list appears as a post on your profile for everyone to see.</p>
      <div className="flex flex-wrap items-center gap-4">
        <button disabled={save.isPending || picks === null} className={buttonClass}>{save.isPending ? "Saving…" : "Save Best-of list"}</button>
        <button type="button" onClick={onClose} className="min-h-11 text-sm text-muted-foreground underline">Cancel</button>
      </div>
      {save.error && <p role="alert" className="text-sm text-destructive">{save.error.message}</p>}
    </form>
  );
}
