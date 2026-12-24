import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { coverZoomsQuery, meta } from "@/lib/community";
import { communityFavoritesQuery } from "@/lib/game-ratings";
import { CommunityChart } from "@/components/CommunityChart";
import { Empty } from "@/components/Community";

export const Route = createFileRoute("/community-favorites")({
  staticData: { sitemap: true },
  head: () => meta("Community Favorites", "The games gameode members rate highest, built from the ratings they chose to share."),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(communityFavoritesQuery()), context.queryClient.prefetchQuery(coverZoomsQuery())]),
  component: Favorites,
  errorComponent: () => <Empty title="Could not load Community Favorites">Try refreshing the page.</Empty>,
  notFoundComponent: () => <Empty title="Page not found" />,
});

function Favorites() {
  const { data } = useSuspenseQuery(communityFavoritesQuery());
  return <CommunityChart kind="favorites" games={data} />;
}
