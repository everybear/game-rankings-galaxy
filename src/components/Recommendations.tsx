import { Link, useHydrated } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useViewer } from "@/lib/community";
import { communityFavoritesQuery, recommendedGamesQuery, tasteLabel, trendingGamesQuery } from "@/lib/game-ratings";
import { GameCard } from "@/components/Community";

const link = "font-bold text-link underline underline-offset-4 visited:text-link-visited";

/** Game picks for the search screen: from the genres of the member's own favorites, else what the community is into. */
export function Recommendations() {
  const hydrated = useHydrated();
  const viewer = useViewer();
  const userId = viewer.data?.id ?? "";
  const personal = useQuery({ ...recommendedGamesQuery(userId), enabled: !!userId });
  const waiting = !hydrated || viewer.isPending || (!!userId && personal.isPending);
  const hasPersonal = (personal.data?.length ?? 0) > 0;
  // Community picks stand in for visitors and for members who have not favorited anything yet.
  const trending = useQuery({ ...trendingGamesQuery(12), enabled: !waiting && !hasPersonal });
  const favorites = useQuery({ ...communityFavoritesQuery(12), enabled: !waiting && !hasPersonal && trending.isSuccess && trending.data.length === 0 });
  if (waiting) return null;

  const community = trending.data?.length ? trending.data : favorites.data ?? [];
  const games = hasPersonal ? personal.data ?? [] : community;
  if (!games.length) return null;
  const reason = hasPersonal ? tasteLabel(personal.data ?? []) ?? "Based on your favorite games" : trending.data?.length ? "New releases and what gameode members are rating and saving right now" : "The games gameode members rate highest";
  return (
    <section aria-labelledby="recommended-heading" data-testid="recommendations">
      <p className="text-[10px] font-bold uppercase tracking-[.2em] text-secondary">{hasPersonal ? "Picked for you" : "Picked by the community"}</p>
      <h2 id="recommended-heading" className="mt-2 font-display text-3xl uppercase">{hasPersonal ? "Recommended for you" : "Popular with gamers"}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{reason}.</p>
      <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 lg:grid-cols-6">
        {games.map((game) => <GameCard key={game.id} game={game} />)}
      </div>
      {!hasPersonal && (
        <p className="mt-6 text-sm text-muted-foreground">
          {userId ? "Heart a few games and this turns into picks that match your taste." : <><Link to="/auth" search={{ mode: "signup" }} className={link}>Create a free profile</Link> and heart a few games to get picks that match your taste.</>}
        </p>
      )}
    </section>
  );
}
