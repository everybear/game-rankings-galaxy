import { Link } from "@tanstack/react-router";
import { GameCard, Empty, PageHeading } from "@/components/Community";
import { RateGameButton } from "@/components/GameRating";
import { scoreLabel, type ChartGame } from "@/lib/game-ratings";

const other = "text-sm font-bold text-link underline underline-offset-4 visited:text-link-visited";

/** A community-made chart of games: Community Favorites or Trending Now. Built only from what members chose to share. */
export function CommunityChart({ kind, games }: { kind: "favorites" | "trending"; games: ChartGame[] }) {
  const favorites = kind === "favorites";
  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <PageHeading
        eyebrow={favorites ? "Made by the community" : "New and popular"}
        title={favorites ? "Community Favorites" : "Trending Now"}
        description={favorites
          ? "The games gameode members rate highest. Only ratings members chose to share are counted."
          : "This year's new releases, mixed with the games members are rating and saving as favorites right now."}
      />
      <p className="-mt-4 mb-8">{favorites ? <Link to="/trending" className={other}>See Trending Now</Link> : <Link to="/community-favorites" className={other}>See Community Favorites</Link>}</p>
      {games.length ? (
        <ol className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
          {games.map((game, index) => (
            <li key={game.id} className="min-w-0">
              <GameCard game={game} priority={index < 6} note={scoreLabel(game.average, game.ratings) ?? undefined} action={<RateGameButton gameId={game.id} gameTitle={game.title} compact />} />
            </li>
          ))}
        </ol>
      ) : (
        <Empty title={favorites ? "No shared ratings yet" : "Nothing is trending yet"}>
          Rate a game and share it to get this list started. <Link to="/games" className="underline">Discover games</Link>
        </Empty>
      )}
      <p className="mt-8 text-xs text-muted-foreground">Rate any game from its page or from your own game lists. Ratings stay private unless you choose to share them.</p>
    </div>
  );
}
