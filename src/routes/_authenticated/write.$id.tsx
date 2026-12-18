import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { type RankedGame, mergeAddedGames, slugify, splitReviews, withReviews } from "@/lib/articles";
import { canChangeList, myAccessQuery } from "@/lib/writer";
import { createList } from "@/lib/list-creation";

export const Route = createFileRoute("/_authenticated/write/$id")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Edit list — gameode" }, { name: "robots", content: "noindex" }] }),
  component: Editor,
});

const field = "mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 outline-hidden focus:border-primary";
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
  const [imageUrl, setImageUrl] = useState("");
  const [byline, setByline] = useState("");
  const [entries, setEntries] = useState<RankedGame[]>([{ ...empty }]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // The version this form was filled from; saving is refused if the list changed since.
  const [loaded, setLoaded] = useState<{ updatedAt: string; entries: RankedGame[] } | null>(null);

  useEffect(() => {
    const d = existing.data;
    if (!d) return;
    setTitle(d.title); setDek(d.dek); setCategory(d.category); setImageUrl(d.image_url); setByline(d.byline);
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

  async function save(publish: boolean) {
    setSaving(true); setError(null);
    const clean = splitReviews(entries.filter((e) => e.title.trim()));
    const payload = {
      title, dek, category: category || "General", image_url: imageUrl, byline,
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
        if (result === "cancelled") return;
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
    navigate({ to: "/dashboard" });
  }

  async function remove() {
    if (!confirm("Delete this list for good?")) return;
    await supabase.from("articles").delete().eq("id", id);
    await qc.invalidateQueries({ queryKey: ["articles"] });
    await qc.invalidateQueries({ queryKey: ["team", "activity"] });
    navigate({ to: "/dashboard" });
  }

  if (me.data && !me.data.isWriter) return <p className="p-12 text-center">You're not on the gameode team yet.</p>;
  const canPublish = me.data?.canPublish ?? false;
  const locked = !isNew && !!existing.data && !!me.data && !canChangeList(me.data, existing.data.published);
  if (!isNew && existing.isLoading) return <p className="p-12 text-center text-muted-foreground">Loading…</p>;

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <Link to="/dashboard" className="text-sm text-link underline visited:text-link-visited">← Dashboard</Link>
      <h1 className="mt-4 font-display text-4xl uppercase">{isNew ? "New list" : "Edit list"}</h1>
      <div className="mt-8 space-y-4">
        <label className="block text-sm">Title<input className={field} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="The 10 Best Racing Games" /></label>
        {isNew && <p className="break-all text-xs text-muted-foreground">List URL: /articles/{slugify(title) || "your-list-title"}. If a list already exists, you’ll be asked before replacing it.</p>}
        <label className="block text-sm">Summary<textarea className={field} rows={2} value={dek} onChange={(e) => setDek(e.target.value)} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">Category<input className={field} value={category} onChange={(e) => setCategory(e.target.value)} placeholder="RPG, Horror, Indie…" /></label>
          <label className="block text-sm">Gamer username<input className={field} value={byline} onChange={(e) => setByline(e.target.value)} placeholder="Your custom username" /></label>
        </div>
        <label className="block text-sm">Cover image link<input className={field} value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://…" /></label>
        <p className="text-xs text-muted-foreground">Cover links are stored but not displayed. Paste each game’s official store page. Steam images are automatic; for Nintendo and other stores paste the official image link below. Store buttons name the platform; non-official links show an affiliate notice.</p>
      </div>

      <h2 className="mt-10 font-display text-2xl uppercase">Ranked games</h2>
      <ol className="mt-4 space-y-4">
        {entries.map((g, i) => (
          <li key={i} className="rounded-sm border border-border p-4">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
              <span className="font-display text-3xl text-primary">#{i + 1}</span>
              <div className="flex gap-2 text-sm">
                <button type="button" onClick={() => move(i, -1)} aria-label="Move up" className="rounded-sm border border-border px-2">↑</button>
                <button type="button" onClick={() => move(i, 1)} aria-label="Move down" className="rounded-sm border border-border px-2">↓</button>
                <button type="button" onClick={() => setEntries((es) => es.filter((_, j) => j !== i))} className="rounded-sm border border-border px-2">Remove</button>
              </div>
            </div>
            <input className={field} placeholder="Game title" value={g.title} onChange={(e) => updateEntry(i, { title: e.target.value })} />
            <input className={field} placeholder="Platforms" value={g.platforms} onChange={(e) => updateEntry(i, { platforms: e.target.value })} />
            <textarea className={field} rows={3} placeholder="Why it's on the list" value={g.blurb} onChange={(e) => updateEntry(i, { blurb: e.target.value })} />
            <textarea className={field} rows={8} aria-label={`Review for game ${i + 1}`} placeholder="Full review (about 500 words). Leave a blank line between paragraphs." value={g.review ?? ""} onChange={(e) => updateEntry(i, { review: e.target.value })} />
            <input className={field} type="url" aria-label={`Official image link for game ${i + 1}`} placeholder="Official store image URL (not needed for Steam)" value={g.image_url ?? ""} onChange={(e) => updateEntry(i, { image_url: e.target.value })} />
            <input className={field} type="url" aria-label={`Store link for game ${i + 1}`} placeholder="Steam page link, e.g. https://store.steampowered.com/app/1145360/" value={g.store_url ?? ""} onChange={(e) => updateEntry(i, { store_url: e.target.value })} />
          </li>
        ))}
      </ol>
      <button type="button" onClick={() => setEntries((es) => [...es, { ...empty }])} className="mt-4 rounded-sm border border-border px-4 py-2 text-sm">+ Add game</button>

      {error && <p role="alert" className="mt-6 text-sm text-destructive">{error}</p>}
      {notice && <p role="alert" data-testid="save-conflict" className="mt-6 rounded-sm border border-secondary p-4 text-sm">{notice}</p>}
      {locked ? (
        <p role="status" className="mt-10 rounded-sm border border-border p-4 text-sm text-muted-foreground">This list is published, so only teammates with publishing permission can change it. Your edits here will not be saved.</p>
      ) : (
        <div className="mt-10 flex flex-wrap items-center gap-3">
          {canPublish && <button disabled={saving || !slugify(title) || !me.data} onClick={() => save(true)} className="rounded-sm bg-primary px-5 py-2 font-bold text-primary-foreground disabled:opacity-50">Publish</button>}
          <button disabled={saving || !slugify(title) || !me.data} onClick={() => save(false)} className="rounded-sm border border-border px-5 py-2 disabled:opacity-50">Save as draft</button>
          {!canPublish && me.data && <p className="text-sm text-muted-foreground">A teammate with publishing permission publishes drafts.</p>}
          {!isNew && <button onClick={remove} className="ml-auto text-sm text-destructive underline">Delete</button>}
        </div>
      )}
    </div>
  );
}
