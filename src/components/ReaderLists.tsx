import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { addPicks, gamesByIdsQuery, gamesPageQuery, listSchema, myFavoritesQuery, type Game } from "@/lib/community";
import { formatDate } from "@/lib/articles";
import { GameCard, buttonClass, inputClass } from "@/components/Community";
import { listSteamAchievementsQuery, steamLinkQuery, steamPicksQuery } from "@/lib/steam-link";
import { GenreStickers } from "@/components/GenreStickers";
import { listGenreStickers } from "@/lib/list-genre-stickers";
import { HeartButton } from "@/components/HeartButton";
import { RateGameButton } from "@/components/GameRating";
import { Check, ChevronDown, ChevronUp, Gift, X } from "lucide-react";
import { CoverArt } from "@/components/GameArt";
import { gameCover, gameImage } from "@/lib/stores";
import { artFor } from "@/lib/artwork";
import { memberRatingsQuery, myRatingsQuery, wishlistIdeasQuery } from "@/lib/game-ratings";
import { isWishlist } from "@/lib/seasonal";
import { achievementsToAnnounce, ownAchievementKeys, type AchievementKey } from "@/lib/achievements";

export type ReaderList = Database["public"]["Tables"]["community_lists"]["Row"];

/** Long lists start folded to two rows (three rows of three on phones) so a big library does not take over a profile. */
export const LIST_PREVIEW = 10;

/** One reader-made list shown as a post: title, date, note and its games in the reader's order. */
export function ListPost({ list, games, own = false, children }: { list: ReaderList; games: Game[]; own?: boolean; children?: React.ReactNode }) {
  const picks = list.game_ids.flatMap((id) => { const g = games.find((x) => x.id === id); return g ? [g] : []; });
  const [open, setOpen] = useState(false);
  // The owner sees every rating they gave; visitors see only the ratings the owner chose to share.
  const mine = useQuery({ ...myRatingsQuery(list.user_id), enabled: own });
  const shared = useQuery({ ...memberRatingsQuery(list.user_id), enabled: !own });
  const ratingOf = (id: string) => (own ? mine.data?.[id]?.rating : shared.data?.[id]) ?? 0;
  const long = picks.length > LIST_PREVIEW;
  const visible = long && !open ? picks.slice(0, LIST_PREVIEW) : picks;
  // A Christmas wishlist keeps its festive card on profiles, with each game tagged by how much it is wished for.
  const wish = isWishlist(list.title);
  return (
    <article {...(wish ? { "data-testid": "wishlist-post" } : {})} className={wish ? "wishlist-card p-5 sm:p-6" : "rounded-sm border border-border bg-card p-5 sm:p-6"}>
      <p className={wish ? "text-xs text-foreground/70" : "text-xs text-muted-foreground"}>{formatDate(list.updated_at)} · {picks.length} {picks.length === 1 ? "game" : "games"}{own ? ` · ${list.is_public ? "On your profile" : "Private"}` : ""}</p>
      {wish
        ? <h3 className="mt-2 flex items-center gap-3 font-display text-2xl uppercase leading-tight"><Gift aria-hidden="true" className="size-6 shrink-0 text-wishlist-leaf" /><span>My Christmas game <span className="text-wishlist-red">wishlist</span></span></h3>
        : <h3 className="mt-2 break-words font-display text-2xl uppercase leading-tight">{list.title}</h3>}
      {wish
        ? <p className="mt-2 text-sm text-foreground/75">{picks.length === 0 ? "Nothing on it yet." : own ? "The games you are hoping to unwrap, biggest wish first." : "Hoping to unwrap these, biggest wish first."}</p>
        : <div className="mt-3"><GenreStickers genres={listGenreStickers("", [], picks)} /></div>}
      {list.description && <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{list.description}</p>}
      {picks.length > 0 && (
        <ol className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-5">
          {visible.map((g, index) => <li key={g.id} className={`relative min-w-0 ${long && !open && index === LIST_PREVIEW - 1 ? "max-sm:hidden" : ""}`}><GameCard game={g} note={ratingOf(g.id) ? `${own ? "You rated it" : "Rated"} ${ratingOf(g.id)}/5` : undefined} action={own ? <RateGameButton gameId={g.id} gameTitle={g.title} compact /> : undefined} />{wish && <span className="pointer-events-none absolute left-1.5 top-1.5 z-10 grid min-w-7 place-items-center rounded-full border-2 border-wishlist-light bg-wishlist-berry px-1.5 py-0.5 font-display text-sm leading-none"><span className="sr-only">Wish </span>{index + 1}</span>}</li>)}
        </ol>
      )}
      {long && (
        <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="mt-4 inline-flex min-h-11 items-center text-sm font-bold text-link underline underline-offset-4">
          {open ? "Show fewer games" : `Show all ${picks.length} games`}
        </button>
      )}
      {list.show_steam_achievements && <ListSteamAchievements listId={list.id} games={picks} />}
      {children && <div className="mt-4 flex flex-wrap gap-5 text-sm">{children}</div>}
    </article>
  );
}

/** Steam achievements the list's owner unlocked in the games on this list, folded away until opened. */
function ListSteamAchievements({ listId, games }: { listId: string; games: Game[] }) {
  const rows = useQuery(listSteamAchievementsQuery(listId));
  const found = (rows.data ?? []).flatMap((r) => { const g = games.find((x) => x.id === r.game_id); return g ? [{ ...r, game: g.title }] : []; }).sort((a, b) => b.unlocked - a.unlocked);
  if (found.length === 0) return null;
  const total = found.reduce((sum, r) => sum + r.unlocked, 0);
  return (
    <details data-testid="list-steam-achievements" className="mt-4 rounded-sm border border-border">
      <summary className="min-h-11 cursor-pointer content-center px-3 text-sm font-bold">Steam achievements <span className="font-normal text-muted-foreground">· {total.toLocaleString("en-US")} unlocked in {found.length} {found.length === 1 ? "game" : "games"}</span></summary>
      <ul className="divide-y divide-border border-t border-border text-sm">
        {found.map((r) => (
          <li key={r.game_id} className="px-3 py-2">
            <p className="font-bold">{r.game} <span className="font-normal text-primary">· {r.unlocked} unlocked</span></p>
            <p className="mt-1 text-muted-foreground">{r.latest.join(", ")}{r.unlocked > r.latest.length ? ` and ${r.unlocked - r.latest.length} more` : ""}</p>
          </li>
        ))}
      </ul>
    </details>
  );
}

type PickArt = { steam_app_id: number | null; image_url: string | null; cover_url: string | null; genre: string };
/** A chosen game, with what its picture needs when the source it came from knows it. */
type Pick = { id: string; title: string; art: PickArt | null };
const pick = (g: { id: string; title: string } & PickArt): Pick => ({ id: g.id, title: g.title, art: { steam_app_id: g.steam_app_id, image_url: g.image_url, cover_url: g.cover_url, genre: g.genre } });
const iconButton = "grid size-11 place-items-center rounded-md text-foreground/70 transition-colors hover:bg-foreground/10 hover:text-foreground disabled:opacity-25";

const festiveButton = "inline-flex min-h-11 items-center justify-center rounded-md bg-wishlist-green px-5 py-2 text-sm font-bold text-foreground transition-colors hover:bg-wishlist-green/85 disabled:opacity-50";

export function ReaderListEditor({ userId, existing, startTitle = "", onClose, onSaved }: { userId: string; existing: ReaderList | null; startTitle?: string; onClose: () => void; /** Told which achievements to show once a save has gone through. */ onSaved?: (earned: AchievementKey[]) => void }) {
  const qc = useQueryClient();
  const [title, setTitle] = useState(existing?.title ?? startTitle);
  // A Christmas wishlist keeps its set name and shows only what a wishlist needs: find games, order them, choose who sees it.
  const simple = isWishlist(existing?.title ?? startTitle);
  const [description, setDescription] = useState(existing?.description ?? "");
  const [isPublic, setPublic] = useState(existing?.is_public ?? false);
  const [showSteam, setShowSteam] = useState(existing?.show_steam_achievements ?? false);
  const [picks, setPicks] = useState<Pick[] | null>(existing ? null : []);
  const [text, setText] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => { const t = setTimeout(() => setTerm(text.trim()), 250); return () => clearTimeout(t); }, [text]);
  const saved = useQuery({ ...gamesByIdsQuery(existing?.game_ids ?? []), enabled: !!existing });
  useEffect(() => {
    if (!existing || picks !== null || !saved.data) return;
    setPicks(existing.game_ids.flatMap((id) => { const g = saved.data.find((x) => x.id === id); return g ? [pick(g)] : []; }));
  }, [existing, picks, saved.data]);
  const found = useQuery({ ...gamesPageQuery({ q: term, genres: [], all: false, page: 1, sort: "newest" }), enabled: term.length >= 2 });
  const chosen = picks ?? [];
  // A wishlist offers trending games as tick boxes, so nobody has to think of a title first.
  const ideas = useQuery({ ...wishlistIdeasQuery(), enabled: simple });
  function tick(game: Pick, on: boolean) {
    setPicks((list) => (on ? addPicks(list ?? [], [game]).picks : (list ?? []).filter((x) => x.id !== game.id)));
  }
  // Hearted games can be dropped onto the list in one tap, skipping any that are already on it.
  const favoriteIds = useQuery(myFavoritesQuery(userId));
  const favoriteGames = useQuery({ ...gamesByIdsQuery(favoriteIds.data?.games ?? []), enabled: (favoriteIds.data?.games.length ?? 0) > 0 });
  const newFavorites = (favoriteGames.data ?? []).filter((g) => g.active && !chosen.some((p) => p.id === g.id)).sort((a, b) => a.title.localeCompare(b.title));
  // Games owned on Steam can be added the same way, most played first, once Steam is connected.
  const steamLink = useQuery(steamLinkQuery(userId));
  const steamPicks = useQuery({ ...steamPicksQuery(userId), enabled: !!steamLink.data });
  const newSteam = simple ? [] : (steamPicks.data ?? []).filter((g) => !chosen.some((p) => p.id === g.id));
  const [imported, setImported] = useState("");
  function addSteam() {
    const result = addPicks(chosen, newSteam.map((g): Pick => ({ id: g.id, title: g.title, art: null })));
    setPicks(result.picks);
    setImported(`Added ${result.added} Steam ${result.added === 1 ? "game" : "games"}.`);
  }
  function addFavorites() {
    const result = addPicks(chosen, newFavorites.map(pick));
    setPicks(result.picks);
    setImported(`Added ${result.added} favorite ${result.added === 1 ? "game" : "games"}.`);
  }
  const save = useMutation({
    mutationFn: async (): Promise<AchievementKey[]> => {
      // What the account held before the save, so the popup can show what this save earned. A failed read never blocks the save.
      const before = await ownAchievementKeys(userId).catch(() => null);
      const values = listSchema.parse({ title, description, game_ids: chosen.map((p) => p.id), is_public: isPublic, show_steam_achievements: showSteam });
      const result = existing
        ? await supabase.from("community_lists").update({ ...values, updated_at: new Date().toISOString() }).eq("id", existing.id).eq("user_id", userId)
        : await supabase.from("community_lists").insert({ ...values, user_id: userId });
      if (result.error) throw new Error("Your list could not be saved. Please try again.");
      const after = before === null ? null : await ownAchievementKeys(userId).catch(() => null);
      return before && after ? achievementsToAnnounce(before, after, simple && values.game_ids.length > 0) : [];
    },
    onSuccess: (earned) => { qc.invalidateQueries({ queryKey: ["community"] }); onSaved?.(earned); onClose(); },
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
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className={`space-y-5 p-5 sm:p-6 ${simple ? "wishlist-card" : "rounded-sm border border-primary/40 bg-card"}`}>
      {simple
        ? <h3 className="flex items-center gap-3 font-display text-2xl uppercase"><Gift aria-hidden="true" className="size-6 shrink-0 text-wishlist-leaf" /><span>My Christmas game <span className="text-wishlist-red">wishlist</span></span></h3>
        : <h3 className="font-display text-2xl uppercase">{existing ? "Edit your game list" : "New game list"}</h3>}
      {simple && <p className="-mt-3 text-sm text-foreground/75">Tap the games you are hoping to unwrap, then press Save.</p>}
      {simple && picks !== null && (ideas.data?.length ?? 0) > 0 && (
        <fieldset>
          <legend className="text-sm font-bold">Trending right now</legend>
          <ul className="mt-3 grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-4 lg:grid-cols-6">
            {(ideas.data ?? []).map((g) => (
              <li key={g.id} className="min-w-0">
                {/* The whole card is the tick box: picture, tick mark and title. */}
                <label className="relative block cursor-pointer">
                  <input type="checkbox" checked={chosen.some((p) => p.id === g.id)} onChange={(e) => tick(pick(g), e.target.checked)} className="peer sr-only" />
                  <CoverArt tall={gameCover(g)} wide={gameImage(g)} fallback={artFor(g.genre)} frame="rounded-md" />
                  <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 aspect-[2/3] rounded-md border-2 border-foreground/15 peer-checked:border-[3px] peer-checked:border-wishlist-leaf peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-wishlist-light" />
                  <span aria-hidden="true" className="pointer-events-none absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full border-2 border-wishlist-leaf bg-background/80 text-transparent peer-checked:bg-wishlist-green peer-checked:text-foreground"><Check className="size-4" strokeWidth={3} /></span>
                  <span className="mt-2 line-clamp-2 text-sm leading-snug peer-checked:font-bold">{g.title}</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      )}
      {!simple && <><label className="block text-sm">List title<input required maxLength={120} className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. My comfort games, Backlog, Best RPGs of all time" /></label>
      <p className="-mt-3 text-xs text-muted-foreground">Any kind of list works: favorites, a backlog, a ranking. Put the games in any order, and make as many lists as you like.</p>
      <label className="block text-sm">What is this list about? (optional)<textarea rows={3} maxLength={1000} className={inputClass} value={description} onChange={(e) => setDescription(e.target.value)} /></label></>}
      <div>
        <label className="block text-sm">{simple ? "Want something else? Type its name" : "Find a game to add"}<input type="search" className={inputClass} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a game title" /></label>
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
                    <span className="flex items-center gap-1"><HeartButton kind="game" id={g.id} title={g.title} compact /><button type="button" disabled={added} onClick={() => setPicks((list) => [...(list ?? []), pick(g)])} className={small}>{added ? "Added" : "Add"}</button></span>
                  </li>
                );
              })}
          </ul>
        )}
        {picks !== null && newFavorites.length > 0 && <button type="button" onClick={addFavorites} className="mt-3 min-h-11 text-sm text-link underline disabled:opacity-50">Add my {newFavorites.length} favorite {newFavorites.length === 1 ? "game" : "games"} to this list</button>}
        {picks !== null && newSteam.length > 0 && <button type="button" onClick={addSteam} className="mt-3 block min-h-11 text-sm text-link underline disabled:opacity-50">Add my {newSteam.length} Steam {newSteam.length === 1 ? "game" : "games"} to this list</button>}
        {!simple && steamLink.data === null && <p className="mt-3 text-xs text-muted-foreground">Own these on Steam? <a href="#steam-connection" onClick={() => { const box = document.getElementById("steam-connection"); if (box instanceof HTMLDetailsElement) box.open = true; }} className="text-link underline">Connect Steam</a> to add your games in one tap.</p>}
        {imported && <p role="status" className="mt-2 text-sm text-primary">{imported}</p>}
      </div>
      <div>
        <p className={simple ? "text-sm font-bold" : "text-sm"}>{simple ? "On my wishlist" : "Games on this list"} ({chosen.length.toLocaleString("en-US")})</p>
        {simple && chosen.length > 1 && <p className="mt-1 text-xs text-foreground/70">Biggest wish goes first. Use the arrows to change the order.</p>}
        {picks === null ? <p className="mt-2 text-sm text-muted-foreground">Loading your games…</p> : chosen.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">{simple ? "Nothing picked yet. Tap a game above to start." : "Nothing added yet. Search above to add your first game."}</p> : (
          <ol className="mt-3 space-y-2">
            {chosen.map((p, index) => simple ? (
              // A wishlist shows each chosen game as a small gift tag: its cover, its place among the wishes and quiet controls.
              <li key={p.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md border border-wishlist-green/60 bg-background/45 p-2">
                <div className="w-11 shrink-0 sm:w-12"><CoverArt tall={p.art ? gameCover(p.art) : null} wide={p.art ? gameImage(p.art) : null} fallback={artFor(p.art?.genre ?? "")} frame="rounded-sm" /></div>
                <span className="min-w-0">
                  <span className="block font-display text-xs uppercase tracking-widest text-wishlist-red">Wish {index + 1}</span>
                  <span className="line-clamp-2 text-sm font-bold leading-snug">{p.title}</span>
                </span>
                <span className="flex">
                  <button type="button" aria-label={`Move ${p.title} up`} disabled={index === 0} onClick={() => move(index, -1)} className={iconButton}><ChevronUp aria-hidden="true" className="size-5" /></button>
                  <button type="button" aria-label={`Move ${p.title} down`} disabled={index === chosen.length - 1} onClick={() => move(index, 1)} className={iconButton}><ChevronDown aria-hidden="true" className="size-5" /></button>
                  <button type="button" aria-label={`Remove ${p.title}`} onClick={() => setPicks((list) => (list ?? []).filter((x) => x.id !== p.id))} className={iconButton}><X aria-hidden="true" className="size-5" /></button>
                </span>
              </li>
            ) : (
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
      <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={isPublic} onChange={(e) => setPublic(e.target.checked)} className="size-5" />{simple ? "Let other people see my wishlist" : "Show this list on my public profile"}</label>
      <p className="text-xs text-muted-foreground">{simple ? "Unticked, only you can see it. Ticked, it shows on your profile, and you get a link to send to whoever is doing the shopping." : "Private unless you tick the box. A shown list appears as a post on your profile for everyone to see."}</p>
      {!simple && (showSteam || (steamLink.data && steamLink.data.achievements_mode !== "off")) && (
        <>
          <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={showSteam} onChange={(e) => setShowSteam(e.target.checked)} className="size-5" />Show my Steam achievements for the games on this list</label>
          <p className="text-xs text-muted-foreground">Shows what you unlocked in each game you imported from Steam. Anyone who can see this list will see them.</p>
        </>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <button disabled={save.isPending || picks === null} className={simple ? festiveButton : buttonClass}>{save.isPending ? "Saving…" : simple ? "Save wishlist" : "Save list"}</button>
        <button type="button" onClick={onClose} className="min-h-11 text-sm text-muted-foreground underline">Cancel</button>
      </div>
      {save.error && <p role="alert" className="text-sm text-destructive">{save.error.message}</p>}
    </form>
  );
}
