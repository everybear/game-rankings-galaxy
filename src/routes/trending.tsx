import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { coverZoomsQuery, meta } from "@/lib/community";
import { trendingGamesQuery } from "@/lib/game-ratings";
import { CommunityChart } from "@/components/CommunityChart";
import { Empty } from "@/components/Community";

export const Route = createFileRoute("/trending")({
  staticData: { sitemap: true },
  head: () => meta("Trending Now", "This year's new releases and the games gameode members are rating and saving as favorites right now."),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(trendingGamesQuery()), context.queryClient.prefetchQuery(coverZoomsQuery())]),
  component: Trending,
  errorComponent: () => <Empty title="Could not load Trending Now">Try refreshing the page.</Empty>,
  notFoundComponent: () => <Empty title="Page not found" />,
});

function Trending() {
  const { data } = useSuspenseQuery(trendingGamesQuery());
  return <CommunityChart kind="trending" games={data} />;
}
