import { useState } from "react";
import { Link, useHydrated } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { directoryGameSchema, directoryCandidatesQuery, canSelectDirectoryList, confirmedDirectoryLists, findDirectoryDuplicate, type DirectoryGame, type DirectoryChoice, type DirectoryDuplicate } from "@/lib/directory";
import { DirectoryApprovals } from "@/components/DirectoryApprovals";
import { DirectoryRequests } from "@/components/DirectoryRequests";
import { DirectoryNewReleases } from "@/components/DirectoryNewReleases";

const field = "mt-2 min-h-11 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-dash";
const button = "inline-flex min-h-11 items-center justify-center rounded-sm border border-border px-4 py-2 text-sm font-bold disabled:opacity-50";
const empty: DirectoryGame = { title: "", genre: "", platforms: "", summary: "", store_url: "", image_url: "", keywords: "" };
type Result = { slug: string; title: string; added: number; skipped: number };

export function DirectoryGames({ userId, canPublish, page }: { userId: string; canPublish: boolean; page: number }) {
  const hydrated = useHydrated();
  const qc = useQueryClient();
  const [form, setForm] = useState<DirectoryGame>(empty);
  const [game, setGame] = useState<DirectoryGame | null>(null);
  const [error, setError] = useState("");
  const [duplicate, setDuplicate] = useState<DirectoryDuplicate | null>(null);
  const [checkingDuplicate, setCheckingDuplicate] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [choices, setChoices] = useState<DirectoryChoice[]>([]);
  const candidates = useQuery(directoryCandidatesQuery(game, search, userId));
  const save = useMutation({
    mutationFn: async (): Promise<Result> => {
      const checked = directoryGameSchema.parse(game);
      const { data, error } = await supabase.rpc("add_directory_game", { _game: checked, _lists: confirmedDirectoryLists(choices) });
      if (error) throw new Error(error.message);
      return data as unknown as Result;
    },
    onSuccess: async () => {
      await Promise.all([qc.invalidateQueries({ queryKey: ["articles"] }), qc.invalidateQueries({ queryKey: ["community"] }), qc.invalidateQueries({ queryKey: ["team", "activity"] }), qc.invalidateQueries({ queryKey: ["team", "directory-requests"] })]);
    },
  });
  function reset() { setForm(empty); setGame(null); setChoices([]); setSearch(""); setSearchText(""); setError(""); setDuplicate(null); save.reset(); }
  function changeForm(key: keyof DirectoryGame, value: string) {
    setForm({ ...form, [key]: value });
    setError("");
    setDuplicate(null);
  }
  function input(key: keyof DirectoryGame, label: string, max: number, placeholder: string, required = true) {
    return <label className="block text-sm font-semibold">{label}<input required={required} maxLength={max} type={key.endsWith("url") ? "url" : "text"} value={form[key]} onChange={(e) => changeForm(key, e.target.value)} className={field} placeholder={placeholder} disabled={!hydrated || checkingDuplicate} /></label>;
  }
  return <><DirectoryApprovals userId={userId} page={page} /><DirectoryRequests onUse={(title) => { reset(); setForm({ ...empty, title }); document.getElementById("directory-heading")?.scrollIntoView({ behavior: "smooth", block: "start" }); }} /><DirectoryNewReleases userId={userId} onUse={(release) => { reset(); setForm({ ...empty, title: release.title, store_url: release.storeUrl, platforms: "PC" }); document.getElementById("directory-heading")?.scrollIntoView({ behavior: "smooth", block: "start" }); }} /><section aria-labelledby="directory-heading" className="mt-8 rounded-sm border border-border bg-card/30 p-5 sm:p-8">
    <p className="text-xs font-bold uppercase tracking-widest text-dash">Directory / new recommendation</p>
    <h2 id="directory-heading" className="mt-2 font-display text-3xl uppercase">Add a game</h2>
    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">Give a game its own directory page, then review the lists it might belong on. Nothing is added to a list until you check it and confirm.</p>
    {save.isSuccess && save.data ? <div className="mt-6 space-y-4">
      <p role="status" className="rounded-sm border border-primary/40 bg-primary/10 p-4 text-sm"><strong>{save.data.title}</strong> is now in the game directory. Added to {save.data.added} confirmed {save.data.added === 1 ? "list" : "lists"}.{save.data.skipped > 0 && ` Already present on ${save.data.skipped} selected lists; no duplicates were added.`}</p>
      <div className="flex flex-wrap gap-3"><Link to="/games/$slug" params={{ slug: save.data.slug }} className={button}>View game page</Link><button type="button" onClick={reset} className={button}>Add another game</button></div>
    </div> : !game ? <form className="mt-6 space-y-5" aria-busy={checkingDuplicate} onSubmit={async (e) => {
      e.preventDefault();
      const result = directoryGameSchema.safeParse(form);
      if (!result.success) { setError(result.error.issues[0]?.message ?? "Check your game details."); return; }
      setError(""); setDuplicate(null); setCheckingDuplicate(true); save.reset();
      try {
        const existing = await findDirectoryDuplicate(result.data);
        if (existing) { setDuplicate(existing); return; }
        setChoices([]); setGame(result.data);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not check the directory. Nothing was saved. Please try again.");
      } finally {
        setCheckingDuplicate(false);
      }
    }}>
      <div className="grid gap-5 sm:grid-cols-2">{input("title", "Game title", 120, "The game's official title")}{input("genre", "Genres and gameplay styles", 80, "Action, RPG, Open World")}{input("platforms", "Platforms", 120, "PC, PS5, Switch…")}{input("store_url", "Official store link", 500, "https://store.steampowered.com/app/…")}</div>
      <p className="text-xs text-muted-foreground">Separate verified labels with commas, main genre first. Steam games get store tags automatically; other games need at least three accurate genres or gameplay styles.</p>
      <label className="block text-sm font-semibold">Short description<textarea className={field} required maxLength={600} rows={4} value={form.summary} onChange={(e) => changeForm("summary", e.target.value)} disabled={!hydrated || checkingDuplicate} /><span className="mt-1 block text-xs font-normal text-muted-foreground">Shown on the game page and checked lists. Keep it accurate; tailor it afterward in the list editor.</span></label>
      {input("keywords", "Matching keywords (optional)", 300, "co-op, time loop, relaxing", false)}
      <p className="text-xs text-muted-foreground">Separate keywords with commas. Suggestions match the genre and these phrases against list titles and descriptions; they are starting points, not verified recommendations.</p>
      {input("image_url", "Official artwork link (optional)", 1000, "https://…", false)}
      <p className="text-xs text-muted-foreground">Steam artwork is resolved from the store link. For other stores, paste an official image link you have permission to use. Images are linked, not uploaded.</p>
      {duplicate && <div role="alert" className="rounded-sm border border-destructive/50 bg-destructive/10 p-4 text-sm"><p><strong>{duplicate.title}</strong> is already in the game directory. Nothing was added.</p>{duplicate.active ? <Link to="/games/$slug" params={{ slug: duplicate.slug }} className="mt-2 inline-flex min-h-11 items-center font-bold underline">View the existing game</Link> : <p className="mt-2">It is inactive. Ask a team manager to review it.</p>}</div>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <button type="submit" disabled={!hydrated || checkingDuplicate} className={`${button} border-dash bg-dash text-primary-foreground`}>{checkingDuplicate ? "Checking directory…" : "Review relevant lists"}</button>
    </form> : <div className="mt-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-border p-4"><p className="min-w-0 break-words text-sm"><strong>{game.title}</strong> · {game.genre} · {game.platforms}</p><button type="button" disabled={save.isPending} onClick={() => { setGame(null); setChoices([]); save.reset(); }} className={button}>Edit game details</button></div>
      <h3 className="font-display text-2xl uppercase">Check the lists you want</h3>
      <p className="text-sm text-muted-foreground">Review each match before checking it. New games go at the bottom; existing games, reviews, and reader votes stay in place. You can also save only to the directory.</p>
      {!canPublish && <p className="text-sm text-muted-foreground">You can add to drafts. Live lists require publishing access.</p>}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setSearch(searchText.trim()); }}><label className="min-w-0 grow"><span className="sr-only">Find another list</span><input className={field} value={searchText} onChange={(e) => setSearchText(e.target.value)} placeholder="Find another list by title…" maxLength={120} /></label><button type="submit" className={`${button} mt-2`}>Search</button></form>
      {search && <button type="button" onClick={() => { setSearch(""); setSearchText(""); }} className={button}>Back to suggested lists</button>}
      {candidates.isFetching ? <p role="status" className="text-sm text-muted-foreground">Finding relevant lists…</p> : candidates.error ? <div role="alert" className="text-sm text-destructive">Lists could not be loaded. <button type="button" onClick={() => candidates.refetch()} className="underline">Try again</button></div> : <>
        <p className="text-xs text-muted-foreground">Up to 30 matches shown. Search by title to find more.</p>
        {!candidates.data?.length && <p className="rounded-sm border border-dashed border-border p-5 text-sm text-muted-foreground">No matching lists. Try a title search or change the genre and keywords. You can still add this game to the directory.</p>}
        <ul className="divide-y divide-border rounded-sm border border-border">{candidates.data?.map((list) => <li key={list.id} className="p-4">
          <label className="flex min-h-11 items-start gap-3"><input type="checkbox" className="mt-1 size-5 shrink-0 accent-(--dash-accent)" checked={choices.some((c) => c.id === list.id)} disabled={!canSelectDirectoryList(list, canPublish) || save.isPending || (choices.length >= 30 && !choices.some((c) => c.id === list.id))} onChange={(e) => setChoices(e.target.checked ? [...choices, { id: list.id, title: list.title, updated_at: list.updated_at }] : choices.filter((c) => c.id !== list.id))} /><span className="min-w-0"><strong className="block break-words text-sm">{list.title}</strong><span className="mt-1 block text-xs text-muted-foreground">{list.category} · {list.published ? "Published" : "Draft"} · {list.already_added ? "Already includes this game" : list.published && !canPublish ? "Publishing access required" : list.score > 0 ? "Genre or keyword match — check suitability" : "Found by title search"}</span></span></label>
          <Link to="/write/$id" params={{ id: list.id }} target="_blank" rel="noopener" className="ml-8 inline-flex min-h-11 items-center text-xs underline">Review this list</Link>
        </li>)}</ul>
      </>}
      {choices.length > 0 && <div className="rounded-sm border border-dash/40 p-4"><p className="text-sm font-bold">Your confirmed choices ({choices.length})</p><ul className="mt-2 space-y-2">{choices.map((c) => <li key={c.id} className="flex items-center justify-between gap-3 text-sm"><span className="min-w-0 break-words">{c.title}</span><button type="button" disabled={save.isPending} aria-label={`Remove ${c.title}`} onClick={() => setChoices(choices.filter((x) => x.id !== c.id))} className="min-h-11 shrink-0 text-xs underline">Remove</button></li>)}</ul></div>}
      {save.error && <div role="alert" className="text-sm text-destructive"><p>{save.error.message}</p><button type="button" className={`${button} mt-3`} onClick={() => { setChoices([]); save.reset(); candidates.refetch(); }}>Refresh lists and choose again</button></div>}
      <div className="sticky bottom-3 z-50 rounded-sm border border-dash/50 bg-background p-4 shadow-lg"><p className="mb-3 text-xs text-muted-foreground">{choices.length ? `${choices.length} checked lists will receive ${game.title}. Unchecked lists will not change.` : "No lists checked. Only the game directory will change."}</p><button type="button" disabled={save.isPending || candidates.isFetching || (Boolean(candidates.error) && choices.length > 0)} onClick={() => save.mutate()} className={`${button} w-full border-dash bg-dash text-primary-foreground sm:w-auto`}>{save.isPending ? "Saving…" : choices.length ? `Confirm game + ${choices.length} lists` : "Confirm directory only"}</button></div>
    </div>}
  </section></>;
}
