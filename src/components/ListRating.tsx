import { Link, useHydrated } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { StarPicker } from "@/components/StarPicker";
import { useViewer } from "@/lib/community";
import { listScoreQuery, myListRatingQuery, readerScoreLabel, saveListRating } from "@/lib/list-ratings";

/** Stars for the whole list: its average from every reader, and the signed-in reader's own rating. */
export function ListRating({ articleId, className = "" }: { articleId: string; className?: string }) {
  const qc = useQueryClient();
  const hydrated = useHydrated();
  const viewer = useViewer();
  const userId = viewer.data?.id ?? "";
  const signedOut = hydrated && !viewer.isPending && !userId;
  const score = useQuery(listScoreQuery(articleId));
  const mine = useQuery({ ...myListRatingQuery(articleId, userId), enabled: !!userId });
  const myKey = myListRatingQuery(articleId, userId).queryKey;

  const save = useMutation({
    mutationFn: (stars: number) => saveListRating(userId, articleId, stars),
    // The stars fill in at once; a failed save puts the earlier rating back.
    onMutate: (stars) => { const before = qc.getQueryData(myKey) ?? null; qc.setQueryData(myKey, stars); return before; },
    onError: (_error, _stars, before) => qc.setQueryData(myKey, before ?? null),
    onSuccess: () => qc.invalidateQueries({ queryKey: listScoreQuery(articleId).queryKey }),
  });

  const label = score.data ? readerScoreLabel(score.data.average, score.data.votes) : null;
  return (
    <section aria-label="Rate this list" data-testid="list-rating" className={`rounded-sm border border-border bg-card/60 p-4 ${className}`}>
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-4">
        <div className="min-w-0">
          <p className="font-display text-xl uppercase leading-tight">{mine.data ? "Your rating of this list" : "Rate this list"}</p>
          <p data-testid="list-score" className="mt-1 text-sm text-muted-foreground">{label ? <><strong className="text-foreground">{label.split(" from ")[0]}</strong> from {label.split(" from ")[1]}</> : "No ratings yet. Be the first."}</p>
        </div>
        {signedOut ? (
          <Link to="/auth" search={{ mode: "signup" }} className="inline-flex min-h-11 items-center justify-center rounded-sm border border-primary px-4 text-sm font-bold text-primary visited:text-primary">Join to rate</Link>
        ) : (
          <StarPicker label="Rate this list" value={mine.data ?? 0} disabled={!userId || save.isPending} popped={save.isSuccess} onChange={(stars) => save.mutate(stars)} />
        )}
      </div>
      {save.isSuccess && <p role="status" className="mt-2 text-xs font-bold text-primary">Saved: you gave this list {mine.data} out of 5.</p>}
      {save.error && <p role="alert" className="mt-2 text-xs text-destructive">{save.error.message}</p>}
    </section>
  );
}
