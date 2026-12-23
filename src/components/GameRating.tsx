import { Link, useHydrated } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Star } from "lucide-react";
import { ownMemberQuery, useViewer } from "@/lib/community";
import { RATING_COMMENT_LENGTH, gameRatingSchema, gameScoreQuery, myRatingsQuery, removeGameRating, saveGameRating, scoreLabel, type MyRating } from "@/lib/game-ratings";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { buttonClass, inputClass } from "@/components/Community";

const shape = "inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border border-border px-4 text-sm font-bold text-foreground visited:text-foreground hover:border-primary";
const disc = "grid size-8 place-items-center rounded-full border border-border bg-background/85 text-foreground backdrop-blur-sm transition hover:border-primary hover:text-primary";

/** Filled and empty stars for a 1 to 5 rating, read out as one phrase. */
export function Stars({ value, className = "" }: { value: number; className?: string }) {
  const whole = Math.max(0, Math.min(5, Math.round(value)));
  return <span role="img" aria-label={`${whole} out of 5 stars`} className={`tracking-widest text-primary ${className}`}>{"★".repeat(whole)}<span className="text-muted-foreground">{"☆".repeat(5 - whole)}</span></span>;
}

/** The community's shared score for a game; shows nothing until a member shares a rating. */
export function CommunityScore({ gameId, className = "" }: { gameId: string; className?: string }) {
  const score = useQuery(gameScoreQuery(gameId));
  const label = score.data ? scoreLabel(score.data.average, score.data.ratings) : null;
  if (!label || !score.data?.average) return null;
  return <p data-testid="community-score" className={`flex flex-wrap items-center gap-2 text-sm text-muted-foreground ${className}`}><Stars value={score.data.average} /><span><span className="sr-only">Community score: </span>{label}</span></p>;
}

/** Opens the member's one rating for a game from wherever the game is shown. Nothing is saved without an account. */
export function RateGameButton({ gameId, gameTitle, compact = false, className = "" }: { gameId: string; gameTitle: string; compact?: boolean; className?: string }) {
  const hydrated = useHydrated();
  const viewer = useViewer();
  const userId = viewer.data?.id ?? "";
  const mine = useQuery({ ...myRatingsQuery(userId), enabled: !!userId });
  const current = mine.data?.[gameId];
  const rated = current?.rating ?? 0;
  const [open, setOpen] = useState(false);
  const label = rated ? `Change your rating for ${gameTitle} (${rated} out of 5)` : `Rate ${gameTitle}`;

  if (hydrated && !viewer.isPending && !userId) {
    if (compact) return <Link to="/auth" aria-label={`Sign in to rate ${gameTitle}`} title={`Sign in to rate ${gameTitle}`} className={`grid size-11 place-items-center ${className}`}><span className={disc}><Star aria-hidden="true" className="size-4" /></span></Link>;
    return <Link to="/auth" className={`${shape} ${className}`}><Star aria-hidden="true" className="size-4" />Join in to rate</Link>;
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {compact ? (
          <button type="button" aria-label={label} title={label} disabled={!hydrated || !userId} className={`grid size-11 place-items-center disabled:opacity-50 ${className}`}>
            <span className={`${disc} ${rated ? "border-primary text-primary" : ""}`}><Star aria-hidden="true" className={rated ? "size-4 fill-primary" : "size-4"} /></span>
          </button>
        ) : (
          <button type="button" disabled={!hydrated || !userId} className={`${shape} disabled:opacity-50 ${rated ? "border-primary" : ""} ${className}`}>
            <Star aria-hidden="true" className={rated ? "size-4 fill-primary text-primary" : "size-4"} />{rated ? `Your rating: ${rated} out of 5` : "Rate this game"}
          </button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-sm">
        <DialogHeader>
          <DialogTitle className="pr-6 font-display text-2xl uppercase leading-tight">{rated ? "Your rating" : "Rate this game"}</DialogTitle>
          <DialogDescription className="break-words">{gameTitle}</DialogDescription>
        </DialogHeader>
        {open && <RatingForm userId={userId} gameId={gameId} current={current} loading={mine.isPending} failed={!!mine.error} onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function RatingForm({ userId, gameId, current, loading, failed, onDone }: { userId: string; gameId: string; current: MyRating | undefined; loading: boolean; failed: boolean; onDone: () => void }) {
  const qc = useQueryClient();
  const member = useQuery({ ...ownMemberQuery(userId), enabled: !!userId });
  const [rating, setRating] = useState(current?.rating ?? 0);
  const [comment, setComment] = useState(current?.comment ?? "");
  const [shared, setShared] = useState(current?.is_public ?? false);
  const refresh = () => qc.invalidateQueries({ queryKey: ["community"] });
  const save = useMutation({
    mutationFn: async () => {
      const values = gameRatingSchema.safeParse({ rating, comment, is_public: shared });
      if (!values.success) throw new Error(rating ? `Keep your comment under ${RATING_COMMENT_LENGTH} characters.` : "Choose 1 to 5 stars first.");
      await saveGameRating(userId, gameId, values.data);
    },
    onSuccess: async () => { await refresh(); onDone(); },
  });
  const remove = useMutation({
    mutationFn: () => removeGameRating(userId, gameId, current?.status ?? "played"),
    onSuccess: async () => { await refresh(); onDone(); },
  });

  if (loading || member.isPending) return <p className="text-sm text-muted-foreground">One moment…</p>;
  if (failed || member.error) return <p role="alert" className="text-sm">Your ratings could not be loaded. Please try again.</p>;
  if (!member.data?.username) return (
    <div className="space-y-4 text-sm">
      <p className="text-muted-foreground">Ratings are kept under your profile, so choose a gamer username first.</p>
      <Link to="/me" className={buttonClass}>Choose a username</Link>
    </div>
  );
  const busy = save.isPending || remove.isPending;
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <fieldset>
        <legend className="text-sm font-bold">Stars</legend>
        <div className="mt-2 flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="grid size-11 cursor-pointer place-items-center rounded-sm has-focus-visible:outline-2 has-focus-visible:outline-ring">
              <input type="radio" name="game-rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" />
              <span className="sr-only">{n} out of 5 stars</span>
              <Star aria-hidden="true" className={n <= rating ? "size-7 fill-primary text-primary" : "size-7 text-muted-foreground"} />
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block text-sm font-bold">Comment (optional)
        <textarea className={`${inputClass} font-normal`} rows={3} maxLength={RATING_COMMENT_LENGTH} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What makes it worth playing, or not?" />
      </label>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" className="mt-1 size-4 shrink-0" checked={shared} onChange={(e) => setShared(e.target.checked)} />
        <span>Share my rating and comment<span className="mt-1 block text-xs leading-relaxed text-muted-foreground">Private unless you tick this. Shared ratings show your username on the game's page and your lists, and count toward Community Favorites and Trending Now.</span></span>
      </label>
      {current?.hidden && <p className="text-xs text-muted-foreground">A moderator has hidden this rating from other people.</p>}
      <div className="flex flex-wrap items-center gap-4">
        <button disabled={busy} className={buttonClass}>{save.isPending ? "Saving…" : "Save rating"}</button>
        {current?.rating ? <button type="button" disabled={busy} onClick={() => remove.mutate()} className="min-h-11 text-sm text-muted-foreground underline">Remove my rating</button> : null}
      </div>
      {(save.error || remove.error) && <p role="alert" className="text-sm text-destructive">{(save.error ?? remove.error)?.message}</p>}
    </form>
  );
}
