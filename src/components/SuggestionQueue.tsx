import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { suggestionsQuery, type ReaderSuggestion } from "@/lib/writer";
import { isStoreLink } from "@/lib/rating-rules";

const field = "mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-link";
const day = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

const steamPage = /^https:\/\/store\.steampowered\.com\/app\/\d+/;
/** As many platform names as fit the list's platforms line. */
function platformsLine(names: readonly string[]): string {
  let line = "";
  for (const name of names) {
    const next = line ? `${line}, ${name}` : name;
    if (next.length > 120) break;
    line = next;
  }
  return line;
}

function PendingCard({ suggestion, canReview }: { suggestion: ReaderSuggestion; canReview: boolean }) {
  const qc = useQueryClient();
  // A game already in the directory brings its own name, store link and picture; a new one needs them from the editor.
  const game = suggestion.game;
  const [title, setTitle] = useState(suggestion.title);
  const [platforms, setPlatforms] = useState(suggestion.platforms || platformsLine(game?.platforms ?? []));
  const [blurb, setBlurb] = useState(suggestion.reason || (game?.summary ?? "").slice(0, 600));
  const [storeUrl, setStoreUrl] = useState(suggestion.store_url || (game?.steam_app_id ? `https://store.steampowered.com/app/${game.steam_app_id}/` : (game?.store_url ?? "")));
  const [imageUrl, setImageUrl] = useState("");
  const needsImage = !game && !steamPage.test(storeUrl.trim());

  const review = useMutation({
    mutationFn: async (approve: boolean) => {
      const { error } = await supabase.rpc("review_game_suggestion", {
        _id: suggestion.id,
        _approve: approve,
        _title: game?.title ?? title,
        _platforms: platforms,
        _blurb: blurb,
        _store_url: storeUrl.trim(),
        _image_url: needsImage ? imageUrl.trim() : "",
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: ["team", "suggestions"] }),
        qc.invalidateQueries({ queryKey: ["team", "activity"] }),
        qc.invalidateQueries({ queryKey: ["articles"] }),
        qc.invalidateQueries({ queryKey: ["community"] }),
      ]),
  });

  return (
    <li data-testid="suggestion-pending" className="p-4">
      <div className="grid gap-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline sm:gap-4">
        <p className="min-w-0 text-sm">
          <strong className="break-words">{suggestion.title}</strong>
          <span className="text-muted-foreground"> for </span>
          {suggestion.list ? (
            <Link to="/articles/$slug" params={{ slug: suggestion.list.slug }} className="text-link underline visited:text-link-visited">{suggestion.list.title}</Link>
          ) : (
            "a deleted list"
          )}
        </p>
        <time dateTime={suggestion.created_at} className="shrink-0 text-xs text-muted-foreground">{day.format(new Date(suggestion.created_at))}</time>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Suggested by {suggestion.suggested_by || "a reader"}</p>
      {game ? (
        <p data-testid="suggestion-in-directory" className="mt-3 rounded-sm border border-primary/50 p-3 text-xs">
          In the game directory: <Link to="/games/$slug" params={{ slug: game.slug }} className="text-link underline visited:text-link-visited">{game.title}</Link>. Its picture and store link come from there.
        </p>
      ) : (
        <p data-testid="suggestion-new-game" className="mt-3 rounded-sm border border-secondary/60 p-3 text-xs">
          Not in the game directory yet. Approving creates its directory page, so it needs the official store page and a short description.
        </p>
      )}
      {!canReview ? (
        <>
          {suggestion.reason && <p className="mt-3 whitespace-pre-line break-words text-sm">{suggestion.reason}</p>}
          {isStoreLink(suggestion.store_url) && <a href={suggestion.store_url} target="_blank" rel="noopener nofollow" className="mt-2 inline-block break-all text-xs text-link underline visited:text-link-visited">{suggestion.store_url}</a>}
        </>
      ) : (
        <form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); review.mutate(true); }}>
          <div className="grid gap-3 sm:grid-cols-2">
            {!game && <label className="block text-xs font-semibold">Game title<input className={field} required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} /></label>}
            <label className="block text-xs font-semibold">Platforms<input className={field} maxLength={120} value={platforms} onChange={(e) => setPlatforms(e.target.value)} placeholder="PC, Switch, PS5…" /></label>
          </div>
          <label className="block text-xs font-semibold">{game ? "Text shown on the list (optional)" : "Short description (shown on the list and on the game's directory page)"}<textarea className={field} rows={3} required={!game} maxLength={600} value={blurb} onChange={(e) => setBlurb(e.target.value)} /></label>
          <label className="block text-xs font-semibold">{game ? "Store page link" : "Official store page link"}<input className={field} type="url" required={!game} maxLength={500} value={storeUrl} onChange={(e) => setStoreUrl(e.target.value)} placeholder="https://store.steampowered.com/app/…" /></label>
          {isStoreLink(storeUrl) && <a href={storeUrl} target="_blank" rel="noopener nofollow" className="inline-block text-xs text-link underline visited:text-link-visited">Open the link to check it</a>}
          {needsImage && <label className="block text-xs font-semibold">Image link from the official store (Steam pages don't need one)<input className={field} type="url" required maxLength={1000} value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://…" /></label>}
          {review.error && <p role="alert" className="text-sm text-destructive">{review.error.message}</p>}
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={review.isPending} className="rounded-sm bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50">Approve and add to list</button>
            <button type="button" disabled={review.isPending} onClick={() => review.mutate(false)} className="rounded-sm border border-border px-4 py-2 text-sm disabled:opacity-50">Decline</button>
          </div>
        </form>
      )}
    </li>
  );
}

function ReviewedRow({ suggestion, canReview }: { suggestion: ReaderSuggestion; canReview: boolean }) {
  const qc = useQueryClient();
  const restore = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("restore_game_suggestion", { _id: suggestion.id });
      if (error) throw new Error(error.message);
    },
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: ["team", "suggestions"] }),
        qc.invalidateQueries({ queryKey: ["team", "activity"] }),
      ]),
  });
  const approved = suggestion.status === "approved";

  return (
    <li data-testid="suggestion-reviewed" className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <p className="min-w-0 break-words">
        <span className={approved ? "text-primary" : "text-secondary"}>{approved ? "Approved" : "Declined"}</span>
        {" · "}<span className="text-foreground">{suggestion.title}</span>{suggestion.list ? ` for ${suggestion.list.title}` : ""}{suggestion.reviewer_name ? ` · by ${suggestion.reviewer_name}` : ""}
        {restore.error && <span role="alert" className="block text-destructive">{restore.error.message}</span>}
      </p>
      {!approved && canReview && (
        <button type="button" disabled={restore.isPending} onClick={() => restore.mutate()} aria-label={`Restore ${suggestion.title}`} className="shrink-0 rounded-sm border border-border px-3 py-2 text-sm text-foreground disabled:opacity-50">
          {restore.isPending ? "Restoring…" : "Restore"}
        </button>
      )}
    </li>
  );
}

export function SuggestionQueue({ canReview }: { canReview: boolean }) {
  const suggestions = useQuery(suggestionsQuery());
  const pending = (suggestions.data ?? []).filter((s) => s.status === "pending");
  const reviewed = (suggestions.data ?? []).filter((s) => s.status !== "pending");

  return (
    <section aria-labelledby="suggestions-heading" className="mt-8">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <h2 id="suggestions-heading" className="font-display text-2xl uppercase">
          Reader suggestions
          {pending.length > 0 && <span data-testid="suggestion-count" className="ml-3 rounded-sm bg-secondary px-2 py-1 align-middle font-sans text-xs font-bold text-secondary-foreground">{pending.length} waiting</span>}
        </h2>
        <button type="button" onClick={() => suggestions.refetch()} disabled={suggestions.isFetching} className="shrink-0 text-sm text-link underline disabled:opacity-50">
          {suggestions.isFetching ? "Refreshing…" : "Refresh"}
        </button>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        Games readers want added to published lists. {canReview ? "Approving adds the game to the bottom of the list; reader votes move it from there. The reader who suggested it gets a notice and an achievement. A declined suggestion can be restored from Recently reviewed." : "Teammates with publishing permission approve or decline them."}
      </p>
      {suggestions.error && <p role="alert" className="mt-4 rounded-sm border border-destructive p-4 text-sm text-destructive">{suggestions.error.message}</p>}
      {suggestions.isPending ? (
        <p className="mt-4 rounded-sm border border-border p-4 text-muted-foreground">Loading suggestions…</p>
      ) : pending.length === 0 ? (
        <p className="mt-4 rounded-sm border border-border p-4 text-muted-foreground">Nothing waiting. New suggestions from readers will show up here.</p>
      ) : (
        <ul className="mt-4 divide-y divide-border rounded-sm border border-border">
          {pending.map((s) => <PendingCard key={s.id} suggestion={s} canReview={canReview} />)}
        </ul>
      )}
      {reviewed.length > 0 && (
        <details className="mt-4 rounded-sm border border-border p-4 text-sm">
          <summary className="font-semibold">Recently reviewed ({reviewed.length})</summary>
          <ul className="mt-3 space-y-2 text-muted-foreground">
            {reviewed.map((s) => <ReviewedRow key={s.id} suggestion={s} canReview={canReview} />)}
          </ul>
        </details>
      )}
    </section>
  );
}
