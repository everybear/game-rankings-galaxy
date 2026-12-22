import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { rateEntry } from "@/lib/ratings.functions";

export type EntryScore = { title: string; average: number; votes: number };

export function EntryRating({ articleId, title, score }: { articleId: string; title: string; score: EntryScore | undefined }) {
  const qc = useQueryClient();
  const rate = useServerFn(rateEntry);
  const storageKey = `gameode-rating:${articleId}:${title}`;
  const [mine, setMine] = useState<number | null>(null);

  useEffect(() => {
    const saved = Number(localStorage.getItem(storageKey));
    if (saved >= 1 && saved <= 5) setMine(saved);
  }, [storageKey]);

  const mutation = useMutation({
    mutationFn: async (rating: number) => {
      let voter = localStorage.getItem("gameode-voter");
      if (!voter) {
        voter = crypto.randomUUID();
        localStorage.setItem("gameode-voter", voter);
      }
      const result = await rate({ data: { articleId, entryTitle: title, voter, rating } });
      if (!result.ok) throw new Error(result.reason === "shared" ? "Someone on your network already rated this game without an account. Join to add your own rating." : "Could not save your rating. Try again.");
      localStorage.setItem(storageKey, String(rating));
      return rating;
    },
    // The stars fill in at once; a failed save puts the earlier rating back.
    onMutate: (rating) => { const before = mine; setMine(rating); return before; },
    onError: (_error, _rating, before) => setMine(before ?? null),
    onSuccess: (rating) => {
      setMine(rating);
      qc.invalidateQueries({ queryKey: ["articles", "scores", articleId] });
    },
  });

  return (
    <div data-rated={mutation.isSuccess} className="mt-5 rounded-sm border border-border bg-card/60 p-4 transition-colors duration-500 data-[rated=true]:border-primary">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-4">
        <p className="min-w-0 text-sm text-muted-foreground">
          {score ? (
            <>
              <strong className="text-foreground">{score.average.toFixed(1)} / 5</strong> from {score.votes}{" "}
              {score.votes === 1 ? "reader" : "readers"}
            </>
          ) : (
            "No ratings yet. Be the first."
          )}
        </p>
        <div role="group" aria-label={`Rate ${title}`} className="-ml-2 flex shrink-0 sm:ml-0">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              disabled={mutation.isPending}
              aria-label={`${n} out of 5 stars`}
              aria-pressed={mine === n}
              onClick={() => mutation.mutate(n)}
              className={`grid size-11 place-items-center text-3xl leading-none transition hover:scale-110 sm:size-9 sm:text-2xl ${mine !== null && n <= mine ? "text-primary" : "text-muted-foreground"}${mutation.isSuccess && mine !== null && n <= mine ? " vote-pop" : ""}`}
              style={{ animationDelay: `${(n - 1) * 60}ms` }}
            >
              {mine !== null && n <= mine ? "★" : "☆"}
            </button>
          ))}
        </div>
      </div>
      {mutation.isSuccess && <p role="status" className="mt-2 text-xs font-bold text-primary">Saved: you gave it {mine} out of 5. Your rating now counts toward the ranking.</p>}
      {mutation.error && <p role="alert" className="mt-2 text-xs text-destructive">{mutation.error.message}</p>}
      <p className="mt-2 text-[11px] text-muted-foreground">No account needed. Your rating is remembered on this device.</p>
    </div>
  );
}
