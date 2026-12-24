import { useEffect, useState } from "react";
import { Link, useHydrated } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { rateEntry } from "@/lib/ratings.functions";
import { useViewer } from "@/lib/community";
import { myEntryRatingsQuery, readerScoreLabel } from "@/lib/list-ratings";
import { StarPicker } from "@/components/StarPicker";

export type EntryScore = { title: string; average: number; votes: number };

export function EntryRating({ articleId, title, score }: { articleId: string; title: string; score: EntryScore | undefined }) {
  const qc = useQueryClient();
  const rate = useServerFn(rateEntry);
  const storageKey = `gameode-rating:${articleId}:${title}`;
  const [mine, setMine] = useState<number | null>(null);
  // Ratings need an account, so signed-out readers get a link to join instead of stars.
  const hydrated = useHydrated();
  const viewer = useViewer();
  const userId = viewer.data?.id ?? "";
  const signedOut = hydrated && !viewer.isPending && !viewer.data;
  // The stars this account already gave, from any device; one request shared by every game on the list.
  const saved = useQuery({ ...myEntryRatingsQuery(articleId, userId), enabled: !!userId });
  const fromAccount = saved.data?.[title];

  useEffect(() => {
    if (fromAccount) { setMine(fromAccount); return; }
    const remembered = Number(localStorage.getItem(storageKey));
    if (remembered >= 1 && remembered <= 5) setMine(remembered);
  }, [storageKey, fromAccount]);

  const mutation = useMutation({
    mutationFn: async (rating: number) => {
      let voter = localStorage.getItem("gameode-voter");
      if (!voter) {
        voter = crypto.randomUUID();
        localStorage.setItem("gameode-voter", voter);
      }
      const result = await rate({ data: { articleId, entryTitle: title, voter, rating } });
      if (!result.ok) throw new Error(result.reason === "signin" ? "Sign in to rate this game." : "Could not save your rating. Try again.");
      localStorage.setItem(storageKey, String(rating));
      return rating;
    },
    // The stars fill in at once; a failed save puts the earlier rating back.
    onMutate: (rating) => { const before = mine; setMine(rating); return before; },
    onError: (_error, _rating, before) => setMine(before ?? null),
    onSuccess: (rating) => {
      setMine(rating);
      qc.invalidateQueries({ queryKey: ["articles", "scores", articleId] });
      qc.invalidateQueries({ queryKey: ["articles", "my-entry-ratings", articleId] });
    },
  });

  const label = score ? readerScoreLabel(score.average, score.votes) : null;
  return (
    <div data-rated={mutation.isSuccess} className="mt-5 rounded-sm border border-border bg-card/60 p-4 transition-colors duration-500 data-[rated=true]:border-primary">
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-4">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{mine ? "Your rating" : "Rate this game"}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {label ? <><strong className="text-foreground">{label.split(" from ")[0]}</strong> from {label.split(" from ")[1]}</> : "No ratings yet. Be the first."}
          </p>
        </div>
        {signedOut ? (
          <Link to="/auth" className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-sm border border-primary px-4 text-sm font-bold text-primary visited:text-primary">Join in to rate</Link>
        ) : (
          <StarPicker label={`Rate ${title}`} value={mine ?? 0} disabled={mutation.isPending || !viewer.data} popped={mutation.isSuccess} onChange={(n) => mutation.mutate(n)} />
        )}
      </div>
      {mutation.isSuccess && <p role="status" className="mt-2 text-xs font-bold text-primary">Saved: you gave it {mine} out of 5. Your rating now counts toward the ranking.</p>}
      {mutation.error && <p role="alert" className="mt-2 text-xs text-destructive">{mutation.error.message}</p>}
      <p className="mt-2 text-[11px] text-muted-foreground">{signedOut ? "Rating needs a free account, so every vote comes from a real reader." : "Your rating is saved to your account."}</p>
    </div>
  );
}
