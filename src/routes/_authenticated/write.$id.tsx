import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type CSSProperties } from "react";
import { ChevronDown, Plus, X } from "lucide-react";
import { FormatField } from "@/components/FormatField";
import { countWords, inkColor } from "@/lib/rich-text";
import { supabase } from "@/integrations/supabase/client";
import { type RankedGame, mergeAddedGames, slugify, splitReviews, withReviews } from "@/lib/articles";
import { canChangeList, myAccessQuery } from "@/lib/writer";
import { confirmSameName, createList, findListWithTitle } from "@/lib/list-creation";
import { canonicalArticleSlug } from "@/lib/article-urls";
import { genresQuery } from "@/lib/community";
import { suggestGenres } from "@/lib/topics";

export const Route = createFileRoute("/_authenticated/write/$id")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Edit list — gameode" }, { name: "description", content: "Shape your game recommendations with write-up formatting and previews in the gameode list editor." }, { property: "og:title", content: "Edit list — gameode" }, { property: "og:description", content: "Shape your game recommendations with write-up formatting and previews in the gameode list editor." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Editor,
});

const field = "mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 outline-hidden focus:border-dash";
const empty: RankedGame = { title: "", platforms: "", blurb: "", store_url: "", review: "" };

function Editor() {
  const { id } = Route.useParams();
  const { userId } = Route.useRouteContext();
  const isNew = id === "new";
  const navigate = useNavigate();
  const qc = useQueryClient();
  const me = useQuery(myAccessQuery(userId));
  const existing = useQuery({
    queryKey: ["articles", "id", id],
    enabled: !isNew,
    queryFn: async () => {
      const { data, error } = await supabase.from("articles").select("*").eq("id", id).maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },
  });

  const [title, setTitle] = useState("");
  const [dek, setDek] = useState("");
  const [category, setCategory] = useState("");
  const [genres, setGenres] = useState<string[]>([]);
  const [genreText, setGenreText] = useState("");
  const knownGenres = useQuery(genresQuery());
  const [imageUrl, setImageUrl] = useState("");
  const [byline, setByline] = useState("");
  const [entries, setEntries] = useState<RankedGame[]>([{ ...empty }]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // The version this form was filled from; saving is refused if the list changed since.
  const [loaded, setLoaded] = useState<{ updatedAt: string; entries: RankedGame[] } | null>(null);

  // Checked shortly after the writer stops typing, so the warning appears before any games are added.
  const [checkedTitle, setCheckedTitle] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setCheckedTitle(title.trim()), 350);
    return () => clearTimeout(timer);
  }, [title]);
  const titleSlug = slugify(checkedTitle);
  const sameName = useQuery({
    queryKey: ["articles", "same-name", titleSlug, isNew ? "new" : id],
    enabled: !!titleSlug && (isNew || !!existing.data),
    queryFn: () => findListWithTitle(checkedTitle, isNew ? undefined : id),
    staleTime: 30_000,
    retry: false,
  });
  const duplicate = slugify(title) === titleSlug ? (sameName.data ?? null) : null;

  useEffect(() => {
    const d = existing.data;
    if (!d) return;
    setTitle(d.title); setDek(d.dek); setCategory(d.category); setGenres(d.genres ?? []); setImageUrl(d.image_url); setByline(d.byline);
    const stored = Array.isArray(d.entries) ? withReviews(d.entries as unknown as RankedGame[], d.reviews) : [];
    setEntries(stored.length ? stored : [{ ...empty }]);
    setLoaded({ updatedAt: d.updated_at, entries: stored });
    setNotice(null);
  }, [existing.data]);

  useEffect(() => {
    if (isNew && !byline && me.data?.displayName) setByline(me.data.displayName);
  }, [isNew, byline, me.data]);

  function updateEntry(i: number, patch: Partial<RankedGame>) {
    setEntries((es) => es.map((e, j) => (j === i ? { ...e, ...patch } : e)));
  }
  function move(i: number, dir: -1 | 1) {
    setEntries((es) => {
      const j = i + dir;
      if (j < 0 || j >= es.length) return es;
      const copy = [...es];
      const a = copy[i]; const b = copy[j];
      if (!a || !b) return es;
      copy[i] = b; copy[j] = a;
      return copy;
    });
  }

  // Quiet offers only: nothing is added unless the writer taps one.
  const genreIdeas = suggestGenres(title, knownGenres.data ?? [], [category, ...genres]);
  function addGenre(name: string) {
    const genre = name.trim().replace(/,+$/, "").slice(0, 40);
    setGenreText("");
    if (!genre) return;
    if (!category.trim()) return setCategory(genre);
    const taken = [category, ...genres].map((item) => item.trim().toLowerCase());
    if (!taken.includes(genre.toLowerCase()) && genres.length < 8) setGenres((all) => [...all, genre]);
  }

  async function save(publish: boolean) {
    setSaving(true); setError(null);
    const clean = splitReviews(entries.filter((e) => e.title.trim()));
    const payload = {
      title, dek, category: category || "General", genres: genres.filter((genre) => genre.toLowerCase() !== category.trim().toLowerCase()), image_url: imageUrl, byline,
      entries: clean.entries, reviews: clean.reviews, published: publish,
      published_at: publish ? (existing.data?.published_at ?? new Date().toISOString()) : null,
      updated_at: new Date().toISOString(),
    };
    setNotice(null);
    if (isNew) {
      try {
        if (!me.data) throw new Error("Please wait for your team permissions to load.");
        const result = await createList(payload, userId, me.data, (message) => window.confirm(message));
        setSaving(false);
        if (result === "canceled") return;
        await qc.invalidateQueries({ queryKey: ["articles"] });
        await qc.invalidateQueries({ queryKey: ["team", "activity"] });
        await qc.invalidateQueries({ queryKey: ["community"] });
        navigate({ to: "/dashboard" });
      } catch (err) {
        setSaving(false);
        setError(err instanceof Error ? err.message : "Could not save the list. Please try again.");
      }
      return;
    }
    try {
      // Same safeguard as a new list: never save under another list's name without asking.
      if (!(await confirmSameName(title, id, (message) => window.confirm(message)))) { setSaving(false); return; }
    } catch (err) {
      setSaving(false);
      return setError(err instanceof Error ? err.message : "Could not save the list. Please try again.");
    }
    const res = await supabase.from("articles").update(payload).eq("id", id).eq("updated_at", loaded?.updatedAt ?? "").select("id").maybeSingle();
    if (res.error) { setSaving(false); return setError(res.error.message); }
    if (!res.data) {
      // Nothing was saved: the list changed (or was removed) since this form was opened.
      const latest = await supabase.from("articles").select("entries, reviews, updated_at").eq("id", id).maybeSingle();
      setSaving(false);
      if (latest.error) return setError(latest.error.message);
      if (!latest.data) return setError("This list no longer exists, or you no longer have permission to change it. Nothing was saved.");
      const theirs = Array.isArray(latest.data.entries) ? withReviews(latest.data.entries as unknown as RankedGame[], latest.data.reviews) : [];
      const merged = mergeAddedGames(entries, loaded?.entries ?? [], theirs);
      setEntries(merged.entries);
      setLoaded({ updatedAt: latest.data.updated_at, entries: theirs });
      setNotice(
        merged.added.length
          ? `Not saved yet: this list changed while you had it open. ${merged.added.length === 1 ? "A game" : `${merged.added.length} games`} added meanwhile (${merged.added.join(", ")}) ${merged.added.length === 1 ? "is" : "are"} now at the bottom of your version. Check the list and save again.`
          : "Not saved yet: a teammate changed this list while you had it open. Saving again will replace their changes with yours, so check with them first if unsure.",
      );
      return;
    }
    setSaving(false);
    await qc.invalidateQueries({ queryKey: ["articles"] });
    await qc.invalidateQueries({ queryKey: ["team", "activity"] });
    await qc.invalidateQueries({ queryKey: ["community"] });
    navigate({ to: "/dashboard" });
  }

  async function remove() {
    if (!confirm("Delete this list for good?")) return;
    await supabase.from("articles").delete().eq("id", id);
    await qc.invalidateQueries({ queryKey: ["articles"] });
    await qc.invalidateQueries({ queryKey: ["team", "activity"] });
    await qc.invalidateQueries({ queryKey: ["community"] });
    navigate({ to: "/dashboard" });
  }

  if (me.data && !me.data.isWriter) return <p className="p-12 text-center">You're not on the gameode team yet.</p>;
  const canPublish = me.data?.canPublish ?? false;
  const locked = !isNew && !!existing.data && !!me.data && !canChangeList(me.data, existing.data.published);
  const live = !isNew && !!existing.data?.published;
  const accent = inkColor(me.data?.dashboardAccent);
  const words = entries.reduce((n, g) => n + countWords(g.blurb) + countWords(g.review ?? ""), 0);
  if (!isNew && existing.error) return <p role="alert" className="p-12">This list could not be loaded. Refresh to try again.</p>;
  if (!isNew && !existing.isPending && !existing.data) return <p className="p-12">This list no longer exists.</p>;
  if (!isNew && existing.isLoading) return <p className="p-12 text-center text-muted-foreground">Loading…</p>;

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10" style={{ "--dash-accent": accent.token } as CSSProperties}>
      <Link to="/dashboard" className="text-sm text-link underline visited:text-link-visited">Dashboard</Link>
      <header className="mt-4 rounded-sm border border-border border-t-2 border-t-dash bg-card/40 p-5 sm:p-6">
        <p className="text-xs font-bold uppercase tracking-widest text-dash">{live ? "Live list / editing" : "Your next recommendation"}</p>
        <h1 className="mt-3 break-words font-display text-3xl uppercase sm:text-4xl">{isNew ? "Make a great list." : "Make it even better."}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{entries.filter((g) => g.title.trim()).length} games · {words} words · {live ? "Changes go live when you save." : "Save a draft when you're ready."}</p>
        <p className="mt-3 text-xs text-muted-foreground">Select words, then choose bold, italic, underline or a color. The preview shows how readers will see your write-up.</p>
      </header>
      <fieldset disabled={locked || saving || !me.data} className="mt-6 space-y-4 rounded-sm border border-border bg-card/20 p-4 sm:p-6">
        <legend className="px-2 text-sm font-bold">The list essentials</legend>
        <label className="block text-sm">Title<input className={`${field} ${duplicate ? "border-destructive" : ""}`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="The 10 Best Racing Games" aria-invalid={duplicate ? true : undefined} aria-describedby="title-status" /></label>
        <div id="title-status" className="space-y-2">
          {duplicate && (
            <div role="alert" className="rounded-sm border border-destructive bg-destructive/10 p-3 text-sm">
              <p className="break-words font-bold text-destructive">A list named “{duplicate.title}” already exists{duplicate.published ? "" : " as a draft"}.</p>
              <p className="mt-1 break-words text-xs text-muted-foreground">
                It lives at /articles/{canonicalArticleSlug(duplicate.slug)}. Saving with this title will ask you to confirm first — pick a different title to keep both lists as they are.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Link to="/write/$id" params={{ id: duplicate.id }} target="_blank" className="inline-flex min-h-11 items-center rounded-sm border border-border px-3 font-bold hover:border-dash">Edit the existing list</Link>
                {duplicate.published && <Link to="/articles/$slug" params={{ slug: canonicalArticleSlug(duplicate.slug) }} target="_blank" className="inline-flex min-h-11 items-center rounded-sm border border-border px-3 font-bold hover:border-dash">View it</Link>}
              </div>
            </div>
          )}
          {!duplicate && sameName.isError && <p className="text-xs text-muted-foreground">Could not check whether this title is already used. You’ll still be asked before saving under a name that is taken.</p>}
          {(isNew || existing.data) && <p className="break-all text-xs text-muted-foreground">List URL: /articles/{isNew ? slugify(title) || "your-list-title" : canonicalArticleSlug(existing.data?.slug ?? "")}.{duplicate ? "" : " If a list with this name exists, you’ll see a warning here right away."}</p>}
        </div>
        <label className="block text-sm">Summary<textarea className={field} rows={2} value={dek} onChange={(e) => setDek(e.target.value)} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">Category<input className={field} value={category} onChange={(e) => setCategory(e.target.value)} placeholder="RPG, Horror, Indie…" /></label>
          <label className="block text-sm">Gamer username<input className={field} value={byline} onChange={(e) => setByline(e.target.value)} placeholder="Your custom username" /></label>
        </div>
        <div className="text-sm">
          <label className="block">More genres <span className="text-xs text-muted-foreground">(optional) Readers can combine genres to find this list.</span>
            <input className={field} value={genreText} list="known-genres" maxLength={40} placeholder={genres.length >= 8 ? "Up to 8 extra genres" : "Type a genre and press Enter"} disabled={genres.length >= 8}
              onChange={(e) => setGenreText(e.target.value)} onBlur={() => addGenre(genreText)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addGenre(genreText); } }} />
          </label>
          <datalist id="known-genres">{(knownGenres.data ?? []).map((genre) => <option key={genre} value={genre} />)}</datalist>
          {genres.length > 0 && (
            <ul aria-label="Extra genres" className="mt-2 flex flex-wrap gap-2">
              {genres.map((genre) => <li key={genre}><button type="button" aria-label={`Remove ${genre}`} onClick={() => setGenres((all) => all.filter((item) => item !== genre))} className="inline-flex min-h-9 items-center gap-1 rounded-sm border border-dash/50 px-3 text-xs font-bold">{genre}<X aria-hidden="true" className="size-3" /></button></li>)}
            </ul>
          )}
          {genreIdeas.length > 0 && (
            <div role="group" aria-label="Genre suggestions from the title" className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>From the title:</span>
              {genreIdeas.map((genre) => <button key={genre} type="button" onClick={() => addGenre(genre)} className="min-h-9 rounded-sm border border-dashed border-border px-3 hover:border-dash hover:text-foreground">+ {genre}</button>)}
            </div>
          )}
        </div>
        <details className="border-t border-border pt-3">
          <summary className="cursor-pointer text-xs text-muted-foreground">Cover image setting (not shown publicly)</summary>
          <label className="mt-3 block text-sm">Cover image link<input className={field} value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://…" /></label>
          <p className="mt-2 text-xs text-muted-foreground">This link is kept but not displayed. Public list previews use the games' artwork.</p>
        </details>
      </fieldset>

      <div className="mt-8 flex items-center justify-between gap-3">
        <h2 className="font-display text-2xl uppercase">Your ranked games</h2>
        <span className="text-xs text-muted-foreground">Editors' order</span>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">Open a game to work on its write-up. Add its official store page; Steam artwork loads automatically.</p>
      <ol className="mt-4 space-y-4">
        {entries.map((g, i) => (
          <li key={i} data-testid="editor-game" className="rounded-sm border border-border bg-card/20">
            <details open={i === 0} className="group">
              <summary className="grid cursor-pointer list-none grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-4 sm:p-5">
                <span className="font-display text-3xl text-dash">#{i + 1}</span>
                <span className="min-w-0"><span className="block break-words font-bold">{g.title || "Untitled game"}</span><span className="mt-1 block text-xs text-muted-foreground">{countWords(g.blurb)} words in description{g.review ? " · Review added" : ""}</span></span>
                <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground group-open:rotate-180" />
              </summary>
              <fieldset disabled={locked || saving || !me.data} className="border-t border-border p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up" className="min-h-10 rounded-sm border border-border px-3 disabled:opacity-40">Move up</button>
                  <button type="button" disabled={i === entries.length - 1} onClick={() => move(i, 1)} aria-label="Move down" className="min-h-10 rounded-sm border border-border px-3 disabled:opacity-40">Move down</button>
                  <button type="button" onClick={() => { if (confirm(`Remove ${g.title || "this game"} from the list?`)) setEntries((es) => es.filter((_, j) => j !== i)); }} className="ml-auto min-h-10 px-3 text-destructive underline">Remove</button>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm">Game title<input className={field} value={g.title} onChange={(e) => updateEntry(i, { title: e.target.value })} /></label>
                  <label className="block text-sm">Platforms<input className={field} placeholder="PC, PlayStation…" value={g.platforms} onChange={(e) => updateEntry(i, { platforms: e.target.value })} /></label>
                </div>
                <FormatField label={`Description for game ${i + 1}`} rows={3} placeholder="Why does this game belong here?" value={g.blurb} onChange={(value) => updateEntry(i, { blurb: value })} disabled={locked || saving} />
                <details className="mt-4 rounded-sm border border-border p-3">
                  <summary className="cursor-pointer text-sm font-semibold">Full review (optional){g.review ? " · Added" : ""}</summary>
                  <p className="mt-2 text-xs text-muted-foreground">When a full review is added, it replaces the short description on the list. Readers see its opening, with the rest tucked behind “Read full review”.</p>
                  <FormatField label={`Review for game ${i + 1}`} rows={8} placeholder="Go deeper, if the game needs it. Leave a blank line between paragraphs." value={g.review ?? ""} onChange={(value) => updateEntry(i, { review: value })} disabled={locked || saving} />
                </details>
                <label className="mt-4 block text-sm">Store link<input className={field} type="url" aria-label={`Store link for game ${i + 1}`} placeholder="https://store.steampowered.com/app/…" value={g.store_url ?? ""} onChange={(e) => updateEntry(i, { store_url: e.target.value })} /></label>
                <details className="mt-3 text-sm">
                  <summary className="cursor-pointer text-muted-foreground">Custom official artwork (optional)</summary>
                  <label className="mt-2 block text-xs">Official image link<input className={field} type="url" aria-label={`Official image link for game ${i + 1}`} placeholder="https://…" value={g.image_url ?? ""} onChange={(e) => updateEntry(i, { image_url: e.target.value })} /></label>
                  <p className="mt-2 text-xs text-muted-foreground">Use an image from the game's official store. Not needed for most Steam games.</p>
                </details>
              </fieldset>
            </details>
          </li>
        ))}
      </ol>
      <button type="button" disabled={locked || saving || !me.data} onClick={() => setEntries((es) => [...es, { ...empty }])} className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-sm border border-dashed border-dash/50 px-4 py-3 text-sm font-bold text-dash"><Plus aria-hidden="true" className="size-4" />Add game</button>

      {error && <p role="alert" className="mt-6 text-sm text-destructive">{error}</p>}
      {notice && <p role="alert" data-testid="save-conflict" className="mt-6 rounded-sm border border-secondary p-4 text-sm">{notice}</p>}
      {locked ? (
        <p role="status" className="mt-10 rounded-sm border border-border p-4 text-sm text-muted-foreground">This list is published, so only teammates with publishing permission can change it. Your edits here will not be saved.</p>
      ) : (
        <div className="sticky bottom-3 z-50 mt-8 rounded-sm border border-border bg-background/95 p-3 shadow-lg backdrop-blur-sm sm:p-4">
          <div className="flex flex-wrap items-center gap-3">
            {canPublish && <button disabled={saving || !slugify(title) || !me.data} onClick={() => save(true)} className="min-h-11 rounded-sm bg-dash px-5 py-2 font-bold text-primary-foreground disabled:opacity-50">{saving ? "Saving…" : live ? "Save changes" : "Publish"}</button>}
            <button disabled={saving || !slugify(title) || !me.data} onClick={() => { if (!live || confirm("Move this published list back to drafts? Readers will no longer see it.")) save(false); }} className="min-h-11 rounded-sm border border-border px-4 py-2 text-sm disabled:opacity-50">{live ? "Move to drafts" : "Save as draft"}</button>
            {!isNew && <button disabled={saving} onClick={remove} className="ml-auto min-h-11 px-2 text-xs text-destructive underline">Delete list</button>}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{saving ? "Saving your work…" : !canPublish ? "A teammate with publishing access can publish your draft." : live ? "Save changes updates the live list. Move to drafts takes it offline." : "Save as draft keeps the list private. Publish makes it public."}</p>
        </div>
      )}
    </div>
  );
}
